import { summarizeDonation } from './donation-summary';
import { Donation } from './schemas/donation.schema';

const donationFields = {
  added: 1,
  timeProcessed: 2,
  ppId: 'PAYPAL-1',
  clientId: 'CAP-1',
  orderDetails: {
    update_time: '2026-01-01T00:00:00Z',
    status: 'COMPLETED',
    purchase_units: [{ items: [{ name: 'Total Points: 150' }] }],
  },
  payer: { name: { given_name: 'Ada', surname: 'Lovelace' }, email_address: 'ada@example.com' },
  total: '10.00',
  processed: 'false',
  game: 'ark',
  characterName: 'Ada',
  playerGuid: '76561198000000000-1',
  tribeName: 'Tribe',
  tribeGuid: 'tribe-1',
  map: 'TheIsland',
};

describe('summarizeDonation', () => {
  it('returns camelCase status fields and strips orderDetails and payer', () => {
    const summary = summarizeDonation(donationFields);

    expect(summary.ppId).toBe('PAYPAL-1');
    expect(summary.characterName).toBe('Ada');
    expect(summary.processed).toBe('false');
    expect(summary.summary).toEqual({
      transactionDate: '2026-01-01T00:00:00Z',
      transactionStatus: 'COMPLETED',
      payerName: 'Ada Lovelace',
      payerEmail: 'ada@example.com',
      totalAmount: '10.00',
      totalPoints: 150,
    });
    expect(summary).not.toHaveProperty('orderDetails');
    expect(summary).not.toHaveProperty('payer');
  });

  it('accepts a Donation document whose Mixed PayPal fields are unknown', () => {
    const donation: Donation = {
      ...donationFields,
      orderDetails: donationFields.orderDetails as unknown,
      payer: donationFields.payer as unknown,
    };

    const summary = summarizeDonation(donation);

    expect(summary.ppId).toBe('PAYPAL-1');
    expect(summary.summary?.totalPoints).toBe(150);
    expect(summary).not.toHaveProperty('orderDetails');
    expect(summary).not.toHaveProperty('payer');
  });

  it('throws when orderDetails is missing or not an object', () => {
    expect(() => summarizeDonation({ ...donationFields, orderDetails: null })).toThrow(/orderDetails/);
    expect(() => summarizeDonation({ ...donationFields, orderDetails: 'COMPLETED' })).toThrow(/orderDetails/);
  });

  it('throws when payer is missing or not an object', () => {
    expect(() => summarizeDonation({ ...donationFields, payer: null })).toThrow(/payer/);
    expect(() => summarizeDonation({ ...donationFields, payer: 'ada@example.com' })).toThrow(/payer/);
  });
});

