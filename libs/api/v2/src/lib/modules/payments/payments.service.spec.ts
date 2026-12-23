import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { of } from 'rxjs';

import { LoggerService, PaypalRestService } from '@supremegaming/api/core';

import { ShopConnectionManager } from '../integrations/shop-connection.manager';
import { GameServerPlayer } from '../servers/schemas/game-server-player.schema';
import { PaymentsService } from './payments.service';
import { Donation } from './schemas/donation.schema';
import { DonationEvent } from './schemas/donation-event.schema';

const donationId = new Types.ObjectId('507f1f77bcf86cd799439011');
const playerDocumentId = '507f1f77bcf86cd799439012';
const steamId = '76561198000000000';
const tribeDocumentId = '507f1f77bcf86cd799439013';

const paypalOrder = {
  id: 'PAYPAL-1',
  intent: 'CAPTURE',
  status: 'COMPLETED',
  create_time: '2026-01-01T00:00:00Z',
  update_time: '2026-01-01T00:00:01Z',
  payer: {
    name: { given_name: 'Ada', surname: 'Lovelace' },
    email_address: 'ada@example.com',
  },
  purchase_units: [
    {
      amount: { value: '10.00', currency_code: 'USD' },
      payments: { captures: [{ id: 'CAP-1' }] },
      items: [
        { name: 'IGN:Ada' },
        { name: `Player Id:${playerDocumentId}` },
        { name: 'Tribe Name:Tribe' },
        { name: `Tribe Id:${tribeDocumentId}` },
        { name: 'Map:TheIsland' },
        { name: 'Total Points: 150' },
      ],
    },
  ],
};

function queryResult<T>(value: T) {
  const promise = Promise.resolve(value);

  return {
    exec: jest.fn().mockReturnValue(promise),
    then: promise.then.bind(promise),
    catch: promise.catch.bind(promise),
  };
}

function donationRecord(overrides: Record<string, unknown> = {}) {
  const donation = {
    _id: donationId,
    added: 1,
    timeProcessed: Date.parse(paypalOrder.create_time),
    ppId: paypalOrder.id,
    clientId: 'CAP-1',
    orderDetails: paypalOrder,
    payer: paypalOrder.payer,
    total: '10.00',
    processed: 'false',
    game: null,
    characterName: 'Ada',
    playerGuid: playerDocumentId,
    tribeName: 'Tribe',
    tribeGuid: tribeDocumentId,
    map: 'TheIsland',
    save: jest.fn(),
    ...overrides,
  };

  donation.save.mockImplementation(async () => donation);

  return donation;
}

describe('PaymentsService', () => {
  let service: PaymentsService;
  const donationModel = {
    find: jest.fn(),
    findOne: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };
  const eventModel = {
    findOne: jest.fn(),
    create: jest.fn(),
  };
  const playerRepo = {
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const shopConnections = {
    playerRepository: jest.fn(),
    liveDonationGames: jest.fn(),
  };
  const gamePlayerModel = {
    findById: jest.fn(),
  };
  const paypal = {
    getOrderDetails: jest.fn(),
  };
  const logger = {
    debug: jest.fn(),
    error: jest.fn(),
    log: jest.fn(),
  };
  const httpClient = {
    post: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    paypal.getOrderDetails.mockReturnValue(of(paypalOrder));
    eventModel.findOne.mockReturnValue(queryResult(null));
    eventModel.create.mockResolvedValue({});
    playerRepo.save.mockImplementation(async (player) => player);
    shopConnections.playerRepository.mockReturnValue(playerRepo);
    gamePlayerModel.findById.mockReturnValue(queryResult({ _id: playerDocumentId, game: 'ark-evolved', steamId }));
    httpClient.post.mockReturnValue(of({}));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getModelToken(Donation.name), useValue: donationModel },
        { provide: getModelToken(DonationEvent.name), useValue: eventModel },
        { provide: ShopConnectionManager, useValue: shopConnections },
        { provide: getModelToken(GameServerPlayer.name), useValue: gamePlayerModel },
        { provide: PaypalRestService, useValue: paypal },
        { provide: LoggerService, useValue: logger },
        { provide: HttpService, useValue: httpClient },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('inserts a new donation by ppId and starts disbursement', async () => {
    const created = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(null));
    donationModel.create.mockResolvedValue(created);
    playerRepo.findOne.mockResolvedValue({ SteamId: steamId, Points: 10 });

    await service.getOrderDetails(paypalOrder.id);

    expect(donationModel.findOne).toHaveBeenCalledWith({ ppId: paypalOrder.id });
    expect(donationModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ppId: paypalOrder.id,
        clientId: 'CAP-1',
        characterName: 'Ada',
        playerGuid: playerDocumentId,
        tribeName: 'Tribe',
        tribeGuid: tribeDocumentId,
        map: 'TheIsland',
        total: '10.00',
        processed: 'false',
        orderDetails: paypalOrder,
        payer: paypalOrder.payer,
      })
    );
    expect(gamePlayerModel.findById).toHaveBeenCalledWith(playerDocumentId);
    expect(shopConnections.playerRepository).toHaveBeenCalledWith('ark-evolved');
    expect(playerRepo.findOne).toHaveBeenCalledWith({ where: { SteamId: steamId } });
  });

  it('persists game from the Mongo player document', async () => {
    const created = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(null));
    donationModel.create.mockResolvedValue(created);
    gamePlayerModel.findById.mockReturnValue(queryResult({ _id: playerDocumentId, game: 'ark-evolved', steamId }));
    await service.getOrderDetails(paypalOrder.id);
    expect(donationModel.create).toHaveBeenCalledWith(expect.objectContaining({ game: 'ark-evolved' }));
  });

  it('credits ASA points by EosId', async () => {
    const eosId = '00026d7a000000000000000000000000';
    const existing = donationRecord();
    const player = { EosId: eosId, Points: 10 };
    donationModel.findOne.mockReturnValue(queryResult(existing));
    gamePlayerModel.findById.mockReturnValue(queryResult({ _id: playerDocumentId, game: 'ark-ascended', eosId }));
    shopConnections.playerRepository.mockReturnValue(playerRepo);
    playerRepo.findOne.mockResolvedValue(player);
    await service.getOrderDetails(paypalOrder.id);
    expect(playerRepo.findOne).toHaveBeenCalledWith({ where: { EosId: eosId } });
    expect(player.Points).toBe(160);
    expect(playerRepo.save).toHaveBeenCalledWith(player);
  });

  it('grants rewards points using the steamId on the Mongo player document', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 25 };
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);

    await service.getOrderDetails(paypalOrder.id);

    expect(gamePlayerModel.findById).toHaveBeenCalledWith(playerDocumentId);
    expect(playerRepo.findOne).toHaveBeenCalledWith({ where: { SteamId: steamId } });
    expect(player.Points).toBe(175);
  });

  it('reuses an existing donation with the same ppId', async () => {
    const existing = donationRecord({ processed: 'true' });
    donationModel.findOne.mockReturnValue(queryResult(existing));

    const result = await service.getOrderDetails(paypalOrder.id);

    expect(donationModel.create).not.toHaveBeenCalled();
    expect(result.ppId).toBe(paypalOrder.id);
    expect(result.characterName).toBe('Ada');
  });

  it('skips disbursement when processed is true', async () => {
    const existing = donationRecord({ processed: 'true' });
    donationModel.findOne.mockReturnValue(queryResult(existing));

    await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.findOne).not.toHaveBeenCalled();
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(eventModel.create).not.toHaveBeenCalled();
    expect(existing.save).not.toHaveBeenCalled();
  });

  it('adds rewards points and writes an event on success', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 25 };
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);

    await service.getOrderDetails(paypalOrder.id);

    expect(player.Points).toBe(175);
    expect(playerRepo.save).toHaveBeenCalledWith(player);
    expect(eventModel.create).toHaveBeenCalledWith({
      type: 'disbursement',
      performedBy: 'system',
      ref: donationId.toString(),
      details: { oldPoints: 25, newPoints: 175 },
    });
    expect(existing.processed).toBe('true');
    expect(existing.save).toHaveBeenCalled();
  });

  it('leaves the donation unprocessed when the player is missing', async () => {
    const existing = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(null);

    await service.getOrderDetails(paypalOrder.id);

    expect(existing.processed).toBe('false');
    expect(existing.save).not.toHaveBeenCalled();
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(eventModel.create).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it('leaves the donation unprocessed when the Mongo player document is missing', async () => {
    const existing = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(existing));
    gamePlayerModel.findById.mockReturnValue(queryResult(null));

    await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.findOne).not.toHaveBeenCalled();
    expect(existing.processed).toBe('false');
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it('leaves the donation unprocessed when the Mongo player has no steamId', async () => {
    const existing = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(existing));
    gamePlayerModel.findById.mockReturnValue(queryResult({ _id: playerDocumentId, game: 'ark-evolved' }));

    await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.findOne).not.toHaveBeenCalled();
    expect(existing.processed).toBe('false');
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it('leaves the donation unprocessed when the ASA Mongo player has no eosId', async () => {
    const existing = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(existing));
    gamePlayerModel.findById.mockReturnValue(queryResult({ _id: playerDocumentId, game: 'ark-ascended' }));

    await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.findOne).not.toHaveBeenCalled();
    expect(existing.processed).toBe('false');
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it('leaves the donation unprocessed when the live shop repository is missing', async () => {
    const existing = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(existing));
    shopConnections.playerRepository.mockReturnValue(null);

    await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.findOne).not.toHaveBeenCalled();
    expect(existing.processed).toBe('false');
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it('resolves identity from the Mongo player when donation.game is null', async () => {
    const existing = donationRecord({ game: null });
    const player = { SteamId: steamId, Points: 25 };
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);

    await service.getOrderDetails(paypalOrder.id);

    expect(gamePlayerModel.findById).toHaveBeenCalledWith(playerDocumentId);
    expect(shopConnections.playerRepository).toHaveBeenCalledWith('ark-evolved');
    expect(playerRepo.findOne).toHaveBeenCalledWith({ where: { SteamId: steamId } });
    expect(player.Points).toBe(175);
  });

  it('credits Atlas points by SteamId', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 10 };
    donationModel.findOne.mockReturnValue(queryResult(existing));
    gamePlayerModel.findById.mockReturnValue(queryResult({ _id: playerDocumentId, game: 'atlas', steamId }));
    playerRepo.findOne.mockResolvedValue(player);

    await service.getOrderDetails(paypalOrder.id);

    expect(shopConnections.playerRepository).toHaveBeenCalledWith('atlas');
    expect(playerRepo.findOne).toHaveBeenCalledWith({ where: { SteamId: steamId } });
    expect(player.Points).toBe(160);
  });

  it('creates the donation without a game when the Mongo player is missing', async () => {
    const created = donationRecord();
    donationModel.findOne.mockReturnValue(queryResult(null));
    donationModel.create.mockResolvedValue(created);
    gamePlayerModel.findById.mockReturnValue(queryResult(null));

    await service.getOrderDetails(paypalOrder.id);

    expect(donationModel.create.mock.calls[0][0].game).toBeUndefined();
    expect(created.processed).toBe('false');
    expect(playerRepo.save).not.toHaveBeenCalled();
  });

  it('leaves the donation unprocessed when the rewards save fails', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 25 };
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);
    playerRepo.save.mockRejectedValue(new Error('rewards unavailable'));

    await service.getOrderDetails(paypalOrder.id);

    expect(existing.processed).toBe('false');
    expect(existing.save).not.toHaveBeenCalled();
    expect(eventModel.create).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it('returns processed false when the donation save fails after disbursement', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 25 };
    let recordedEvent: { ref: string } | null = null;
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);
    existing.save.mockRejectedValue(new Error('donation save failed'));
    eventModel.findOne.mockImplementation(() => queryResult(recordedEvent));
    eventModel.create.mockImplementation(async (event) => {
      recordedEvent = event;
      return event;
    });

    const result = await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.save).toHaveBeenCalledWith(player);
    expect(eventModel.create).toHaveBeenCalledTimes(1);
    expect(existing.save).toHaveBeenCalled();
    expect(result.processed).toBe('false');
    expect(existing.processed).toBe('false');
    expect(logger.error).toHaveBeenCalled();
  });

  it('does not grant points again after a failed donation save', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 25 };
    let recordedEvent: { ref: string } | null = null;
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);
    existing.save.mockRejectedValueOnce(new Error('donation save failed'));
    eventModel.findOne.mockImplementation(() => queryResult(recordedEvent));
    eventModel.create.mockImplementation(async (event) => {
      recordedEvent = event;
      return event;
    });

    await service.getOrderDetails(paypalOrder.id);
    existing.save.mockImplementation(async () => existing);

    const result = await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.save).toHaveBeenCalledTimes(1);
    expect(player.Points).toBe(175);
    expect(eventModel.create).toHaveBeenCalledTimes(1);
    expect(existing.processed).toBe('true');
    expect(result.processed).toBe('true');
  });

  it('skips a second grant when a disbursement event already exists', async () => {
    const existing = donationRecord({ processed: 'false' });
    donationModel.findOne.mockReturnValue(queryResult(existing));
    eventModel.findOne.mockReturnValue(queryResult({ ref: donationId.toString() }));

    const result = await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.findOne).not.toHaveBeenCalled();
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(eventModel.create).not.toHaveBeenCalled();
    expect(existing.processed).toBe('true');
    expect(existing.save).toHaveBeenCalled();
    expect(result.processed).toBe('true');
  });

  it('does not grant points again after a failed event write', async () => {
    const existing = donationRecord();
    const player = { SteamId: steamId, Points: 25 };
    let recordedEvent: { ref: string } | null = null;
    donationModel.findOne.mockReturnValue(queryResult(existing));
    playerRepo.findOne.mockResolvedValue(player);
    eventModel.findOne.mockImplementation(() => queryResult(recordedEvent));
    eventModel.create.mockRejectedValueOnce(new Error('event write failed')).mockImplementation(async (event) => {
      recordedEvent = event;
      return event;
    });

    await service.getOrderDetails(paypalOrder.id);

    expect(player.Points).toBe(175);
    expect(existing.processed).toBe('false');
    expect(recordedEvent).toEqual(expect.objectContaining({ ref: donationId.toString() }));

    await service.getOrderDetails(paypalOrder.id);

    expect(playerRepo.save).toHaveBeenCalledTimes(1);
    expect(player.Points).toBe(175);
    expect(existing.processed).toBe('true');
  });

  it('reloads the existing donation when create hits a duplicate ppId', async () => {
    const existing = donationRecord({ processed: 'true' });
    donationModel.findOne.mockReturnValueOnce(queryResult(null)).mockReturnValueOnce(queryResult(existing));
    donationModel.create.mockRejectedValue({ code: 11000 });

    const result = await service.getOrderDetails(paypalOrder.id);

    expect(donationModel.create).toHaveBeenCalled();
    expect(donationModel.findOne).toHaveBeenNthCalledWith(2, { ppId: paypalOrder.id });
    expect(playerRepo.save).not.toHaveBeenCalled();
    expect(result.ppId).toBe(paypalOrder.id);
    expect(result.processed).toBe('true');
  });

  it('returns a camelCase summary', async () => {
    const existing = donationRecord({ processed: 'true' });
    donationModel.findOne.mockReturnValue(queryResult(existing));

    const result = await service.getOrderDetails(paypalOrder.id);

    expect(result).toEqual(
      expect.objectContaining({
        ppId: 'PAYPAL-1',
        clientId: 'CAP-1',
        characterName: 'Ada',
        playerGuid: playerDocumentId,
        tribeName: 'Tribe',
        tribeGuid: tribeDocumentId,
        map: 'TheIsland',
        total: '10.00',
        processed: 'true',
        summary: {
          transactionDate: paypalOrder.update_time,
          transactionStatus: 'COMPLETED',
          payerName: 'Ada Lovelace',
          payerEmail: 'ada@example.com',
          totalAmount: '10.00',
          totalPoints: 150,
        },
      })
    );
    expect(result).not.toHaveProperty('orderDetails');
    expect(result).not.toHaveProperty('payer');
    expect(result).not.toHaveProperty('PpId');
    expect(result).not.toHaveProperty('Summary');
  });

  it('throws BadRequestException when PayPal returns null', async () => {
    paypal.getOrderDetails.mockReturnValue(of(null));

    await expect(service.getOrderDetails(paypalOrder.id)).rejects.toBeInstanceOf(BadRequestException);
    expect(donationModel.findOne).not.toHaveBeenCalled();
    expect(donationModel.create).not.toHaveBeenCalled();
  });

  it('lists donations newest first', async () => {
    const donations = [donationRecord({ ppId: 'PAYPAL-2' }), donationRecord()];
    const lean = jest.fn().mockReturnValue(queryResult(donations));
    const sort = jest.fn().mockReturnValue({ lean });
    donationModel.find.mockReturnValue({ sort });

    await expect(service.getPayments()).resolves.toEqual(donations);
    expect(donationModel.find).toHaveBeenCalledWith();
    expect(sort).toHaveBeenCalledWith({ added: -1 });
    expect(lean).toHaveBeenCalledWith();
  });

  it('returns one donation by id', async () => {
    const donation = donationRecord();
    donationModel.findById.mockReturnValue({ lean: jest.fn().mockReturnValue(queryResult(donation)) });

    await expect(service.getPaymentDetails(donationId.toString())).resolves.toEqual(donation);
    expect(donationModel.findById).toHaveBeenCalledWith(donationId.toString());
  });

  it('throws NotFoundException when donation details are missing', async () => {
    donationModel.findById.mockReturnValue({ lean: jest.fn().mockReturnValue(queryResult(null)) });

    await expect(service.getPaymentDetails(donationId.toString())).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns the manager live donation games', () => {
    const games = [
      { game: 'ark-evolved', integrationKey: 'ase-donations' },
      { game: 'ark-ascended', integrationKey: 'asa-donations' },
    ];
    shopConnections.liveDonationGames.mockReturnValue(games);

    expect(service.getDonationGames()).toEqual(games);
    expect(shopConnections.liveDonationGames).toHaveBeenCalledWith();
  });
});
