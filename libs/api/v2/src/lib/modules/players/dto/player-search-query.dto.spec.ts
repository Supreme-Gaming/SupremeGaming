import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { PlayerSearchQueryDto } from './player-search-query.dto';

describe('PlayerSearchQueryDto', () => {
  it('transforms identified query strings to booleans', async () => {
    const identified = plainToInstance(PlayerSearchQueryDto, { identified: 'true' });
    const unidentified = plainToInstance(PlayerSearchQueryDto, { identified: 'false' });

    expect(identified.identified).toBe(true);
    expect(unidentified.identified).toBe(false);
    expect(await validate(identified)).toHaveLength(0);
    expect(await validate(unidentified)).toHaveLength(0);
  });

  it('rejects identified values other than true or false', async () => {
    const query = plainToInstance(PlayerSearchQueryDto, { identified: 'yes' });

    expect(await validate(query)).not.toHaveLength(0);
  });
});
