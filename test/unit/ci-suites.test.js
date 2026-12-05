'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const testDir = path.resolve(__dirname, '..');
const runner = path.join(testDir, 'run-suite.js');

function list(script, ...filters) {
  const json = execFileSync(process.execPath, [script, '--list-json', ...filters], {
    encoding: 'utf8',
    timeout: 10000,
  });
  return JSON.parse(json);
}

test('工作流的 suite 轴消费发现步骤的 JSON，而不是第二份静态清单', () => {
  const ci = fs.readFileSync(path.join(testDir, '../.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /^[^#\r\n]*\bnode test\/run-suite\.js --list-json\b/m);
  assert.match(ci, /^\s*suite:\s*\$\{\{\s*fromJSON\(needs\.[\w-]+\.outputs\.[\w-]+\)\s*\}\}/m);
});

test('CI 清单是纯 JSON：每个常规 E2E 恰好登记一次，不含手动 MySQL 套件', () => {
  const suites = list(runner);
  assert.ok(Array.isArray(suites));
  assert.ok(suites.includes('media'));
  assert.ok(suites.includes('learning-plan'));
  assert.ok(!suites.includes('db'));
  // 按现有文件命名约定核对，新增常规套件不需要再维护第二份白名单。
  const files = fs.readdirSync(testDir);
  const expected = files
    .filter((file) => file === 'smoke.js' || (/^e2e-.+\.js$/.test(file) && file !== 'e2e-db.js'))
    .map((file) => (file === 'smoke.js' ? 'ui' : file.slice(4, -3)));
  assert.deepEqual(suites.sort(), expected.sort());
});

test('只在临时副本的 SUITES 登记一次，新套件即出现在清单且可被 --only 选中', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-ci-suites-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'test');
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.copyFileSync(path.join(testDir, 'lib/isolation.js'), path.join(dir, 'lib/isolation.js'));
  const script = path.join(dir, 'run-suite.js');
  const source = fs.readFileSync(runner, 'utf8');
  const probe = { name: 'ci-probe', file: 'test/e2e-ci-probe.js', label: '临时回归' };
  fs.writeFileSync(
    script,
    source.replace(/const\s+SUITES\s*=\s*\[/, `$&${JSON.stringify(probe)},`),
  );

  assert.deepEqual(list(script), [probe.name, ...list(runner)]);
  assert.deepEqual(list(script, '--only', probe.name), [probe.name]);
});

test('清单为空时返回非零，不把空矩阵当作成功', () => {
  const result = spawnSync(process.execPath, [runner, '--list-json', '--only', 'db'], {
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /no suite matched/);
});
