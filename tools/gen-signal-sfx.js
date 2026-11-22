'use strict';

/**
 * tools/gen-signal-sfx.js — synthesise Signal Maze's circuit sounds.
 *
 * Same reasoning as the battle set: every cue is built from oscillators and
 * noise here, so the files are reproducible, tiny, and free of licensing
 * questions. The palette is deliberately drier than the battle one — clicks,
 * pings and a relay thunk instead of impacts.
 *
 *   node tools/gen-signal-sfx.js [--force] [--only place,pass]
 *
 * Output: assets/games/signal-maze/sfx/*.wav (32 kHz, 16-bit mono).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'games', 'signal-maze', 'sfx');
const RATE = 32000;

const argv = process.argv.slice(2);
const force = argv.includes('--force');
const onlyAt = argv.indexOf('--only');
const only =
  onlyAt > -1
    ? String(argv[onlyAt + 1] || '')
        .split(',')
        .filter(Boolean)
    : null;

/* ------------------------------- helpers -------------------------------- */

/** Deterministic noise, so a rebuild produces byte-identical files. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v) => Math.max(-1, Math.min(1, v));

function decay(t, attack, tau) {
  if (t < attack) return t / attack;
  return Math.exp(-(t - attack) / tau);
}

function lowpass(cutoff) {
  let y = 0;
  return (x) => {
    const a = 1 - Math.exp((-2 * Math.PI * cutoff) / RATE);
    y += a * (x - y);
    return y;
  };
}

function normalise(buf, target) {
  let peak = 0;
  for (let i = 0; i < buf.length; i += 1) peak = Math.max(peak, Math.abs(buf[i]));
  if (!peak) return buf;
  const k = target / peak;
  for (let i = 0; i < buf.length; i += 1) buf[i] = clamp(buf[i] * k);
  return buf;
}

/** A few decaying taps: enough to imply a small room. */
function room(buf, wet) {
  const taps = [0.023, 0.037, 0.059];
  const out = new Float32Array(buf.length);
  for (let i = 0; i < buf.length; i += 1) {
    let v = buf[i];
    taps.forEach((d, k) => {
      const j = i - Math.round(d * RATE);
      if (j >= 0) v += buf[j] * wet * (0.6 - k * 0.15);
    });
    out[i] = v;
  }
  return out;
}

function writeWav(file, buf) {
  const data = Buffer.alloc(44 + buf.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + buf.length * 2, 4);
  data.write('WAVE', 8);
  data.write('fmt ', 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(buf.length * 2, 40);
  for (let i = 0; i < buf.length; i += 1) {
    data.writeInt16LE(Math.round(clamp(buf[i]) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, data);
}

/* --------------------------------- cues --------------------------------- */

/** Placing a tile: ceramic click, then a short amber ping. */
function place() {
  const dur = 0.34;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const lp = lowpass(3600);
  const rand = rng(11);
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const click = lp(rand()) * decay(t, 0.001, 0.01) * 0.55;
    const ping =
      Math.sin(2 * Math.PI * 660 * t) * decay(t, 0.004, 0.09) * 0.32 +
      Math.sin(2 * Math.PI * 990 * t) * decay(t, 0.004, 0.06) * 0.14;
    out[i] = click + ping;
  }
  return normalise(room(out, 0.16), 0.62);
}

/** Connecting a wire: a rising two-step ping, like a patch cable seating. */
function wire() {
  const dur = 0.3;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const f = t < 0.07 ? 520 : 780;
    ph += (2 * Math.PI * f) / RATE;
    out[i] = Math.sin(ph) * decay(t, 0.006, 0.1) * 0.5;
  }
  return normalise(room(out, 0.14), 0.55);
}

/** One clock tick: dry, quiet, used under the waveform beats. */
function clock() {
  const dur = 0.1;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const lp = lowpass(4800);
  const rand = rng(23);
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    out[i] =
      lp(rand()) * decay(t, 0.001, 0.008) * 0.6 +
      Math.sin(2 * Math.PI * 1560 * t) * decay(t, 0.001, 0.014) * 0.22;
  }
  return normalise(out, 0.45);
}

/** Mismatch: a short descending buzz, not a cartoon error horn. */
function fail() {
  const dur = 0.62;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  let ph = 0;
  const lp = lowpass(900);
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const f = 240 - 70 * Math.min(1, t / 0.5);
    ph += (2 * Math.PI * f) / RATE;
    const square = Math.tanh(Math.sin(ph) * 3.2) * 0.4;
    const body = lp(square) * decay(t, 0.01, 0.24);
    out[i] = body;
  }
  return normalise(room(out, 0.12), 0.5);
}

/** All cases pass: a clean rising arpeggio with a little room. */
function pass() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  const step = 0.11;
  const dur = step * notes.length + 0.9;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  notes.forEach((freq, idx) => {
    const start = Math.round(idx * step * RATE);
    const len = Math.round((dur - idx * step) * RATE);
    for (let i = 0; i < len && start + i < n; i += 1) {
      const t = i / RATE;
      const tone =
        Math.sin(2 * Math.PI * freq * t) * 0.46 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.1;
      out[start + i] += tone * decay(t, 0.008, 0.3);
    }
  });
  return normalise(room(out, 0.24), 0.62);
}

/* --------------------------------- main --------------------------------- */

const CUES = { place, wire, clock, fail, pass };

fs.mkdirSync(OUT, { recursive: true });

let wrote = 0;
for (const [name, render] of Object.entries(CUES)) {
  if (only && !only.includes(name)) continue;
  const file = path.join(OUT, `${name}.wav`);
  if (fs.existsSync(file) && !force) {
    console.log(`skip     ${name}.wav`);
    continue;
  }
  const buf = render();
  writeWav(file, buf);
  wrote += 1;
  console.log(
    `ok       ${name}.wav — ${(buf.length / RATE).toFixed(2)}s, ` +
      `${Math.round(fs.statSync(file).size / 1024)} KB`,
  );
}
if (!wrote) console.log('nothing to do');
