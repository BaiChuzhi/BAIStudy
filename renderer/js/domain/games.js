'use strict';

/**
 * domain/games.js — the one writer for "a run just finished".
 *
 * Two destinations, on purpose:
 *
 *   1. `Store.data.games.log` — the offline mirror. It is what the records
 *      section shows when MySQL is unreachable, and it survives a restart
 *      because it rides in the normal save file.
 *   2. `games:record` — the ledger in MySQL, which is what the ranking is
 *      computed from. Failure is silent here: a lost leaderboard row must
 *      never interrupt a finished game.
 *
 * Modules call one function and do not care which of the two answered.
 */
(function () {
  /** Keep the local mirror small: it is a convenience list, not an archive. */
  const LOG_LIMIT = 40;

  function store() {
    return window.Store;
  }

  function playerName() {
    const S = store();
    const name = S && S.data && S.data.profile && S.data.profile.name;
    return (
      String(name || '')
        .trim()
        .slice(0, 64) || 'player'
    );
  }

  /**
   * @param {{slug:string, score:number, correct?:number, wrong?:number,
   *          durationMs?:number, meta?:object}} entry
   * @returns {Promise<{local:boolean, remote:boolean}>}
   */
  async function record(entry) {
    const S = store();
    const clean = {
      slug: String((entry && entry.slug) || '').slice(0, 48),
      score: Math.max(0, Math.round(Number(entry && entry.score) || 0)),
      correct: Math.max(0, Math.round(Number(entry && entry.correct) || 0)),
      wrong: Math.max(0, Math.round(Number(entry && entry.wrong) || 0)),
      durationMs: Math.max(0, Math.round(Number(entry && entry.durationMs) || 0)),
      at: new Date().toISOString(),
    };
    if (!clean.slug) return { local: false, remote: false };

    let local = false;
    if (S && S.data) {
      if (!S.data.games || !Array.isArray(S.data.games.log)) S.data.games = { log: [] };
      S.data.games.log.unshift(Object.assign({ player: playerName() }, clean));
      S.data.games.log = S.data.games.log.slice(0, LOG_LIMIT);
      try {
        S.save();
        local = true;
      } catch {
        local = false;
      }
    }

    let remote = false;
    const bridge = window.luma && window.luma.games;
    if (bridge && typeof bridge.record === 'function') {
      try {
        const res = await bridge.record(
          Object.assign(
            { player: playerName() },
            clean,
            entry && entry.meta ? { meta: entry.meta } : {},
          ),
        );
        remote = Boolean(res && res.ok);
      } catch {
        remote = false;
      }
    }
    return { local, remote };
  }

  /** Newest local runs, optionally filtered by game. */
  function log(slug) {
    const S = store();
    const rows = (S && S.data && S.data.games && S.data.games.log) || [];
    const list = Array.isArray(rows) ? rows : [];
    return (slug ? list.filter((row) => row.slug === slug) : list).slice();
  }

  window.LumaGames = { record, log, playerName };
})();
