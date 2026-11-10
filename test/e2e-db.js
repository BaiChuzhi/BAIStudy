'use strict';

/**
 * The MySQL mirror, end to end, against the real server.
 *
 *   BAI_DB_PASSWORD=... npm run test:db
 *
 * Optional variables: BAI_DB_HOST (127.0.0.1), BAI_DB_PORT (3306),
 * BAI_DB_USER (root), BAI_DB_DATABASE (bai_test).
 *
 * It runs inside Electron (the db layer needs `safeStorage` and `app`), points
 * userData at a temp folder so it never touches the real config, and uses its
 * own database name — the suite creates it, fills it, reads it back and drops
 * nothing else. Exit code 2 means "no credentials, skipped".
 */

const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-db-test-'));
app.setPath('userData', USER_DATA);

const ENV = {
  host: process.env.BAI_DB_HOST || '127.0.0.1',
  port: Number(process.env.BAI_DB_PORT || 3306),
  user: process.env.BAI_DB_USER || 'root',
  password: process.env.BAI_DB_PASSWORD || '',
  database: process.env.BAI_DB_DATABASE || 'bai_test',
};

let passed = 0;
let failed = 0;

function check(name, cond, detail) {
  if (cond) {
    passed += 1;
    console.log(`PASS  ${name}${detail ? '  -> ' + detail : ''}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name}${detail ? '  -> ' + detail : ''}`);
  }
}

function fixture() {
  const now = Date.now();
  return {
    version: 2,
    profile: { name: 'Test', joinedAt: now, onboarded: true },
    settings: { lang: 'en', theme: 'light' },
    decks: [
      {
        id: 'deck-1',
        builtinKey: 'deck.en',
        color: 'sage',
        createdAt: now - 86400000,
        cards: [
          {
            id: 'c1',
            front: 'alpha',
            back: '甲',
            ease: 2.5,
            interval: 1,
            dueAt: now + 86400000,
            reps: 3,
            lapses: 0,
            lastReview: now - 3600000,
          },
          {
            id: 'c2',
            front: 'beta',
            back: '乙',
            ease: 2.3,
            interval: 0,
            dueAt: now - 1000,
            reps: 0,
            lapses: 1,
            lastReview: null,
          },
        ],
      },
      {
        id: 'deck-2',
        title: 'Design',
        color: 'sand',
        createdAt: now - 172800000,
        cards: [
          {
            id: 'c3',
            front: 'kerning',
            back: '字距',
            ease: 2.8,
            interval: 4,
            dueAt: now + 172800000,
            reps: 9,
            lapses: 2,
            lastReview: now - 7200000,
          },
        ],
      },
    ],
    sessions: [
      {
        id: 's1',
        minutes: 25,
        note: 'morning',
        completed: true,
        startedAt: now - 3600000,
        endedAt: now - 2100000,
      },
      {
        id: 's2',
        minutes: 3,
        note: '',
        completed: false,
        startedAt: now - 7200000,
        endedAt: now - 7020000,
      },
    ],
    daily: {
      [new Date(now).toISOString().slice(0, 10)]: {
        focusMin: 28,
        reviewed: 12,
        sessions: 2,
        correct: 10,
        wrong: 2,
      },
    },
    goals: [],
    notes: {},
    moods: {},
    game: { version: 2, best: 1200 },
    streak: { count: 3, lastDay: null },
  };
}

app.whenReady().then(async () => {
  if (!ENV.password) {
    console.log('SKIP  BAI_DB_PASSWORD is not set — the database suite needs credentials.');
    app.exit(2);
    return;
  }

  const db = require('../main/db');
  const pool = require('../main/db/pool');

  try {
    const before = await db.status();
    check('status works before any config', before.ok === true && before.configured === false);

    const saved = await db.save(ENV);
    check(
      'save creates the schema',
      saved.ok === true,
      `migrations ${JSON.stringify(saved.migration && saved.migration.applied)}`,
    );

    const after = await db.status();
    check(
      'status reports a live connection',
      after.connected === true,
      after.version || after.error,
    );
    check(
      'schema version is recorded',
      Boolean(after.schema && after.schema.ok && after.schema.applied.length),
      JSON.stringify(after.schema && after.schema.applied),
    );

    const data = fixture();
    const push = await db.push(data, { appVersion: '2.0.0' });
    check(
      'push mirrors the save',
      push.ok === true && push.cards === 3 && push.decks === 2,
      JSON.stringify({ cards: push.cards, decks: push.decks }),
    );

    const again = await db.push(data, { appVersion: '2.0.0' });
    check('an identical push is skipped', again.ok === true && again.skipped === true);

    const rows = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM bai_cards) AS cards,
         (SELECT COUNT(*) FROM bai_snapshots) AS snapshots,
         (SELECT COUNT(*) FROM bai_focus_sessions) AS sessions,
         (SELECT COUNT(*) FROM bai_daily) AS days`,
    );
    check(
      'rows land in the mirror tables',
      rows[0].cards === 3 && rows[0].sessions === 2 && rows[0].days === 1,
      JSON.stringify(rows[0]),
    );
    check('one snapshot per distinct payload', Number(rows[0].snapshots) === 1);

    const due = await pool.query(
      'SELECT front FROM bai_cards WHERE due_at <= NOW(3) ORDER BY front',
    );
    check(
      'due cards are queryable',
      due.length === 1 && due[0].front === 'beta',
      due.map((r) => r.front).join(','),
    );

    data.decks[1].cards[0].reps = 10;
    const third = await db.push(data, { appVersion: '2.0.0' });
    check('a changed save syncs again', third.ok === true && !third.skipped);

    const pulled = await db.pull();
    check(
      'pull returns the newest snapshot verbatim',
      pulled.ok === true && JSON.stringify(pulled.data) === JSON.stringify(data),
    );
    check(
      'pull reports the meta',
      Boolean(pulled.meta && pulled.meta.snapshotId > 0),
      JSON.stringify(pulled.meta),
    );

    const status = await db.status();
    check(
      'status counts what is there',
      Boolean(status.counts && status.counts.cards === 3),
      JSON.stringify(status.counts),
    );

    const forgot = await db.forget();
    check('forget clears the settings', forgot.ok === true);
    const gone = await db.status();
    check('status goes back to unconfigured', gone.configured === false);

    console.log(`\n--- assertions ---  ${passed} / ${passed + failed} passed`);
  } catch (err) {
    failed += 1;
    console.log('FAIL  threw: ' + (err && err.stack ? err.stack : String(err)));
  } finally {
    await pool.close().catch(() => {});
    console.log(failed === 0 ? 'RESULT: OK' : 'RESULT: FAILED');
    try {
      fs.rmSync(USER_DATA, { recursive: true, force: true });
    } catch (e) {
      /* temp dir */
    }
    app.exit(failed === 0 ? 0 : 1);
  }
});
