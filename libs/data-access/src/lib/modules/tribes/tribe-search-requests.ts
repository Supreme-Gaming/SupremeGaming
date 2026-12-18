export interface TribeSearchRequest {
  game: string;
  name?: string;
  tribeId?: number;
}

const SEARCH_TERM_LIMIT = 80;

export function tribeSearchRequests(game: string, term: string): TribeSearchRequest[] {
  const trimmed = term.trim().slice(0, SEARCH_TERM_LIMIT);

  if (!trimmed) {
    return [];
  }

  const requests: TribeSearchRequest[] = [{ game, name: trimmed }];

  if (/^\d+$/.test(trimmed)) {
    const tribeId = Number(trimmed);

    if (Number.isSafeInteger(tribeId)) {
      requests.push({ game, tribeId });
    }
  }

  return requests;
}
