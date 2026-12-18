export interface PlayerSearchRequest {
  game?: string;
  characterName?: string;
  playerName?: string;
  steamId?: string;
  eosId?: string;
  playerId?: number;
}

const SEARCH_TERM_LIMIT = 80;

export function playerSearchRequests(game: string | undefined, term: string): PlayerSearchRequest[] {
  const trimmed = term.trim().slice(0, SEARCH_TERM_LIMIT);

  if (!trimmed) {
    return [];
  }

  const requests: PlayerSearchRequest[] = [
    request(game, { characterName: trimmed }),
    request(game, { playerName: trimmed }),
  ];

  if (/^\d{17}$/.test(trimmed)) {
    requests.push(request(game, { steamId: trimmed }));
  }

  if (/^[0-9a-fA-F]{32}$/.test(trimmed)) {
    requests.push(request(game, { eosId: trimmed }));
  }

  if (/^\d+$/.test(trimmed)) {
    const playerId = Number(trimmed);

    if (Number.isSafeInteger(playerId)) {
      requests.push(request(game, { playerId }));
    }
  }

  return requests;
}

function request(game: string | undefined, fields: Omit<PlayerSearchRequest, 'game'>): PlayerSearchRequest {
  if (!game) {
    return fields;
  }

  return { game, ...fields };
}
