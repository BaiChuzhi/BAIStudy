'use strict';

/**
 * ffmpeg.js — find the renderer binary, and the fonts a Chinese frame needs.
 *
 * Resolution order, first hit wins:
 *   1. BAI_FFMPEG               (explicit override, also used by the tests)
 *   2. resources/ffmpeg         (electron-builder extraResources)
 *   3. userData/ffmpeg          (downloaded from inside the app, see
 *                                ffmpeg-download.js — the packaged build has
 *                                no repository, so this is the only writable
 *                                place a user can install into)
 *   4. tools/ffmpeg             (the checkout, filled by `npm run fetch:ffmpeg`)
 *   5. PATH                     (a system install)
 *
 * Nothing here downloads anything: a missing binary is reported to the
 * renderer as a normal state (`{ ok: false, code: 'NO_FFMPEG' }`) with the one
 * command that fixes it. A video feature must never silently install 100 MB.
 */

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { app } = require('electron');

const EXE = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
const PROBE = process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe';

let cache = null;

function exists(file) {
  try {
    return fs.statSync(file).size > 0;
  } catch {
    return false;
  }
}

function candidates() {
  const list = [];
  const env = process.env.BAI_FFMPEG;
  if (env) list.push({ path: env, source: 'env' });
  if (process.resourcesPath) {
    list.push({ path: path.join(process.resourcesPath, 'ffmpeg', EXE), source: 'packaged' });
  }
  try {
    list.push({ path: path.join(app.getPath('userData'), 'ffmpeg', EXE), source: 'downloaded' });
  } catch {
    /* no app path in a bare Node context */
  }
  list.push({ path: path.join(__dirname, '..', '..', 'tools', 'ffmpeg', EXE), source: 'tools' });
  list.push({ path: path.join(process.cwd(), 'tools', 'ffmpeg', EXE), source: 'tools' });
  list.push({ path: EXE, source: 'path' });
  return list;
}

function run(file, args, timeout) {
  return new Promise((resolve) => {
    execFile(
      file,
      args,
      { timeout: timeout || 8000, windowsHide: true, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) =>
        resolve({ err, stdout: String(stdout || ''), stderr: String(stderr || '') }),
    );
  });
}

/**
 * @returns {Promise<{ok:boolean, path:string, source:string, version:string,
 *   ffprobe:string, error?:string, code?:string}>}
 */
async function resolve(force) {
  // Only a hit is cached: a miss must be re-checked every time, because the
  // user (or the in-app installer) may add the binary while the app is open.
  if (cache && cache.ok && !force) return cache;
  for (const cand of candidates()) {
    if (cand.source !== 'path' && !exists(cand.path)) continue;
    const res = await run(cand.path, ['-version']);
    if (res.err) continue;
    const version = (res.stdout.split('\n')[0] || '').trim();
    if (!version.toLowerCase().includes('ffmpeg')) continue;
    // ffmpeg 7 dropped -filter_complex_script in favour of the generic
    // "-/<option> file" form. Both syntaxes are supported here because the
    // machine may have an older system install on PATH.
    const parsed = /ffmpeg version n?(\d+)/i.exec(version);
    const major = parsed ? Number(parsed[1]) : 99;
    const dir = path.dirname(cand.path);
    const probe = cand.source === 'path' ? PROBE : path.join(dir, PROBE);
    cache = {
      ok: true,
      path: cand.path,
      source: cand.source,
      version,
      major,
      ffprobe: exists(probe) || cand.source === 'path' ? probe : '',
    };
    return cache;
  }
  return {
    ok: false,
    code: 'NO_FFMPEG',
    path: '',
    source: '',
    version: '',
    major: 0,
    ffprobe: '',
    error: 'ffmpeg was not found (npm run fetch:ffmpeg)',
  };
}

/* --------------------------------- fonts -------------------------------- */

/**
 * A frame is mostly Chinese text with an English word on top, so two families
 * are needed: one that covers CJK and one that covers IPA (the phonetics).
 * Every candidate is a stock Windows face; the list is ordered by how good it
 * looks at 64 px.
 */
const CJK_FONTS = [
  'C:/Windows/Fonts/msyh.ttc',
  'C:/Windows/Fonts/msyhbd.ttc',
  'C:/Windows/Fonts/simhei.ttf',
  'C:/Windows/Fonts/simsun.ttc',
  'C:/Windows/Fonts/Deng.ttf',
  '/System/Library/Fonts/PingFang.ttc',
  '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
  '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc',
];

const LATIN_FONTS = [
  'C:/Windows/Fonts/segoeui.ttf',
  'C:/Windows/Fonts/seguisb.ttf',
  'C:/Windows/Fonts/arial.ttf',
  'C:/Windows/Fonts/calibri.ttf',
  '/System/Library/Fonts/Helvetica.ttc',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
];

function firstFont(list) {
  for (const file of list) if (exists(file)) return file;
  return '';
}

function fonts() {
  return { cjk: firstFont(CJK_FONTS), latin: firstFont(LATIN_FONTS) };
}

/**
 * Put the two faces inside the job directory under ASCII names.
 *
 * This is not cosmetic: ffmpeg's filter parser treats `:` as an argument
 * separator, so an absolute Windows path (`C:/Windows/...`) needs escaping in
 * every single filter string. Hardlinking into the job dir — whose path we
 * then make the process cwd — keeps every path in the filter graph relative
 * and colon-free. Hardlinks fall back to copies on a different volume.
 */
function linkFonts(dir) {
  const found = fonts();
  const out = { cjk: '', latin: '' };
  for (const key of ['cjk', 'latin']) {
    const src = found[key];
    if (!src) continue;
    const ext = path.extname(src).toLowerCase();
    const name = 'font-' + key + ext;
    const dst = path.join(dir, name);
    try {
      if (!exists(dst)) fs.linkSync(src, dst);
    } catch {
      try {
        fs.copyFileSync(src, dst);
      } catch {
        continue;
      }
    }
    out[key] = name;
  }
  return out;
}

module.exports = { resolve, fonts, linkFonts, candidates, _cache: () => cache };
