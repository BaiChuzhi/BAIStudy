'use strict';

/**
 * check-release-version.js — one version, four places, no upload otherwise.
 *
 * The version is written in package.json and then repeated: in the lock file,
 * in the renderer's kernel, and in the name of the artifact a release uploads.
 * Nothing used to compare them, so a release could ship an installer whose
 * name, tag and about-box all disagreed — and the update notes would describe
 * a different build than the one people downloaded.
 *
 *   node tools/check-release-version.js                     the sources on disk
 *   node tools/check-release-version.js --tag v2.1.0         … and the tag
 *   node tools/check-release-version.js --release \
 *        --tag v2.1.0 --artifact release/baistudy-2.1.0-Setup.exe
 *
 * `--release` requires all four (app version, lock file, tag, artifact name)
 * and the artifact has to exist. Anything else is a warning-free pass as long
 * as the sources that are present agree.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** The version the renderer reports — a third copy of the same number. */
function kernelVersion(root) {
  const file = path.join(root, 'renderer', 'js', 'core', 'kernel.js');
  if (!fs.existsSync(file)) return null;
  const m = fs.readFileSync(file, 'utf8').match(/version:\s*'([^']+)'/);
  return m ? m[1] : null;
}

/** The installer name electron-builder will produce for this version. */
function expectedArtifact(root, pkg) {
  const yml = path.join(root, 'electron-builder.yml');
  let template = '${name}-${version}-Setup.${ext}';
  if (fs.existsSync(yml)) {
    const m = fs.readFileSync(yml, 'utf8').match(/^\s*artifactName:\s*(.+)$/m);
    if (m) template = m[1].trim();
  }
  return template
    .replace('${name}', pkg.name)
    .replace('${productName}', pkg.productName || pkg.name)
    .replace('${version}', pkg.version)
    .replace('${ext}', 'exe');
}

const stripTag = (tag) =>
  String(tag || '')
    .trim()
    .replace(/^v/i, '');

/**
 * Compare the versions.
 *
 * @param {object} [opts]
 * @param {string} [opts.root]      repository root (defaults to this repo)
 * @param {string} [opts.tag]       the git tag the release will carry
 * @param {string} [opts.artifact]  the file the release will upload
 * @param {boolean} [opts.release]  require all four and the artifact on disk
 * @returns {{ok: boolean, rows: object[], problems: string[]}}
 */
function check(opts) {
  const o = opts || {};
  const root = o.root || ROOT;
  const pkg = readJson(path.join(root, 'package.json'));
  const lockFile = path.join(root, 'package-lock.json');
  const lock = fs.existsSync(lockFile) ? readJson(lockFile) : null;

  const rows = [];
  const problems = [];
  const add = (name, value, expected, required) => {
    const ok = value === expected;
    rows.push({ name, value: value === null ? '(missing)' : value, expected, ok });
    if (!ok) problems.push(`${name}: ${value === null ? 'missing' : value} ≠ ${expected}`);
    else if (required && value === null) problems.push(`${name}: missing`);
  };

  add('package.json', pkg.version, pkg.version, true);
  add('package-lock.json', lock ? lock.version : null, pkg.version, true);
  add(
    'package-lock.json packages[""]',
    lock && lock.packages && lock.packages[''] ? lock.packages[''].version : null,
    pkg.version,
    true,
  );
  const kernel = kernelVersion(root);
  if (kernel !== null) add('renderer kernel', kernel, pkg.version, true);

  const artifactName = expectedArtifact(root, pkg);
  rows.push({
    name: 'artifact name (expected)',
    value: artifactName,
    expected: artifactName,
    ok: true,
  });

  const tag = o.tag || process.env.RELEASE_TAG || '';
  if (tag || o.release) add('git tag', tag ? stripTag(tag) : null, pkg.version, Boolean(o.release));

  if (o.artifact || o.release) {
    const file = o.artifact ? path.resolve(root, o.artifact) : null;
    const base = file ? path.basename(file) : null;
    add('artifact file', base, artifactName, Boolean(o.release));
    if (file && o.release && !fs.existsSync(file)) {
      rows.push({ name: 'artifact on disk', value: '(missing)', expected: file, ok: false });
      problems.push(`artifact on disk: ${file} does not exist`);
    }
  }

  return { ok: problems.length === 0, rows, problems };
}

function main(argv) {
  const args = argv.slice(2);
  const value = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : '';
  };
  const result = check({
    tag: value('--tag'),
    artifact: value('--artifact'),
    release: args.includes('--release'),
  });

  const width = Math.max(...result.rows.map((r) => r.name.length));
  result.rows.forEach((r) => {
    console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name.padEnd(width)}  ${r.value}`);
  });
  if (result.ok) {
    console.log('\n版本一致。');
    return 0;
  }
  console.error('\n版本不一致，不能发布：');
  result.problems.forEach((p) => console.error('  - ' + p));
  return 1;
}

module.exports = { check, expectedArtifact, stripTag };

if (require.main === module) process.exit(main(process.argv));
