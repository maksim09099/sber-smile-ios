// Логика входа по улыбке: лицо в кадре → улыбка → вход. Запуск: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { smileGate } = require('../../dist/face-login.js');

const frame = (over = {}) => ({ faces: 1, centered: true, smile: 0.05, ratio: 0.8, ...over });
function run(gate, frames, step = 80, start = 0) {
  let t = start;
  for (const f of frames) { gate.update(f, t); t += step; }
  return t;
}

test('без улыбки вход не происходит', () => {
  const g = smileGate();
  run(g, Array(60).fill(frame()));
  assert.equal(g.phase, 'smile');
});

test('улыбка после выравнивания открывает вход', () => {
  const g = smileGate();
  const t = run(g, Array(10).fill(frame()));
  assert.equal(g.phase, 'smile');
  run(g, Array(6).fill(frame({ smile: 0.8 })), 80, t);
  assert.equal(g.phase, 'done');
});

test('мгновенная улыбка короче 350 мс не засчитывается', () => {
  const g = smileGate();
  const t = run(g, Array(10).fill(frame()));
  run(g, [frame({ smile: 0.8 }), frame({ smile: 0.8 }), frame()], 80, t);
  assert.equal(g.phase, 'smile');
});

test('два лица в кадре сбрасывают проверку', () => {
  const g = smileGate();
  run(g, Array(20).fill(frame({ faces: 2, smile: 0.9 })));
  assert.equal(g.phase, 'align');
});

test('лицо не смотрит в камеру — шаг не идёт', () => {
  const g = smileGate();
  run(g, Array(20).fill(frame({ centered: false })));
  assert.equal(g.phase, 'align');
});

test('без оценок мимики работает запасной признак — ширина рта', () => {
  const g = smileGate();
  const t = run(g, Array(10).fill(frame({ smile: null, ratio: 0.8 })));
  run(g, Array(6).fill(frame({ smile: null, ratio: 0.8 * 1.05 })), 80, t);
  assert.equal(g.phase, 'smile');
  run(g, Array(6).fill(frame({ smile: null, ratio: 0.8 * 1.15 })), 80, t + 600);
  assert.equal(g.phase, 'done');
});

test('iOS без точек и мимики: достаточно удержать лицо в кадре', () => {
  const g = smileGate();
  run(g, Array(20).fill(frame({ smile: null, ratio: null })));
  assert.equal(g.phase, 'done');
});
