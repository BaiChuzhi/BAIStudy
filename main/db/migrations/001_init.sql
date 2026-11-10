-- Luma Study · MySQL mirror, schema v1
--
-- The app stays local-first: the JSON save in %APPDATA% is still the source of
-- truth and every read path works without this database. These tables are a
-- *mirror* written by the sync job, so the user can open Navicat and ask
-- questions the app never asks — how many cards are due next week, which deck
-- you neglect, how many minutes you actually focus per day.
--
-- Every table is keyed by device_id: two machines pushing to one database stay
-- separate unless a snapshot is restored on purpose.
--
-- card `interval` is a reserved word in MySQL 8, hence interval_days.

CREATE TABLE IF NOT EXISTS bai_devices (
  id             CHAR(36)     NOT NULL,
  name           VARCHAR(120) NOT NULL,
  platform       VARCHAR(32)  NOT NULL,
  app_version    VARCHAR(32)  NOT NULL,
  schema_version INT          NOT NULL,
  created_at     DATETIME(3)  NOT NULL,
  last_sync_at   DATETIME(3)  NULL,
  PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_snapshots (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id      CHAR(36)  NOT NULL,
  schema_version INT       NOT NULL,
  checksum       CHAR(64)  NOT NULL,
  payload_size   INT UNSIGNED NOT NULL,
  payload        LONGTEXT  NOT NULL,
  created_at     DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_snapshots_device (device_id, created_at),
  CONSTRAINT fk_snapshots_device FOREIGN KEY (device_id)
    REFERENCES bai_devices (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_sync_runs (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id    CHAR(36) NOT NULL,
  direction    ENUM('push', 'pull') NOT NULL,
  status       ENUM('ok', 'failed') NOT NULL,
  schema_version INT NOT NULL,
  decks        INT NOT NULL DEFAULT 0,
  cards        INT NOT NULL DEFAULT 0,
  sessions     INT NOT NULL DEFAULT 0,
  days         INT NOT NULL DEFAULT 0,
  bytes        INT NOT NULL DEFAULT 0,
  duration_ms  INT NOT NULL DEFAULT 0,
  error        VARCHAR(500) NULL,
  created_at   DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_runs_device (device_id, created_at),
  CONSTRAINT fk_runs_device FOREIGN KEY (device_id)
    REFERENCES bai_devices (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_decks (
  device_id   CHAR(36)    NOT NULL,
  id          VARCHAR(64) NOT NULL,
  title       VARCHAR(200) NOT NULL DEFAULT '',
  builtin_key VARCHAR(64)  NULL,
  color       VARCHAR(16)  NULL,
  created_at  DATETIME(3)  NULL,
  card_count  INT          NOT NULL DEFAULT 0,
  due_count   INT          NOT NULL DEFAULT 0,
  updated_at  DATETIME(3)  NOT NULL,
  PRIMARY KEY (device_id, id),
  CONSTRAINT fk_decks_device FOREIGN KEY (device_id)
    REFERENCES bai_devices (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_cards (
  device_id     CHAR(36)    NOT NULL,
  id            VARCHAR(64) NOT NULL,
  deck_id       VARCHAR(64) NOT NULL,
  front         TEXT        NOT NULL,
  back          TEXT        NOT NULL,
  ease          DECIMAL(4, 2) NOT NULL DEFAULT 2.50,
  interval_days INT         NOT NULL DEFAULT 0,
  due_at        DATETIME(3) NULL,
  reps          INT         NOT NULL DEFAULT 0,
  lapses        INT         NOT NULL DEFAULT 0,
  last_review   DATETIME(3) NULL,
  updated_at    DATETIME(3) NOT NULL,
  PRIMARY KEY (device_id, id),
  KEY idx_cards_deck (device_id, deck_id),
  KEY idx_cards_due (device_id, due_at),
  CONSTRAINT fk_cards_device FOREIGN KEY (device_id)
    REFERENCES bai_devices (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_focus_sessions (
  device_id  CHAR(36)    NOT NULL,
  id         VARCHAR(64) NOT NULL,
  minutes    INT         NOT NULL DEFAULT 0,
  note       VARCHAR(500) NOT NULL DEFAULT '',
  completed  TINYINT(1)  NOT NULL DEFAULT 0,
  started_at DATETIME(3) NULL,
  ended_at   DATETIME(3) NULL,
  PRIMARY KEY (device_id, id),
  KEY idx_sessions_ended (device_id, ended_at),
  CONSTRAINT fk_sessions_device FOREIGN KEY (device_id)
    REFERENCES bai_devices (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_daily (
  device_id  CHAR(36) NOT NULL,
  day        DATE     NOT NULL,
  focus_min  INT      NOT NULL DEFAULT 0,
  reviewed   INT      NOT NULL DEFAULT 0,
  sessions   INT      NOT NULL DEFAULT 0,
  correct    INT      NOT NULL DEFAULT 0,
  wrong      INT      NOT NULL DEFAULT 0,
  PRIMARY KEY (device_id, day),
  CONSTRAINT fk_daily_device FOREIGN KEY (device_id)
    REFERENCES bai_devices (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
