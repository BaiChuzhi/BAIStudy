import { execFileSync } from 'node:child_process';

/**
 * lint-staged config.
 *
 * Two rules, and they are deliberately different:
 *
 * 1. ESLint runs STRICTLY (--max-warnings=0) on every staged JS file.
 *    If you just wrote a line with a warning, the commit is blocked.
 *    That is the "new code is gated" half of the baseline strategy —
 *    see eslint.config.js for the other half (legacy code stays at 'warn').
 *
 * 2. Prettier only touches NEWLY ADDED files. The existing ~15.7k lines
 *    are not prettier-formatted, and reformatting a legacy file because you
 *    happened to touch one line would bury your change under a huge diff.
 *    Modified legacy files are therefore left exactly as they are.
 */

/** @returns {string} the porcelain status code of a file, e.g. 'A ', ' M' */
function gitStatus(file) {
  try {
    return execFileSync('git', ['status', '--porcelain', '--', file], {
      encoding: 'utf8',
    })
      .trim()
      .slice(0, 2);
  } catch {
    return '??';
  }
}

export default {
  '*.js': (files) => {
    // NOTE: when the config is a function, lint-staged does NOT append the
    // file list to the commands it returns — a bare `eslint` would lint the
    // whole repository instead of just the staged files. Always pass them.
    const all = files.map((f) => `"${f}"`).join(' ');
    // `--no-warn-ignored`: a staged file that eslint.config.js deliberately
    // ignores (the generated wordbooks.js) must not turn into a warning that
    // --max-warnings=0 then treats as a failure.
    const commands = [`eslint --max-warnings=0 --no-warn-ignored ${all}`];

    const added = files.filter((f) => gitStatus(f).includes('A'));
    if (added.length) {
      const quoted = added.map((f) => `"${f}"`).join(' ');
      commands.push(`prettier --write ${quoted}`);
    }

    return commands;
  },
};
