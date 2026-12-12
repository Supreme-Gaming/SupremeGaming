import { existsSync, mkdirSync, renameSync, rmSync, statSync, writeFileSync } from 'fs';
import { createRequire } from 'module';
import { tmpdir } from 'os';
import { join } from 'path';
import { Worker } from 'worker_threads';

import { type GameDataSnapshot } from '@supremegaming/agent/core';

const ARK_WORKER_ASSET = 'ark.worker.js';

interface SeaModule {
  isSea: () => boolean;
  getAsset: (key: string) => ArrayBuffer;
}

/**
 * The Windows single-executable mount reports the embedded worker as `\\.\nul`.
 * Node then tries to read `\\.\nul\package.json` and the job fails. Copy the asset
 * to a real directory and start the thread from that file.
 */
export function materializeArkWorker(asset: Buffer, cacheDir: string, execPath = process.execPath): string {
  mkdirSync(cacheDir, { recursive: true });

  const dest = join(cacheDir, ARK_WORKER_ASSET);
  const exeMtime = statSync(execPath).mtimeMs;
  const current = existsSync(dest) ? statSync(dest) : null;

  if (current && current.mtimeMs >= exeMtime && current.size === asset.length) {
    return dest;
  }

  const partial = `${dest}.partial`;

  writeFileSync(partial, asset);
  rmSync(dest, { force: true });
  renameSync(partial, dest);

  return dest;
}

function readSeaArkWorker(): Buffer | null {
  try {
    const sea = createRequire(__filename)('node:sea') as SeaModule;

    if (!sea.isSea()) {
      return null;
    }

    return Buffer.from(sea.getAsset(ARK_WORKER_ASSET));
  } catch {
    return null;
  }
}

export function resolveArkWorkerFilename(): string {
  const asset = readSeaArkWorker();

  if (asset) {
    const dest = materializeArkWorker(asset, join(tmpdir(), 'supreme-host-agent'));

    console.log(`[agent] Ark worker file: ${dest}`);

    return dest;
  }

  const candidates = [
    join(__dirname, ARK_WORKER_ASSET),
    join(__dirname, 'jobs/collect-game-data/ark.worker.js'),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return candidates[candidates.length - 1];
}

export function runArkParse(
  serverDirectory: string,
  game: string
): { worker: Worker; result: Promise<GameDataSnapshot> } {
  const worker = new Worker(resolveArkWorkerFilename(), {
    workerData: { serverDirectory, game },
  });

  const result = new Promise<GameDataSnapshot>((resolve, reject) => {
    worker.once('message', (snapshot: GameDataSnapshot) => resolve(snapshot));
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`ark worker exited with code ${code}`));
      }
    });
  });

  return { worker, result };
}
