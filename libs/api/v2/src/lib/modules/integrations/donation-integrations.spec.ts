import { BadRequestException } from '@nestjs/common';

import { assertDonationIntegrationKey, DONATION_INTEGRATIONS, integrationKeyForGame } from './donation-integrations';

describe('donation integrations catalog', () => {
  it('maps ASA to asa_players and EosId', () => {
    expect(DONATION_INTEGRATIONS['asa-donations']).toEqual({
      game: 'ark-ascended',
      table: 'asa_players',
      identityColumn: 'EosId',
      identityField: 'eosId',
    });
  });

  it('maps ASE and Atlas games to their keys', () => {
    expect(integrationKeyForGame('ark-evolved')).toBe('ase-donations');
    expect(integrationKeyForGame('atlas')).toBe('atlas-donations');
    expect(integrationKeyForGame('ark-ascended')).toBe('asa-donations');
    expect(integrationKeyForGame('conan')).toBeNull();
  });

  it('rejects an unknown key', () => {
    expect(() => assertDonationIntegrationKey('shop')).toThrow(BadRequestException);
  });

  it('rejects a prototype property name', () => {
    expect(() => assertDonationIntegrationKey('toString')).toThrow(BadRequestException);
  });
});
