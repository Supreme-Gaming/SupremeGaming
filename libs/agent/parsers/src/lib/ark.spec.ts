import { AGENT_GAME_TYPES } from '@supremegaming/agent/core';

import { flattenArkPlayer, flattenArkTribe, parseArkGameData } from './ark';
import { parseGameData } from './parse-game-data';

jest.mock('@supremegaming/ark-files', () => {
  const getPlayers = jest.fn();
  const getTribes = jest.fn();
  const ArkFilesMock = jest.fn().mockImplementation(() => ({
    getPlayers,
    getTribes,
  }));
  Object.assign(ArkFilesMock, {
    ArkBinaryFormats: { ASA: 'asa', ASE: 'ase' },
    __getPlayers: getPlayers,
    __getTribes: getTribes,
  });
  return ArkFilesMock;
});

const mockedArkFiles = jest.requireMock('@supremegaming/ark-files') as jest.Mock & {
  __getPlayers: jest.Mock;
  __getTribes: jest.Mock;
  ArkBinaryFormats: { ASA: string; ASE: string };
};
const arkFilesMocks = mockedArkFiles;
const { ArkBinaryFormats } = mockedArkFiles;

describe('ark parser', () => {
  const tribe = {
    players: [{ playerName: 'cycle' }],
    name: 'Alpha',
    ownerId: 1,
    id: 9,
    tribeLogs: ['log'],
    tribeMemberNames: ['Ada'],
    fileCreated: '2026-01-01T00:00:00.000Z',
    fileUpdated: '2026-01-02T00:00:00.000Z',
  };
  const player = {
    tribe,
    playerName: 'Ada',
    level: 80,
    totalEngramPoints: 12,
    characterName: 'Ada',
    tribeId: 9,
    eosId: 'eos-1',
    steamId: 76561198000000000,
    playerId: 1001,
    fileCreated: '2026-01-01T00:00:00.000Z',
    fileUpdated: '2026-01-02T00:00:00.000Z',
  };

  beforeEach(() => {
    mockedArkFiles.mockClear();
    arkFilesMocks.__getPlayers.mockReset().mockReturnValue([player]);
    arkFilesMocks.__getTribes.mockReset().mockReturnValue([tribe]);
  });

  it('constructs ArkFiles with a fresh ASA read for ark-ascended', () => {
    parseArkGameData('/opt/asa', AGENT_GAME_TYPES.ARK_ASCENDED);

    expect(mockedArkFiles).toHaveBeenCalledWith('/opt/asa', 0, ArkBinaryFormats.ASA, true);
  });

  it('constructs ArkFiles with a fresh ASE read for ark-evolved', () => {
    const snapshot = parseArkGameData('/opt/ase', AGENT_GAME_TYPES.ARK_EVOLVED);

    expect(mockedArkFiles).toHaveBeenCalledWith('/opt/ase', 0, ArkBinaryFormats.ASE, true);
    expect(snapshot.game).toBe(AGENT_GAME_TYPES.ARK_EVOLVED);
  });

  it('rejects unsupported games', () => {
    expect(() => parseGameData('/opt/asa', 'minecraft')).toThrow("Unsupported game 'minecraft'");
  });

  it('strips circular tribe.players / player.tribe graphs', () => {
    const snapshot = parseGameData('/opt/asa', AGENT_GAME_TYPES.ARK_ASCENDED);

    expect(snapshot.game).toBe(AGENT_GAME_TYPES.ARK_ASCENDED);
    expect(snapshot.players).toHaveLength(1);
    expect(snapshot.tribes).toHaveLength(1);
    expect(snapshot.players[0]).not.toHaveProperty('tribe');
    expect(snapshot.tribes[0]).not.toHaveProperty('players');
    expect(snapshot.players[0]).toEqual({
      playerName: 'Ada',
      level: 80,
      totalEngramPoints: 12,
      characterName: 'Ada',
      tribeId: 9,
      eosId: 'eos-1',
      steamId: '76561198000000000',
      playerId: 1001,
      fileCreated: '2026-01-01T00:00:00.000Z',
      fileUpdated: '2026-01-02T00:00:00.000Z',
    });
    expect(snapshot.tribes[0]).toEqual({
      name: 'Alpha',
      ownerId: 1,
      tribeId: 9,
      tribeLogs: ['log'],
      tribeMemberNames: ['Ada'],
      fileCreated: '2026-01-01T00:00:00.000Z',
      fileUpdated: '2026-01-02T00:00:00.000Z',
    });
  });

  it('omits nested cycles from flatten helpers and keeps steamId as a string', () => {
    expect(flattenArkPlayer(player)).not.toHaveProperty('tribe');
    expect(flattenArkPlayer(player).steamId).toBe('76561198000000000');
    expect(flattenArkTribe(tribe)).not.toHaveProperty('players');
  });
});
