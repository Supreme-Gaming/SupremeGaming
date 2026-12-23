import { DonationSchema } from './donation.schema';
import { DonationEventSchema } from './donation-event.schema';

describe('payment schemas', () => {
  it('stores donations in donations with a unique ppId and no timestamps', () => {
    expect(DonationSchema.get('collection')).toBe('donations');
    expect(DonationSchema.get('timestamps')).toBeFalsy();
    expect(DonationSchema.path('ppId').options.unique).toBe(true);
  });

  it('stores events in events with timestamps and an object details field', () => {
    expect(DonationEventSchema.get('collection')).toBe('events');
    expect(DonationEventSchema.get('timestamps')).toBe(true);
    expect(DonationEventSchema.path('details')).toBeDefined();
    expect(DonationEventSchema.path('ref')).toBeDefined();
  });
});
