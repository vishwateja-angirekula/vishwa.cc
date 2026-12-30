// A visitor's star must look the same in the games as in the sky on the home page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './load.mjs';
const read = f => readFileSync(new URL('../site/src/' + f, import.meta.url), 'utf8');
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b));
const { look } = lift('const TONES =', 'const StarPic', 'look');
const spec = new Function(cut(read('app.js.txt'), 'const cache = {}', 'const label =') + ';return spec')();
const system = new Function('THREE', cut(read('universe.js.txt'), '  const tones =', '  const around =') + ';return system')({ Color: class { constructor(x) { this.hex = x; } } });
test('stars and planets match the home page, and are all different', () => {
  const seen = new Set();
  for (let n = 1; n <= 2000; n++) {
    const a = look(n), b = spec(n), c = system(n).list, pts = a.pts(38);
    assert.equal(a.col, b.col);
    assert.equal(pts.split(' ').length, b.p * 2);
    assert.ok(pts.startsWith((Math.cos(b.rot) * 38).toFixed(1) + ',' + (Math.sin(b.rot) * 38).toFixed(1)));
    assert.deepEqual(a.planets.map(x => [x.d, x.tone, x.ring]), c.map(x => [x.d, x.tone[0].hex, x.ring]));
    seen.add(a.col + pts + JSON.stringify(a.planets));
  }
  assert.equal(seen.size, 2000);
});
