#!/usr/bin/env node
'use strict';

/**
 * get-ffmpeg.js — put a static ffmpeg/ffprobe pair into `tools/ffmpeg/`.
 *
 * Why a script instead of a dependency: the app shells out to a single
 * well-known binary, and shipping a 100 MB blob through git (or npm) is worse
 * than fetching it once on the machine that renders. The directory is
 * gitignored; `main/video/ffmpeg.js` looks here first, then at the packaged
 * `resources/ffmpeg`, then at `PATH`.
 *
 *   node tools/get-ffmpeg.js            # download if missing
 *   node tools/get-ffmpeg.js --force    # re-download
 *
 * The build is the "essentials" variant from gyan.dev: libx264 + aac, which is
 * all the renderer needs. Extraction uses PowerShell's Expand-Archive because
 * it is present on every Windows box; `tar -xf` would also work on 1803+.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const URL =
  process.env.BAI_FFMPEG_URL || 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip';
const DEST = path.join(__dirname, 'ffmpeg');
const force = process.argv.includes('--force');

function has(file) {
  try {
    return fs.statSync(file).size > 0;
  } catch {
    return false;
  }
}

function done() {
  console.log('ffmpeg: already present in ' + DEST + ' (use --force to refresh)');
}

async function download(target) {
  const res = await fetch(URL, { redirect: 'follow' });
  if (!res.ok) throw new Error('download failed: HTTP ' + res.status);
  const total = Number(res.headers.get('content-length')) || 0;
  const out = fs.createWriteStream(target);
  let got = 0;
  let lastPct = -10;
  for await (const chunk of res.body) {
    got += chunk.length;
    out.write(chunk);
    if (total) {
      const pct = Math.floor((got / total) * 100);
      if (pct >= lastPct + 10) {
        lastPct = pct;
        console.log(
          '  ' +
            pct +
            '% (' +
            Math.round(got / 1048576) +
            ' / ' +
            Math.round(total / 1048576) +
            ' MB)',
        );
      }
    }
  }
  await new Promise((resolve, reject) => out.end((err) => (err ? reject(err) : resolve())));
}

function extract(zip, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const quote = (value) => String(value).replace(/'/g, "''");

  // `tar` first: bsdtar reads zips and does not go through the PowerShell
  // module stack. On a PowerShell 7 host `Expand-Archive` throws
  // "Cannot find an overload ... argument count: 3" and can still exit 0,
  // leaving an empty folder — exactly what the CI runner did.
  try {
    execFileSync('tar', ['-xf', zip, '-C', outDir], { stdio: 'ignore' });
    return;
  } catch {
    /* fall through to .NET */
  }

  try {
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        'Add-Type -AssemblyName System.IO.Compression.FileSystem; ' +
          `[System.IO.Compression.ZipFile]::ExtractToDirectory('${quote(zip)}', '${quote(outDir)}')`,
      ],
      { stdio: 'inherit' },
    );
    return;
  } catch {
    /* fall through to the module */
  }

  execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      `Expand-Archive -LiteralPath '${quote(zip)}' -DestinationPath '${quote(outDir)}' -Force`,
    ],
    { stdio: 'inherit' },
  );
}

async function main() {
  const ffmpeg = path.join(DEST, 'ffmpeg.exe');
  const ffprobe = path.join(DEST, 'ffprobe.exe');
  if (!force && has(ffmpeg) && has(ffprobe)) return done();

  fs.mkdirSync(DEST, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-ffmpeg-'));
  const zip = path.join(tmpDir, 'ffmpeg.zip');
  console.log('ffmpeg: downloading ' + URL);
  await download(zip);
  if (process.env.BAI_FFMPEG_SHA256) {
    const hash = require('node:crypto').createHash('sha256');
    for await (const chunk of fs.createReadStream(zip)) hash.update(chunk);
    if (hash.digest('hex') !== process.env.BAI_FFMPEG_SHA256) {
      throw new Error('archive SHA-256 mismatch');
    }
  }
  console.log('ffmpeg: extracting');
  extract(zip, tmpDir);

  const root = fs
    .readdirSync(tmpDir)
    .map((name) => path.join(tmpDir, name))
    .find((p) => fs.statSync(p).isDirectory() && /ffmpeg/i.test(path.basename(p)));
  if (!root) throw new Error('no ffmpeg-* directory inside the archive');

  for (const exe of ['ffmpeg.exe', 'ffprobe.exe']) {
    const src = path.join(root, 'bin', exe);
    if (!has(src)) throw new Error('archive is missing bin/' + exe);
    fs.copyFileSync(src, path.join(DEST, exe));
  }
  // The licence text travels with the build: it is GPL, and the app ships the
  // binary next to it in packaged builds.
  const license = path.join(root, 'LICENSE');
  if (fs.existsSync(license)) fs.copyFileSync(license, path.join(DEST, 'LICENSE.txt'));

  fs.rmSync(tmpDir, { recursive: true, force: true });
  const version = execFileSync(ffmpeg, ['-version'], { encoding: 'utf8' }).split('\n')[0];
  console.log('ffmpeg: ready — ' + version);
}

main().catch((err) => {
  console.error('ffmpeg: failed — ' + (err && err.message));
  process.exitCode = 1;
});
