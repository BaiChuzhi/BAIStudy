'use strict';
/**
 * TEMPORARY probe — measures the ADR-001 T1..T44 scenarios that belong to the
 * renderer/pure layer against the CURRENT implementation, so I know which
 * invariants can be asserted green today and which are real gaps.
 */
const { loadDomain, toPlain } = require('./unit/helpers/load-domain.js');

const results = [];
const record = (id, desc, ok, detail) => {
  results.push({ id, desc, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${desc}${detail ? '  -> ' + detail : ''}`);
};

const mk = (loaded, opts) => loadDomain(['srs.js', 'store.js'], Object.assign({ now: 1700000000000 }, opts || {}, { loaded }));

(async () => {
  /* ---------------- T20 migration chain integrity ---------------- */
  {
    const ctx = mk(null);
    const M = ctx.window.Store.migrations;
    const current = M.CURRENT_VERSION;
    const keys = Object.keys(M.MIGRATIONS).map(Number).sort((a, b) => a - b);
    const expected = [];
    for (let v = 1; v < current; v += 1) expected.push(v);
    record('T20', 'the migration chain has no gap and ends at CURRENT_VERSION',
      JSON.stringify(keys) === JSON.stringify(expected) && current > 1,
      `keys=${JSON.stringify(keys)} current=${current}`);
  }

  /* ---------------- T22 version as a string / null ---------------- */
  for (const bad of ['1', null, '2']) {
    const ctx = mk({ version: bad, profile: { name: 'Aria' } });
    const data = toPlain(await ctx.window.Store.load());
    record('T22', `version ${JSON.stringify(bad)} is treated as v1 and migrated, not corrupt`,
      ctx.window.Store.status !== 'corrupt' && data.version === ctx.window.Store.version,
      `status=${ctx.window.Store.status} version=${data.version}`);
  }

  /* ---------------- T25 migration guard ---------------- */
  {
    const ctx = mk({ version: 1, decks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });
    // A guard that trips when the deck count shrinks: migrate a v1 save whose
    // decks are already reduced by the v2 rule.
    let guardTripped = false;
    try {
      const M = ctx.window.Store.migrations;
      const bad = M.runMigrations({ version: 1, decks: [{ id: 'a' }] });
      guardTripped = bad === null || bad === undefined;
    } catch (err) {
      guardTripped = true;
    }
    record('T25', 'a migration that would shrink the decks is refused',
      guardTripped, 'guardTripped=' + guardTripped);
  }

  /* ---------------- T28 programs.version disappears ---------------- */
  {
    const ctx = loadDomain(['srs.js', 'store.js', 'programs.js'], {
      now: 1700000000000,
      loaded: { version: 1, programs: { version: 1, credentials: [] } },
    });
    const data = toPlain(await ctx.window.Store.load());
    record('T28', 'the slice version is removed by the migration and does not come back',
      data.programs && data.programs.version === undefined,
      'programs.version=' + JSON.stringify(data.programs && data.programs.version));
  }

  /* ---------------- T29 data.game.version is untouched ---------------- */
  {
    const ctx = mk({ version: 1, game: { version: 2, best: 500 } });
    const data = toPlain(await ctx.window.Store.load());
    record('T29', 'the migration does not touch data.game.version',
      data.game.version === 2, 'game.version=' + data.game.version);
  }

  /* ---------------- T34 save() resolves true / false ---------------- */
  {
    const ctx = mk(null);
    await ctx.window.Store.load();
    const ok = await ctx.window.Store.save(true);
    record('T34', 'a successful save resolves true', ok === true, 'resolved=' + ok);
  }

  /* ---------------- T35 ten saves while corrupt leave the file alone ---- */
  {
    const ctx = mk({ status: 'corrupt', data: null, error: 'boom' });
    await ctx.window.Store.load();
    for (let i = 0; i < 10; i += 1) await ctx.window.Store.save(true);
    record('T35', 'ten saves while corrupt are all refused',
      ctx.window.Store.saveState === 'error' && ctx.window.Store.writeBlocked === true,
      `saveState=${ctx.window.Store.saveState} writeBlocked=${ctx.window.Store.writeBlocked}`);
  }

  /* ---------------- T36 recovered state allows writing ---------------- */
  {
    const ctx = mk({ status: 'recovered', data: { version: 2, decks: [] }, recoveredFrom: 'C:/x/.bak1' });
    await ctx.window.Store.load();
    const ok = await ctx.window.Store.save(true);
    record('T36', 'a recovered save can be written again',
      ctx.window.Store.status === 'recovered' && ok === true,
      `status=${ctx.window.Store.status} save=${ok}`);
  }

  /* ---------------- T37 reset() in recovery mode ---------------- */
  {
    const ctx = mk({ status: 'recovered', data: { version: 2, decks: [] }, recoveredFrom: 'C:/x/.bak1' });
    await ctx.window.Store.load();
    let threw = null;
    try { ctx.window.Store.reset(); } catch (err) { threw = String(err && err.message); }
    record('T37', 'reset() in recovery mode unblocks, archives and writes the seed',
      threw === null && ctx.window.Store.writeBlocked === false,
      `threw=${threw} writeBlocked=${ctx.window.Store.writeBlocked} status=${ctx.window.Store.status}`);
  }

  /* ---------------- T38 localStorage mode ---------------- */
  {
    const ctx = loadDomain(['srs.js', 'store.js'], { now: 1700000000000 });
    ctx.window.localStorage._data['luma.study.v1'] = JSON.stringify({ version: 1, profile: { name: 'Aria' } });
    const data = toPlain(await ctx.window.Store.load());
    record('T38a', 'the localStorage path migrates a v1 save like the desktop path',
      data.version === ctx.window.Store.version && data.profile.name === 'Aria',
      `version=${data.version} name=${data.profile.name}`);

    const ctx2 = loadDomain(['srs.js', 'store.js'], { now: 1700000000000 });
    ctx2.window.localStorage._data['luma.study.v1'] = JSON.stringify({ version: 2, decks: 'oops' });
    await ctx2.window.Store.load();
    record('T38b', 'a wrongly shaped localStorage save is treated as damage',
      ctx2.window.Store.status === 'corrupt',
      'status=' + ctx2.window.Store.status);
  }

  /* ---------------- T30/T22 soft fields vs critical fields ------------ */
  {
    const soft = { settings: 'oops', profile: 'oops', game: 'oops', streak: 'oops', goals: 'oops' };
    const ctx = mk({ version: 2, ...soft });
    const data = toPlain(await ctx.window.Store.load());
    record('SOFT', 'a wrongly typed preference field is default-filled, not judged corrupt',
      ctx.window.Store.status !== 'corrupt',
      `status=${ctx.window.Store.status} settings.lang=${data.settings && data.settings.lang}`);
  }

  console.log('\n==== SUMMARY ====');
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} scenarios already satisfied`);
  for (const f of failed) console.log(`  MISSING: ${f.id}  ${f.desc}  (${f.detail})`);
})();
