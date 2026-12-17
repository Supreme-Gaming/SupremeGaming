/**
 * Build a win-x64 single executable from the Nx esbuild bundle.
 *
 * Node 26.15.0 is current LTS and includes the SEA virtual filesystem mount
 * inside worker threads (the mount fix landed 2026-11-11). useSnapshot and
 * useCodeCache stay off so this Linux builder can inject the blob into the
 * official Windows node.exe. The rest of the workspace keeps its own Node.
 */
import { execFileSync } from 'child_process';
import { chmodSync, createWriteStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'fs';
import { writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';

const NODE_VERSION = '26.15.0';
const DIST_BASE = `https://nodejs.org/dist/v${NODE_VERSION}`;

const scriptDir = dirname(fileURLToPath(import.meta.url));
const workspaceRoot = join(scriptDir, '../../..');
const outputDir = join(workspaceRoot, 'dist/apps/supreme-host-agent-node');
const cacheDir = join(outputDir, '.sea-cache');
const mainJs = join(outputDir, 'main.js');
const workerJs = join(outputDir, 'ark.worker.js');
const outputExe = join(outputDir, 'supreme-host-agent.exe');

async function main() {
  if (!existsSync(mainJs) || !existsSync(workerJs)) {
    throw new Error(`Missing ${mainJs} or ${workerJs}. Build supreme-host-agent-node first.`);
  }

  mkdirSync(cacheDir, { recursive: true });

  const winNode = await ensureNodeBinary('win', 'x64');
  const builder = await ensureBuilder();
  const seaConfigPath = join(cacheDir, 'sea-config.json');

  await writeFile(
    seaConfigPath,
    JSON.stringify(
      {
        main: mainJs,
        output: outputExe,
        executable: winNode,
        useSnapshot: false,
        useCodeCache: false,
        useVfs: true,
        disableExperimentalSEAWarning: true,
        assets: {
          'ark.worker.js': workerJs,
        },
      },
      null,
      2
    )
  );

  if (existsSync(outputExe)) {
    rmSync(outputExe);
  }

  console.log(`[package-win] Injecting bundle with Node ${NODE_VERSION}`);
  execFileSync(builder, ['--build-sea', seaConfigPath], { stdio: 'inherit' });

  if (!existsSync(outputExe)) {
    throw new Error(`SEA build did not write ${outputExe}`);
  }

  const sizeMb = (statSync(outputExe).size / (1024 * 1024)).toFixed(1);
  console.log(`[package-win] Wrote ${outputExe} (${sizeMb} MB)`);
  console.log('[package-win] This machine cannot run the exe. Smoke-test it on Windows.');
}

async function ensureBuilder() {
  if (process.version === `v${NODE_VERSION}`) {
    return process.execPath;
  }

  const platform = distPlatform(process.platform);
  const arch = process.arch === 'arm64' ? 'arm64' : process.arch;

  if (arch !== 'x64' && arch !== 'arm64') {
    throw new Error(`Unsupported build arch ${process.arch}. Package on x64 or arm64.`);
  }

  const binary = await ensureNodeBinary(platform, arch);

  if (platform !== 'win') {
    chmodSync(binary, 0o755);
  }

  return binary;
}

async function ensureNodeBinary(platform, arch) {
  const folder = `node-v${NODE_VERSION}-${platform}-${arch}`;
  const archive = platform === 'win' ? `${folder}.zip` : `${folder}.tar.gz`;
  const relativeBinary = platform === 'win' ? `${folder}/node.exe` : `${folder}/bin/node`;
  const binaryPath = join(cacheDir, relativeBinary);

  if (existsSync(binaryPath)) {
    return binaryPath;
  }

  const archivePath = join(cacheDir, archive);

  await download(`${DIST_BASE}/${archive}`, archivePath);
  extract(archivePath);

  if (!existsSync(binaryPath)) {
    throw new Error(`Archive ${archive} did not contain ${relativeBinary}`);
  }

  return binaryPath;
}

function distPlatform(platform) {
  if (platform === 'win32') return 'win';
  if (platform === 'linux' || platform === 'darwin') return platform;

  throw new Error(`Unsupported build platform ${platform}.`);
}

async function download(url, dest) {
  if (existsSync(dest) && statSync(dest).size > 0) {
    return;
  }

  console.log(`[package-win] Downloading ${url}`);

  const response = await fetch(url);

  if (!response.ok || !response.body) {
    throw new Error(`Download failed (${response.status}) ${url}`);
  }

  const partial = `${dest}.partial`;

  await pipeline(Readable.fromWeb(response.body), createWriteStream(partial));
  rmSync(dest, { force: true });
  renameSync(partial, dest);
}

function extract(archivePath) {
  if (archivePath.endsWith('.zip')) {
    execFileSync('unzip', ['-q', '-o', archivePath, '-d', cacheDir], { stdio: 'inherit' });
    return;
  }

  execFileSync('tar', ['-xzf', archivePath, '-C', cacheDir], { stdio: 'inherit' });
}

main().catch((err) => {
  console.error(`[package-win] ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
