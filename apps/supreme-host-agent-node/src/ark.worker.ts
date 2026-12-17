import { parentPort, workerData } from 'worker_threads';

import { parseGameData } from '@supremegaming/agent/parsers';

const { serverDirectory, game } = (workerData as { serverDirectory?: string; game?: string }) ?? {};

if (!serverDirectory) {
  throw new Error('ark worker requires workerData.serverDirectory');
}

if (!game) {
  throw new Error('ark worker requires workerData.game');
}

parentPort?.postMessage(parseGameData(serverDirectory, game));
