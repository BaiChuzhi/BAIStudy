/**
 * content/games.js — the lobby's game catalog.
 *
 * One list, two readers: the renderer paints the library / ranking / records
 * sections from it, and `main/db/games.js` seeds the same rows into
 * `bai_games` so the catalog is queryable server-side. The file is UMD-shaped
 * because both sides load it (`<script>` in the window, `require()` in main);
 * keeping it in one place is what stops the two copies from drifting.
 *
 * Adding a game later:
 *   1. append an object here (slug, status, module, accent, sort);
 *   2. add `lobby.g.<slug>.name` and `.desc` to i18n.js;
 *   3. if it is a placeholder, drop a cover in `assets/games/<slug>.png`
 *      and set `cover` to `assets/games/<slug>.png`;
 *   4. restart — the seeder upserts the row on the next catalog read.
 *
 * `status: 'planned'` is a first-class state: the card renders as a
 * placeholder with its plan, and it shows up in the ranking picker only when
 * it has scores.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LobbyGames = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const GAMES = [
    {
      slug: 'code-clash',
      title: 'One Line Apart',
      kind: 'code',
      status: 'live',
      module: 'battle',
      accent: 'rose',
      cover: 'assets/games/code-clash/cover.jpg',
      sort: 5,
      plan: [
        'Five islands, one enemy each',
        'Fill the missing line',
        'Right answers strike, wrong ones hurt',
      ],
    },
    {
      slug: 'signal-maze',
      title: 'Signal Maze',
      kind: 'logic',
      status: 'live',
      module: 'signal',
      accent: 'logic',
      cover: 'assets/games/signal-maze/cover.jpg',
      sort: 6,
      plan: [
        'Gates, memory, delays and splitters',
        'Hidden test sequences, not just the sample',
        'A sandbox for counters and locks',
      ],
    },
    {
      slug: 'word-garden',
      title: 'Word Garden',
      kind: 'word',
      status: 'live',
      module: 'play',
      accent: 'lab',
      cover: 'assets/games/word-garden/cover.jpg',
      sort: 10,
      plan: ['Endless and campaign runs', 'Combo and fever scoring', 'Best score per level'],
    },
    {
      slug: 'dictation-rush',
      title: 'Dictation Rush',
      kind: 'listening',
      status: 'live',
      module: 'dictation',
      accent: 'grammar',
      cover: '',
      sort: 20,
      plan: ['Type what you hear', 'Character-level grading', 'Misses become review cards'],
    },
    {
      slug: 'scenario-talk',
      title: 'Scenario Talk',
      kind: 'speaking',
      status: 'live',
      module: 'scenario',
      accent: 'math',
      cover: '',
      sort: 30,
      plan: ['Four everyday scenes', 'Four turns per scene', 'Feedback at the end'],
    },
    {
      slug: 'contrast-duel',
      title: 'Contrast Duel',
      kind: 'word',
      status: 'beta',
      module: 'contrast',
      accent: 'memory',
      cover: '',
      sort: 40,
      plan: ['Pair a meaning with a word', 'Confusable pairs first', 'Mistakes enter the queue'],
    },
    {
      slug: 'micro-sprint',
      title: 'Micro Sprint',
      kind: 'focus',
      status: 'live',
      module: 'micro',
      accent: 'focus',
      cover: '',
      sort: 50,
      plan: ['3 / 5 / 10 minute sprints', 'Memorise then spell', 'One pass per card'],
    },
    {
      slug: 'word-duel',
      title: 'Word Duel',
      kind: 'word',
      status: 'planned',
      module: '',
      accent: 'word',
      cover: 'assets/games/word-duel.png',
      sort: 60,
      plan: ['Turn-based word race', 'Speed and accuracy both score', 'Head-to-head history'],
    },
    {
      slug: 'memory-flip',
      title: 'Memory Flip',
      kind: 'memory',
      status: 'planned',
      module: '',
      accent: 'memory',
      cover: 'assets/games/memory-flip.png',
      sort: 70,
      plan: [
        'Flip pairs against the clock',
        'Board grows with each clear',
        'Personal best per board',
      ],
    },
    {
      slug: 'word-chain',
      title: 'Word Chain',
      kind: 'word',
      status: 'planned',
      module: '',
      accent: 'grammar',
      cover: 'assets/games/word-chain.png',
      sort: 80,
      plan: ['Each word starts with the last letter', 'Streak multiplier', 'Shared daily chain'],
    },
  ];

  const BY_SLUG = new Map(GAMES.map((g) => [g.slug, g]));

  /** A copy — callers must not be able to reorder the source of truth. */
  function list() {
    return GAMES.map((g) => Object.assign({}, g, { plan: g.plan.slice() }));
  }

  function get(slug) {
    const game = BY_SLUG.get(String(slug || ''));
    return game ? Object.assign({}, game, { plan: game.plan.slice() }) : null;
  }

  return { GAMES, list, get };
});
