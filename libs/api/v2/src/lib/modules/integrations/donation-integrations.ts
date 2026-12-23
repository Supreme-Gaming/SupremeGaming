import { BadRequestException } from '@nestjs/common';

import { DonationGameId, DonationIntegrationKey } from '@supremegaming/common/interfaces';

export const DONATION_INTEGRATIONS = {
  'ase-donations': { game: 'ark-evolved', table: 'Players', identityColumn: 'SteamId', identityField: 'steamId' },
  'atlas-donations': { game: 'atlas', table: 'Players', identityColumn: 'SteamId', identityField: 'steamId' },
  'asa-donations': { game: 'ark-ascended', table: 'asa_players', identityColumn: 'EosId', identityField: 'eosId' },
} as const;

/** Returns the typed key or throws when the value is not a donation integration. */
export function assertDonationIntegrationKey(key: string): DonationIntegrationKey {
  if (Object.prototype.hasOwnProperty.call(DONATION_INTEGRATIONS, key)) {
    return key as DonationIntegrationKey;
  }

  throw new BadRequestException(`Unknown donation integration key: ${key}`);
}

/** Maps a donation game id to its integration key, or null when the game is unknown. */
export function integrationKeyForGame(game: string): DonationIntegrationKey | null {
  const match = (Object.entries(DONATION_INTEGRATIONS) as [DonationIntegrationKey, { game: DonationGameId }][]).find(
    ([, definition]) => definition.game === game
  );

  return match ? match[0] : null;
}
