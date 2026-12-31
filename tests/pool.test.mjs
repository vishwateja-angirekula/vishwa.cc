import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './load.mjs';
const { pool, poolRun, poolShot, poolRack, poolKind } = lift('// ---------- 8-ball pool', '// ---------- the board games', 'pool, poolRun, poolShot, poolRack, poolKind');
const at = (balls, o = {}) => pool(1, { t: 'w', balls, own: null, hand: false, win: '', shots: [{}], ...o });
const last = g => g.shots.at(-1);
const run = (balls, u) => { const r = poolRun(balls, poolShot(u)); while (!r.done) r.step(); return r; };
const FAR = [[9, 90, 40], [1, 90, 10]];
test('the rack has 15 balls, the 8 in the middle and different kinds in the back corners', () => {
  for (let r = 1; r < 300; r++) { const b = poolRack(r).slice(1); assert.equal(new Set(b.map(x => x[0])).size, 15); assert.equal(b[4][0], 8); assert.notEqual(poolKind(b[10][0]), poolKind(b[14][0])); for (const x of b) for (const y of b) if (x !== y) assert.ok(Math.hypot(x[1] - y[1], x[2] - y[2]) >= 2.25); }
});
test('only arithmetic that is the same in every browser', async () => {
  const { readFileSync } = await import('node:fs'), s = readFileSync(new URL('../play/src/app.js.txt', import.meta.url), 'utf8');
  const code = s.slice(s.indexOf('const PR = 1.125'), s.indexOf('// ---------- the board games'));
  assert.deepEqual([...new Set(code.match(/Math\.\w+/g))].sort(), ['Math.abs', 'Math.max', 'Math.min', 'Math.sqrt']); assert.ok(!code.includes('**'));
});
test('a straight shot goes in, and low spin pulls the white ball back while high spin follows', () => {
  const b = [[0, 60, 25], [3, 75, 37.5]], x = t => run([[0, 30, 25], [3, 50, 25]], '10000,0,45,0,' + t).balls.find(o => !o.n).x;
  assert.ok(run([[0, 75, 25], [3, 88, 38]], '10000,10000,40,0,0').pots.includes(3));
  assert.ok(x(-9) < 45.5 && x(9) > 55, [x(-9), x(0), x(9)].join());
});
test('fouls', () => {
  const g1 = at([[0, 50, 25], ...FAR, [8, 20, 20]]); g1.move('0,10000,30,0,0'); assert.equal(last(g1).foul, 'white');
  const g2 = at([[0, 50, 25], ...FAR, [8, 20, 20]]); g2.move('-10000,3000,10,0,0'); assert.equal(last(g2).foul, 'miss'); assert.ok(g2.hand && g2.turn() === 'b');
  const g3 = at([[0, 50, 25], [9, 60, 25], [1, 90, 10], [8, 20, 20]], { own: 'solids' }); g3.move('10000,0,40,0,0'); assert.equal(last(g3).foul, 'wrong');
  const g4 = at([[0, 50, 25], [1, 60, 25], [8, 20, 20]], { own: 'solids' }); g4.move('10000,0,26,0,0'); assert.equal(last(g4).foul, 'rail');
});
test('potting a ball on an open table decides the groups and keeps the turn', () => { const g = at([[0, 75, 25], [11, 88, 38], [1, 20, 10], [8, 20, 40]]); g.move('10000,10000,40,0,0'); assert.deepEqual([g.group('w'), g.group('b'), g.turn()], ['stripes', 'solids', 'w']); });
test('the 8 wins only when your own balls are gone', () => {
  const go = extra => { const g = at([[0, 75, 25], [8, 88, 38], [9, 20, 10], ...extra], { own: 'solids' }); g.move('10000,10000,40,0,-3'); return g.winner(); };
  assert.equal(go([]), 'w'); assert.equal(go([[1, 20, 40]]), 'b');
});
test('the break has to start behind the line', () => { const g = pool(); assert.throws(() => g.move('10000,0,90,0,0@3000,2500')); assert.throws(() => g.move('10000,0,90,0,0')); g.move('10000,0,100,0,0@2500,2500'); assert.ok(g.shots.length === 1); });
test('random games: every ball stays on the table or in a pocket, replays match, and games end', () => {
  let slow = 0, shots = 0, spread = 0;
  for (let r = 1; r <= 25; r++) {
    const g = pool(r), log = []; let k = r * 99991; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
    for (let n = 0; n < 400 && !g.winner(); n++) {
      const own = g.balls.filter(b => b[0] && (g.on8(g.turn()) ? b[0] === 8 : g.group(g.turn()) ? poolKind(b[0]) === g.group(g.turn()) : b[0] !== 8)), aim = own[Math.floor(rnd() * own.length)];
      let c = g.balls.find(b => !b[0]).slice(1), u;
      for (let q = 0; q < 200; q++) { if (g.hand) c = [2 + rnd() * (g.opening ? 22 : 95), 2 + rnd() * 46]; const p = c.map(v => Math.round(v * 100)); u = [Math.round((aim[1] - p[0] / 100 + (rnd() - .5) * 2.5) * 100), Math.round((aim[2] - p[1] / 100 + (rnd() - .5) * 2.5) * 100), g.opening ? 100 : 20 + Math.floor(rnd() * 60), 0, Math.floor(rnd() * 19) - 9].join() + (g.hand ? '@' + p.join() : ''); const t = performance.now(); try { g.move(u); slow = Math.max(slow, performance.now() - t); break; } catch { u = null; } }
      assert.ok(u); log.push(u); shots++;
      if (n === 0) spread = Math.max(spread, last(g).secs);
      assert.ok(last(g).secs < 29);
      for (const [n1, x, y] of g.balls) { assert.ok(x > -1 && x < 101 && y > -1 && y < 51, n1 + ' at ' + x + ',' + y); for (const b of g.balls) if (b[0] !== n1 && !g.hand) assert.ok(Math.hypot(b[1] - x, b[2] - y) > 2.2); }
    }
    assert.ok(g.winner(), 'game ' + r + ' ends');
    const again = pool(r); log.forEach(again.move); assert.deepEqual(again.balls, g.balls);
  }
  console.log('# shots', shots, 'slowest ms', slow.toFixed(1), 'longest break s', spread.toFixed(1));
});
