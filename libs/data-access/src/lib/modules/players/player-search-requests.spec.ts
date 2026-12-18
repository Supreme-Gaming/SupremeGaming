import { playerSearchRequests } from './player-search-requests';

describe('playerSearchRequests', () => {
  it('searches character and player name', () => {
    expect(playerSearchRequests('ark-evolved', ' Ada ')).toEqual([
      { game: 'ark-evolved', characterName: 'Ada' },
      { game: 'ark-evolved', playerName: 'Ada' },
    ]);
  });

  it('adds steam id for a 17 digit term and skips playerId', () => {
    const requests = playerSearchRequests('ark-evolved', '76561198000000000');

    expect(requests).toEqual([
      { game: 'ark-evolved', characterName: '76561198000000000' },
      { game: 'ark-evolved', playerName: '76561198000000000' },
      { game: 'ark-evolved', steamId: '76561198000000000' },
    ]);
  });

  it('adds an exact player id for a safe integer', () => {
    expect(playerSearchRequests('ark-ascended', '1001')).toEqual([
      { game: 'ark-ascended', characterName: '1001' },
      { game: 'ark-ascended', playerName: '1001' },
      { game: 'ark-ascended', playerId: 1001 },
    ]);
  });

  it('adds eos id for 32 hex characters', () => {
    const eosId = 'a'.repeat(32);

    expect(playerSearchRequests('atlas', eosId)).toContainEqual({ game: 'atlas', eosId });
  });

  it('returns nothing for a blank term', () => {
    expect(playerSearchRequests('ark-evolved', '   ')).toEqual([]);
  });
});
