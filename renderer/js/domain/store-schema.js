'use strict';

// 主进程与页面共用这个上限：遇到更高版本时，两边都不能解释其余字段。
(function () {
  const CURRENT_VERSION = 4;
  const isFutureVersion = (v) =>
    (typeof v === 'number' || typeof v === 'string') && Number(v) > CURRENT_VERSION;
  const schema = Object.freeze({ CURRENT_VERSION, isFutureVersion });
  if (typeof module === 'object' && module.exports) module.exports = schema;
  else window.StoreSchema = schema;
})();
