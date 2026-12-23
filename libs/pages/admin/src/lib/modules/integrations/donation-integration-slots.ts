import { DonationIntegrationKey } from '@supremegaming/common/interfaces';

export interface DonationIntegrationSlot {
  key: DonationIntegrationKey;
  label: string;
  database: string;
}

export const DONATION_INTEGRATION_SLOTS: DonationIntegrationSlot[] = [
  { key: 'ase-donations', label: 'ASE', database: 'shop' },
  { key: 'atlas-donations', label: 'Atlas', database: 'shop' },
  { key: 'asa-donations', label: 'ASA', database: 'asa_shop' },
];

export const INTEGRATION_FORM_DEFAULTS = {
  host: 'host.docker.internal',
  port: 3307,
  username: 'root',
};

/** Returns the slot for a donation integration key, or throws when the key is unknown. */
export function donationIntegrationSlot(key: string): DonationIntegrationSlot {
  const slot = DONATION_INTEGRATION_SLOTS.find((entry) => entry.key === key);

  if (!slot) {
    throw new Error(`Unknown donation integration key: ${key}`);
  }

  return slot;
}
