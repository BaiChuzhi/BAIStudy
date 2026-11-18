'use strict';

/**
 * games.js — the lobby's data access layer.
 *
 * Three reads (catalog, ranking, recent) and one write (record). The rules
 * that matter:
 *
 *   - nothing here is on the critical path: an unreachable server is a normal
 *     answer (`{ ok: true, connected: false }`), never an exception, so the
 *     lobby still opens and says "local records only";
 *   - only `record()` writes, and it writes one append-only row; the local
 *     copy in the renderer is the offline mirror, not a second source of
 *     truth;
 *   - the catalog (content) is seeded lazily on the first read, so a fresh
 *     database is usable without running the seeder by hand.
 */

const crypto = require('crypto');
const pool = require('./pool');
const config = require('./config');
const migrate = require('./migrate');
const manifest = require('../games/manifest');

const sha = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Column set the renderer is allowed to see. */
const GAME_COLUMNS = 'slug, title, kind, status, module, cover, accent, sort';

async function ready() {
  await migrate.run();
}

/**
 * Write the manifest into `bai_games` when it changed.
 *
 * Content, not user data: an upsert keyed on slug keeps a database that was
 * seeded by an older build in step without touching scores. The checksum
 * makes the "did anything change" check one query instead of a diff.
 */
async function seedCatalog() {
  const rows = manifest.list();
  for (const game of rows) {
    const checksum = sha(game);
    const existing = await pool.query('SELECT checksum FROM bai_games WHERE slug = ?', [game.slug]);
    if (existing.length && existing[0].checksum === checksum) continue;
    await pool.query(
      `INSERT INTO bai_games (${GAME_COLUMNS}, plan, checksum, seeded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title), kind = VALUES(kind), status = VALUES(status),
         module = VALUES(module), cover = VALUES(cover), accent = VALUES(accent),
         sort = VALUES(sort), plan = VALUES(plan), checksum = VALUES(checksum),
         seeded_at = VALUES(seeded_at)`,
      [
        game.slug,
        game.title,
        game.kind,
        game.status,
        game.module,
        game.cover,
        game.accent,
        game.sort,
        JSON.stringify(game.plan),
        checksum,
        new Date(),
      ],
    );
  }
}

/** Per-game aggregates: how often it was played, the best score, the last run. */
async function statsBySlug() {
  const rows = await pool.query(
    `SELECT slug, COUNT(*) AS plays, MAX(score) AS best, MAX(played_at) AS last_at
       FROM bai_game_scores GROUP BY slug`,
  );
  const out = new Map();
  for (const row of rows) {
    out.set(row.slug, {
      plays: Number(row.plays) || 0,
      best: Number(row.best) || 0,
      lastAt: row.last_at ? new Date(row.last_at).toISOString() : null,
    });
  }
  return out;
}

/**
 * The library: manifest rows joined with their live numbers.
 *
 * `source` tells the renderer whether the numbers came from the server or
 * from the bundled manifest, so the UI can be honest about it.
 */
async function catalog() {
  const pub = config.readPublic();
  const games = manifest.list();
  if (!pub.configured) {
    return { ok: true, connected: false, source: 'local', code: 'NOT_CONFIGURED', games };
  }
  try {
    await ready();
    await seedCatalog();
    const rows = await pool.query(
      `SELECT ${GAME_COLUMNS}, plan FROM bai_games ORDER BY sort, slug`,
    );
    const stats = await statsBySlug();
    const merged = rows.map((row) => {
      const fallback = manifest.get(row.slug);
      const items = typeof row.plan === 'string' ? safeJson(row.plan, []) : row.plan || [];
      const stat = stats.get(row.slug) || { plays: 0, best: 0, lastAt: null };
      return {
        slug: row.slug,
        title: row.title || (fallback && fallback.title) || row.slug,
        kind: row.kind || 'word',
        status: row.status || 'planned',
        module: row.module || '',
        cover: row.cover || '',
        accent: row.accent || 'gold',
        sort: Number(row.sort) || 100,
        plan: Array.isArray(items) ? items : [],
        plays: stat.plays,
        best: stat.best,
        lastAt: stat.lastAt,
        // A manifest game that is missing from the table (a build newer than
        // the seed) still appears — the union is what the user expects.
        inManifest: Boolean(fallback),
      };
    });
    const seen = new Set(merged.map((g) => g.slug));
    for (const game of games) {
      if (!seen.has(game.slug))
        merged.push(Object.assign({}, game, { plays: 0, best: 0, lastAt: null }));
    }
    merged.sort((a, b) => a.sort - b.sort || a.slug.localeCompare(b.slug));
    return {
      ok: true,
      connected: true,
      source: 'db',
      games: merged,
      totals: {
        plays: merged.reduce((n, g) => n + (g.plays || 0), 0),
        games: merged.length,
        live: merged.filter((g) => g.status !== 'planned').length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      connected: false,
      source: 'local',
      code: err.code || 'UNREACHABLE',
      error: err.message || 'database unavailable',
      games,
    };
  }
}

/**
 * Append one finished run.
 *
 * @param {{slug:string, score:number, correct?:number, wrong?:number,
 *          durationMs?:number, player?:string, deviceId?:string,
 *          playedAt?:string|Date, meta?:object}} entry
 */
async function record(entry) {
  const pub = config.readPublic();
  const slug = String((entry && entry.slug) || '').slice(0, 48);
  if (!slug) return { ok: false, connected: false, code: 'BAD_GAME', error: 'slug is required' };
  if (!pub.configured) {
    return {
      ok: false,
      connected: false,
      code: 'NOT_CONFIGURED',
      error: 'database is not configured',
    };
  }
  const score = clampInt(entry.score, 0, 100_000_000);
  try {
    await ready();
    const result = await pool.query(
      `INSERT INTO bai_game_scores
         (slug, player, device_id, score, correct, wrong, duration_ms, meta, played_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        String(entry.player || 'player').slice(0, 64),
        String(pub.deviceId || '').slice(0, 36),
        score,
        clampInt(entry.correct, 0, 1_000_000),
        clampInt(entry.wrong, 0, 1_000_000),
        clampInt(entry.durationMs, 0, 24 * 3600 * 1000),
        entry.meta ? JSON.stringify(entry.meta) : null,
        entry.playedAt ? new Date(entry.playedAt) : new Date(),
      ],
    );
    return { ok: true, connected: true, id: Number(result.insertId) || 0 };
  } catch (err) {
    return {
      ok: false,
      connected: false,
      code: err.code || 'WRITE_FAILED',
      error: err.message || 'could not record the score',
    };
  }
}

/**
 * Top players for one game, best run per player.
 *
 * One row per player — a leaderboard of "who is best", not "who played most".
 * `plays` is kept beside the best score so the list can show both.
 */
async function ranking(slug, limit) {
  const pub = config.readPublic();
  const game = String(slug || '').slice(0, 48);
  const max = clampInt(limit || 10, 1, 50);
  if (!pub.configured) {
    return { ok: true, connected: false, source: 'local', code: 'NOT_CONFIGURED', rows: [] };
  }
  try {
    await ready();
    const rows = game
      ? await pool.query(
          `SELECT player, MAX(score) AS score, COUNT(*) AS plays, MAX(played_at) AS last_at
             FROM bai_game_scores WHERE slug = ?
            GROUP BY player ORDER BY score DESC, last_at ASC LIMIT ?`,
          [game, max],
        )
      : await pool.query(
          `SELECT player, MAX(score) AS score, COUNT(*) AS plays, MAX(played_at) AS last_at
             FROM bai_game_scores
            GROUP BY player ORDER BY score DESC, last_at ASC LIMIT ?`,
          [max],
        );
    return {
      ok: true,
      connected: true,
      source: 'db',
      slug: game,
      rows: rows.map((row, i) => ({
        rank: i + 1,
        player: row.player || 'player',
        score: Number(row.score) || 0,
        plays: Number(row.plays) || 0,
        lastAt: row.last_at ? new Date(row.last_at).toISOString() : null,
        mine: false,
      })),
    };
  } catch (err) {
    return {
      ok: false,
      connected: false,
      source: 'local',
      code: err.code || 'UNREACHABLE',
      error: err.message || 'database unavailable',
      rows: [],
    };
  }
}

/** Newest runs first — the "recent" list in the records section. */
async function recent(limit) {
  const pub = config.readPublic();
  const max = clampInt(limit || 12, 1, 50);
  if (!pub.configured) {
    return { ok: true, connected: false, source: 'local', code: 'NOT_CONFIGURED', rows: [] };
  }
  try {
    await ready();
    const rows = await pool.query(
      `SELECT id, slug, player, score, correct, wrong, duration_ms, played_at
         FROM bai_game_scores ORDER BY played_at DESC, id DESC LIMIT ?`,
      [max],
    );
    return {
      ok: true,
      connected: true,
      source: 'db',
      rows: rows.map((row) => ({
        id: Number(row.id),
        slug: row.slug,
        player: row.player || 'player',
        score: Number(row.score) || 0,
        correct: Number(row.correct) || 0,
        wrong: Number(row.wrong) || 0,
        durationMs: Number(row.duration_ms) || 0,
        at: row.played_at ? new Date(row.played_at).toISOString() : null,
      })),
    };
  } catch (err) {
    return {
      ok: false,
      connected: false,
      source: 'local',
      code: err.code || 'UNREACHABLE',
      error: err.message || 'database unavailable',
      rows: [],
    };
  }
}

function clampInt(value, min, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function safeJson(text, fallback) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

module.exports = { catalog, record, ranking, recent, seedCatalog };
