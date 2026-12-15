'use strict';

/**
 * BAIStudy — Electron main process
 * ------------------------------------------------------------
 * Responsibilities:
 *  1. Frameless Win11-style window + custom window controls IPC
 *  2. JSON persistence in userData (atomic writes)
 *  3. Focus lock: kiosk fullscreen, shortcut swallowing,
 *     optional blocked-app watchdog, authoritative timer in main
 *     (so the renderer cannot cheat the countdown), optional pause of
 *     any other media playback through the Windows media sessions API
 */

const { app, BrowserWindow, Menu, ipcMain, globalShortcut, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { execFile } = require('child_process');
// MySQL mirror (main/db). Optional by design: nothing in the renderer's read
// path touches it, so an unreachable server only changes a status line.
const db = require('./main/db');
const dbGames = require('./main/db/games');
// Video lessons: ffmpeg renders in the main process, the renderer only ever
// names content (never a path). Optional: a missing binary is a status.
const video = require('./main/video');
const videoProtocol = require('./main/video/protocol');

// Privileged schemes must be declared before the app is ready.
videoProtocol.registerScheme();

const isDev = process.argv.includes('--dev');
let win = null;

/* ------------------------------------------------------------------ */
/* Media sessions (pause whatever else is playing while locked)         */
/* ------------------------------------------------------------------ */

/**
 * Windows exposes currently-playing media through
 * GlobalSystemMediaTransportControlsSessionManager (WinRT). PowerShell 5.1
 * can drive it once System.Runtime.WindowsRuntime is loaded; every call is
 * wrapped defensively — if the machine does not allow it we simply report
 * UNAVAILABLE and the lock keeps working.
 */
const MEDIA_SCRIPT = `
$ErrorActionPreference = 'Stop'
try { Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null } catch { }

function Await($op, $type) {
  $m = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  } | Select-Object -First 1
  if (-not $m) { throw 'no AsTask' }
  $task = $m.MakeGenericMethod($type).Invoke($null, @($op))
  [void]$task.Wait(5000)
  return $task.Result
}

try {
  [void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
  $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $s = $mgr.GetCurrentSession()
  if ($null -eq $s) { 'NOSESSION'; exit 0 }
  $status = $s.GetPlaybackInfo().PlaybackStatus.ToString()
  if ($status -eq 'Playing') {
    [void](Await ($s.TryPauseAsync()) ([bool]))
    'PAUSED'
  } else {
    'IDLE'
  }
} catch {
  'UNAVAILABLE'
}
`;

const media = {
  broken: false,
  scriptPath: '',

  ensureScript() {
    if (this.scriptPath && fs.existsSync(this.scriptPath)) return this.scriptPath;
    this.scriptPath = path.join(app.getPath('temp'), 'luma-pause-media.ps1');
    fs.writeFileSync(this.scriptPath, MEDIA_SCRIPT.replace(/^\n/, ''), 'utf8');
    return this.scriptPath;
  },

  /** @returns {Promise<'PAUSED'|'IDLE'|'NOSESSION'|'UNAVAILABLE'>} */
  pauseOther() {
    if (this.broken) return Promise.resolve('UNAVAILABLE');
    return new Promise((resolve) => {
      let file;
      try {
        file = this.ensureScript();
      } catch (err) {
        this.broken = true;
        return resolve('UNAVAILABLE');
      }
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-WindowStyle',
          'Hidden',
          '-File',
          file,
        ],
        { windowsHide: true, timeout: 9000 },
        (err, stdout) => {
          if (err) {
            this.broken = true;
            console.log('[media] pause failed:', err.message);
            return resolve('UNAVAILABLE');
          }
          const line =
            String(stdout || '')
              .trim()
              .split(/\r?\n/)
              .filter(Boolean)
              .pop() || '';
          const status = ['PAUSED', 'IDLE', 'NOSESSION', 'UNAVAILABLE'].includes(line)
            ? line
            : 'UNAVAILABLE';
          if (status === 'UNAVAILABLE') this.broken = true;
          console.log('[media]', status);
          resolve(status);
        },
      );
    });
  },
};

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

/**
 * The save is one JSON file in userData. Everything around it exists so a
 * broken file can never cost the user their work:
 *
 *   luma-data.json           the live save (written atomically: tmp + rename)
 *   luma-data.1.json         the state from before the last commit
 *   luma-data.2.json         one generation older
 *   luma-data.3.json         two generations older
 *   luma-data.corrupt-<sha>.json
 *                           the bytes of a file that could not be parsed
 *                           (content addressed, so nothing is overwritten)
 *
 * `store:load` never answers "no data" for a broken file. It answers
 * status 'corrupt' (or 'ok' + recoveredFrom when a backup could be put
 * back), so the renderer can tell the user instead of quietly starting
 * over from the factory seed — that silent reset is what used to wipe a
 * damaged save.
 *
 * Paths are resolved lazily on every call: the e2e tests move userData
 * after this file has been loaded.
 */

const { isFutureVersion } = require('./renderer/js/domain/store-schema');
const storeDecoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const FUTURE_SCHEMA = { code: 'FUTURE_SCHEMA', error: 'save from a newer version; update the app' };
const ARCHIVE_FAILED = {
  code: 'ARCHIVE_FAILED',
  error: 'the original save could not be safely archived; it was not replaced or restored',
};
const DATA_FILE = 'luma-data.json';
const BACKUP_COUNT = 4;
const MAX_STORE_BYTES = 64 * 1024 * 1024; // hard cap for a single save
const SNAP_FILE = 'luma-data.snap.tmp';

const dataFile = () => path.join(app.getPath('userData'), DATA_FILE);
const backupFile = (n) => path.join(app.getPath('userData'), `luma-data.${n}.json`);
const corruptFile = (hash) => path.join(app.getPath('userData'), `luma-data.corrupt-${hash}.json`);
const snapFile = () => path.join(app.getPath('userData'), SNAP_FILE);

/**
 * One-time carry-over from the pre-rename profile.
 *
 * The rename to BAIStudy changes `app.getName()`, which changes `userData` from
 * `%APPDATA%\Luma Study` to `%APPDATA%\BAIStudy`. Without this the user would
 * open the app and find an empty save. Only the JSON save + its rotated
 * backups are copied — never the Chromium profile (caches, GPU state), which
 * is worthless and can be large.
 *
 * Runs before the window exists; every failure is non-fatal because a missing
 * save is recoverable (the app seeds a fresh one) while a crash on startup is
 * not.
 *
 * @returns {string[]} names copied (empty when there was nothing to do)
 */
function migrateLegacyProfile() {
  const LEGACY = 'Luma Study';
  try {
    const from = path.join(app.getPath('appData'), LEGACY);
    const to = app.getPath('userData');
    // Only the real profile is migrated. e2e scripts point `userData` at a
    // temp directory; carrying the user's save into those would leak real
    // data (and their language/theme) into every test run.
    const real = path.join(app.getPath('appData'), app.getName());
    if (path.resolve(to) !== path.resolve(real)) return [];
    if (path.resolve(from) === path.resolve(to)) return [];
    if (!fs.existsSync(from) || fs.existsSync(path.join(to, DATA_FILE))) return [];
    fs.mkdirSync(to, { recursive: true });
    const copied = [];
    for (const name of fs.readdirSync(from)) {
      if (!/^luma-data(\.[1-9]|\.corrupt-[0-9a-f]{8})?\.json$/i.test(name)) continue;
      fs.copyFileSync(path.join(from, name), path.join(to, name));
      copied.push(name);
    }
    if (copied.length) console.log('[store] carried over legacy save:', copied.join(', '));
    return copied;
  } catch (err) {
    console.warn('[store] legacy save not carried over:', err && err.message);
    return [];
  }
}

/**
 * Read + parse one file.
 * @returns {{ok:boolean,data:object|null,raw:Buffer|null,error:string,code:string}}
 */
function readJsonFile(file) {
  let raw = null; // null 是没拿到字节；零字节文件则有一个可归档的空 Buffer。
  try {
    const st = fs.statSync(file);
    if (st.size > MAX_STORE_BYTES) {
      return {
        ok: false,
        data: null,
        raw,
        error: `file too large: ${st.size} bytes (limit ${MAX_STORE_BYTES})`,
        code: 'TOO_LARGE',
      };
    }
    raw = fs.readFileSync(file);
  } catch (err) {
    return {
      ok: false,
      data: null,
      raw,
      error: String(err && err.message),
      code: String((err && err.code) || ''),
    };
  }
  try {
    const text = storeDecoder.decode(raw);
    if (!text.trim()) return { ok: false, data: null, raw, error: 'empty file', code: 'EPARSE' };
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, data: null, raw, error: 'root is not a JSON object', code: 'ESHAPE' };
    }
    if (isFutureVersion(parsed.version)) {
      return { ok: false, data: null, raw: null, ...FUTURE_SCHEMA };
    }
    return { ok: true, data: parsed, raw, error: '', code: '' };
  } catch (err) {
    return {
      ok: false,
      data: null,
      raw,
      error: 'invalid JSON: ' + String(err && err.message),
      code: 'EPARSE',
    };
  }
}

/**
 * Write a file through a temp file + rename.
 *
 * The rename makes the swap atomic — a reader never sees half a file. The
 * fsync makes the *content* durable: without it the rename can succeed
 * while the bytes are still in the page cache, and a power cut leaves a
 * file that exists but is empty. That is exactly the failure this whole
 * layer exists to prevent, so the write path must not create it.
 */
function writeAtomic(file, text) {
  const tmp = file + '.tmp';
  let fd = null;
  try {
    fd = fs.openSync(tmp, 'w');
    fs.writeFileSync(fd, text, 'utf8');
    fs.fsyncSync(fd); // the bytes are on the disk
    fs.closeSync(fd);
    fd = null;
    fs.renameSync(tmp, file); // the atomic commit point
    // 恢复也走这里；即使放回完全相同的字节，它也不是旧的安全保存。
    if (file === dataFile()) mirrorCommit = null;
    return { ok: true, error: '' };
  } catch (err) {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch (_) {
        /* already gone */
      }
    }
    try {
      fs.unlinkSync(tmp);
    } catch (_) {
      /* nothing to clean up */
    }
    return { ok: false, error: String(err && err.message) };
  }
}

/**
 * Keep the bytes of a file we could not parse.
 *
 * The archive is content addressed (sha1 of the raw bytes), so the same
 * broken file never piles up copies and a second, different corruption
 * never overwrites the first one. The archive is evidence, not a backup:
 * the user can open it and salvage what the text editor still shows.
 */
function contentHash(raw) {
  return crypto.createHash('sha1').update(raw).digest('hex').slice(0, 8);
}

/**
 * Keep a copy of something the user may still want.
 *
 * The name carries the content hash, so the same bytes are never archived
 * twice and a second incident never overwrites the evidence of the first.
 * Returns the path, or an empty string when the copy could not be made —
 * the callers must treat that as "the evidence is not safe" and refuse to
 * destroy it.
 */
/**
 * Does this file hold exactly these bytes?
 *
 * The archive name carries the content hash, so a file with that name
 * should hold these bytes — but a half written file, a stale one or a
 * directory with that name holds something else. Only a byte-for-byte
 * match counts as "already archived".
 */
function archiveHolds(file, raw) {
  try {
    const st = fs.lstatSync(file);
    return st.isFile() && st.size === raw.length && fs.readFileSync(file).equals(raw);
  } catch (_) {
    return false;
  }
}

function archiveFile(raw, prefix) {
  if (!raw) return '';
  try {
    const hash = contentHash(raw);
    const target = path.join(app.getPath('userData'), prefix + '-' + hash + '.json');
    const existed = fs.existsSync(target);
    // An existing archive is accepted only when it provably holds these
    // bytes. A partial file, a stale one or a directory with the same name
    // is not evidence — it is rewritten instead of being trusted.
    if (existed && archiveHolds(target, raw)) return target;
    // atomic: a reader never sees half an archive, and a process killed
    // mid-write cannot leave a truncated "evidence" file behind
    const written = writeAtomic(target, raw);
    if (!written.ok) {
      console.log('[store] could not archive the file:', written.error);
      return '';
    }
    // A partial or stale archive means a previous attempt to preserve this
    // evidence went wrong. The bytes are repaired above, but this write is
    // still refused: the user must see that the archive needed fixing before
    // the primary is replaced. The caller treats '' as a refusal.
    if (existed) return '';
    return target;
  } catch (err) {
    console.log('[store] could not archive the file:', err && err.message);
    return '';
  }
}

/** The evidence of a damaged save. */
function archiveCorrupt(raw) {
  return archiveFile(raw, 'luma-data.corrupt');
}

/** The state of a save that is about to be replaced by a restore. */
function archiveSnapshot(raw) {
  return archiveFile(raw, 'luma-data.pre-restore');
}

/**
 * Put the previous good state into the snapshot file.
 *
 * This is the only moment the previous good state exists outside the
 * primary: after the rename below the old content is gone for good.
 * The bytes are already in hand — the file is not read twice.
 */
function snapshotKnownGood(raw) {
  if (!raw) return false;
  try {
    fs.writeFileSync(snapFile(), raw, 'utf8');
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Rotate the backup ring — only after a new good state was committed.
 *
 *   .1  the mirror: the state that was just committed (a user who breaks
 *       the live file must not lose their LAST action)
 *   .2  the state from before that commit
 *   .3  one generation older
 *   .4  two generations older
 *
 * Every step is a rename, so a backup is never half written.
 */
/**
 * Rotate the backup ring — only after a new good state was committed.
 *
 *   .1  the mirror: the state that was just committed (a user who breaks
 *       the live file must not lose their LAST action)
 *   .2  the state from before that commit
 *   .3  one generation older
 *   .4  two generations older
 *
 * Every slot is handled on its own: one slot that cannot be written (a
 * directory took its place, the disk is full) must not stop the others,
 * and a failed mirror has to reach the caller — it is the slot the
 * recovery path reads first.
 */
function rotateBackups() {
  const problems = [];

  // a slot taken by a directory is skipped, never removed: a user may
  // have put something there and it is not ours to delete
  const clear = (file, what) => {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch (err) {
      problems.push(`${what} could not be dropped: ${String(err && err.message)}`);
    }
  };
  const move = (from, to, what) => {
    try {
      if (fs.existsSync(from)) fs.renameSync(from, to);
    } catch (err) {
      problems.push(`${what} could not be moved: ${String(err && err.message)}`);
    }
  };

  clear(backupFile(BACKUP_COUNT), 'the oldest backup');
  for (let n = BACKUP_COUNT - 1; n >= 2; n -= 1) {
    move(backupFile(n), backupFile(n + 1), 'backup slot ' + n);
  }

  // the state from before this commit takes the second slot
  move(snapFile(), backupFile(2), 'the previous state');

  // the mirror of the live file takes the first slot
  let mirrorOk = false;
  try {
    if (fs.existsSync(dataFile())) {
      const mirror = backupFile(1) + '.tmp';
      fs.copyFileSync(dataFile(), mirror);
      fs.renameSync(mirror, backupFile(1));
      mirrorOk = true;
    }
  } catch (err) {
    problems.push('the backup mirror could not be written: ' + String(err && err.message));
  }

  // mirrorOk means THIS commit produced a fresh mirror. A left-over .1 from
  // an older generation must not be reported as the newest state.
  if (problems.length) {
    console.error('[store] backup rotation incomplete:', problems.join('; '));
  }
  return { ok: problems.length === 0 && mirrorOk, mirrorOk, problems };
}

/**
 * The primary is protected while it is known to be damaged: a save must
 * never replace the bytes the user may still be able to salvage by hand.
 * The protection is keyed by the content hash of those bytes, so it does
 * not depend on a byte-for-byte string compare. It lifts as soon as the
 * primary on disk is healthy again (a restore, or the user replacing the
 * file).
 */
let damagedPrimary = '';
// 健康主档也可能在手动恢复前归档失败。普通保存不能绕过失败的归档；
// 仅对同一份原件生效，显式重试恢复成功或换了原件才解除。
let failedSnapshot = null;
function snapshotStillBlocked(file, current) {
  if (!failedSnapshot || failedSnapshot.file !== file) return false;
  if (current.ok && contentHash(current.raw) === failedSnapshot.hash) return true;
  failedSnapshot = null;
  return false;
}

/**
 * Can this build load the save in `res`?
 *
 * Parsing is not enough. `{"version":1,"decks":"oops"}` is valid JSON and
 * still cannot be loaded: restoring it over an older healthy backup would
 * trade the user's progress for a save the renderer refuses. Damage and
 * incompatibility are kept apart on purpose — a save from a newer build is
 * left exactly where it is (that user needs a newer app, not a different
 * file), while damage means "try the next backup".
 *
 * The version field itself is deliberately not judged: the renderer's
 * migration chain reads a missing or unreadable version as v1, so refusing it
 * here would throw away saves this app can still open.
 *
 * @param {{ok:boolean,data:object|null,code?:string,error?:string}} res
 * @returns {{usable:boolean, code:string, reason:string}}
 */
function judgeSave(res) {
  if (res && res.code === 'FUTURE_SCHEMA') {
    return { usable: false, code: 'FUTURE_SCHEMA', reason: FUTURE_SCHEMA.error };
  }
  if (!res || !res.ok || !res.data) {
    return {
      usable: false,
      code: (res && res.code) || 'EUNREADABLE',
      reason: (res && res.error) || 'the file could not be read as a save',
    };
  }
  if (!mirrorShapeOk(res.data)) {
    return { usable: false, code: 'ESHAPE', reason: 'the save has the wrong shape' };
  }
  return { usable: true, code: '', reason: '' };
}

/**
 * The live file is damaged: keep its bytes, then try the backups from the
 * newest to the oldest and put the first usable one back in place.
 */
function recoverStore(broken) {
  const corruptPath = archiveCorrupt(broken.raw);
  if (!corruptPath) {
    return {
      status: 'corrupt',
      data: null,
      ...ARCHIVE_FAILED,
      path: dataFile(),
      recoveredFrom: '',
      corruptPath: '',
    };
  }
  for (let n = 1; n <= BACKUP_COUNT; n += 1) {
    const backup = backupFile(n);
    const candidate = readJsonFile(backup);
    // A backup this build cannot load is skipped, not restored: the next
    // generation may still be healthy, and that is the user's progress.
    if (!judgeSave(candidate).usable) continue;
    const restored = writeAtomic(dataFile(), candidate.raw);
    if (!restored.ok) break;
    return {
      status: 'ok',
      data: candidate.data,
      error: broken.error,
      path: dataFile(),
      recoveredFrom: backup,
      corruptPath,
    };
  }
  return {
    status: 'corrupt',
    data: null,
    error: broken.error,
    path: dataFile(),
    recoveredFrom: '',
    corruptPath,
  };
}

/**
 * The primary file is gone. If the backup ring still holds a save this build
 * can load, put the newest one back instead of reporting a first run.
 *
 * "The file disappeared" and "this user is new" are different events, and
 * treating them the same is how a deleted save turns into an empty one: the
 * renderer seeds a fresh save and the next write rotates the real progress
 * out of the ring. Nothing is archived or overwritten here — the primary does
 * not exist, so every backup is the only copy of its generation and stays
 * untouched.
 *
 * @returns {object|null} a readStore-shaped result, or null when there is no
 *   usable save material at all (a genuine first run)
 */
function recoverMissingPrimary() {
  for (let n = 1; n <= BACKUP_COUNT; n += 1) {
    const backup = backupFile(n);
    const candidate = readJsonFile(backup);
    if (!judgeSave(candidate).usable) continue;
    const written = writeAtomic(dataFile(), candidate.raw);
    if (!written.ok) break;
    return {
      status: 'ok',
      data: candidate.data,
      error: '',
      path: dataFile(),
      recoveredFrom: backup,
      corruptPath: '',
    };
  }
  return null;
}

/**
 * @returns {{status:'ok'|'missing'|'corrupt'|'future'|'error', data:object|null, error:string,
 *            code?:string, path:string, recoveredFrom:string, corruptPath:string}}
 */
function readStore() {
  const file = dataFile();
  const res = readJsonFile(file);
  if (snapshotStillBlocked(file, res)) {
    return {
      status: 'error',
      data: null,
      ...ARCHIVE_FAILED,
      path: file,
      recoveredFrom: '',
      corruptPath: '',
    };
  }
  if (res.code === 'FUTURE_SCHEMA') {
    return {
      status: 'future',
      data: null,
      ...FUTURE_SCHEMA,
      path: file,
      recoveredFrom: '',
      corruptPath: '',
    };
  }
  if (res.ok) {
    damagedPrimary = '';
    return {
      status: 'ok',
      data: res.data,
      error: '',
      path: file,
      recoveredFrom: '',
      corruptPath: '',
    };
  }
  if (res.code === 'ENOENT') {
    // Not automatically a first run: the ring may still hold this user's
    // progress, and a fresh seed would rotate it out on the next write.
    const restored = recoverMissingPrimary();
    if (restored) return restored;
    damagedPrimary = '';
    return {
      status: 'missing',
      data: null,
      error: '',
      path: file,
      recoveredFrom: '',
      corruptPath: '',
    };
  }
  damagedPrimary = res.raw ? contentHash(res.raw) : damagedPrimary;
  return recoverStore(res);
}

/** Keys that would poison the prototype chain if they were merged. */
function hasReservedKey(value, depth) {
  if (!value || typeof value !== 'object' || depth > 20) return false;
  for (const key of Object.keys(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return true;
    if (hasReservedKey(value[key], depth + 1)) return true;
  }
  return false;
}

/**
 * Write the store.
 *
 *   ① validate the payload (shape, version, reserved keys, size)
 *   ② snapshot the current primary — the only moment the previous good
 *      state exists outside the primary
 *   ③ write the payload to a temp file
 *   ④ rename it over the primary — the atomic commit point
 *   ⑤ only now rotate the backup ring
 *
 * A failed write leaves the primary exactly as it was and throws the
 * snapshot away: the primary is still the newest good state.
 */
function writeStore(data, options) {
  // 失败或重置都不能沿用上一次保存的镜像许可。
  mirrorCommit = null;
  const file = dataFile();
  const force = Boolean(options && options.force);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      ok: false,
      path: file,
      error: 'invalid payload: expected a JSON object',
      code: 'INVALID_PAYLOAD',
    };
  }
  if (!Number.isInteger(data.version) || data.version < 1) {
    return {
      ok: false,
      path: file,
      error: 'invalid payload: version must be an integer >= 1',
      code: 'INVALID_VERSION',
    };
  }
  if (isFutureVersion(data.version)) return { ok: false, path: file, ...FUTURE_SCHEMA };
  if (!mirrorShapeOk(data)) {
    return { ok: false, path: file, code: 'INVALID_PAYLOAD', error: 'invalid save shape' };
  }
  if (hasReservedKey(data, 0)) {
    return {
      ok: false,
      path: file,
      error: 'invalid payload: reserved key in the document',
      code: 'INVALID_PAYLOAD',
    };
  }
  let text = '';
  try {
    text = JSON.stringify(data, null, 2);
  } catch (err) {
    return {
      ok: false,
      path: file,
      error: 'payload is not serialisable: ' + String(err && err.message),
      code: 'INVALID_PAYLOAD',
    };
  }
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > MAX_STORE_BYTES) {
    return {
      ok: false,
      path: file,
      code: 'TOO_LARGE',
      error: `payload too large: ${bytes} bytes (limit ${MAX_STORE_BYTES})`,
    };
  }
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  } catch (err) {
    return { ok: false, path: file, error: String(err && err.message), code: 'WRITE_FAILED' };
  }

  // ② the primary on disk: protect it when it is damaged, snapshot it when
  //    it is healthy. One read and one parse serve both — a save must not
  //    double the I/O of the whole save file.
  const primary = readJsonFile(file);
  if (snapshotStillBlocked(file, primary)) return { ok: false, path: file, ...ARCHIVE_FAILED };
  if (primary.code === 'FUTURE_SCHEMA') return { ok: false, path: file, ...FUTURE_SCHEMA };
  if (!primary.ok && primary.code !== 'ENOENT') {
    if (primary.raw === null) return { ok: false, path: file, ...ARCHIVE_FAILED };
    // the damage is identified by its content hash, not by a string compare
    const hash = contentHash(primary.raw);
    // the bytes on disk may still be salvageable by hand, so they are never
    // replaced by a save without an explicit "start over" (store:reset)
    if (damagedPrimary && hash === damagedPrimary && !force) {
      return {
        ok: false,
        path: file,
        code: 'WRITE_BLOCKED',
        error: 'the save file is damaged and protected: restore a backup before writing again',
      };
    }
    // the first time this damage is seen: keep the bytes as evidence. If the
    // archive fails the evidence would be destroyed by the write below, so
    // the write is refused instead — a save that cannot be stored is better
    // than a save that silently eats the only copy of the damaged file.
    damagedPrimary = hash;
    const archived = archiveCorrupt(primary.raw);
    if (!archived) return { ok: false, path: file, ...ARCHIVE_FAILED };
    // 留下证据不等于同意用拉取结果或占位种子覆盖主档。
    if (!force) return { ok: false, path: file, code: 'WRITE_BLOCKED', error: primary.error };
  } else {
    if (!force && primary.ok && !mirrorShapeOk(primary.data)) {
      return { ok: false, path: file, code: 'WRITE_BLOCKED', error: 'the save shape is damaged' };
    }
    damagedPrimary = ''; // the primary is healthy again
    // ③ snapshot the previous good state — its bytes are already in hand
    if (primary && primary.ok) snapshotKnownGood(primary.raw);
  }

  // ④ write  ⑤ commit (the atomic write fsyncs the content before the
  //    rename, so a power cut cannot leave an empty save behind)
  const written = writeAtomic(file, text);
  if (!written.ok) {
    try {
      fs.unlinkSync(snapFile());
    } catch (_) {
      /* the primary is still good */
    }
    return { ok: false, path: file, error: written.error, code: 'WRITE_FAILED' };
  }

  // ⑤ the ring may only move forward once the new state is committed.
  //    The save itself already succeeded (the primary is on disk), so ok
  //    stays true — but a failed mirror must reach the caller instead of
  //    pointing it at a stale .1 from an older generation.
  const rotation = rotateBackups();
  const backupUsable = rotation.mirrorOk && fs.existsSync(backupFile(1));
  if (!rotation.ok) {
    console.error(
      '[store] save committed but the backup ring is not current:',
      rotation.problems.join('; '),
    );
  }
  // 只有普通保存成功、备份环完整时才产生新许可。重置不是推送动作。
  if (!force && rotation.ok && backupUsable && Array.isArray(data.decks)) {
    mirrorCommit = { file, digest: mirrorDigest(text), revision: ++mirrorRevision };
  }
  return {
    ok: true,
    path: file,
    bytes,
    error: '',
    code: '',
    backup: backupUsable ? backupFile(1) : '',
    backupWarning: rotation.ok ? '' : rotation.problems.join('; '),
  };
}

/**
 * The files a user could restore from: the live save, the backup ring and
 * the damage archives. Read only — nothing is touched here.
 */
function listRecoverable() {
  const dir = app.getPath('userData');
  const out = [];
  const push = (file, kind, index) => {
    try {
      const st = fs.statSync(file);
      if (!st.isFile()) return;
      const judged = judgeSave(readJsonFile(file));
      out.push({
        path: file,
        kind,
        index,
        size: st.size,
        mtime: st.mtimeMs,
        valid: judged.usable,
        // Why it is not usable, so the page can say "incompatible" for a save
        // from a newer build and "damaged" for one that merely fails to parse.
        code: judged.code,
        reason: judged.reason,
      });
    } catch (_) {
      /* gone between the scan and the stat */
    }
  };
  push(dataFile(), 'primary', 0);
  for (let n = 1; n <= BACKUP_COUNT; n += 1) push(backupFile(n), 'backup', n);
  try {
    fs.readdirSync(dir)
      .filter((name) => /^luma-data\.(corrupt|pre-restore)-[0-9a-f]{8}\.json$/.test(name))
      .forEach((name) => push(path.join(dir, name), 'corrupt', 0));
  } catch (_) {
    /* no userData listing available */
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}

/**
 * `store:restore` writes a file back to the primary. Without a path check
 * it would be an arbitrary file write, so only the known candidates inside
 * userData are accepted. The comparison is on resolved path components,
 * never on a string prefix.
 */
function isRestorablePath(p) {
  const dir = path.resolve(app.getPath('userData'));
  const target = path.resolve(String(p || ''));
  if (path.dirname(target) !== dir) return false;
  const base = path.basename(target);
  return (
    /^luma-data\.[1-9]\.json$/.test(base) ||
    /^luma-data\.corrupt-[0-9a-f]{8}\.json$/.test(base) ||
    /^luma-data\.pre-restore-[0-9a-f]{8}\.json$/.test(base)
  );
}

function restoreFrom(p) {
  const file = dataFile();
  if (!isRestorablePath(p)) return { ok: false, error: 'not restorable', code: 'INVALID_PATH' };
  const candidate = readJsonFile(String(p));
  if (candidate.code === 'FUTURE_SCHEMA') return { ok: false, ...FUTURE_SCHEMA };
  if (!candidate.ok) return { ok: false, error: candidate.error, code: 'INVALID_PAYLOAD' };
  // The current primary is evidence too, whether it is healthy or damaged:
  // "restore an older backup" is a destructive action, and it has to leave
  // a way back. If the archive fails, the restore is refused — the current
  // state must not disappear without a copy of it.
  const current = readJsonFile(file);
  if (current.code === 'FUTURE_SCHEMA') return { ok: false, ...FUTURE_SCHEMA };
  if (current.code !== 'ENOENT') {
    const archived = current.ok ? archiveSnapshot(current.raw) : archiveCorrupt(current.raw);
    if (!archived) {
      if (current.ok) failedSnapshot = { file, hash: contentHash(current.raw) };
      else if (current.raw) damagedPrimary = contentHash(current.raw);
      return { ok: false, status: current.ok ? 'error' : 'corrupt', ...ARCHIVE_FAILED };
    }
  }
  const written = writeAtomic(file, candidate.raw);
  if (!written.ok) return { ok: false, error: written.error, code: 'WRITE_FAILED' };
  failedSnapshot = null;
  damagedPrimary = ''; // the primary is healthy again
  return { ok: true, path: file, restoredFrom: String(p) };
}

/* ------------------------------------------------------------------ */
/* Window                                                              */
/* ------------------------------------------------------------------ */

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    show: false,
    frame: false,
    backgroundColor: '#F7F7F5',
    title: 'BAIStudy',
    icon: path.join(__dirname, 'assets', 'img', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
    },
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());

  win.on('maximize', () => win.webContents.send('win:state', true));
  win.on('unmaximize', () => win.webContents.send('win:state', false));

  // Guard the window while a focus lock is running
  win.on('close', (event) => {
    if (focus.active) {
      event.preventDefault();
      win.webContents.send('focus:blocked-close');
      focus.refocus();
    }
  });
  win.on('minimize', () => {
    if (focus.active) {
      setTimeout(() => {
        if (win && !win.isDestroyed()) win.restore();
      }, 60);
    }
  });
  win.on('blur', () => {
    if (focus.active) {
      setTimeout(() => focus.refocus(), 120);
    }
  });
  win.on('closed', () => {
    win = null;
  });

  if (isDev) win.webContents.openDevTools({ mode: 'detach' });
}

/* ------------------------------------------------------------------ */
/* Focus lock                                                          */
/* ------------------------------------------------------------------ */

const BLOCKED_SHORTCUTS = [
  'Alt+Tab',
  'Alt+F4',
  'Alt+Esc',
  'Alt+Space',
  'Super',
  'Super+D',
  'Super+Tab',
  'Super+E',
  'Super+R',
  'Super+S',
  'Control+Esc',
  'Control+W',
  'Control+R',
  'Control+Shift+I',
  'F11',
  'F12',
];

const focus = {
  active: false,
  endsAt: 0,
  totalMs: 0,
  ticker: null,
  watchdog: null,
  blockedApps: [],
  shortcuts: [],
  pauseMedia: true,
  mediaTimer: null,

  start(minutes, blockedApps, options) {
    if (this.active) return { ok: false, error: 'ALREADY_ACTIVE' };
    const ms = Math.max(1, Math.min(240, Number(minutes) || 30)) * 60 * 1000;
    this.active = true;
    this.totalMs = ms;
    this.endsAt = Date.now() + ms;
    this.blockedApps = Array.isArray(blockedApps) ? blockedApps.filter(Boolean) : [];
    this.pauseMedia = !options || options.pauseMedia !== false;

    if (win && !win.isDestroyed()) {
      win.setKiosk(true);
      win.setAlwaysOnTop(true, 'screen-saver');
      win.setFullScreenable(true);
      win.show();
      win.focus();
      win.moveTop();
    }

    // Swallow system-level shortcuts where the OS lets us (best effort)
    this.shortcuts = [];
    for (const acc of BLOCKED_SHORTCUTS) {
      try {
        if (globalShortcut.register(acc, () => {})) this.shortcuts.push(acc);
      } catch (_) {
        /* not registrable on this machine */
      }
    }

    // Keep the app in front: re-front on every tick
    this.ticker = setInterval(() => this.tick(), 500);

    // Optional watchdog for distracting executables the user opted into
    if (this.blockedApps.length) {
      this.watchdog = setInterval(() => this.killBlocked(), 4000);
      this.killBlocked();
    }

    // Pause other audio once, then keep checking so a resumed player is quiet again
    if (this.pauseMedia) {
      this.quiet();
      this.mediaTimer = setInterval(() => this.quiet(), 20000);
    }

    return { ok: true, endsAt: this.endsAt, totalMs: this.totalMs };
  },

  async quiet() {
    if (!this.active || !this.pauseMedia) return;
    const status = await media.pauseOther();
    if (win && !win.isDestroyed()) win.webContents.send('focus:media', { status });
  },

  tick() {
    const remaining = Math.max(0, this.endsAt - Date.now());
    if (win && !win.isDestroyed())
      win.webContents.send('focus:tick', { remaining, total: this.totalMs });
    if (remaining <= 0) this.finish();
  },

  finish() {
    const total = this.totalMs;
    this.cleanup();
    this.active = false;
    if (win && !win.isDestroyed()) {
      win.setKiosk(false);
      win.setAlwaysOnTop(false);
      win.setFullScreen(false);
      win.webContents.send('focus:complete', { total });
    }
  },

  abort() {
    this.cleanup();
    this.active = false;
    if (win && !win.isDestroyed()) {
      win.setKiosk(false);
      win.setAlwaysOnTop(false);
      win.setFullScreen(false);
      win.webContents.send('focus:aborted');
    }
  },

  cleanup() {
    clearInterval(this.ticker);
    clearInterval(this.watchdog);
    clearInterval(this.mediaTimer);
    this.ticker = null;
    this.watchdog = null;
    this.mediaTimer = null;
    for (const acc of this.shortcuts) {
      try {
        globalShortcut.unregister(acc);
      } catch (_) {}
    }
    this.shortcuts = [];
  },

  refocus() {
    if (!this.active || !win || win.isDestroyed()) return;
    if (!win.isFocused()) {
      win.show();
      win.focus();
      win.moveTop();
    }
  },

  killBlocked() {
    for (const name of this.blockedApps) {
      const safe = String(name).replace(/[^a-zA-Z0-9_.-]/g, '');
      if (!safe) continue;
      execFile('taskkill', ['/IM', safe, '/F'], { windowsHide: true }, () => {});
    }
  },
};

/* ------------------------------------------------------------------ */
/* Who is calling                                                     */
/* ------------------------------------------------------------------ */

/**
 * The preload bridge says what a caller MAY do. It cannot say WHO is calling:
 * the bridge is injected into every frame of the window, so an iframe, a page
 * the window was navigated to, or a second window would all reach the same
 * `ipcRenderer.invoke` with the same privileges as the app itself.
 *
 * Every sensitive channel therefore checks the caller as well:
 *   - the frame must be a top-level document (an iframe is never the app),
 *   - its URL must be this app's own entry file (a navigated page is not it),
 *   - its webContents must belong to one of this app's windows.
 *
 * A refusal throws instead of returning an object. That matters: `Store.load`
 * treats an object without a `status` field as a save from an older main
 * process and would load the refusal as if it were the user's data.
 */
const APP_ENTRY = pathToFileURL(path.join(__dirname, 'renderer', 'index.html')).href;

/** Is this URL this app's own page? Compared on the path, ignoring # and ?. */
function isAppEntry(url) {
  try {
    const got = new URL(String(url || ''));
    if (got.protocol !== 'file:') return false;
    const want = new URL(APP_ENTRY);
    // Windows paths differ in case and percent-encoding between the two.
    return (
      decodeURIComponent(got.pathname).toLowerCase() ===
      decodeURIComponent(want.pathname).toLowerCase()
    );
  } catch (_) {
    return false;
  }
}

/** @returns {boolean} true only for the app's own top-level page. */
function trustedSender(event) {
  const sender = event && event.sender;
  const frame = event && event.senderFrame;
  if (!sender || !frame) return false;
  if (frame.parent) return false; // an embedded frame is not the app
  if (!isAppEntry(frame.url)) return false; // nor is a navigated page
  return BrowserWindow.getAllWindows().some((w) => w && w.webContents === sender);
}

/** A short description of a refused caller, for the log line only. */
function describeSender(event) {
  const frame = event && event.senderFrame;
  const url = frame && frame.url ? String(frame.url) : '(no frame)';
  return `${frame && frame.parent ? 'subframe' : 'frame'} ${url}`;
}

/** @returns {Error|null} the refusal, or null when the caller is the app. */
function refusalFor(event, channel) {
  if (trustedSender(event)) return null;
  console.warn(`[ipc] refused ${channel} from ${describeSender(event)}`);
  const err = new Error('This call did not come from the app window.');
  err.code = 'UNTRUSTED_SENDER';
  return err;
}

/** ipcMain.handle with the caller check in front of it. */
function secureHandle(channel, fn) {
  ipcMain.handle(channel, (event, ...args) => {
    const refusal = refusalFor(event, channel);
    if (refusal) throw refusal;
    return fn(event, ...args);
  });
}

/** ipcMain.on with the caller check; a refusal answers the sync call. */
function secureOn(channel, fn) {
  ipcMain.on(channel, (event, ...args) => {
    const refusal = refusalFor(event, channel);
    if (refusal) {
      event.returnValue = { ok: false, code: refusal.code, error: refusal.message };
      return;
    }
    event.returnValue = fn(event, ...args);
  });
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

/**
 * The store contract the renderer sees:
 *   store:load -> { status: 'ok' | 'missing' | 'corrupt' | 'future' | 'error', data, error,
 *                   code?, path, recoveredFrom, corruptPath }
 *   store:save -> { ok, path, bytes, error }
 * A save that fails always comes back as { ok: false, error } — the
 * renderer checks it and tells the user, instead of dropping it.
 */
secureHandle('store:load', () => {
  // 重读或迁移可能失败；上一轮读取的镜像许可不能跨过这条边界。
  mirrorCommit = null;
  return readStore();
});
secureHandle('store:save', (_e, data) => writeStore(data));
/**
 * The blocking twin of store:save, used only when the window is closing and
 * the renderer cannot wait for a promise. Same writer, same refusals.
 */
secureOn('store:flush', (e, data) => writeStore(data));
secureHandle('store:path', () => dataFile());
/** The candidates a user could restore from (read only). */
secureHandle('store:backups', () => listRecoverable());
/** Put one of those candidates back — path checked against userData. */
secureHandle('store:restore', (_e, p) => restoreFrom(p));
/**
 * The explicit "start over": the user has seen the damage and chose to
 * write a fresh save over it. The bytes were archived already, so nothing
 * is lost — but this is the only path that may replace a damaged primary.
 */
secureHandle('store:reset', (_e, data) => writeStore(data, { force: true }));
secureHandle('app:info', () => ({ version: app.getVersion(), platform: process.platform }));

secureOn('win:minimize', () => {
  if (win && !win.isDestroyed()) win.minimize();
});
secureOn('win:maximize', () => {
  if (!win || win.isDestroyed()) return;
  win.isMaximized() ? win.unmaximize() : win.maximize();
});
secureOn('win:close', () => {
  if (win && !win.isDestroyed()) win.close();
});
secureHandle('win:is-maximized', () => Boolean(win && !win.isDestroyed() && win.isMaximized()));

/**
 * The window icon follows the app theme.
 *
 * The window is frameless, so the picture the user sees in the title bar is
 * drawn by the renderer — but the taskbar and Alt-Tab still take the icon from
 * the window, and a pale tile sitting in a dark taskbar reads as a glitch. The
 * renderer sends the resolved theme here after every `Prefs.apply()`; both
 * files ship with the app, so this is a path swap, not an encode.
 */
secureOn('win:icon', (_e, dark) => {
  if (!win || win.isDestroyed()) return;
  try {
    win.setIcon(path.join(__dirname, 'assets', 'img', dark ? 'icon-night.ico' : 'icon.ico'));
  } catch (err) {
    // an icon is decoration: never let it take the window down
    console.warn('win:icon', err.message);
  }
});

secureHandle('focus:start', (_e, payload) =>
  focus.start(
    payload && payload.minutes,
    payload && payload.blockedApps,
    payload && payload.options,
  ),
);
secureHandle('focus:give-up', () => {
  focus.abort();
  return { ok: true };
});
secureHandle('focus:state', () => ({
  active: focus.active,
  endsAt: focus.endsAt,
  total: focus.totalMs,
}));
secureHandle('media:probe', () => media.pauseOther());

/**
 * Save a renderer-generated PNG (certificates) next to the user's pictures.
 * The payload is a data URL; we validate the prefix so this handler can never
 * be used to write arbitrary bytes.
 */
secureHandle('file:save-png', async (_e, payload) => {
  const dataUrl = payload && payload.dataUrl;
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) {
    return { ok: false, error: 'bad payload' };
  }
  const safe = String((payload && payload.name) || 'luma-image')
    .replace(/[\\/:*?"<>|]/g, '-')
    .slice(0, 80);
  const res = await dialog.showSaveDialog(win, {
    title: 'Save image',
    defaultPath: path.join(app.getPath('pictures'), safe + '.png'),
    filters: [{ name: 'PNG image', extensions: ['png'] }],
  });
  if (res.canceled || !res.filePath) return { ok: false, canceled: true };
  try {
    fs.writeFileSync(res.filePath, Buffer.from(dataUrl.split(',')[1], 'base64'));
    return { ok: true, path: res.filePath };
  } catch (err) {
    return { ok: false, error: String(err && err.message) };
  }
});

/**
 * Save a text file (course exports, markdown notes). Content is written as
 * UTF-8; the payload is validated so this handler cannot be used to write
 * arbitrary binary data.
 */
secureHandle('file:save-text', async (_e, payload) => {
  const name = String((payload && payload.name) || 'luma-export');
  const content = String((payload && payload.content) || '');
  if (!content.length) return { ok: false, error: 'empty content' };
  const safe = name.replace(/[\\/:*?"<>|]/g, '-').slice(0, 80);
  const res = await dialog.showSaveDialog(win, {
    title: 'Save file',
    defaultPath: path.join(app.getPath('pictures'), safe),
    filters: [
      {
        name: payload && payload.mime ? String(payload.mime) : 'Text',
        extensions: ['txt', 'md', 'csv', 'json'],
      },
    ],
  });
  if (res.canceled || !res.filePath) return { ok: false, canceled: true };
  try {
    fs.writeFileSync(res.filePath, content, 'utf8');
    return { ok: true, path: res.filePath };
  } catch (err) {
    return { ok: false, error: String(err && err.message) };
  }
});

secureHandle('shell:open-external', (_e, url) => {
  if (/^https?:\/\//i.test(String(url))) shell.openExternal(url);
});

/**
 * Show one of the save files in the file manager.
 *
 * `showItemInFolder` only reveals the file — it never opens it, and it
 * never runs it. That matters here: a damaged save is the user's raw data,
 * and letting the system "open" it by association is a risk we do not need
 * to take. The path is checked against the known save files first, so this
 * handler cannot be used to poke at the rest of the disk.
 */
function isShowablePath(p) {
  const dir = path.resolve(app.getPath('userData'));
  const target = path.resolve(String(p || ''));
  if (path.dirname(target) !== dir) return false;
  const base = path.basename(target);
  return /^luma-data\.\d+\.json$/.test(base) || /^luma-data\.corrupt-[0-9a-f]{8}\.json$/.test(base);
}

secureHandle('shell:show-item', (_e, p) => {
  if (!isShowablePath(p)) return { ok: false, error: 'not showable', code: 'INVALID_PATH' };
  shell.showItemInFolder(String(p));
  return { ok: true, path: String(p) };
});

/* ------------------------------------------------------------------ */
/* MySQL mirror                                                        */
/* ------------------------------------------------------------------ */

/**
 * One wrapper for every database channel: the renderer only ever sees
 * `{ ok: false, code, error }`, never a driver message or a stack. The code
 * is the contract — 'AUTH_FAILED', 'UNREACHABLE', 'NO_DATABASE',
 * 'SCHEMA_FAILED', 'NOT_CONFIGURED', 'NO_CRYPTO' — and the renderer turns it
 * into a sentence in the user's language.
 */
function dbChannel(channel, fn) {
  secureHandle(channel, async (_e, ...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      const code = (err && err.code) || 'SYNC_FAILED';
      const message = (err && err.message) || 'Database error.';
      console.warn('[db]', channel, code, message);
      return { ok: false, code, error: message };
    }
  });
}

// 许可只属于本进程实际提交过的一代，不能由 renderer 的状态、数据或 meta 授权。
let mirrorCommit = null;
let mirrorRevision = 0;
let pushingMirror = false;
const mirrorDigest = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const mirrorBlocked = () => ({
  ok: false,
  code: 'WRITE_BLOCKED',
  error: 'MySQL push is paused until the local save is safe.',
});

// 与 Store.validateDocument 一致：旧档允许缺省字段，但不能用种子覆盖结构损坏的原档。
function mirrorShapeOk(data) {
  return (
    !isFutureVersion(data.version) &&
    ['decks', 'sessions'].every((k) => data[k] == null || Array.isArray(data[k])) &&
    ['daily', 'notes', 'moods'].every(
      (k) => data[k] == null || (typeof data[k] === 'object' && !Array.isArray(data[k])),
    )
  );
}

function committedMirror() {
  const file = dataFile();
  if (mirrorCommit && mirrorCommit.file === file) {
    // 只读主档，不调用会恢复备份的 readStore。校验和取数据用同一次读取。
    const primary = readJsonFile(file);
    if (
      primary.ok &&
      !snapshotStillBlocked(file, primary) &&
      mirrorDigest(primary.raw) === mirrorCommit.digest
    ) {
      return primary.data;
    }
  }
  mirrorCommit = null;
  return null;
}

dbChannel('db:status', async () => {
  const status = await db.status();
  return { ...status, pushRevision: committedMirror() ? mirrorCommit.revision : null };
});
dbChannel('db:test', (patch) => db.test(patch));
dbChannel('db:save', (patch) => db.save(patch));
dbChannel('db:repair', () => db.repair());
dbChannel('db:pull', () => db.pull());
dbChannel('db:forget', () => db.forget());
dbChannel('db:courses', () => db.courses());
dbChannel('db:sync', async (_data, meta) => {
  const saved = committedMirror();
  if (!saved || (meta?.revision !== undefined && meta.revision !== mirrorCommit.revision)) {
    return mirrorBlocked();
  }
  // 不排队：过时的请求不能在恢复后补推，也不能晚于新一代提交。
  if (pushingMirror) return { ok: false, code: 'BUSY', error: 'A MySQL push is in progress.' };
  pushingMirror = true;
  try {
    return await db.push(saved, { appVersion: app.getVersion(), deviceName: meta?.deviceName });
  } finally {
    pushingMirror = false;
  }
});

/* The lobby's game ledger — same channel contract, its own module. */
dbChannel('games:catalog', () => dbGames.catalog());
dbChannel('games:record', (entry) => (committedMirror() ? dbGames.record(entry) : mirrorBlocked()));
dbChannel('games:ranking', (slug, limit) => dbGames.ranking(slug, limit));
dbChannel('games:recent', (limit) => dbGames.recent(limit));

/* ------------------------------------------------------------------ */
/* Video lessons (ffmpeg)                                              */
/* ------------------------------------------------------------------ */

/**
 * Same contract as the database channels: the renderer gets `{ ok: false,
 * code }` and never a stack. The codes are the interesting part —
 * NO_FFMPEG, BUSY, TOO_LONG, BAD_SCENE, CANCELLED, MISSING — and the UI turns
 * each into a sentence with a next step (fetch ffmpeg, wait, trim…).
 */
function videoChannel(channel, fn) {
  secureHandle(channel, async (_e, ...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      const code = (err && err.code) || 'VIDEO_FAILED';
      const message = (err && err.message) || 'Video error.';
      if (code !== 'CANCELLED') console.warn('[video]', channel, code, message);
      return { ok: false, code, error: message };
    }
  });
}

videoChannel('video:status', () => video.status());
videoChannel('video:list', () => video.list());
videoChannel('video:render', (payload) => video.start(payload, win));
videoChannel('video:cancel', () => ({ ok: video.cancel() }));
videoChannel('video:remove', (id) => video.remove(id));
videoChannel('video:reveal', (id) => video.reveal(id));
videoChannel('video:download', (id) => video.download(id, win));
videoChannel('video:ffmpeg-download', () => video.ffmpegDownload(win));
videoChannel('video:ffmpeg-cancel', () => video.ffmpegCancel());
videoChannel('video:ffmpeg-reveal', () => video.ffmpegReveal());

/* ------------------------------------------------------------------ */
/* Lifecycle                                                           */
/* ------------------------------------------------------------------ */

// One instance only: double clicking the launcher again just raises the window.
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    win.moveTop();
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') app.setAppUserModelId('com.baistudy.app');
    migrateLegacyProfile();
    Menu.setApplicationMenu(null);
    videoProtocol.registerHandler();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  focus.cleanup();
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => focus.cleanup());

/**
 * Close the pool before the process goes away. Capped at 1.5s: a wedged TCP
 * connection must never leave the user with a window they cannot close.
 */
let dbClosing = false;
let dbClosed = false;
app.on('before-quit', (e) => {
  if (dbClosed || dbClosing) return;
  dbClosing = true;
  if (typeof e.preventDefault !== 'function') return;
  e.preventDefault();
  Promise.race([
    db.close().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]).finally(() => {
    dbClosed = true;
    dbClosing = false;
    app.quit();
  });
});

/**
 * The file layer, exported so test/e2e-storage.js can drive it directly
 * (the IPC handlers above call exactly these functions).
 */
module.exports = {
  storage: {
    readStore,
    writeStore,
    listRecoverable,
    restoreFrom,
    isRestorablePath,
    dataFile,
    backupFile,
    corruptFile,
    snapFile,
    MAX_STORE_BYTES,
    BACKUP_COUNT,
  },
  /** The caller check, so the contract can assert the refusal itself. */
  ipc: { trustedSender, isAppEntry, APP_ENTRY },
  /** The MySQL façade, so test/e2e-db.js can drive it without a window. */
  db,
  /** The video façade, so the video e2e can render without a window. */
  video,
};
