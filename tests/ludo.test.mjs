import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './load.mjs';
const L = lift('const SEATS =', '// seats are matched', 'dims,newLudo,ludoMoves,ludoNext,ludoStart,ludoRoll,ludoGo,ludoBest,ludoOk');

test('four players get the classic board', () => { const d = L.dims(4); assert.equal(d.P * 4, 52); assert.equal(d.H, 56); });
for (const k of [2, 4, 7, 10]) test(k + ' player games finish with valid states', () => {
  for (let i = 0; i < 20; i++) {
    let g = L.newLudo('a'), n = 0;
    g.seats = Array.from({ length: k }, (_, j) => ({ name: 'p' + j, on: true, bot: true, arm: 0, pos: [] }));
    for (g = L.ludoStart(g); g.st === 'play';) {
      assert.ok(++n < 20000);
      g = L.ludoRoll(g, 1 + Math.floor(Math.random() * 6));
      g = L.ludoMoves(g).length ? L.ludoGo(g, L.ludoBest(g)) : L.ludoNext(g);
      assert.ok(L.ludoOk(g));
    }
    assert.equal(g.rank.length, Math.min(3, k - 1));
  }
});
test('a six is needed to leave the yard', () => {
  const g = L.ludoStart({ ...L.newLudo('a'), seats: [0, 1].map(j => ({ name: 'p' + j, on: true, bot: false, arm: 0, pos: [] })) });
  assert.equal(L.ludoMoves(L.ludoRoll(g, 5)).length, 0);
  assert.equal(L.ludoMoves(L.ludoRoll(g, 6)).length, 4);
});
