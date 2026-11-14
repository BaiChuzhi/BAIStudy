'use strict';

/**
 * ffmpeg-download.test.js — the installer's plumbing, without the 115 MB.
 *
 * The real download hits gyan.dev; these tests use the same code paths against
 * a local server, so what is checked here is exactly what runs on a user's
 * machine: bytes on disk, progress numbers, cancel, and the search for the
 * binary inside an extracted build.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const { findBin, downloadZip, byteLabel, install } = require('../../main/video/ffmpeg-download.js');

function tmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix || 'bai-dl-test-'));
}

function serve(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

test('findBin: locates bin/ inside a versioned build folder', () => {
  const root = tmp();
  const bin = path.join(root, 'ffmpeg-9.0.2-essentials_build', 'bin');
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'ffmpeg.exe'), 'x');
  fs.writeFileSync(path.join(bin, 'ffprobe.exe'), 'y');

  const found = findBin(root);
  assert.strictEqual(found, bin);
});

test('findBin: refuses a folder that only has ffmpeg', () => {
  const root = tmp();
  fs.mkdirSync(path.join(root, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(root, 'bin', 'ffmpeg.exe'), 'x');
  assert.strictEqual(findBin(root), null, 'a build without ffprobe is not usable');
});

test('findBin: returns null for an empty or missing folder', () => {
  assert.strictEqual(findBin(tmp()), null);
  assert.strictEqual(findBin(path.join(os.tmpdir(), 'definitely-not-here-' + Date.now())), null);
});

test('byteLabel: speaks in MB once it matters', () => {
  assert.strictEqual(byteLabel(0), '0 KB');
  assert.strictEqual(byteLabel(1024), '1 KB');
  assert.strictEqual(byteLabel(5 * 1048576), '5.0 MB');
  assert.strictEqual(byteLabel(1536 * 1048576), '1.50 GB');
});

test('downloadZip: writes the bytes and reports progress', async () => {
  const payload = Buffer.alloc(200 * 1024, 7);
  const { server, port } = await serve((req, res) => {
    res.writeHead(200, {
      'content-length': String(payload.length),
      'content-type': 'application/zip',
    });
    res.end(payload);
  });
  const dir = tmp();
  const seen = [];

  try {
    const out = await downloadZip({
      url: `http://127.0.0.1:${port}/ffmpeg.zip`,
      dir,
      onProgress: (patch) => seen.push(patch),
    });
    assert.strictEqual(out.bytes, payload.length);
    assert.strictEqual(fs.statSync(path.join(dir, 'ffmpeg-build.zip')).size, payload.length);
    assert.ok(seen.length >= 2, 'progress should tick at least twice');
    assert.strictEqual(seen[seen.length - 1].pct, 100);
    assert.strictEqual(seen[0].stage, 'download');
  } finally {
    server.close();
  }
});

test('downloadZip: an HTTP error becomes DOWNLOAD_FAILED, not a partial file', async () => {
  const { server, port } = await serve((req, res) => {
    res.writeHead(503);
    res.end('nope');
  });
  const dir = tmp();

  try {
    await assert.rejects(
      () => downloadZip({ url: `http://127.0.0.1:${port}/ffmpeg.zip`, dir }),
      (err) => err.code === 'DOWNLOAD_FAILED' && /503/.test(err.message),
    );
    assert.strictEqual(fs.existsSync(path.join(dir, 'ffmpeg-build.zip')), false);
  } finally {
    server.close();
  }
});

test('downloadZip: cancel stops the transfer and leaves nothing behind', async () => {
  const controller = new AbortController();
  // A body that never ends: the cancel has to come from the outside.
  const { server, port } = await serve((req, res) => {
    res.writeHead(200, { 'content-length': String(50 * 1024 * 1024) });
    const timer = setInterval(() => res.write(Buffer.alloc(16 * 1024, 1)), 5);
    req.on('close', () => clearInterval(timer));
  });
  const dir = tmp();

  try {
    const promise = downloadZip({
      url: `http://127.0.0.1:${port}/ffmpeg.zip`,
      dir,
      signal: controller.signal,
      onProgress: () => {
        if (!controller.signal.aborted) controller.abort();
      },
    });
    await assert.rejects(
      () => promise,
      (err) => err.code === 'CANCELLED',
    );
    // The stream is destroyed asynchronously; give the fs a tick to settle.
    await new Promise((resolve) => setTimeout(resolve, 120));
    assert.strictEqual(fs.existsSync(path.join(dir, 'ffmpeg-build.zip')), false);
  } finally {
    server.close();
  }
});

test('install: unpacks a build and puts both binaries in place', async () => {
  // `fixtures/ffmpeg-build.zip` is 542 bytes and mirrors the real layout
  // (ffmpeg-<version>-essentials_build/bin/*.exe + LICENSE) — the path a user
  // hits once the progress bar reaches 100%.
  const archive = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'ffmpeg-build.zip'));
  const { server, port } = await serve((req, res) => {
    res.writeHead(200, { 'content-length': String(archive.length) });
    res.end(archive);
  });
  const dir = tmp();

  try {
    const res = await install({ dir, url: `http://127.0.0.1:${port}/build.zip` });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(fs.readFileSync(path.join(dir, 'ffmpeg.exe'), 'utf8'), 'FFMPEG');
    assert.strictEqual(fs.readFileSync(path.join(dir, 'ffprobe.exe'), 'utf8'), 'FFPROBE');
    assert.strictEqual(fs.readFileSync(path.join(dir, 'LICENSE.txt'), 'utf8'), 'GPL');
    assert.strictEqual(
      fs.readdirSync(dir).some((name) => name.endsWith('.zip')),
      false,
      'the archive itself must not be left behind',
    );
  } finally {
    server.close();
  }
});

test('install: rejects a target it cannot use, and cleans its temp folder', async () => {
  await assert.rejects(
    () => install({ dir: '' }),
    (err) => err.code === 'BAD_TARGET',
  );

  const dir = tmp();
  const before = fs
    .readdirSync(os.tmpdir())
    .filter((name) => name.startsWith('bai-ffmpeg-')).length;
  const { server, port } = await serve((req, res) => {
    res.writeHead(200, { 'content-length': '4' });
    res.end('nope'); // not a zip: extraction must fail, not hang
  });

  try {
    await assert.rejects(
      () => install({ dir, url: `http://127.0.0.1:${port}/ffmpeg.zip` }),
      (err) => err.code === 'EXTRACT_FAILED',
    );
    assert.strictEqual(fs.existsSync(path.join(dir, 'ffmpeg.exe')), false);
    const after = fs
      .readdirSync(os.tmpdir())
      .filter((name) => name.startsWith('bai-ffmpeg-')).length;
    assert.strictEqual(after, before, 'the temp work folder must be removed');
  } finally {
    server.close();
  }
});
