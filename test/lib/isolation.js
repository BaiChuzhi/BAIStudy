'use strict';

/**
 * isolation.js — the shared-profile guard.
 *
 * The P0 this file exists for: an end-to-end run that writes into a
 * profile it does not own. Every e2e script redirects `userData` to a
 * throw-away directory, and this module proves it — it snapshots the
 * shared profiles before a run and fails the run if anything under them
 * changed.
 *
 * The profiles that matter on Windows:
 *   %APPDATA%\Electron\     — where `electron test/<file>.js` lands when
 *                              nothing redirects userData. NOTHING
 *                              legitimate writes here: the packaged app
 *                              uses %APPDATA%\BAIStudy.
 *   %APPDATA%\BAIStudy\   — the real user's save and Chromium profile.
 *
 * Coverage is DIRECTORY-LEVEL, not two filenames. Both profile trees are
 * walked recursively; every directory and file is recorded with its
 * existence, kind, size and mtime, and user-data files also carry a
 * sha256. That is what lets "shared profiles untouched" mean what it
 * says: an unisolated run that only builds a Chromium cache (the F1
 * shape — smoke.js never writes a save at all) is now visible.
 *
 * Failure forms this gate must catch (enumerated, each one compared):
 *   1. a whole shared profile directory is created by a stray run
 *   2. a Chromium subtree (Cache / GPUCache / Local Storage / ...) appears
 *   3. any new file or directory appears anywhere in either profile
 *   4. any existing file or directory disappears
 *   5. a user-data file (live save, backup ring, damage archive,
 *      pre-restore snapshot) is overwritten, truncated or deleted
 *   6. any file in %APPDATA%\Electron is rewritten (Preferences,
 *      Local State, cache blob) — no legitimate writer exists there
 *
 * Two exclusions, both pure noise:
 *   *.tmp        atomic-write temp files (the writer's own scratch space)
 *   Singleton*   Chromium's single-instance lock / cookie / socket
 * Symlinks are never followed, so a link cannot escape the profile tree.
 *
 * One deliberate boundary: under %APPDATA%\BAIStudy, files that are
 * NOT user data are compared STRUCTURALLY (existence + kind), not byte
 * for byte. The user may be running the real app while tests run; its
 * Chromium legitimately rewrites Cache/GPUCache blobs and mtimes. Hashing
 * those would make the guard cry wolf on every run. Creation or deletion
 * of any path there is still a failure, and every byte of user data is
 * still compared. See docs/TESTING.md §3 / §5.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/** Guard against a pathological tree (or a link cycle) hanging the run. */
const MAX_DEPTH = 16;

/** The shared profile directories that a stray Electron run could hit. */
function sharedProfiles() {
  const appData = process.env.APPDATA || '';
  if (!appData) return [];
  // 'Luma Study' is the pre-rename profile: the app now lives in 'BAIStudy',
  // but the old folder still holds the user's carried-over save, so a stray
  // write there is just as much of a test-hygiene failure.
  return [
    path.join(appData, 'Electron'),
    path.join(appData, 'BAIStudy'),
    path.join(appData, 'Luma Study'),
  ];
}

const isExcluded = (name) => /\.tmp$/i.test(name) || /^Singleton/i.test(name);
const isUserData = (name) => /^luma-data/i.test(name);
const isStrictProfile = (profile) => path.basename(profile).toLowerCase() === 'electron';

/** Which profile root does this absolute path live under? */
function ownerOf(file) {
  for (const profile of sharedProfiles()) {
    if (file === profile || file.startsWith(profile + path.sep)) return profile;
  }
  return null;
}

/**
 * 'bytes'     — compare every field; any byte or timestamp change fails.
 * 'structure' — compare existence/kind only; content churn is tolerated.
 *
 * %APPDATA%\Electron has no legitimate writer, so it is watched byte for
 * byte. In %APPDATA%\BAIStudy only user-data files are watched byte for
 * byte; the rest is watched structurally (see the boundary above).
 */
function watchLevel(file) {
  const profile = ownerOf(file);
  if (!profile) return 'bytes';
  if (isStrictProfile(profile)) return 'bytes';
  if (isUserData(path.basename(file))) return 'bytes';
  return 'structure';
}

function digest(file) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  } catch (_) {
    return null; // raced with the writer; size / mtime still bite
  }
}

function makeEntry(file, kind) {
  const record = {
    exists: true,
    kind, // 'dir' | 'file'
    watch: watchLevel(file),
    size: 0,
    mtimeMs: 0,
    sha256: null,
  };
  try {
    const stat = fs.lstatSync(file);
    record.mtimeMs = stat.mtimeMs;
    if (kind === 'file') {
      record.size = stat.size;
      if (isUserData(path.basename(file))) record.sha256 = digest(file);
    }
  } catch (_) {
    return null; // vanished between readdir and lstat — do not record a ghost
  }
  return record;
}

function walk(dir, out, depth) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (_) {
    return; // profile absent, or a subtree we cannot read
  }
  for (const ent of entries) {
    if (isExcluded(ent.name) || ent.isSymbolicLink()) continue;
    const kind = ent.isDirectory() ? 'dir' : ent.isFile() ? 'file' : null;
    if (!kind) continue; // fifo / socket / device — nothing we own
    const file = path.join(dir, ent.name);
    const record = makeEntry(file, kind);
    if (!record) continue;
    out.set(file, record);
    if (kind === 'dir' && depth < MAX_DEPTH) walk(file, out, depth + 1);
  }
}

/**
 * Snapshot both shared profile TREES.
 * Returns a Map keyed by absolute path, so a newly created cache subtree,
 * backup, damage archive or whole profile shows up as a change instead of
 * slipping past two fixed filenames.
 */
function snapshot() {
  const out = new Map();
  for (const profile of sharedProfiles()) {
    // Record the root itself: a whole profile appearing from nothing is
    // failure form #1 and must not slip past an empty snapshot.
    const root = makeEntry(profile, 'dir');
    out.set(
      profile,
      root || {
        exists: false,
        kind: 'dir',
        watch: watchLevel(profile),
        size: 0,
        mtimeMs: 0,
        sha256: null,
      },
    );
    walk(profile, out, 0);
  }
  return out;
}

function missingFor(file) {
  return {
    exists: false,
    kind: null,
    watch: watchLevel(file),
    size: 0,
    mtimeMs: 0,
    sha256: null,
  };
}

function differing(file, prev, now) {
  if (prev.exists !== now.exists || prev.kind !== now.kind) return true;
  if (watchLevel(file) === 'structure') return false;
  return prev.size !== now.size || prev.mtimeMs !== now.mtimeMs || prev.sha256 !== now.sha256;
}

/**
 * Compare a snapshot with the current state of disk.
 * @returns {{file: string, before: object, after: object, changed: boolean, watch: string}[]}
 */
function diff(before) {
  const after = snapshot();
  const keys = new Set([...before.keys(), ...after.keys()]);
  const changes = [];
  for (const file of keys) {
    const prev = before.get(file) || missingFor(file);
    const now = after.get(file) || missingFor(file);
    if (differing(file, prev, now)) {
      changes.push({ file, before: prev, after: now, watch: watchLevel(file), changed: true });
    }
  }
  return changes;
}

function describe(changes) {
  const show = (s) =>
    `sha256=${String(s.sha256).slice(0, 16)} mtime=${new Date(s.mtimeMs).toISOString()} size=${s.size} kind=${s.kind}`;
  return changes
    .map((c) => {
      const level = c.watch === 'structure' ? 'structural watch' : 'byte-level watch';
      if (!c.before.exists && c.after.exists) {
        return `  ${c.file}\n      the run CREATED this ${c.after.kind} (${level})`;
      }
      if (c.before.exists && !c.after.exists) {
        return `  ${c.file}\n      the run DELETED this ${c.before.kind} (${level})`;
      }
      return (
        `  ${c.file}\n      ${level} detected a change\n` +
        `      before: ${show(c.before)}\n` +
        `      after : ${show(c.after)}`
      );
    })
    .join('\n');
}

module.exports = { sharedProfiles, snapshot, diff, describe };
