'use strict';

/**
 * Main-process view of the game catalog.
 *
 * The list itself lives in `renderer/js/content/games.js` because the window
 * needs it synchronously (the library must paint before any IPC answers) and
 * the seeder needs the same bytes. Re-exported here so main code imports one
 * stable path regardless of where the content file moves.
 */

const content = require('../../renderer/js/content/games.js');

module.exports = {
  list: content.list,
  get: content.get,
  GAMES: content.GAMES,
};
