'use strict';

/**
 * tts.js — narration through the voices Windows already ships.
 *
 * Why not a cloud TTS: the renderer has to work offline, and a chapter video
 * is a few sentences of Chinese plus a few English words. `System.Speech` is
 * on every Windows install, needs no key, and is fast enough to synthesise a
 * dozen short lines in one process.
 *
 * The whole job is one PowerShell invocation: process start-up (~600 ms) would
 * otherwise dominate a ten-scene render. If the platform has no usable voice
 * the render continues silently — narration is an enhancement, never a
 * requirement.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const SCRIPT = `
$ErrorActionPreference = 'Stop'
try { Add-Type -AssemblyName System.Speech } catch { 'NOVOICE'; exit 0 }
$job = Get-Content -LiteralPath $args[0] -Raw -Encoding UTF8 | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$names = @($synth.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name })
$ok = @()
foreach ($item in $job.items) {
  try {
    $pick = $null
    if ($item.lang -eq 'zh') {
      $pick = $names | Where-Object { $_ -match 'Chinese|Huihui|Yaoyao|Kangkang|Xiaoxiao|Yunxi|zh-CN' } | Select-Object -First 1
    }
    if (-not $pick) {
      $pick = $names | Where-Object { $_ -match 'English|Zira|David|Mark|Hazel|en-US|en-GB' } | Select-Object -First 1
    }
    if ($pick) { $synth.SelectVoice($pick) }
    $synth.Rate = [int]$item.rate
    $synth.SetOutputToWaveFile($item.out)
    $synth.Speak([string]$item.text)
    $synth.SetOutputToNull()
    $ok += $item.id
  } catch { }
}
$synth.Dispose()
$ok -join ','
`;

let cachedScript = null;
let voicesCache = null;

function scriptPath() {
  if (cachedScript && fs.existsSync(cachedScript)) return cachedScript;
  cachedScript = path.join(os.tmpdir(), 'bai-video-tts.ps1');
  fs.writeFileSync(cachedScript, SCRIPT.replace(/^\n/, ''), 'utf8');
  return cachedScript;
}

function runScript(file, args, timeout) {
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file].concat(args),
      { timeout, windowsHide: true, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) =>
        resolve({ err, stdout: String(stdout || ''), stderr: String(stderr || '') }),
    );
  });
}

/** Installed voice names, or [] when the platform cannot tell us. */
async function voices() {
  if (voicesCache) return voicesCache;
  if (process.platform !== 'win32') return (voicesCache = []);
  const file = path.join(os.tmpdir(), 'bai-video-voices.ps1');
  fs.writeFileSync(
    file,
    'try { Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name } } catch { }\n',
    'utf8',
  );
  const res = await runScript(file, [], 8000);
  voicesCache = res.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return voicesCache;
}

/**
 * @param {{id:string,text:string,lang:'zh'|'en',out:string,rate?:number}[]} items
 *        `out` is an absolute path inside the job directory.
 * @returns {Promise<{ok:boolean, made:string[], error?:string}>}
 */
async function synthesize(items) {
  const list = (items || []).filter((item) => item && item.text && item.out);
  if (!list.length) return { ok: true, made: [] };
  if (process.platform !== 'win32') return { ok: false, made: [], error: 'no system voices' };

  const job = {
    items: list.map((item) => ({
      id: item.id,
      text: String(item.text).slice(0, 600),
      lang: item.lang === 'zh' ? 'zh' : 'en',
      out: item.out,
      rate: Math.max(-4, Math.min(4, Number(item.rate) || 0)),
    })),
  };
  const jobFile = path.join(path.dirname(list[0].out), 'tts-job.json');
  fs.writeFileSync(jobFile, JSON.stringify(job), 'utf8');

  const res = await runScript(scriptPath(), [jobFile], 15000 + list.length * 5000);
  if (res.err && !res.stdout) {
    return { ok: false, made: [], error: String(res.err.message || res.err).slice(0, 200) };
  }
  const made = res.stdout
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return { ok: made.length > 0, made };
}

module.exports = { synthesize, voices };
