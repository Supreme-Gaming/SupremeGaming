import { BadRequestException } from '@nestjs/common';

import { DonationConnectorKey, DonationGameId } from '@supremegaming/common/interfaces';

export const DONATION_CONNECTORS = {
  'ase-donations': { game: 'ark-evolved', table: 'Players', identityColumn: 'SteamId', identityField: 'steamId' },
  'atlas-donations': { game: 'atlas', table: 'Players', identityColumn: 'SteamId', identityField: 'steamId' },
  'asa-donations': { game: 'ark-ascended', table: 'asa_players', identityColumn: 'EosId', identityField: 'eosId' },
} as const;

/** Returns the typed key or throws when the value is not a donation connector. */
export function assertDonationConnectorKey(key: string): DonationConnectorKey {
  if (Object.prototype.hasOwnProperty.call(DONATION_CONNECTORS, key)) {
    return key as DonationConnectorKey;
  }

  throw new BadRequestException(`Unknown donation connector key: ${key}`);
}

/** Maps a donation game id to its connector key, or null when the game is unknown. */
export function connectorKeyForGame(game: string): DonationConnectorKey | null {
  const match = (Object.entries(DONATION_CONNECTORS) as [DonationConnectorKey, { game: DonationGameId }][]).find(
    ([, definition]) => definition.game === game
  );

  return match ? match[0] : null;
}
