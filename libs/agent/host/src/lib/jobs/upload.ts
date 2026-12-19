import axios from 'axios';

import {
  GAME_DATA_UPLOAD_LIMIT_BYTES,
  type GameDataPlayer,
  type GameDataSnapshot,
  type GameDataTribe,
} from '@supremegaming/agent/core';

type GameDataRecord = GameDataPlayer | GameDataTribe;

function emptyBatch(snapshot: GameDataSnapshot): GameDataSnapshot {
  const batch: GameDataSnapshot = {
    game: snapshot.game,
    collectedAt: snapshot.collectedAt,
    players: [],
    tribes: [],
  };

  if (snapshot.clusterKey) {
    batch.clusterKey = snapshot.clusterKey;
  }

  return batch;
}

/** UTF-8 size of one JSON array element, including the separating comma when it is not first. */
function recordBytes(record: GameDataRecord, first: boolean): number {
  const encoded = Buffer.byteLength(JSON.stringify(record), 'utf8');

  return first ? encoded : encoded + 1;
}

function oversized(label: string, bytes: number, limitBytes: number): Error {
  return new Error(`Game data ${label} is ${bytes} bytes and exceeds the ${limitBytes} byte upload limit`);
}

/**
 * Split a snapshot into JSON bodies that stay under the API limit.
 * Records are packed in order, players first, then tribes.
 * A single record that cannot fit alone is rejected instead of being uploaded.
 */
export function planGameDataUploads(
  snapshot: GameDataSnapshot,
  limitBytes = GAME_DATA_UPLOAD_LIMIT_BYTES
): GameDataSnapshot[] {
  const envelopeBytes = Buffer.byteLength(JSON.stringify(emptyBatch(snapshot)), 'utf8');
  const batches: GameDataSnapshot[] = [];
  let players: GameDataPlayer[] = [];
  let tribes: GameDataTribe[] = [];
  let used = envelopeBytes;

  const commit = () => {
    batches.push({
      ...emptyBatch(snapshot),
      players,
      tribes,
    });
    players = [];
    tribes = [];
    used = envelopeBytes;
  };

  const add = <T extends GameDataRecord>(record: T, isFirst: () => boolean, push: (record: T) => void, label: string) => {
    const extra = recordBytes(record, isFirst());

    if (used + extra < limitBytes) {
      push(record);
      used += extra;
      return;
    }

    const aloneBytes = envelopeBytes + recordBytes(record, true);

    if (players.length === 0 && tribes.length === 0) {
      throw oversized(label, aloneBytes, limitBytes);
    }

    commit();

    if (aloneBytes >= limitBytes) {
      throw oversized(label, aloneBytes, limitBytes);
    }

    push(record);
    used += recordBytes(record, true);
  };

  for (const player of snapshot.players) {
    add(
      player,
      () => players.length === 0,
      (item) => players.push(item),
      `player ${player.playerId}`
    );
  }

  for (const tribe of snapshot.tribes) {
    add(
      tribe,
      () => tribes.length === 0,
      (item) => tribes.push(item),
      `tribe ${tribe.tribeId}`
    );
  }

  if (players.length > 0 || tribes.length > 0) {
    commit();
  }

  return batches;
}

export async function uploadAtlasClusterSnapshot(
  apiUrl: string,
  accessToken: string,
  clusterKey: string,
  snapshot: GameDataSnapshot,
  limitBytes = GAME_DATA_UPLOAD_LIMIT_BYTES
): Promise<void> {
  const batches = planGameDataUploads(snapshot, limitBytes);

  for (let index = 0; index < batches.length; index++) {
    const batch = batches[index];

    if (batches.length > 1) {
      console.log(`[agent] Uploading Atlas cluster batch ${index + 1}/${batches.length} for ${clusterKey}`);
    }

    await postGameDataBatch(accessToken, `${apiUrl}/clusters/${clusterKey}/game-data`, batch);
  }
}

export async function uploadGameDataSnapshot(
  apiUrl: string,
  accessToken: string,
  serverId: string,
  snapshot: GameDataSnapshot,
  limitBytes = GAME_DATA_UPLOAD_LIMIT_BYTES
): Promise<void> {
  const batches = planGameDataUploads(snapshot, limitBytes);

  for (let index = 0; index < batches.length; index++) {
    const batch = batches[index];

    if (batches.length > 1) {
      console.log(`[agent] Uploading game data batch ${index + 1}/${batches.length} for server ${serverId}`);
    }

    await postGameDataBatch(accessToken, `${apiUrl}/servers/${serverId}/game-data`, batch);
  }
}

async function postGameDataBatch(accessToken: string, url: string, batch: GameDataSnapshot): Promise<void> {
  try {
    await axios.post(url, batch, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(
        `Game data upload failed: ${err.response?.status ?? 'network'} ${JSON.stringify(err.response?.data ?? err.message)}`
      );
    }
    throw err;
  }
}
