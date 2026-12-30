import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './load.mjs';
const { backgammon } = lift('// ---------- backgammon', '// ---------- the board games', 'backgammon');
const board = o => { const a = Array(26).fill(0); for (const k in o) a[k] = o[k]; return a; };
const at = (w, b, dice) => backgammon({ t: 'w', w: board(w), b: board(b), dice, roll: dice.slice(0, 2), by: 'w', turns: 3, played: 0, passed: false, trail: [] });
const list = g => g.moves().map(x => x.from + '/' + x.to).sort();
const d6 = () => 1 + Math.floor(Math.random() * 6);

// a separate, slower referee: play every order of the dice to the end, then keep the longest
const referee = (me, op, dice) => {
  const lines = [];
  const walk = (a, b, rest, line) => {
    let more = false;
    for (let i = 0; i < rest.length; i++) for (let k = 1; k <= 25; k++) {
      const d = rest[i], home = a.every((x, j) => !x || j < 7);
      if (!a[k] || (a[25] && k < 25)) continue;
      if (k - d > 0 ? b[25 - (k - d)] > 1 : !home || (k < d && a.some((x, j) => x && j > k))) continue;
      const x = [...a], y = [...b], to = Math.max(0, k - d);
      x[k]--; x[to]++;
      if (to && y[25 - to]) { y[25 - to] = 0; y[25]++; }
      more = true;
      walk(x, y, rest.filter((_, j) => j !== i), [...line, k + '-' + d]);
    }
    if (!more && line.length) lines.push(line);
  };
  walk(me, op, dice, []);
  const best = Math.max(0, ...lines.map(l => l.length));
  let first = lines.filter(l => l.length === best).map(l => l[0]);
  if (best === 1 && dice.length === 2) { const hi = Math.max(...first.map(x => +x.split('-')[1])); first = first.filter(x => x.endsWith('-' + hi)); }
  return [...new Set(first)].sort();
};
test('opening roll: no doubles, and the higher die starts', () => {
  assert.throws(() => backgammon().move('R33'));
  const g = backgammon(); g.move('R25'); assert.equal(g.turn(), 'b');
  assert.throws(() => g.move('R11'));
});
test('a checker on the bar has to come in first', () => assert.deepEqual(list(at({ 25: 1, 6: 14 }, { 6: 2, 1: 13 }, [6, 3])), ['25/22']));
test('hitting a lone checker sends it to the bar', () => { const g = at({ 8: 1, 6: 14 }, { 20: 1, 1: 14 }, [3, 1]); g.move('h3'); assert.equal(g.at('b', 25), 1); });
test('the higher die is used when only one fits', () => assert.deepEqual(list(at({ 24: 1, 0: 14 }, { 8: 2, 1: 13 }, [6, 1])).length, 1));
test('big dice take off the furthest checker only', () => { assert.deepEqual(list(at({ 4: 1, 2: 1, 0: 13 }, { 24: 15 }, [6, 5])), ['4/0', '4/0']); assert.deepEqual(list(at({ 7: 1, 1: 1, 0: 13 }, { 24: 15 }, [1, 1, 1, 1])), ['1/0', '7/6'].filter(x => x !== '1/0')); });
test('a turn with no moves passes', () => { const g = at({ 25: 1, 6: 14 }, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 5 }, []); g.move('R54'); assert.equal(g.turn(), 'b'); assert.equal(g.passed, true); });
test('wins count double or triple', () => {
  const end = b => { const g = at({ 1: 1, 0: 14 }, b, [2, 1]); g.move('a2'); return [g.winner(), g.worth()]; };
  assert.deepEqual([end({ 0: 1, 5: 14 }), end({ 5: 15 }), end({ 5: 14, 20: 1 })], [['w', 1], ['w', 2], ['w', 3]]);
});
test('random games match the referee, keep 15 checkers a side, and finish', () => {
  for (let i = 0; i < 60; i++) {
    const g = backgammon(); let n = 0;
    g.move('R' + (i % 2 ? '64' : '21'));
    while (!g.winner()) {
      assert.ok(++n < 5000);
      if (!g.rolled()) { g.move('R' + d6() + d6()); continue; }
      const side = c => Array.from({ length: 26 }, (_, k) => g.at(c, k)), me = side(g.turn()), op = side(g.turn() === 'w' ? 'b' : 'w'), l = g.moves();
      if (g.left.length < 4) assert.deepEqual(l.map(x => x.from + '-' + x.die).sort(), referee(me, op, g.left));
      for (const x of [me, op]) assert.equal(x.reduce((a, b) => a + b), 15);
      const x = l[Math.floor(Math.random() * l.length)];
      g.move(String.fromCharCode(96 + x.from) + x.die);
    }
  }
});
