-- 003_games.sql — the game catalog and the score ledger.
--
-- Two different kinds of data live here, and they are treated differently:
--
--   bai_games        CONTENT. The same rows on every machine, seeded from
--                    main/games/manifest.js by `tools/seed-games.js` (and
--                    lazily on first connect). No device_id, not part of the
--                    snapshot push.
--
--   bai_game_scores  USER DATA. Append-only: one row per finished run. It is
--                    never updated, so a disputed score can always be traced
--                    back to the run that produced it. The lobby's ranking and
--                    history sections read from here; when the server is
--                    unreachable the renderer shows the local log instead and
--                    says so.
--
-- Why scores are not folded into the JSON snapshot: a leaderboard is a query
-- ("top 20 by player for one game"), and a JSON blob in a single row cannot
-- answer it without loading every snapshot. The snapshot still owns the
-- offline copy (renderer/js/domain/games.js keeps the last runs).

CREATE TABLE IF NOT EXISTS bai_games (
  slug       VARCHAR(48)       NOT NULL,
  title      VARCHAR(120)      NOT NULL DEFAULT '',
  kind       VARCHAR(32)       NOT NULL DEFAULT 'word',
  status     VARCHAR(16)       NOT NULL DEFAULT 'planned', -- live | beta | planned
  module     VARCHAR(48)       NOT NULL DEFAULT '',
  cover      VARCHAR(160)      NOT NULL DEFAULT '',
  accent     VARCHAR(24)       NOT NULL DEFAULT 'gold',
  sort       SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  plan       JSON              NOT NULL,
  checksum   CHAR(64)          NOT NULL,
  seeded_at  DATETIME(3)       NOT NULL,
  PRIMARY KEY (slug),
  KEY idx_games_order (sort, slug)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_game_scores (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug        VARCHAR(48)     NOT NULL,
  player      VARCHAR(64)     NOT NULL DEFAULT '',
  device_id   CHAR(36)        NOT NULL DEFAULT '',
  score       INT             NOT NULL DEFAULT 0,
  correct     INT UNSIGNED    NOT NULL DEFAULT 0,
  wrong       INT UNSIGNED    NOT NULL DEFAULT 0,
  duration_ms INT UNSIGNED    NOT NULL DEFAULT 0,
  meta        JSON            NULL,
  played_at   DATETIME(3)     NOT NULL,
  PRIMARY KEY (id),
  KEY idx_scores_rank (slug, score DESC, played_at),
  KEY idx_scores_recent (played_at),
  KEY idx_scores_player (player, slug, score DESC)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- The catalog row for a game is written by the seeder, but a score may be
-- recorded by a newer build before the seeder ran (dev machines, a rolled
-- back content update). Recording must not fail for that reason, so the
-- constraint is intentionally absent: `bai_games` is metadata, not a parent
-- whose lifecycle the ledger should inherit.
