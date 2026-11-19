'use strict';

/**
 * course-stats.js — how big is a course, really.
 *
 *   node tools/course-stats.js               # every course in the bundle
 *   node tools/course-stats.js python java   # just these
 *
 * Counts the things the brief cares about: characters of running text (paragraphs,
 * headings, notes, list items, table cells, exercises), code lines, chapters and
 * code blocks. A course that claims "100k characters" but is 80% `table` rows does
 * not pass this check, and that is the point.
 *
 * Chinese characters count as one each; so does a Latin letter. Whitespace is not
 * counted except inside code, where only non-blank lines count as "lines".
 */

const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'renderer', 'js', 'content', 'courses');
const only = process.argv.slice(2);

function stats(course) {
  let prose = 0;
  let codeChars = 0;
  let codeLines = 0;
  let blocks = 0;
  let codes = 0;
  const perChapter = [];

  const add = (text) => {
    if (typeof text === 'string') prose += text.replace(/\s/g, '').length;
  };

  for (const chapter of course.chapters || []) {
    let chapterProse = 0;
    add(chapter.lead);
    for (const item of chapter.takeaways || []) add(item);
    for (const block of chapter.blocks || []) {
      blocks += 1;
      if (block.t === 'code') {
        codes += 1;
        const code = String(block.code || '');
        codeChars += code.replace(/\s/g, '').length;
        codeLines += code.split('\n').filter((line) => line.trim()).length;
        add(block.title);
      } else if (block.t === 'list') {
        for (const item of block.items || []) add(item);
      } else if (block.t === 'table') {
        for (const cell of block.head || []) add(cell);
        for (const row of block.rows || []) for (const cell of row) add(cell);
      } else {
        add(block.text);
        add(block.title);
      }
      if (block.t !== 'code') chapterProse += 1;
    }
    perChapter.push({ id: chapter.id, prose: chapterProse });
  }

  return {
    id: course.id,
    title: course.title,
    chapters: (course.chapters || []).length,
    blocks,
    codes,
    prose,
    codeChars,
    codeLines,
    total: prose + codeChars,
    target: Number(course.target) || 0,
  };
}

function load(file) {
  const mod = require(path.join(DIR, file));
  return mod;
}

const files = fs.readdirSync(DIR, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory()
    ? fs
        .readdirSync(path.join(DIR, entry.name))
        .filter((f) => f.endsWith('.js'))
        .map((f) => path.join(entry.name, f))
    : entry.name.endsWith('.js')
      ? [entry.name]
      : [],
);
const rows = [];
for (const file of files) {
  const course = load(file);
  if (only.length && !only.includes(course.id)) continue;
  rows.push(stats(course));
}

const pad = (value, width) => String(value).padStart(width);
console.log('course            chapters  blocks  code   prose(chars)  code(chars)   total');
for (const row of rows) {
  console.log(
    `${row.id.padEnd(18)}${pad(row.chapters, 8)}${pad(row.blocks, 8)}${pad(row.codes, 6)}` +
      `${pad(row.prose, 14)}${pad(row.codeChars, 13)}${pad(row.total, 9)}`,
  );
}
for (const row of rows) {
  // Only the long courses carry a target; a translation or a short reference
  // course is measured, not graded against a number it never aimed for.
  const verdict = row.target
    ? row.total >= row.target
      ? 'target reached'
      : `needs ${row.target - row.total} more`
    : 'reference course';
  console.log(
    `${row.id}: ${row.total} chars (${row.chapters} chapters, ${row.codes} code blocks) — ${verdict}`,
  );
}
