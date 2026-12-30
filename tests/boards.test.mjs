import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './load.mjs';
const games = lift('const sqr =', '// ---------- the board games', 'checkers,reversi');

// count every line of play to a depth and compare with the published numbers
const replay = (kind, moves) => { const g = games[kind](); for (const u of moves) g.move({ from: u.slice(0, 2), to: u.slice(2) }); return g; };
const perft = (kind, moves, depth) => {
  if (!depth) return 1;
  let n = 0;
  for (const v of replay(kind, moves).moves()) { const next = [...moves, v.from + v.to]; n += perft(kind, next, replay(kind, next).chain ? depth : depth - 1); }
  return n;
};
test('checkers move counts', () => assert.deepEqual([1, 2, 3, 4, 5, 6].map(d => perft('checkers', [], d)), [7, 49, 302, 1469, 7361, 36768]));
test('reversi move counts', () => assert.deepEqual([1, 2, 3, 4, 5, 6].map(d => perft('reversi', [], d)), [4, 12, 56, 244, 1396, 8200]));
for (const kind of ['checkers', 'reversi']) test('random ' + kind + ' games always finish', () => {
  for (let i = 0; i < 100; i++) { const g = games[kind](); let n = 0; while (!g.winner()) { assert.ok(++n < 2000); const l = g.moves(); g.move(l[Math.floor(Math.random() * l.length)]); } }
});
