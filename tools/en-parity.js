'use strict';
/**
 * Structural parity check: every English chapter must match its Chinese
 * counterpart block for block. Run after inserting translated fragments.
 *
 *   node tools/en-parity.js python [java ...]
 */
const path = require('path');

const ids = process.argv.slice(2);
if (!ids.length) ids.push('python');

let failed = false;
for (const id of ids) {
  const zhPath = path.join(__dirname, '..', 'renderer', 'js', 'content', 'courses', `${id}.js`);
  const enPath = path.join(
    __dirname,
    '..',
    'renderer',
    'js',
    'content',
    'courses',
    'en',
    `${id}.js`,
  );
  const zh = require(zhPath);
  const en = require(enPath);

  const problems = [];
  const zhById = new Map(zh.chapters.map((c) => [c.id, c]));

  en.chapters.forEach((chapter, index) => {
    const source = zhById.get(chapter.id);
    if (!source) {
      problems.push(`#${index + 1} ${chapter.id}: no Chinese chapter with that id`);
      return;
    }
    if (source.blocks.length !== chapter.blocks.length) {
      problems.push(
        `${chapter.id}: ${source.blocks.length} blocks (zh) vs ${chapter.blocks.length} (en)`,
      );
      return;
    }
    if (source.takeaways.length !== chapter.takeaways.length) {
      problems.push(
        `${chapter.id}: takeaways ${source.takeaways.length} vs ${chapter.takeaways.length}`,
      );
    }
    source.blocks.forEach((block, i) => {
      const other = chapter.blocks[i];
      if (block.t !== other.t) problems.push(`${chapter.id}[${i}]: type ${block.t} vs ${other.t}`);
      if (block.t === 'code' && block.lang !== other.lang) {
        problems.push(`${chapter.id}[${i}]: lang ${block.lang} vs ${other.lang}`);
      }
      if (block.t === 'note' && block.tone !== other.tone) {
        problems.push(`${chapter.id}[${i}]: tone ${block.tone} vs ${other.tone}`);
      }
      if (block.t === 'list' && block.items.length !== other.items.length) {
        problems.push(`${chapter.id}[${i}]: list ${block.items.length} vs ${other.items.length}`);
      }
      if (block.t === 'table') {
        if (block.rows.length !== other.rows.length) {
          problems.push(`${chapter.id}[${i}]: rows ${block.rows.length} vs ${other.rows.length}`);
        } else if (block.head.length !== other.head.length) {
          problems.push(`${chapter.id}[${i}]: cols ${block.head.length} vs ${other.head.length}`);
        }
      }
    });
  });

  const zhOrder = zh.chapters.map((c) => c.id);
  const enOrder = en.chapters.map((c) => c.id);
  const missing = zhOrder.filter((x) => !enOrder.includes(x));
  const extra = enOrder.filter((x) => !zhOrder.includes(x));
  if (missing.length) problems.push(`missing: ${missing.join(',')}`);
  if (extra.length) problems.push(`not in source: ${extra.join(',')}`);
  const orderDiffers =
    enOrder.filter((x) => zhOrder.includes(x)).join() !==
    zhOrder.filter((x) => enOrder.includes(x)).join();
  if (orderDiffers) problems.push('chapter order differs from the Chinese edition');

  const chars = en.chapters.reduce((n, c) => n + JSON.stringify(c).length, 0);
  console.log(
    `${id}: ${en.chapters.length}/${zh.chapters.length} chapters, ~${chars} chars, ${problems.length} problem(s)`,
  );
  for (const line of problems.slice(0, 40)) console.log('  - ' + line);
  if (problems.length) failed = true;
}

process.exit(failed ? 1 : 0);
