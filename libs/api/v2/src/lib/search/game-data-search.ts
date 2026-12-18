export const LOOKUP_RESULT_LIMIT = 50;

export const TRIBE_WITHOUT_LOGS = { tribeLogs: 0 };

const SEARCH_METACHARACTERS = /[.*+?^${}()|[\]\\]/g;

export function containsPattern(term: string): RegExp {
  return new RegExp(term.replace(SEARCH_METACHARACTERS, '\\$&'), 'i');
}

export function tribeKey(server: unknown, tribeId: number): string {
  return `${String(server)}:${tribeId}`;
}
