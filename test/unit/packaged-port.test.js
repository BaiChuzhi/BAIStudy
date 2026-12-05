'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { probePort } = require('../helpers/packaged-page');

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
