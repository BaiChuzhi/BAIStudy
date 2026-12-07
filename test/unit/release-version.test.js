'use strict';

/**
 * release-version.test.js — the four places a version is written.
 *
 * package.json, the lock file, the renderer's kernel and the artifact name
 * used to drift apart silently: the lock said 2.0.0 while the app said 2.1.0,
 * and the deployment notes uploaded a 2.1.0 installer under a v2.0.0 tag. The
 * checker is what stops that, so it is tested against both a clean fixture
 * and every way of drifting.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { check, expectedArtifact, stripTag } = require('../../tools/check-release-version.js');

const REPO = path.resolve(__dirname, '..', '..');

/** A throw-away repo whose four versions all say `version`. */
function fixture(version, patch) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-release-'));
  fs.mkdirSync(path.join(root, 'renderer', 'js', 'core'), { recursive: true });
  const write = (file, text) => fs.writeFileSync(path.join(root, file), text);
  write(
    'package.json',
    JSON.stringify({ name: 'baistudy', productName: 'BAIStudy', version }, null, 2),
  );
  write(
    'package-lock.json',
    JSON.stringify({ name: 'baistudy', version, packages: { '': { version } } }, null, 2),
  );
  write('renderer/js/core/kernel.js', `window.Luma = { version: '${version}' };`);
  write('electron-builder.yml', 'win:\n  artifactName: ${name}-${version}-Setup.${ext}\n');
  if (patch) patch({ root, write });
  return root;
}

test('release version: this repository agrees with itself', () => {
  const result = check({ root: REPO });

  assert.deepStrictEqual(result.problems, [], 'the checked-in versions must not drift');
  assert.strictEqual(result.ok, true);
});

test('release version: a lock file left behind fails the check', () => {
  const root = fixture('2.1.0', ({ write }) => {
    write(
      'package-lock.json',
      JSON.stringify({
        name: 'baistudy',
        version: '2.0.0',
        packages: { '': { version: '2.0.0' } },
      }),
    );
  });

  const result = check({ root });
  assert.strictEqual(result.ok, false);
  assert.ok(
    result.problems.some((p) => p.includes('package-lock.json')),
    'the lock file has to be named in the problem list',
  );
});

test('release version: a renderer kernel left behind fails the check', () => {
  const root = fixture('2.1.0', ({ write }) => {
    write('renderer/js/core/kernel.js', `window.Luma = { version: '2.0.9' };`);
  });

  const result = check({ root });
  assert.strictEqual(result.ok, false);
  assert.ok(result.problems.some((p) => p.includes('renderer kernel')));
});

test('release version: a tag from another release fails the check', () => {
  const root = fixture('2.1.0');

  assert.strictEqual(check({ root, tag: 'v2.1.0' }).ok, true, 'the matching tag passes');
  const wrong = check({ root, tag: 'v2.0.0' });
  assert.strictEqual(wrong.ok, false);
  assert.ok(wrong.problems.some((p) => p.includes('git tag')));
});

test('release version: an artifact named for another version fails the check', () => {
  const root = fixture('2.1.0');

  assert.strictEqual(
    check({ root, artifact: 'release/baistudy-2.1.0-Setup.exe' }).ok,
    true,
    'the expected name passes',
  );
  const wrong = check({ root, artifact: 'release/luma-study-2.0.0-Setup.exe' });
  assert.strictEqual(wrong.ok, false);
  assert.ok(wrong.problems.some((p) => p.includes('artifact file')));
});

test('release version: the release gate needs all four and the file on disk', () => {
  const root = fixture('2.1.0');

  const missing = check({ root, release: true });
  assert.strictEqual(missing.ok, false, 'no tag and no artifact is not a release');
  assert.ok(missing.problems.some((p) => p.includes('git tag')));
  assert.ok(missing.problems.some((p) => p.includes('artifact file')));

  const absent = check({
    root,
    release: true,
    tag: 'v2.1.0',
    artifact: 'release/baistudy-2.1.0-Setup.exe',
  });
  assert.strictEqual(absent.ok, false, 'uploading a file that is not there must be refused');
  assert.ok(absent.problems.some((p) => p.includes('does not exist')));

  fs.mkdirSync(path.join(root, 'release'), { recursive: true });
  fs.writeFileSync(path.join(root, 'release', 'baistudy-2.1.0-Setup.exe'), 'x');
  assert.strictEqual(
    check({ root, release: true, tag: 'v2.1.0', artifact: 'release/baistudy-2.1.0-Setup.exe' }).ok,
    true,
    'a complete, consistent release passes',
  );
});

test('release version: the expected artifact name follows electron-builder', () => {
  const root = fixture('3.4.5');
  const pkg = { name: 'baistudy', productName: 'BAIStudy', version: '3.4.5' };

  assert.strictEqual(expectedArtifact(root, pkg), 'baistudy-3.4.5-Setup.exe');
});

test('release version: a tag may carry the usual v prefix', () => {
  assert.strictEqual(stripTag('v2.1.0'), '2.1.0');
  assert.strictEqual(stripTag('2.1.0'), '2.1.0');
  assert.strictEqual(stripTag(' V2.1.0 '), '2.1.0');
});
