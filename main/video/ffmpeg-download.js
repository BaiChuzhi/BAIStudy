'use strict';

/**
 * ffmpeg-download.js — fetch the static build from the network and unpack it.
 *
 * Deliberately free of `electron`: everything here takes a directory and a
 * progress callback, so `test/unit/ffmpeg-download.test.js` can drive it from
 * plain Node (including the cancel path, against a local server).
 *
 * The zip is ~115 MB and comes from gyan.dev, the same source `tools/get-ffmpeg.js`
 * uses for the dev machine. Downloading from inside the app matters because the
 * packaged build has no repository and no npm scripts — without this, a user
 * without ffmpeg on PATH had no way to turn the video feature on.
 *
 * Install layout (under userData/ffmpeg):
 *   ffmpeg.exe · ffprobe.exe · LICENSE.txt
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const DEFAULT_URL =
  process.env.BAI_FFMPEG_URL || 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip';

const EXE = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
const PROBE = process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe';

function fail(code, message) {
  const err = new Error(message || code);
  err.code = code;
  return err;
}

/**
 * The `bin` folder inside an extracted build. The archive nests it under
 * `ffmpeg-<version>-essentials_build/`, and the version in that name changes,
 * so it is found by content rather than by guessing the path.
 */
function findBin(root, depth) {
  const level = depth || 0;
  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return null;
  }
  const files = new Set(entries.filter((e) => e.isFile()).map((e) => e.name.toLowerCase()));
  if (files.has(EXE.toLowerCase()) && files.has(PROBE.toLowerCase())) return root;
  if (level >= 4) return null;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const hit = findBin(path.join(root, entry.name), level + 1);
    if (hit) return hit;
  }
  return null;
}

function byteLabel(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GB';
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  return Math.round(n / 1024) + ' KB';
}

/** Stream the zip to disk, reporting bytes so the bar has something real to show. */
async function downloadZip(opts) {
  const signal = opts.signal;
  const res = await fetch(opts.url || DEFAULT_URL, { signal, redirect: 'follow' });
  if (!res.ok) throw fail('DOWNLOAD_FAILED', 'HTTP ' + res.status);
  const total = Number(res.headers.get('content-length')) || 0;
  const file = path.join(opts.dir, 'ffmpeg-build.zip');
  const out = fs.createWriteStream(file);
  let received = 0;

  const report = (stage, pct) => {
    if (opts.onProgress) opts.onProgress({ stage, received, total, pct });
  };

  try {
    for await (const chunk of res.body) {
      if (signal && signal.aborted) throw fail('CANCELLED');
      received += chunk.length;
      if (!out.write(chunk)) await new Promise((resolve) => out.once('drain', resolve));
      report('download', total ? Math.min(99.5, (received / total) * 100) : 0);
    }
  } catch (err) {
    out.destroy();
    fs.rm(file, { force: true }, () => {});
    throw err && err.name === 'AbortError' ? fail('CANCELLED') : err;
  }
  await new Promise((resolve) => out.end(resolve));
  report('download', 100);
  return { file, bytes: received };
}

/**
 * Unzip with the tools a Windows box already has, in order of reliability.
 *
 * `tar` (bsdtar, present since 1803) goes first: it reads zips, has no
 * dependency on the PowerShell module stack, and never "succeeds" with an
 * error in the middle. That last point is why the order changed — on a
 * PowerShell 7 host `Expand-Archive` throws
 * "Cannot find an overload for ExtractToDirectory and the argument count: 3"
 * and can still exit 0, leaving an empty folder and a confusing
 * "no ffmpeg binary in the archive" three lines later. The CI runner is such
 * a host, so Expand-Archive is the last resort rather than the first choice.
 */
function extract(zip, out) {
  const quote = (value) => String(value).replace(/'/g, "''");

  try {
    execFileSync('tar', ['-xf', zip, '-C', out], { stdio: 'ignore', timeout: 180000 });
    return;
  } catch {
    /* fall through to .NET */
  }

  // .NET's ZipFile with the two-argument overload, which exists on both
  // Windows PowerShell and PowerShell 7.
  try {
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        'Add-Type -AssemblyName System.IO.Compression.FileSystem; ' +
          `[System.IO.Compression.ZipFile]::ExtractToDirectory('${quote(zip)}', '${quote(out)}')`,
      ],
      { stdio: 'ignore', timeout: 180000, windowsHide: true },
    );
    return;
  } catch {
    /* fall through to the module */
  }

  try {
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `Expand-Archive -LiteralPath '${quote(zip)}' -DestinationPath '${quote(out)}' -Force`,
      ],
      { stdio: 'ignore', timeout: 180000, windowsHide: true },
    );
    return;
  } catch {
    throw fail('EXTRACT_FAILED', 'the archive could not be unpacked');
  }
}

/**
 * Download, unpack and install into `dir`. The temp work directory is always
 * removed — a cancelled download must not leave a 115 MB zip behind.
 *
 * @param {{dir:string, url?:string, onProgress?:Function, signal?:AbortSignal}} opts
 */
async function install(opts) {
  const dir = opts.dir;
  if (!dir) throw fail('BAD_TARGET', 'no install directory');
  fs.mkdirSync(dir, { recursive: true });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-ffmpeg-'));

  const report = (patch) => {
    if (opts.onProgress) opts.onProgress(patch);
  };

  try {
    const zip = await downloadZip(Object.assign({}, opts, { dir: work }));
    if (opts.signal && opts.signal.aborted) throw fail('CANCELLED');
    report({ stage: 'extract', pct: 100, received: zip.bytes, total: zip.bytes });

    extract(zip.file, work);
    const bin = findBin(work);
    if (!bin) throw fail('EXTRACT_FAILED', 'no ffmpeg binary in the archive');

    for (const name of [EXE, PROBE]) {
      const src = path.join(bin, name);
      if (!fs.existsSync(src)) throw fail('EXTRACT_FAILED', 'missing ' + name);
      fs.copyFileSync(src, path.join(dir, name));
    }
    for (const name of ['LICENSE', 'LICENSE.txt', 'README.txt']) {
      const src = path.join(bin, '..', name);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(dir, 'LICENSE.txt'));
        break;
      }
    }

    report({ stage: 'done', pct: 100 });
    return { ok: true, dir, bytes: zip.bytes };
  } finally {
    // Awaited, not fired and forgotten: when the promise settles the temp
    // folder must already be gone, otherwise a cancelled 115 MB download is
    // indistinguishable from a finished one on disk.
    await fs.promises.rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

module.exports = { install, downloadZip, findBin, byteLabel, DEFAULT_URL, fail };
