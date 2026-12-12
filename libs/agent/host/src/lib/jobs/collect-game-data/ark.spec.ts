import { mkdtemp, readFile, stat, utimes, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { materializeArkWorker } from './ark';

describe('ark worker file', () => {
  it('writes the embedded worker to a real directory and reuses it for the same executable', async () => {
    const root = await mkdtemp(join(tmpdir(), 'sg-ark-worker-'));
    const execPath = join(root, 'supreme-host-agent.exe');
    const cacheDir = join(root, 'cache');
    const asset = Buffer.from('worker-bytes');

    await writeFile(execPath, 'exe');

    const first = materializeArkWorker(asset, cacheDir, execPath);
    const second = materializeArkWorker(asset, cacheDir, execPath);

    expect(first).toBe(join(cacheDir, 'ark.worker.js'));
    expect(second).toBe(first);
    expect(await readFile(first)).toEqual(asset);

    const written = await stat(first);
    const exe = await stat(execPath);

    expect(written.mtimeMs).toBeGreaterThanOrEqual(exe.mtimeMs);
  });

  it('rewrites the worker when the executable is newer', async () => {
    const root = await mkdtemp(join(tmpdir(), 'sg-ark-worker-'));
    const execPath = join(root, 'supreme-host-agent.exe');
    const cacheDir = join(root, 'cache');

    await writeFile(execPath, 'exe');
    materializeArkWorker(Buffer.from('old'), cacheDir, execPath);

    const newer = new Date(Date.now() + 5000);

    await writeFile(execPath, 'exe-replaced');
    await utimes(execPath, newer, newer);

    const dest = materializeArkWorker(Buffer.from('new-worker'), cacheDir, execPath);

    expect(await readFile(dest, 'utf8')).toBe('new-worker');
  });
});
