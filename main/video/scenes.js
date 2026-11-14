'use strict';

/**
 * scenes.js — turn a render request into something ffmpeg can be told.
 *
 * The renderer owns *content* (which cards, which chapter); this file owns
 * *shape*: how long a scene lasts, how wide a line may be before it has to
 * wrap, and which values are even allowed. It is deliberately pure — no fs, no
 * child_process, no electron — so `test/unit/video-scenes.test.js` can drive
 * every rule without a window.
 */

const LIMITS = {
  scenes: 40,
  title: 120,
  kicker: 80,
  body: 400,
  foot: 80,
  seconds: [2.5, 16],
  totalSeconds: 10 * 60, // a full-length film; 40 scenes × 16 s would exceed it
};

const SIZES = {
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
};

class VideoError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'VideoError';
    this.code = code;
  }
}

/** Width in "characters" — a CJK glyph is about twice a Latin one. */
function units(ch) {
  const code = ch.codePointAt(0) || 0;
  if (
    code >= 0x1100 &&
    (code <= 0x115f ||
      (code >= 0x2e80 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6))
  ) {
    return 1;
  }
  return code === 32 ? 0.42 : 0.52;
}

function measure(text) {
  let sum = 0;
  for (const ch of String(text || '')) sum += units(ch);
  return sum;
}

/**
 * Wrap to a fixed visual width, preferring spaces when the text has them.
 * Long CJK lines break anywhere; a Latin word longer than the line is left
 * intact rather than hyphenated (a broken word reads worse than a wide line).
 */
function wrap(text, maxUnits, maxLines) {
  const limit = maxUnits || 26;
  const cap = maxLines || 4;
  const src = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!src) return [];

  const words = src.includes(' ') ? src.split(' ') : null;
  const lines = [];
  let line = '';

  const push = () => {
    if (line) lines.push(line);
    line = '';
  };

  if (words) {
    for (const word of words) {
      const next = line ? line + ' ' + word : word;
      if (measure(next) > limit && line) {
        push();
        line = word;
      } else {
        line = next;
      }
    }
    push();
  } else {
    for (const ch of src) {
      if (measure(line + ch) > limit && line) push();
      line += ch;
    }
    push();
  }

  if (lines.length > cap) {
    const kept = lines.slice(0, cap);
    kept[cap - 1] = kept[cap - 1].replace(/[，。；、,.;]$/, '') + '…';
    return kept;
  }
  return lines;
}

function clamp(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clean(value, max) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/**
 * @param {object} payload  { kind, title, subtitle, size, fps, voice, scenes[] }
 * @returns {{kind:string,title:string,subtitle:string,width:number,height:number,
 *   fps:number,voice:boolean,scenes:object[],seconds:number}}
 */
function normalize(payload) {
  const src = payload && typeof payload === 'object' ? payload : {};
  const size = SIZES[src.size] ? src.size : '720p';
  const fps = [25, 30].includes(Number(src.fps)) ? Number(src.fps) : 25;
  const list = Array.isArray(src.scenes) ? src.scenes : [];
  if (!list.length) throw new VideoError('EMPTY', 'a video needs at least one scene');
  if (list.length > LIMITS.scenes) throw new VideoError('TOO_MANY', 'too many scenes');

  const scenes = list.map((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const title = clean(item.title, LIMITS.title);
    if (!title) throw new VideoError('BAD_SCENE', 'scene ' + (index + 1) + ' has no title');
    const seconds = clamp(item.seconds, LIMITS.seconds[0], LIMITS.seconds[1], 4.2);
    return {
      title,
      kicker: clean(item.kicker, LIMITS.kicker),
      body: clean(item.body, LIMITS.body),
      foot: clean(item.foot, LIMITS.foot),
      speak: clean(item.speak === undefined ? title : item.speak, LIMITS.body),
      seconds: Math.round(seconds * 10) / 10,
    };
  });

  const total = scenes.reduce((sum, s) => sum + s.seconds, 0);
  if (total > LIMITS.totalSeconds) throw new VideoError('TOO_LONG', 'the video is too long');

  return {
    kind: ['words', 'chapter', 'mix'].includes(src.kind) ? src.kind : 'chapter',
    title: clean(src.title, LIMITS.title) || scenes[0].title,
    subtitle: clean(src.subtitle, LIMITS.title),
    width: SIZES[size].width,
    height: SIZES[size].height,
    fps,
    voice: src.voice !== false,
    scenes,
    seconds: Math.round(total * 10) / 10,
  };
}

/** `Array<{title, seconds}>` → the total length in seconds. */
function totalSeconds(scenes) {
  return (scenes || []).reduce((sum, s) => sum + (Number(s.seconds) || 0), 0);
}

/** A title that is safe on every filesystem, and short enough to read. */
function slug(title) {
  const base = String(title || 'lesson')
    // eslint-disable-next-line no-control-regex -- stripping control chars is the point
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return base || 'lesson';
}

module.exports = { normalize, wrap, measure, totalSeconds, slug, VideoError, LIMITS, SIZES };
