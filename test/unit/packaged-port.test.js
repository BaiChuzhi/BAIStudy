'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { probePort, isEntryUrl } = require('../helpers/packaged-page');

const error = (code) => Object.assign(new Error(code), { code });
test('locked port file and missing log retry; next poll reads complete port', () => {
  assert.equal(
    probePort('port', 'log', (p) => {
      throw error(p === 'port' ? 'EBUSY' : 'ENOENT');
    }),
    false,
  );
  assert.equal(
    probePort('port', 'log', (p) => {
      assert.equal(p, 'port');
      return '49001\r\n/devtools/browser/example';
    }),
    49001,
  );
});
test('partial or out-of-range port uses the application log', () => {
  for (const data of ['49', '65536\n', '']) {
    assert.equal(
      probePort('port', 'log', (p) =>
        p === 'port' ? data : 'DevTools listening on ws://127.0.0.1:49001/devtools/browser/example',
      ),
      49001,
    );
  }
});
test('unexpected I/O failures are not converted to timeouts', () => {
  assert.throws(
    () =>
      probePort('port', 'log', () => {
        throw error('EIO');
      }),
    { code: 'EIO' },
  );
});

/* ------------------------------- isEntryUrl ------------------------------- */

// A path in the shape Windows hands out; the URL form is built from it so the
// test does not depend on the machine it runs on.
const entry = ['C:', 'app', 'resources', 'app.asar', 'renderer', 'index.html'].join('\\');
const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');

test('isEntryUrl: the asar entry itself counts as this page', () => {
  assert.equal(isEntryUrl(toUrl(entry), entry), true);
});

test('isEntryUrl: a mid-navigation answer is not this page yet', () => {
  // What the failing CI run actually got: Runtime.evaluate answered with no
  // value, and fileURLToPath then failed with ERR_INVALID_URL_SCHEME.
  for (const href of [undefined, null, '', 'about:blank', 'http://127.0.0.1:1/']) {
    assert.equal(isEntryUrl(href, entry), false, String(href));
  }
});

test('isEntryUrl: another file in the same asar is a different page', () => {
  assert.equal(isEntryUrl(toUrl(entry.replace('index.html', 'other.html')), entry), false);
});

test('isEntryUrl: a broken file URL is a no, not a throw', () => {
  assert.equal(isEntryUrl('file://%zz/', entry), false);
});
