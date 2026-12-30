import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './load.mjs';
const G = lift('const KOMI =', 'const newGo =', 'goBoard,goScore,goDead,gspot,gname');
const play = (n, moves) => { const g = G.goBoard(n); for (const u of moves.split(' ')) g.move(u); return g; };

test('captures in the corner', () => { const g = play(9, 'ba aa ab'); assert.equal(g.at(0), 0); assert.equal(g.took(1), 1); });
test('suicide is refused', () => assert.equal(play(9, 'ba -- ab').can(0), false));
test('ko cannot be retaken at once', () => {
  const g = play(9, 'ba ca ab db bc cc ii bb cb'), bb = G.gspot(9, 'bb');
  assert.equal(g.can(bb), false);
  g.move('hh'); g.move('gg');
  assert.equal(g.can(bb), true);
});
const finished = () => { const b = new Uint8Array(81); for (let y = 0; y < 9; y++) { b[y * 9 + 4] = 1; b[y * 9 + 5] = 2; } b[43] = 1; b[37] = 2; for (let x = 0; x < 4; x++) b[18 + x] = 1; for (let x = 6; x < 9; x++) b[54 + x] = 2; return b; };
test('dead stones are suggested and the area is counted', () => {
  const dead = G.goDead(9, finished(), 1).sort((a, b) => a - b);
  assert.deepEqual(dead, [37, 43]);
  const s = G.goScore(9, finished(), dead);
  assert.deepEqual([s.black, s.white], [45, 42.5]);
});
test('legal moves match a separate, simpler referee', () => {
  for (const n of [9, 13]) for (let round = 0; round < 6; round++) {
    const g = G.goBoard(n), seen = new Set(['0'.repeat(n * n)]);
    let b = Array(n * n).fill(0), c = 1;
    const near = i => [i % n && i - 1, i % n < n - 1 && i + 1, i >= n && i - n, i < n * (n - 1) && i + n].filter(x => x !== false && !(x === 0 && i !== 1 && i !== n));
    const group = (x, i) => { const all = new Set([i]); let free = 0; for (const k of all) for (const j of near(k)) if (!x[j]) free++; else if (x[j] === x[i]) all.add(j); return [all, free]; };
    const attempt = i => { if (b[i]) return null; const x = [...b]; x[i] = c; for (const j of near(i)) if (x[j] === 3 - c) { const [all, free] = group(x, j); if (!free) for (const k of all) x[k] = 0; } return group(x, i)[1] && !seen.has(x.join('')) ? x : null; };
    for (let k = 0; k < 150; k++) {
      const ok = [];
      for (let i = 0; i < n * n; i++) { const mine = !!attempt(i); assert.equal(g.can(i), mine, n + ' board, point ' + i); if (mine) ok.push(i); }
      if (!ok.length) break;
      const i = ok[Math.floor(Math.random() * ok.length)];
      b = attempt(i); seen.add(b.join('')); g.move(G.gname(n, i)); c = 3 - c;
    }
  }
});
