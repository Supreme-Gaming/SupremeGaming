import { getMetadataArgsStorage } from 'typeorm';

import { AsaPlayerEntity } from './asa-player.entity';

describe('AsaPlayerEntity', () => {
  it('maps asa_players and stores EosId as a string', () => {
    const table = getMetadataArgsStorage().tables.find((entry) => entry.target === AsaPlayerEntity);
    const eos = getMetadataArgsStorage().columns.find(
      (entry) => entry.target === AsaPlayerEntity && entry.propertyName === 'EosId'
    );

    expect(table?.name).toBe('asa_players');
    expect(eos?.options.type).toBe('varchar');
    expect(eos?.options.length).toBe(50);
  });
});
