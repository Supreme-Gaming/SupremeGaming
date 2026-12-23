import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { PERMISSIONS_KEY } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

describe('PaymentsController', () => {
  let controller: PaymentsController;
  const paymentsService = {
    getOrderDetails: jest.fn(),
    getPayments: jest.fn(),
    getPaymentDetails: jest.fn(),
    getDonationGames: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [{ provide: PaymentsService, useValue: paymentsService }],
    }).compile();

    controller = module.get<PaymentsController>(PaymentsController);
  });

  it('returns the donation list', async () => {
    const donations = [{ _id: '507f1f77bcf86cd799439011', ppId: 'PAYPAL-1' }];
    paymentsService.getPayments.mockResolvedValue(donations);

    await expect(controller.getPayments()).resolves.toEqual(donations);
    expect(paymentsService.getPayments).toHaveBeenCalledWith();
  });

  it('returns one donation by id', async () => {
    const donationId = '507f1f77bcf86cd799439011';
    const donation = { _id: donationId, ppId: 'PAYPAL-1' };
    paymentsService.getPaymentDetails.mockResolvedValue(donation);

    await expect(controller.getPaymentDetails({ id: donationId })).resolves.toEqual(donation);
    expect(paymentsService.getPaymentDetails).toHaveBeenCalledWith(donationId);
  });

  it('requires payments.read to list donations', () => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, PaymentsController.prototype.getPayments)).toEqual([
      Permission.PaymentsRead,
    ]);
  });

  it('requires payments.read to load donation details', () => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, PaymentsController.prototype.getPaymentDetails)).toEqual([
      Permission.PaymentsRead,
    ]);
  });

  it('returns live donation games', async () => {
    const games = [{ game: 'ark-ascended', integrationKey: 'asa-donations' }];
    paymentsService.getDonationGames.mockResolvedValue(games);

    await expect(controller.getDonationGames()).resolves.toEqual(games);
    expect(paymentsService.getDonationGames).toHaveBeenCalledWith();
  });

  it('does not require permissions to list donation games', () => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, PaymentsController.prototype.getDonationGames)).toBeUndefined();
  });

  it('does not require guards to list donation games', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, PaymentsController.prototype.getDonationGames)).toBeUndefined();
  });

  it('keeps GET / and GET status/:id registered so :id does not capture them', () => {
    const methodNames = Object.getOwnPropertyNames(PaymentsController.prototype).filter((name) => name !== 'constructor');
    const getPaths = methodNames
      .map((name) => {
        const handler = PaymentsController.prototype[name as keyof PaymentsController];
        if (typeof handler !== 'function') {
          return undefined;
        }

        if (Reflect.getMetadata(METHOD_METADATA, handler) !== RequestMethod.GET) {
          return undefined;
        }

        return Reflect.getMetadata(PATH_METADATA, handler);
      })
      .filter((path) => path !== undefined);

    expect(getPaths).toContain('/');
    expect(getPaths).toContain('status/:id');
    expect(getPaths).toContain('donation-games');
    expect(getPaths).toContain(':id');
    expect(getPaths.indexOf('donation-games')).toBeLessThan(getPaths.indexOf(':id'));
  });
});
