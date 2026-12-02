'use strict';

// Windows CI（先构建，不发布）：node test/packaged-smoke.js
// Setup 走真实嵌入载荷，绝不启动安装器：node test/packaged-smoke.js --installer <Setup.exe>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const asar = require('@electron/asar'); // electron-builder 的锁定依赖，不添加产品依赖
const product = require('../package.json');
const { exercisePage } = require('./helpers/packaged-page');

const repo = fs.realpathSync(path.resolve(__dirname, '..'));
const defaultExe = path.join(repo, 'release', 'win-unpacked', `${product.productName}.exe`);
const help = `node test/packaged-smoke.js [--exe <BAIStudy.exe> | --installer <Setup.exe>]
  --seven-zip <7z.exe>     仅载荷模式；完整 7-Zip（需要 NSIS 支持），默认使用系统 7z.exe
  --work-parent <目录>     已存在的仓库外目录，默认系统临时目录；每次新建独占子目录
  --timeout-ms <毫秒>      页面验证总超时，默认 90000
默认测 release/win-unpacked/BAIStudy.exe；任何检查失败返回非零。保留独立目录与报告，不批量删除文件。`;

function inside(dir, file) {
  const rel = path.relative(dir, file);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
}

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function filesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(file) : [file];
  });
}

function checkAsar(file) {
  const manifest = JSON.parse(asar.extractFile(file, 'package.json'));
  assert.equal(manifest.name, product.name);
  assert.equal(manifest.version, product.version);
  assert.equal(manifest.main, product.main);
  const mainFiles = filesUnder(path.join(repo, 'main')).map((f) => path.relative(repo, f));
  const migrations = mainFiles.filter((f) =>
    /^main\/db\/migrations\/[^/]+\.sql$/.test(f.split(path.sep).join('/')),
  );
  assert.ok(migrations.length, '找不到预期的 SQL 迁移');
  for (const entry of [
    manifest.main,
    'preload.js',
    'renderer/index.html',
    'renderer/js/content/games.js',
    'node_modules/mysql2/promise.js',
    ...mainFiles,
  ]) {
    assert.ok(
      asar.statFile(file, path.normalize(entry)).size > 0,
      `app.asar 文件缺失或为空：${entry}`,
    );
  }
  for (const entry of migrations) {
    assert.ok(
      asar.extractFile(file, entry).equals(fs.readFileSync(path.join(repo, entry))),
      `归档中 SQL 内容不同：${entry}`,
    );
  }
  return {
    mainFiles: mainFiles.length,
    migrations: migrations.map((f) => path.basename(f)).sort(),
    version: manifest.version,
  };
}

async function extractInstaller(setup, root, sevenZip, report) {
  const container = path.join(root, 'container');
  const payload = path.join(root, 'payload');
  fs.mkdirSync(container);
  fs.mkdirSync(payload);
  const system7z = path.join(process.env.ProgramFiles || 'C:/Program Files', '7-Zip', '7z.exe');
  const tool = sevenZip || (fs.existsSync(system7z) ? system7z : '7z.exe');
  const extract = (args) =>
    execFileSync(tool, args, { cwd: root, windowsHide: true, timeout: 180000, stdio: 'inherit' });
  const member = '$PLUGINSDIR\\app-64.7z'; // electron-builder 的 x64 离线 NSIS 格式
  const archive = path.join(container, 'app-64.7z');
  Object.assign(report, { setup, setupSha256: await sha256(setup), member, archive });
  extract(['e', '-tNsis', '-y', `-o${container}`, '--', setup, member]);
  assert.ok(fs.existsSync(archive), `Setup 中没有 ${member}；不能用构建目录代替`);
  report.archiveSha256 = await sha256(archive);
  extract(['x', '-t7z', '-y', `-o${payload}`, '--', archive]);
  return path.join(payload, `${product.productName}.exe`);
}

async function main() {
  const { values: opt } = parseArgs({
    options: {
      exe: { type: 'string' },
      installer: { type: 'string' },
      'seven-zip': { type: 'string' },
      'work-parent': { type: 'string' },
      'timeout-ms': { type: 'string', default: '90000' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (opt.help) return console.log(help);
  assert.equal(process.platform, 'win32', '仅支持 Windows packaged smoke');
  assert.equal(typeof WebSocket, 'function', '请使用 CI 的 Node 22 或更高版本');
  assert.ok(!(opt.exe && opt.installer), '请选择 --exe 或 --installer，不可同时使用');
  assert.ok(!opt['seven-zip'] || opt.installer, '--seven-zip 仅用于 --installer');
  const timeout = Number(opt['timeout-ms']);
  assert.ok(
    Number.isSafeInteger(timeout) && timeout > 0 && timeout <= 600000,
    '--timeout-ms 必须在 1..600000 之间',
  );
  const parent = fs.realpathSync(opt['work-parent'] || os.tmpdir());
  assert.ok(!inside(repo, parent), '隔离根目录不能位于源码仓库内');
  const root = fs.mkdtempSync(path.join(parent, 'baistudy-packaged-'));
  const report = {
    mode: opt.installer ? 'nsis-payload' : 'unpacked',
    root,
    expectedElectron: require('../package-lock.json').packages['node_modules/electron'].version,
    ok: false,
  };
  console.log(`隔离目录：${root}`);
  try {
    const input = fs.realpathSync(opt.installer || opt.exe || defaultExe);
    let exe = input;
    if (opt.installer) {
      exe = await extractInstaller(input, root, opt['seven-zip'], report);
    } else {
      assert.equal(
        path.basename(exe).toLowerCase(),
        `${product.productName}.exe`.toLowerCase(),
        '仅启动打包的应用 EXE，不启动 Setup 或开发版 Electron',
      );
      report.inputExe = input;
      // 默认 release/ 在仓库内。搬出整个包，防止 Node 向上找到开发用 node_modules。
      if (inside(repo, exe)) {
        const stage = path.join(root, 'staged-app');
        assert.ok(
          fs.existsSync(path.join(path.dirname(exe), 'resources', 'app.asar')),
          '目标不是 asar 版应用',
        );
        fs.cpSync(path.dirname(exe), stage, { recursive: true });
        exe = path.join(stage, path.basename(exe));
      }
    }
    report.exe = fs.realpathSync(exe);
    assert.ok(!inside(repo, report.exe));
    report.asar = path.join(path.dirname(report.exe), 'resources', 'app.asar');
    Object.assign(report, checkAsar(report.asar));
    report.exeSha256 = await sha256(report.exe);
    report.asarSha256 = await sha256(report.asar);
    const ffmpeg = path.join(path.dirname(report.asar), 'ffmpeg');
    report.ffmpegResources = fs.existsSync(ffmpeg) ? fs.readdirSync(ffmpeg).sort() : [];
    if (report.ffmpegResources.includes('ffmpeg.exe')) {
      assert.ok(
        report.ffmpegResources.some((name) => /^LICENSE(\.txt)?$/i.test(name)),
        '随包 ffmpeg 缺少许可证',
      );
    }
    await exercisePage(report, root, timeout);
    report.ok = true;
  } catch (error) {
    report.error = error.stack || String(error);
    throw error;
  } finally {
    const output = path.join(root, 'report.json');
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    console.log(`${report.ok ? 'PASS' : 'FAIL'} [${report.mode}] ${output}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
