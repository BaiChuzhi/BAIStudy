-- 002_courses.sql — the built-in course library, mirrored into MySQL.
--
-- These tables are CONTENT, not user data: every device sees the same four
-- courses, so they carry no `device_id` and they are NOT part of the snapshot
-- push (see main/db/sync.js). Rows are written by `node tools/seed-courses.js`,
-- which is the only thing that ever inserts here.
--
-- Why mirror at all, if the app renders from the bundle in
-- renderer/js/content/courses/? Because the reading path must survive a dead
-- server (local-first), while the library should still be queryable — joining
-- chapters, counting code blocks, feeding a future "search inside courses",
-- or syncing content to another machine without shipping a new build.
--
-- `blocks` and `takeaways` are JSON rather than a third normal form: the
-- renderer consumes them as an ordered array of discriminated blocks, and
-- splitting those into rows would only add a join and lose the ordering that
-- is the whole point (docs/courses-content-schema.md).

CREATE TABLE IF NOT EXISTS bai_courses (
  id            VARCHAR(64)       NOT NULL,
  title         VARCHAR(120)      NOT NULL,
  subtitle      VARCHAR(200)      NOT NULL DEFAULT '',
  tagline       VARCHAR(300)      NOT NULL DEFAULT '',
  level         VARCHAR(24)       NOT NULL DEFAULT '',
  icon          VARCHAR(32)       NOT NULL DEFAULT 'book',
  accent        VARCHAR(24)       NOT NULL DEFAULT 'indigo',
  hours         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  chapter_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  block_count   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  checksum      CHAR(64)          NOT NULL,
  seeded_at     DATETIME(3)       NOT NULL,
  PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS bai_course_chapters (
  course_id VARCHAR(64)       NOT NULL,
  id        VARCHAR(64)       NOT NULL,
  ordinal   SMALLINT UNSIGNED NOT NULL,
  title     VARCHAR(160)      NOT NULL,
  intro     VARCHAR(400)      NOT NULL DEFAULT '',
  blocks    JSON              NOT NULL,
  takeaways JSON              NOT NULL,
  checksum  CHAR(64)          NOT NULL,
  seeded_at DATETIME(3)       NOT NULL,
  PRIMARY KEY (course_id, id),
  KEY idx_course_chapters_order (course_id, ordinal),
  CONSTRAINT fk_course_chapters_course FOREIGN KEY (course_id)
    REFERENCES bai_courses (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
