import { BadRequestException } from '@nestjs/common';

import { assertDonationConnectorKey, DONATION_CONNECTORS, connectorKeyForGame } from './donation-connectors';

describe('donation connectors catalog', () => {
  it('maps ASA to asa_players and EosId', () => {
    expect(DONATION_CONNECTORS['asa-donations']).toEqual({
      game: 'ark-ascended',
      table: 'asa_players',
      identityColumn: 'EosId',
      identityField: 'eosId',
    });
  });

  it('maps ASE and Atlas games to their keys', () => {
    expect(connectorKeyForGame('ark-evolved')).toBe('ase-donations');
    expect(connectorKeyForGame('atlas')).toBe('atlas-donations');
    expect(connectorKeyForGame('ark-ascended')).toBe('asa-donations');
    expect(connectorKeyForGame('conan')).toBeNull();
  });

  it('rejects an unknown key', () => {
    expect(() => assertDonationConnectorKey('shop')).toThrow(BadRequestException);
  });

  it('rejects a prototype property name', () => {
    expect(() => assertDonationConnectorKey('toString')).toThrow(BadRequestException);
  });
});
