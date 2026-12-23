import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { firstValueFrom } from 'rxjs';
import { Repository } from 'typeorm';

import { IPayPalRestOrder, LoggerService, PaypalRestService } from '@supremegaming/api/core';
import { AsaPlayerEntity, PlayerEntity } from '@supremegaming/common/entities/v1';

import { DONATION_INTEGRATIONS, integrationKeyForGame } from '../integrations/donation-integrations';
import { ShopConnectionManager } from '../integrations/shop-connection.manager';
import { GameServerPlayer, GameServerPlayerDocument } from '../servers/schemas/game-server-player.schema';
import { summarizeDonation } from './donation-summary';
import { Donation, DonationDocument } from './schemas/donation.schema';
import { DonationEvent, DonationEventDocument } from './schemas/donation-event.schema';

interface PayPalOrderItem {
  name: string;
}

interface PayPalPurchaseUnit {
  amount: { value: string };
  items: PayPalOrderItem[];
  payments: { captures: Array<{ id: string }> };
}

type ShopPlayerRepository = Repository<PlayerEntity> | Repository<AsaPlayerEntity>;
type ShopPlayer = PlayerEntity | AsaPlayerEntity;

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Donation.name) private readonly donationModel: Model<DonationDocument>,
    @InjectModel(DonationEvent.name) private readonly eventModel: Model<DonationEventDocument>,
    @InjectModel(GameServerPlayer.name) private readonly gamePlayerModel: Model<GameServerPlayerDocument>,
    private readonly shopConnections: ShopConnectionManager,
    private readonly ls: LoggerService,
    private readonly pp: PaypalRestService,
    private readonly httpClient: HttpService
  ) {}

  public async getPayments() {
    return this.donationModel.find().sort({ added: -1 }).lean().exec();
  }

  public async getPaymentDetails(id: string) {
    const donation = await this.donationModel.findById(id).lean().exec();

    if (!donation) {
      throw new NotFoundException();
    }

    return donation;
  }

  public getDonationGames() {
    return this.shopConnections.liveDonationGames();
  }

  public async getOrderDetails(id: string) {
    const order = await this.serializeOrder(id);
    const donation = await this.donationModel.findOne({ ppId: order.ppId }).exec();

    if (donation) {
      await this.disburseDonation(donation);
      return summarizeDonation(donation);
    }

    const created = await this.createDonation(order);
    await this.disburseDonation(created);
    return summarizeDonation(created);
  }

  private async createDonation(order: Awaited<ReturnType<PaymentsService['serializeOrder']>>) {
    const payload: typeof order & { game?: string } = { ...order };
    const gamePlayer = await this.gamePlayerModel.findById(order.playerGuid).exec();

    if (gamePlayer?.game) {
      payload.game = gamePlayer.game;
    }

    try {
      return await this.donationModel.create(payload);
    } catch (err) {
      if (!this.isDuplicateKeyError(err)) {
        throw err;
      }

      const existing = await this.donationModel.findOne({ ppId: order.ppId }).exec();

      if (!existing) {
        throw err;
      }

      return existing;
    }
  }

  private isDuplicateKeyError(err: unknown) {
    return typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;
  }

  private async serializeOrder(id: string) {
    const order = await firstValueFrom(this.pp.getOrderDetails(id));

    if (order === null) {
      throw new BadRequestException();
    }

    const transaction = order.purchase_units[0] as PayPalPurchaseUnit;

    return {
      added: Date.now(),
      timeProcessed: Date.parse(order.create_time) || null,
      ppId: order.id || null,
      clientId: transaction.payments.captures[0].id || null,
      orderDetails: order || null,
      payer: order.payer || null,
      total: transaction.amount.value || null,
      processed: 'false',
      characterName: this.readItemValue(transaction.items, 'IGN'),
      playerGuid: this.readItemValue(transaction.items, 'Player Id'),
      tribeName: this.readItemValue(transaction.items, 'Tribe Name'),
      tribeGuid: this.readItemValue(transaction.items, 'Tribe Id'),
      map: this.readItemValue(transaction.items, 'Map'),
    };
  }

  private readItemValue(items: PayPalOrderItem[], label: string) {
    return items.find((item) => item.name.includes(label)).name.split(':')[1] || null;
  }

  private async disburseDonation(donation: DonationDocument) {
    if (donation.processed === 'true') {
      this.ls.debug(`Donation ${donation._id} has already been processed`, 'PaymentsService');
      return;
    }

    const donationRef = donation._id.toString();
    const existingEvent = await this.eventModel.findOne({ ref: donationRef }).exec();

    if (existingEvent) {
      this.ls.debug(`Donation ${donation._id} already has a disbursement event`, 'PaymentsService');

      try {
        donation.processed = 'true';
        await donation.save();
      } catch (err) {
        donation.processed = 'false';
        this.ls.error(err, 'PaymentsService');
      }

      return;
    }

    this.ls.debug(`Disbursing donation ${donation._id}`, 'PaymentsService');

    const shopTarget = await this.shopTargetForDonation(donation);

    if (!shopTarget) {
      return;
    }

    const { identity, identityColumn, playerRepo } = shopTarget;
    const player = await this.findShopPlayer(playerRepo, identityColumn, identity);
    const pointTotalToAdd = this.totalPointsFromOrder(donation);

    if (player && pointTotalToAdd > 0) {
      const oldPoints = player.Points;
      this.ls.debug(`Adding ${pointTotalToAdd} points to player ${identity}`, 'PaymentsService');
      player.Points += pointTotalToAdd;

      const details = {
        oldPoints,
        newPoints: player.Points,
      };
      let granted = false;

      try {
        await this.saveShopPlayer(playerRepo, identityColumn, player);
        granted = true;

        await this.recordGrant(donationRef, details);

        donation.processed = 'true';
        await donation.save();

        if (process.env.DISCORD_WEBHOOK_URL) {
          this.ls.debug(`Sending discord webhook for donation ${donation._id}`, 'PaymentsService');
          this.sendDiscordWebhookNotification(donation, details).subscribe();
        }
      } catch (err) {
        if (granted) {
          try {
            await this.recordGrant(donationRef, details);
          } catch (recordErr) {
            this.ls.error(recordErr, 'PaymentsService');
          }
        }

        donation.processed = 'false';
        this.ls.error(err, 'PaymentsService');
      }
    } else {
      this.ls.error(`disburseDonation(): Player not found for donation disbursement, ${identity}`, 'PaymentsService');
    }
  }

  /** Resolve shop identity and repository from the Mongo player document stored on the donation. */
  private async shopTargetForDonation(donation: DonationDocument) {
    const gamePlayer = await this.gamePlayerModel.findById(donation.playerGuid).exec();

    if (!gamePlayer) {
      this.ls.error(
        `disburseDonation(): Player document not found for donation disbursement, ${donation.playerGuid}`,
        'PaymentsService'
      );
      return null;
    }

    const integrationKey = integrationKeyForGame(gamePlayer.game);

    if (!integrationKey) {
      this.ls.error(
        `disburseDonation(): Unknown donation game ${gamePlayer.game} for player ${donation.playerGuid}`,
        'PaymentsService'
      );
      return null;
    }

    const definition = DONATION_INTEGRATIONS[integrationKey];
    const identity = gamePlayer[definition.identityField];

    if (!identity) {
      this.ls.error(
        `disburseDonation(): Player document ${donation.playerGuid} is missing a ${definition.identityField}`,
        'PaymentsService'
      );
      return null;
    }

    const playerRepo = this.shopConnections.playerRepository(gamePlayer.game);

    if (!playerRepo) {
      this.ls.error(
        `disburseDonation(): Shop repository is not live for game ${gamePlayer.game}`,
        'PaymentsService'
      );
      return null;
    }

    return {
      identity,
      identityColumn: definition.identityColumn,
      playerRepo,
    };
  }

  private async findShopPlayer(
    playerRepo: ShopPlayerRepository,
    identityColumn: 'SteamId' | 'EosId',
    identity: string
  ): Promise<ShopPlayer | null> {
    if (identityColumn === 'EosId') {
      return (playerRepo as Repository<AsaPlayerEntity>).findOne({ where: { EosId: identity } });
    }

    return (playerRepo as Repository<PlayerEntity>).findOne({ where: { SteamId: identity } });
  }

  private async saveShopPlayer(
    playerRepo: ShopPlayerRepository,
    identityColumn: 'SteamId' | 'EosId',
    player: ShopPlayer
  ) {
    if (identityColumn === 'EosId') {
      return (playerRepo as Repository<AsaPlayerEntity>).save(player as AsaPlayerEntity);
    }

    return (playerRepo as Repository<PlayerEntity>).save(player as PlayerEntity);
  }

  private async recordGrant(ref: string, details: { oldPoints: number; newPoints: number }) {
    const existingEvent = await this.eventModel.findOne({ ref }).exec();

    if (existingEvent) {
      return;
    }

    await this.eventModel.create({
      type: 'disbursement',
      performedBy: 'system',
      ref,
      details,
    });
  }

  private totalPointsFromOrder(donation: DonationDocument) {
    const orderDetails = donation.orderDetails as IPayPalRestOrder;
    const sku = orderDetails.purchase_units[0].items.find((item) => item.name.includes('Total Points'));

    if (!sku) {
      throw new Error('Donation order is missing a Total Points item');
    }

    return parseInt(sku.name.split(':')[1]);
  }

  private sendDiscordWebhookNotification(
    order: DonationDocument,
    confirmation: { oldPoints: number; newPoints: number }
  ) {
    return this.httpClient.post(process.env.DISCORD_WEBHOOK_URL, {
      username: 'PayPal Donation Processing',
      content: `Donation received!\n
      **Transaction ID**: ${order.ppId}
      **Player Name**: ${order.characterName}
      **Player Guid**: ${order.playerGuid}
      **Points**: ${this.totalPointsFromOrder(order)}
      **Donation Amount**: $${order.total}
      **Status**: Disbursed
      **Old Points**: ${confirmation?.oldPoints}
      **New Points**: ${confirmation?.newPoints}\n
      No action is needed. This donation has been automatically processed and disbursed.`,
      avatar_url: 'http://logok.org/wp-content/uploads/2014/05/Paypal-logo-pp-2014-880x660.png',
    });
  }
}
