'use strict';

/**
 * protocol.js — how the renderer reaches an mp4.
 *
 * A `file://` URL is not an option: Chromium's media stack rejects it from a
 * `file://` page ("Media load rejected by URL safety check"), so the film would
 * render perfectly and then refuse to play in the very window that asked for
 * it. A private scheme is the supported way in, and it gives us two things a
 * raw path never could:
 *
 *   - a whitelist: only `<id>.mp4` / `<id>.jpg` inside userData/videos is
 *     reachable, so the scheme cannot be used to read the rest of the disk;
 *   - range requests: the player needs 206 replies to seek, and a naive
 *     handler that streams the whole file makes the scrubber useless.
 */

const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { app, protocol } = require('electron');

const SCHEME = 'bai-media';
const NAME = /^[a-z0-9][a-z0-9-]{4,60}\.(mp4|jpg)$/i;
const MIME = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };

/**
 * Must run before `app.ready`.
 *
 * Returns false when there is no Electron protocol module — `main.js` is also
 * loaded under a plain-Node test double (test/storage-contract.js), where the
 * only correct behaviour is to do nothing.
 */
function registerScheme() {
  if (!protocol || typeof protocol.registerSchemesAsPrivileged !== 'function') return false;
  protocol.registerSchemesAsPrivileged([
    {
      scheme: SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
    },
  ]);
  return true;
}

function videoDir() {
  return path.join(app.getPath('userData'), 'videos');
}

/** `bai-media://video/<id>.mp4` — the only shape the scheme accepts. */
function urlFor(id, ext) {
  return `${SCHEME}://video/${String(id)}${ext || '.mp4'}`;
}

function streamFile(file, status, headers) {
  return new Response(Readable.toWeb(fs.createReadStream(file)), { status, headers });
}

function registerHandler() {
  if (!protocol || typeof protocol.handle !== 'function') return false;
  protocol.handle(SCHEME, (request) => {
    let name = '';
    try {
      const url = new URL(request.url);
      if (url.hostname !== 'video') return new Response('not found', { status: 404 });
      name = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    } catch {
      return new Response('bad request', { status: 400 });
    }
    if (!NAME.test(name)) return new Response('not found', { status: 404 });

    const file = path.join(videoDir(), name);
    if (path.dirname(file) !== videoDir()) return new Response('not found', { status: 404 });

    let stat = null;
    try {
      stat = fs.statSync(file);
    } catch {
      return new Response('not found', { status: 404 });
    }

    const type = MIME[path.extname(name).toLowerCase()] || 'application/octet-stream';
    const range = request.headers.get('range');
    if (!range) {
      return streamFile(file, 200, {
        'Content-Type': type,
        'Content-Length': String(stat.size),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
      });
    }

    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match && match[1] ? Number(match[1]) : 0;
    const end = match && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
    if (!match || start > end || start >= stat.size) {
      return new Response('range not satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${stat.size}` },
      });
    }
    return streamFile(file, 206, {
      'Content-Type': type,
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    });
  });
  return true;
}

module.exports = { SCHEME, registerScheme, registerHandler, urlFor, videoDir };
