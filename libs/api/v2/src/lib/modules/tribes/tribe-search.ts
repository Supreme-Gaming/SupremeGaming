import { containsPattern, SEARCH_TERM_LIMIT } from '../../search/game-data-search';

export function tribeTermClauses(term: string): Array<Record<string, unknown>> {
  const trimmed = term.trim().slice(0, SEARCH_TERM_LIMIT);

  if (!trimmed) {
    return [];
  }

  const clauses: Array<Record<string, unknown>> = [{ name: containsPattern(trimmed) }];

  if (/^\d+$/.test(trimmed)) {
    const tribeId = Number(trimmed);

    if (Number.isSafeInteger(tribeId)) {
      clauses.push({ tribeId });
    }
  }

  return clauses;
}
