export const SEARCH_PAGE_DEFAULT_LIMIT = 25;

export const SEARCH_PAGE_MAX_LIMIT = 100;

export const SEARCH_TERM_LIMIT = 80;

export const TRIBE_WITHOUT_LOGS = { tribeLogs: 0 };

export function searchPage(query: { limit?: number; offset?: number }): { limit: number; offset: number } {
  return {
    limit: query.limit ?? SEARCH_PAGE_DEFAULT_LIMIT,
    offset: query.offset ?? 0,
  };
}

const SEARCH_METACHARACTERS = /[.*+?^${}()|[\]\\]/g;

export function containsPattern(term: string): RegExp {
  return new RegExp(term.replace(SEARCH_METACHARACTERS, '\\$&'), 'i');
}

export function tribeKey(server: unknown, tribeId: number): string {
  return `${String(server)}:${tribeId}`;
}
