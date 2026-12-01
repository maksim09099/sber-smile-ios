/* Антифрод на сервере — тот же файл правил, что работает в приложении (dist/features.js):
 * клиент и сервер решают одинаково, но решение сервера главное (клиенту не верим). */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'dist', 'features.js'), 'utf8'), ctx);
  return ctx.window.smileFeatures;
}
const features = load();
module.exports = { evaluate: (event, history) => features.evaluate(event, history), rules: features.rules, ruleNames: features.ruleNames };
