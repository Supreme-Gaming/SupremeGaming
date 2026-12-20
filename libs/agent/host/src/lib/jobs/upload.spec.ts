import axios from 'axios';

import type { GameDataPlayer, GameDataSnapshot, GameDataTribe } from '@supremegaming/agent/core';

import { planGameDataUploads, uploadAtlasClusterSnapshot, uploadGameDataSnapshot } from './upload';

const game = 'ark-ascended';
const collectedAt = '2026-08-23T07:00:00.000Z';

function player(id: number, name = `player-${id}`): GameDataPlayer {
  return {
    playerName: name,
    level: 1,
    totalEngramPoints: 0,
    characterName: name,
    tribeId: null,
    playerId: id,
    fileCreated: collectedAt,
    fileUpdated: collectedAt,
  };
}

function tribe(id: number, log = `log-${id}`): GameDataTribe {
  return {
    name: `tribe-${id}`,
    ownerId: id,
    tribeId: id,
    tribeLogs: [log],
    tribeMemberNames: [`member-${id}`],
    fileCreated: collectedAt,
    fileUpdated: collectedAt,
  };
}

function snapshot(players: GameDataPlayer[], tribes: GameDataTribe[]): GameDataSnapshot {
  return { game, collectedAt, players, tribes };
}

function bytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), 'utf8');
}

describe('planGameDataUploads', () => {
  it('sends a snapshot that already fits as one batch', () => {
    const players = [player(1), player(2, '日')];
    const tribes = [tribe(9)];
    const planned = planGameDataUploads(snapshot(players, tribes));

    expect(planned).toEqual([snapshot(players, tribes)]);
    expect(bytes(planned[0])).toBeLessThan(25 * 1024 * 1024);
  });

  it('produces no batches when there is nothing to upsert', () => {
    expect(planGameDataUploads(snapshot([], []))).toEqual([]);
  });

  it('packs records in order and starts a new batch just before the next one would reach the limit', () => {
    const players = [player(1, 'a'.repeat(40)), player(2, 'b'.repeat(40)), player(3, '日'.repeat(20))];
    const tribes = [tribe(7, 'c'.repeat(30)), tribe(8, 'd'.repeat(30))];
    const source = snapshot(players, tribes);
    const singleRecordSizes = [
      ...players.map((item) => bytes(snapshot([item], []))),
      ...tribes.map((item) => bytes(snapshot([], [item]))),
    ];
    const limit = Math.max(...singleRecordSizes) + 1;
    const planned = planGameDataUploads(source, limit);

    expect(planned.flatMap((item) => item.players)).toEqual(players);
    expect(planned.flatMap((item) => item.tribes)).toEqual(tribes);
    expect(planned.length).toBeGreaterThan(1);

    for (const item of planned) {
      expect(bytes(item)).toBeLessThan(limit);
    }

    for (let index = 0; index < planned.length - 1; index++) {
      const current = planned[index];
      const next = planned[index + 1];
      const overflow = snapshot([...current.players], [...current.tribes]);

      if (next.players.length > 0) {
        overflow.players.push(next.players[0]);
      } else {
        overflow.tribes.push(next.tribes[0]);
      }

      expect(bytes(overflow)).toBeGreaterThanOrEqual(limit);
    }
  });

  it('rejects a single record that cannot fit under the limit', () => {
    const huge = tribe(7, 'x'.repeat(500));
    const limit = bytes(snapshot([], [huge]));

    expect(() => planGameDataUploads(snapshot([player(1)], [huge]), limit)).toThrow(/tribe 7/);
  });
});

describe('uploadGameDataSnapshot', () => {
  let post: jest.SpyInstance;

  beforeEach(() => {
    post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('posts each batch in order', async () => {
    const players = [player(1, 'a'.repeat(80)), player(2, 'b'.repeat(80))];
    const source = snapshot(players, []);
    const limit = bytes(snapshot([players[0]], [])) + 1;

    await uploadGameDataSnapshot('https://api.example.com/api', 'token-1', 'server-1', source, limit);

    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(
      1,
      'https://api.example.com/api/servers/server-1/game-data',
      snapshot([players[0]], []),
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-1', 'Content-Type': 'application/json' },
      })
    );
    expect(post).toHaveBeenNthCalledWith(
      2,
      'https://api.example.com/api/servers/server-1/game-data',
      snapshot([players[1]], []),
      expect.anything()
    );
    expect(console.log).toHaveBeenCalledWith('[agent] Uploading game data batch 1/2 for server server-1');
  });

  it('does not post when the snapshot has no records', async () => {
    await uploadGameDataSnapshot('https://api.example.com/api', 'token-1', 'server-1', snapshot([], []));

    expect(post).not.toHaveBeenCalled();
  });

  it('posts Atlas cluster batches to the cluster ingest path', async () => {
    const source = { ...snapshot([player(1)], [tribe(9)]), game: 'atlas', clusterKey: 'pve' };

    await uploadAtlasClusterSnapshot('https://api.example.com/api', 'token-1', 'pve', source);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      'https://api.example.com/api/clusters/pve/game-data',
      source,
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-1', 'Content-Type': 'application/json' },
      })
    );
  });

  it('stops after a failed batch', async () => {
    const players = [player(1, 'a'.repeat(80)), player(2, 'b'.repeat(80))];
    const limit = bytes(snapshot([players[0]], [])) + 1;
    const error = { isAxiosError: true, response: { status: 500, data: { message: 'nope' } }, message: 'failed' };

    jest.spyOn(axios, 'isAxiosError').mockReturnValue(true);
    post.mockRejectedValueOnce(error);

    await expect(
      uploadGameDataSnapshot('https://api.example.com/api', 'token-1', 'server-1', snapshot(players, []), limit)
    ).rejects.toThrow('Game data upload failed: 500 {"message":"nope"}');
    expect(post).toHaveBeenCalledTimes(1);
  });
});
