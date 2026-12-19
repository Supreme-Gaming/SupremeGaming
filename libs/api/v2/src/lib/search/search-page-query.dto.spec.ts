import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { SEARCH_PAGE_MAX_LIMIT, SEARCH_TERM_LIMIT } from './search';
import { SearchPageQueryDto } from './search-page-query.dto';

describe('SearchPageQueryDto', () => {
  it('trims q before validation', async () => {
    const query = plainToInstance(SearchPageQueryDto, { q: '  Ada  ' });

    expect(query.q).toBe('Ada');
    expect(await validate(query)).toHaveLength(0);
  });

  it('rejects a search term longer than the term limit', async () => {
    const query = plainToInstance(SearchPageQueryDto, { q: 'a'.repeat(SEARCH_TERM_LIMIT + 1) });

    expect(await validate(query)).not.toHaveLength(0);
  });

  it('accepts limit bounds and rejects values outside them', async () => {
    const minLimit = plainToInstance(SearchPageQueryDto, { limit: 1 });
    const maxLimit = plainToInstance(SearchPageQueryDto, { limit: SEARCH_PAGE_MAX_LIMIT });
    const belowMin = plainToInstance(SearchPageQueryDto, { limit: 0 });
    const aboveMax = plainToInstance(SearchPageQueryDto, { limit: SEARCH_PAGE_MAX_LIMIT + 1 });

    expect(await validate(minLimit)).toHaveLength(0);
    expect(await validate(maxLimit)).toHaveLength(0);
    expect(await validate(belowMin)).not.toHaveLength(0);
    expect(await validate(aboveMax)).not.toHaveLength(0);
  });
});
