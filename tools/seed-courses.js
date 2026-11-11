'use strict';

/**
 * seed-courses.js — push the built-in course library into the MySQL mirror.
 *
 *   BAI_DB_PASSWORD=... node tools/seed-courses.js
 *
 * The app renders courses from the bundle in `renderer/js/content/courses/`,
 * never from MySQL: reading has to work with the server down. This script is
 * the one-way pipe that makes the same content queryable in the database —
 * it reads the exact files the renderer ships, so the two can never drift.
 *
 * Steps:
 *   1. apply `main/db/migrations/002_courses.sql` (idempotent DDL);
 *   2. upsert one row per course, one row per chapter (JSON blocks), keyed by
 *      id, with a sha256 checksum so a re-run only rewrites what changed;
 *   3. delete chapters (and courses) that no longer exist in the bundle, so
 *      removing a chapter from the JS file does not leave a ghost row.
 *
 * Environment (same names as tools/init-db.js):
 *   BAI_DB_HOST       127.0.0.1
 *   BAI_DB_PORT       3306
 *   BAI_DB_USER       bai
 *   BAI_DB_PASSWORD   (required)
 *   BAI_DB_DATABASE   bai_study
 *
 * Idempotent: a second run reports "unchanged" for every row and writes
 * nothing. Exit code 1 on failure, 0 on success.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const HOST = process.env.BAI_DB_HOST || '127.0.0.1';
const PORT = Number(process.env.BAI_DB_PORT || 3306);
const USER = process.env.BAI_DB_USER || 'bai';
const PASSWORD = process.env.BAI_DB_PASSWORD || '';
const DATABASE = process.env.BAI_DB_DATABASE || 'bai_study';

const ROOT = path.join(__dirname, '..');
const CONTENT = path.join(ROOT, 'renderer', 'js', 'content', 'courses');
const MIGRATION = path.join(ROOT, 'main', 'db', 'migrations', '002_courses.sql');

const sum = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Loads every course file in the content directory, in filename order. */
function loadCourses() {
  const files = fs
    .readdirSync(CONTENT)
    .filter((name) => name.endsWith('.js'))
    .sort();
  const courses = files.map((name) => require(path.join(CONTENT, name)));
  for (const course of courses) {
    if (!course || !course.id || !Array.isArray(course.chapters)) {
      throw new Error(`malformed course file: ${course && course.id}`);
    }
    course.chapters.forEach((chapter, i) => {
      if (!chapter.id) throw new Error(`${course.id}: chapter #${i + 1} has no id`);
      if (!Array.isArray(chapter.blocks) || !chapter.blocks.length) {
        throw new Error(`${course.id}/${chapter.id}: empty blocks`);
      }
    });
  }
  return courses;
}

async function main() {
  if (!PASSWORD) {
    console.error('Missing BAI_DB_PASSWORD (the password of the app account).');
    process.exit(1);
  }

  const courses = loadCourses();
  const chapterTotal = courses.reduce((n, c) => n + c.chapters.length, 0);
  const blockTotal = courses.reduce(
    (n, c) => n + c.chapters.reduce((m, ch) => m + ch.blocks.length, 0),
    0,
  );

  const conn = await mysql.createConnection({
    host: HOST,
    port: PORT,
    user: USER,
    password: PASSWORD,
    database: DATABASE,
    charset: 'utf8mb4',
    multipleStatements: true,
    connectTimeout: 8000,
  });

  try {
    await conn.query(fs.readFileSync(MIGRATION, 'utf8'));

    const seenCourses = [];
    let written = 0;
    let unchanged = 0;

    for (const course of courses) {
      const blockCount = course.chapters.reduce((n, ch) => n + ch.blocks.length, 0);
      const checksum = sum(course);

      const [rows] = await conn.query('SELECT checksum FROM bai_courses WHERE id = ?', [course.id]);
      const same = rows.length === 1 && rows[0].checksum === checksum;
      if (same) {
        unchanged += 1;
      } else {
        await conn.query(
          `INSERT INTO bai_courses
             (id, title, subtitle, tagline, level, icon, accent, hours,
              chapter_count, block_count, checksum, seeded_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))
           ON DUPLICATE KEY UPDATE
             title = VALUES(title), subtitle = VALUES(subtitle), tagline = VALUES(tagline),
             level = VALUES(level), icon = VALUES(icon), accent = VALUES(accent),
             hours = VALUES(hours), chapter_count = VALUES(chapter_count),
             block_count = VALUES(block_count), checksum = VALUES(checksum),
             seeded_at = VALUES(seeded_at)`,
          [
            course.id,
            course.title || course.id,
            course.subtitle || '',
            course.tagline || '',
            course.level || '',
            course.icon || 'book',
            course.accent || 'indigo',
            course.hours || 0,
            course.chapters.length,
            blockCount,
            checksum,
          ],
        );
        written += 1;
      }
      seenCourses.push(course.id);

      for (const [i, chapter] of course.chapters.entries()) {
        const chChecksum = sum(chapter);
        const [chRows] = await conn.query(
          'SELECT checksum FROM bai_course_chapters WHERE course_id = ? AND id = ?',
          [course.id, chapter.id],
        );
        if (chRows.length === 1 && chRows[0].checksum === chChecksum) {
          unchanged += 1;
          continue;
        }
        await conn.query(
          `INSERT INTO bai_course_chapters
             (course_id, id, ordinal, title, intro, blocks, takeaways, checksum, seeded_at)
           VALUES (?, ?, ?, ?, ?, CAST(? AS JSON), CAST(? AS JSON), ?, NOW(3))
           ON DUPLICATE KEY UPDATE
             ordinal = VALUES(ordinal), title = VALUES(title), intro = VALUES(intro),
             blocks = VALUES(blocks), takeaways = VALUES(takeaways),
             checksum = VALUES(checksum), seeded_at = VALUES(seeded_at)`,
          [
            course.id,
            chapter.id,
            i + 1,
            chapter.title || chapter.id,
            chapter.lead || '',
            JSON.stringify(chapter.blocks),
            JSON.stringify(chapter.takeaways || []),
            chChecksum,
          ],
        );
        written += 1;
      }
    }

    // Content that vanished from the bundle must vanish here too. Chapters go
    // first: the FK is ON DELETE CASCADE, but being explicit keeps the intent
    // readable and works even if a server was created without the cascade.
    const placeholders = seenCourses.map(() => '?').join(', ');
    const [staleCh] = await conn.query(
      `DELETE FROM bai_course_chapters WHERE course_id NOT IN (${placeholders})`,
      seenCourses,
    );
    const [staleCourse] = await conn.query(
      `DELETE FROM bai_courses WHERE id NOT IN (${placeholders})`,
      seenCourses,
    );

    console.log(
      `seeded ${courses.length} courses / ${chapterTotal} chapters / ${blockTotal} blocks ` +
        `into ${DATABASE} — wrote ${written}, unchanged ${unchanged}`,
    );
    if (staleCh.affectedRows || staleCourse.affectedRows) {
      console.log(
        `removed ${staleCourse.affectedRows} stale course(s), ${staleCh.affectedRows} chapter(s)`,
      );
    }

    const [counts] = await conn.query(
      `SELECT (SELECT COUNT(*) FROM bai_courses) AS courses,
              (SELECT COUNT(*) FROM bai_course_chapters) AS chapters,
              (SELECT COALESCE(SUM(block_count), 0) FROM bai_courses) AS blocks`,
    );
    console.log(
      `verified in db: ${counts[0].courses} courses, ${counts[0].chapters} chapters, ` +
        `${counts[0].blocks} blocks`,
    );
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  const code = err && err.code;
  const hint =
    code === 'ER_ACCESS_DENIED_ERROR'
      ? ' — 应用账号或密码不对'
      : code === 'ECONNREFUSED'
        ? ' — MySQL 没在监听，检查服务 MySQL80 是否启动'
        : code === 'ER_BAD_DB_ERROR'
          ? ' — 库不存在，先跑 node tools/init-db.js'
          : '';
  console.error(`failed: ${err && err.message}${hint}`);
  process.exit(1);
});
