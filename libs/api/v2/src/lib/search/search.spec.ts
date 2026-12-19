import { containsPattern, SEARCH_PAGE_DEFAULT_LIMIT, searchPage } from './search';

describe('search helpers', () => {
  it('uses the default page size and a zero offset', () => {
    expect(searchPage({})).toEqual({ limit: SEARCH_PAGE_DEFAULT_LIMIT, offset: 0 });
    expect(searchPage({ limit: 10, offset: 20 })).toEqual({ limit: 10, offset: 20 });
  });

  it('escapes regex metacharacters in a contains pattern', () => {
    const pattern = containsPattern('Ada (1)');

    expect(pattern.test('ada (1)')).toBe(true);
    expect(pattern.test('Ada X1)')).toBe(false);
  });
});
