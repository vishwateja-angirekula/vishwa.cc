import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './load.mjs';
const { shogi } = lift('// ---------- shogi', '// ---------- the board games', 'shogi');
const all = g => g.moves().flatMap(m => m.must ? [m.from + m.to + '+'] : m.can ? [m.from + m.to, m.from + m.to + '+'] : [m.from + m.to]);
const play = us => { const g = shogi(); for (const u of us) g.move(u); return g; };
const perft = (us, d) => { const l = all(play(us)); return d === 1 ? l.length : l.reduce((n, u) => n + perft([...us, u], d - 1), 0); };
const set = (t, pieces, hand = {}) => { // like 'wKe1 b+Pe5'
  const b = Array(81).fill(null);
  for (const x of pieces.split(' ')) { const p = x[1] === '+', q = x.slice(p ? 2 : 1); b[(q[2] - 1) * 9 + q.charCodeAt(1) - 97] = p ? { t: q[0], c: x[0], p } : { t: q[0], c: x[0] }; }
  return shogi({ t, b, hand: { w: {}, b: {}, ...hand }, log: [] });
};
test('opening move counts match the published ones', () => assert.deepEqual([1, 2, 3].map(d => perft([], d)), [30, 900, 25470]));
test('the position with the most moves has 593', () => {
  // the published record: R8/2K1S1SSk/4B4/9/9/9/9/9/1L1L1L3, first player holds one of each piece
  const g = set('w', 'wRa9 wKc8 wSe8 wSg8 wSh8 bKi8 wBe7 wLb1 wLd1 wLf1', { w: { R: 1, B: 1, G: 1, S: 1, N: 1, L: 1, P: 1 }, b: { G: 3, N: 3, P: 17 } });
  assert.equal(all(g).length, 593);
});
test('no second pawn on a file, and no pawn on the last row', () => {
  const g = set('w', 'wKe1 bKe9 wPa3 w+Pb3', { w: { P: 1 } }), to = g.from('P*').map(m => m.to);
  assert.ok(!to.some(u => u[0] === 'a') && to.includes('b5') && !to.includes('c9'));
});
test('a dropped pawn cannot give checkmate, but can give check', () => {
  const mate = set('w', 'wKe1 bKi9 bLh9 wGh6 wSi7 wNg6 wRb8', { w: { P: 1 } });
  assert.ok(!mate.from('P*').some(m => m.to === 'i8') );
  assert.ok(set('w', 'wKe1 bKi9', { w: { P: 1 } }).from('P*').some(m => m.to === 'i8'));
});
test('pieces that could never move again have to promote', () => assert.deepEqual(set('w', 'wKe1 bKi5 wPa8').from('a8'), [{ from: 'a8', to: 'a9', can: true, must: true }]));
test('captured pieces change sides and lose their promotion', () => { const g = set('w', 'wKe1 bKi9 wRa1 b+Pa5'); g.move('a1a5'); assert.equal(g.hand('w').P, 1); });
test('checkmate wins', () => { const g = set('w', 'wKe1 bKe9 wPe7', { w: { G: 1 } }); g.move('G*e8'); assert.deepEqual([g.winner(), g.why()], ['w', 'mate']); });
test('the same position four times is a draw', () => { const g = shogi(); for (let i = 0; i < 3; i++) for (const u of ['h2g2', 'b8c8', 'g2h2', 'c8b8']) g.move(u); assert.deepEqual([g.winner(), g.why()], ['D', 'same']); });
test('checking for ever loses', () => { const g = set('w', 'wKa1 bKe9 wRe1 bPa9'); for (let i = 0; i < 3; i++) for (const u of ['e9d9', 'e1d1', 'd9e9', 'd1e1']) { if (g.turn() === 'w' && !g.inCheck() && !i && u === 'e9d9') g.move('a1a2'); g.move(u); } assert.deepEqual([g.winner(), g.why()], ['b', 'chase']); });
test('random games keep all 40 pieces', () => {
  for (let i = 0; i < 6; i++) { const g = shogi(); for (let n = 0; n < 150 && !g.winner(); n++) { const l = all(g); g.move(l[Math.floor(Math.random() * l.length)]); }
    let n = 0; for (const f of 'abcdefghi') for (let r = 1; r < 10; r++) n += !!g.get(f + r); for (const c of 'wb') n += Object.values(g.hand(c)).reduce((a, b) => a + b, 0); assert.equal(n, 40); }
});
