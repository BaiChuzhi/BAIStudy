'use strict';

/**
 * library.js — the generated videos, on disk and in one index.
 *
 * Storage layout (all inside userData, so a backup of the profile carries the
 * videos):
 *
 *   videos/index.json          the catalogue, newest first
 *   videos/<id>.mp4            the film itself
 *   videos/<id>.jpg            its poster (one frame, for the history list)
 *
 * The catalogue is written atomically like the save file: a half-written index
 * must never make the whole history disappear. A missing mp4 (user deleted it
 * in Explorer) is reported as `missing` rather than dropped, so the row can
 * say what happened instead of vanishing.
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const MAX_ITEMS = 60;

function dir() {
  const root = path.join(app.getPath('userData'), 'videos');
  fs.mkdirSync(root, { recursive: true });
  return root;
}

const indexPath = () => path.join(dir(), 'index.json');
const mp4Path = (id) => path.join(dir(), id + '.mp4');
const posterPath = (id) => path.join(dir(), id + '.jpg');

function read() {
  try {
    const raw = JSON.parse(fs.readFileSync(indexPath(), 'utf8'));
    const items = Array.isArray(raw && raw.items) ? raw.items : [];
    return { version: 1, items: items.filter((item) => item && typeof item.id === 'string') };
  } catch {
    return { version: 1, items: [] };
  }
}

function write(index) {
  const file = indexPath();
  const tmp = file + '.tmp';
  const body = JSON.stringify({ version: 1, items: index.items.slice(0, MAX_ITEMS) }, null, 2);
  fs.writeFileSync(tmp, body, 'utf8');
  fs.renameSync(tmp, file);
  return index;
}

/** Entries with the live file state, newest first. */
function list() {
  return read().items.map((item) => ({
    ...item,
    exists: fs.existsSync(mp4Path(item.id)),
    poster: fs.existsSync(posterPath(item.id)) ? posterPath(item.id) : '',
  }));
}

function get(id) {
  return list().find((item) => item.id === id) || null;
}

function add(entry) {
  const index = read();
  index.items = [entry].concat(index.items.filter((item) => item.id !== entry.id));
  write(index);
  return entry;
}

/** Drop the row and its files; a file already gone is not an error. */
function remove(id) {
  const index = read();
  const before = index.items.length;
  index.items = index.items.filter((item) => item.id !== id);
  if (index.items.length === before) return false;
  write(index);
  for (const file of [mp4Path(id), posterPath(id)]) {
    try {
      fs.unlinkSync(file);
    } catch {
      /* already gone */
    }
  }
  return true;
}

function paths(id) {
  return { mp4: mp4Path(id), poster: posterPath(id) };
}

module.exports = { dir, list, get, add, remove, paths, indexPath, MAX_ITEMS };
