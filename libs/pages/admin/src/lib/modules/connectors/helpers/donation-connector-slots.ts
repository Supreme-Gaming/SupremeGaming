import { DonationConnectorKey } from '@supremegaming/common/interfaces';

export interface DonationConnectorSlot {
  key: DonationConnectorKey;
  label: string;
  database: string;
}

export const DONATION_CONNECTOR_SLOTS: DonationConnectorSlot[] = [
  { key: 'ase-donations', label: 'ASE', database: 'shop' },
  { key: 'atlas-donations', label: 'Atlas', database: 'shop' },
  { key: 'asa-donations', label: 'ASA', database: 'asa_shop' },
];

export const CONNECTOR_FORM_DEFAULTS = {
  host: 'host.docker.internal',
  port: 3307,
  username: 'root',
};

/** Returns the slot for a donation connector key, or throws when the key is unknown. */
export function donationConnectorSlot(key: string): DonationConnectorSlot {
  const slot = DONATION_CONNECTOR_SLOTS.find((entry) => entry.key === key);

  if (!slot) {
    throw new Error(`Unknown donation connector key: ${key}`);
  }

  return slot;
}
