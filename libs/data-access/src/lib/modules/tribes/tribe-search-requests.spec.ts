import { tribeSearchRequests } from './tribe-search-requests';

describe('tribeSearchRequests', () => {
  it('searches tribe name', () => {
    expect(tribeSearchRequests('ark-evolved', ' Alpha ')).toEqual([{ game: 'ark-evolved', name: 'Alpha' }]);
  });

  it('adds an exact tribe id for a safe integer', () => {
    expect(tribeSearchRequests('atlas', '9')).toEqual([
      { game: 'atlas', name: '9' },
      { game: 'atlas', tribeId: 9 },
    ]);
  });

  it('returns nothing for a blank term', () => {
    expect(tribeSearchRequests('ark-ascended', ' ')).toEqual([]);
  });
});
