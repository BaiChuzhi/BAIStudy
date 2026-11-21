'use strict';

/**
 * tools/gen-sfx.js — synthesise One Line Apart's hit sounds.
 *
 * The game had no audio at all, and "impact" is mostly a sound problem: a
 * health pip vanishing in silence reads as a UI update, not a blow. Rather
 * than shipping opaque audio files with unclear licensing, every cue here is
 * generated from scratch — noise, oscillators and envelopes — so the set is
 * reproducible, tiny, and tunable by editing numbers.
 *
 *   node tools/gen-sfx.js [--force] [--only hit,swing]
 *
 * Output: assets/games/code-clash/sfx/*.wav (32 kHz, 16-bit mono).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'games', 'code-clash', 'sfx');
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

/** Deterministic noise: the same seed always renders the same file. */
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
const lerp = (a, b, t) => a + (b - a) * t;

/** Exponential decay, with a short linear attack so nothing starts with a click. */
function decay(t, attack, tau) {
  if (t < attack) return t / attack;
  return Math.exp(-(t - attack) / tau);
}

/** One-pole low-pass; cheap, and enough to shape noise into a body. */
function lowpass(cutoff) {
  let y = 0;
  return (x) => {
    const a = 1 - Math.exp((-2 * Math.PI * cutoff) / RATE);
    y += a * (x - y);
    return y;
  };
}

/** Cheap comb reverb: a few decaying taps, enough to imply a room. */
function room(buf, wet) {
  const taps = [0.031, 0.047, 0.071, 0.093];
  const out = new Float32Array(buf.length);
  for (let i = 0; i < buf.length; i += 1) {
    let v = buf[i];
    for (let k = 0; k < taps.length; k += 1) {
      const d = Math.round(taps[k] * RATE);
      if (i >= d) v += buf[i - d] * wet * (0.62 - k * 0.12);
    }
    out[i] = v;
  }
  return out;
}

function normalise(buf, peak = 0.86) {
  let max = 0;
  for (let i = 0; i < buf.length; i += 1) max = Math.max(max, Math.abs(buf[i]));
  if (!max) return buf;
  const k = peak / max;
  for (let i = 0; i < buf.length; i += 1) buf[i] *= k;
  return buf;
}

function writeWav(file, samples) {
  const n = samples.length;
  const data = Buffer.alloc(44 + n * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + n * 2, 4);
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
  data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) {
    data.writeInt16LE(Math.round(clamp(samples[i]) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, data);
}

/* -------------------------------- voices -------------------------------- */

/** A blade cutting air: filtered noise sweeping up then down, plus a thin whine. */
function swing() {
  const dur = 0.24;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const rand = rng(101);
  const lpA = lowpass(600);
  const lpB = lowpass(2400);
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const k = t / dur;
    // Two moving low-passes: the band opens as the blade accelerates.
    const a = lpA(rand());
    const b = lpB(rand());
    const band = (b - a) * (0.35 + 0.65 * Math.sin(Math.PI * k));
    const whine = Math.sin(2 * Math.PI * lerp(1500, 620, k) * t) * 0.12 * Math.sin(Math.PI * k);
    out[i] = (band * 1.6 + whine) * decay(t, 0.012, dur / 3.4);
  }
  return normalise(room(out, 0.16));
}

/** The money sound: body thump, crack of contact, short room tail. */
function hit() {
  const dur = 0.36;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const rand = rng(202);
  const lp = lowpass(3200);
  let phase = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    // Pitch-dropping sine: the "thud" in the chest.
    const f = lerp(170, 48, Math.min(1, t / 0.13));
    phase += (2 * Math.PI * f) / RATE;
    const thud = Math.tanh(Math.sin(phase) * 2.2) * decay(t, 0.004, 0.075);
    // Contact noise: bright, very short.
    const crack = lp(rand()) * decay(t, 0.002, 0.028) * 0.9;
    // A metallic edge so it reads as a hit on something solid.
    const ring = Math.sin(2 * Math.PI * 1180 * t) * decay(t, 0.002, 0.045) * 0.16;
    out[i] = thud * 0.95 + crack * 0.55 + ring;
  }
  return normalise(room(out, 0.22));
}

/** Enemy swing: lower, heavier, with a growl under it. */
function enemyAttack() {
  const dur = 0.46;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const rand = rng(303);
  const lp = lowpass(900);
  let growl = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const noise = lp(rand()) * 1.4;
    const vib = 1 + 0.08 * Math.sin(2 * Math.PI * 7 * t);
    growl += (2 * Math.PI * 68 * vib) / RATE;
    const g = Math.tanh(Math.sin(growl) * 3) * 0.42;
    out[i] = (noise + g) * decay(t, 0.03, dur / 2.6);
  }
  return normalise(room(out, 0.2));
}

/** Player takes damage: duller and shorter than hitting the enemy. */
function heroHurt() {
  const dur = 0.42;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const rand = rng(404);
  const lp = lowpass(1400);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const f = lerp(130, 42, Math.min(1, t / 0.2));
    p1 += (2 * Math.PI * f) / RATE;
    p2 += (2 * Math.PI * lerp(420, 160, Math.min(1, t / 0.3))) / RATE;
    const body = Math.tanh(Math.sin(p1) * 1.8) * decay(t, 0.004, 0.1);
    const hurt = Math.sign(Math.sin(p2)) * 0.16 * decay(t, 0.01, 0.13);
    const dust = lp(rand()) * decay(t, 0.002, 0.05) * 0.5;
    out[i] = body * 0.9 + hurt + dust;
  }
  return normalise(room(out, 0.18));
}

/** Boss entrance: two detuned saws, swelling, then a short snarl. */
function bossRoar() {
  const dur = 1.15;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const rand = rng(505);
  const lp = lowpass(520);
  let a = 0;
  let b = 0;
  let c = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const swell = Math.min(1, t / 0.35) * Math.exp(-Math.max(0, t - 0.55) / 0.4);
    a += (2 * Math.PI * 52) / RATE;
    b += (2 * Math.PI * 55.5) / RATE;
    c += (2 * Math.PI * 104) / RATE;
    const saw =
      (2 / Math.PI) * Math.atan(2 * Math.sin(a)) + (2 / Math.PI) * Math.atan(2 * Math.sin(b));
    const sub = Math.sin(c) * 0.35;
    const grit = lp(rand()) * 0.5;
    out[i] = Math.tanh((saw * 0.5 + sub + grit) * 1.6) * swell;
  }
  return normalise(room(out, 0.26));
}

/** Level cleared: a short major arpeggio, square-led, with a soft tail. */
function victory() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  const step = 0.135;
  const dur = step * notes.length + 0.7;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  notes.forEach((freq, idx) => {
    const start = Math.round(idx * step * RATE);
    const len = Math.round((dur - idx * step) * RATE);
    let ph = 0;
    for (let i = 0; i < len && start + i < n; i += 1) {
      const t = i / RATE;
      ph += (2 * Math.PI * freq) / RATE;
      const sq = Math.sign(Math.sin(ph)) * 0.22;
      const tri = (2 / Math.PI) * Math.asin(Math.sin(ph)) * 0.35;
      out[start + i] += (sq + tri) * decay(t, 0.008, 0.26);
    }
  });
  return normalise(room(out, 0.3), 0.8);
}

/** Defeated: a slow minor descent, no punch — this is not a hit, it is a slump. */
function defeat() {
  const notes = [220, 174.61, 146.83, 110];
  const step = 0.24;
  const dur = step * notes.length + 0.9;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  notes.forEach((freq, idx) => {
    const start = Math.round(idx * step * RATE);
    const len = Math.round((dur - idx * step) * RATE);
    let ph = 0;
    for (let i = 0; i < len && start + i < n; i += 1) {
      const t = i / RATE;
      ph += (2 * Math.PI * freq) / RATE;
      const tone = Math.sin(ph) * 0.5 + (2 / Math.PI) * Math.asin(Math.sin(ph * 2)) * 0.14;
      out[start + i] += tone * decay(t, 0.02, 0.42);
    }
  });
  return normalise(room(out, 0.28), 0.72);
}

/** Last-ten-seconds tick: quiet, sharp, never annoying. */
function tick() {
  const dur = 0.09;
  const n = Math.round(dur * RATE);
  const out = new Float32Array(n);
  const lp = lowpass(4200);
  const rand = rng(606);
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    const click = lp(rand()) * decay(t, 0.001, 0.008) * 0.6;
    const blip = Math.sin(2 * Math.PI * 1320 * t) * decay(t, 0.001, 0.012) * 0.3;
    out[i] = click + blip;
  }
  return normalise(out, 0.5);
}

/* --------------------------------- main --------------------------------- */

const CUES = {
  swing,
  hit,
  'enemy-attack': enemyAttack,
  'hero-hurt': heroHurt,
  'boss-roar': bossRoar,
  victory,
  defeat,
  tick,
};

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
