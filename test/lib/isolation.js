'use strict';

/**
 * isolation.js — the shared-profile guard.
 *
 * The P0 this file exists for: an end-to-end run that writes into a
 * profile it does not own. Every e2e script now redirects `userData` to a
 * throw-away directory, and this module proves it — it snapshots the
 * shared profiles before a run and fails the run if anything under them
 * changed.
 *
 * The profiles that matter on Windows:
 *   %APPDATA%\Electron\luma-data.json    — where `electron test/<file>.js`
 *                                           lands when nothing redirects
 *                                           userData (the app's own path is
 *                                           %APPDATA%\Luma Study)
 *   %APPDATA%\Luma Study\luma-data.json  — the real user's save
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function sharedProfiles() {
  const appData = process.env.APPDATA || '';
  if (!appData) return [];
  return [
    path.join(appData, 'Electron', 'luma-data.json'),
    path.join(appData, 'Luma Study', 'luma-data.json'),
  ];
}

function fingerprint(file) {
  try {
    const stat = fs.statSync(file);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    return { exists: true, size: stat.size, mtimeMs: stat.mtimeMs, sha256: hash };
  } catch (err) {
    return { exists: false, size: 0, mtimeMs: 0, sha256: null };
  }
}

/** Snapshot every shared profile so it can be compared after a run. */
function snapshot() {
  const out = new Map();
  for (const file of sharedProfiles()) out.set(file, fingerprint(file));
  return out;
}

/**
 * Compare a snapshot with the current state of disk.
 * @returns {{file: string, before: object, after: object, changed: boolean}[]}
 */
function diff(before) {
  const changes = [];
  for (const [file, prev] of before) {
    const now = fingerprint(file);
    const changed =
      prev.exists !== now.exists || prev.sha256 !== now.sha256 || prev.mtimeMs !== now.mtimeMs;
    if (changed) changes.push({ file, before: prev, after: now, changed });
  }
  return changes;
}

function describe(changes) {
  return changes
    .map((c) => {
      if (!c.before.exists && c.after.exists) {
        return `  ${c.file}\n      the run CREATED this file (it did not exist before)`;
      }
      if (c.before.exists && !c.after.exists) {
        return `  ${c.file}\n      the run DELETED this file`;
      }
      return `  ${c.file}\n      before: sha256=${String(c.before.sha256).slice(0, 16)} mtime=${new Date(c.before.mtimeMs).toISOString()} size=${c.before.size}\n      after : sha256=${String(c.after.sha256).slice(0, 16)} mtime=${new Date(c.after.mtimeMs).toISOString()} size=${c.after.size}`;
    })
    .join('\n');
}

module.exports = { sharedProfiles, snapshot, diff, describe };
