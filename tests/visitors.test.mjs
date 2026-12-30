// The star list, the search and the size of the sky must hold up with a very large number of visitors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const read = f => readFileSync(new URL('../site/' + f, import.meta.url), 'utf8');
const worker = read('src/worker.js'), db = new DatabaseSync(':memory:');
db.exec(read('schema.sql'));
db.exec("WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM c WHERE i < 100000) INSERT INTO planets (n, name, token) SELECT i, CASE WHEN i % 100 = 7 THEN 'Star ' || i END, 'x' FROM c");
const sql = start => worker.match(new RegExp("prepare\\('(" + start + "[^']*)'"))[1];
const plan = (q, ...v) => db.prepare('EXPLAIN QUERY PLAN ' + q).all(...v).map(r => r.detail).join('; ');
test('the list of names reads only named stars', () => {
  const q = sql('SELECT n, name FROM planets WHERE name IS NOT NULL ORDER BY n');
  assert.match(plan(q), /USING INDEX named_newest/);
  assert.equal(db.prepare(q).all().length, 500);
});
test('searching by name uses the index and ignores capitals', () => {
  const q = sql('SELECT n, name FROM planets WHERE name IS NOT NULL AND'), v = ['sTaR 99', 'sTaR 99\u{10FFFF}'];
  assert.match(plan(q, ...v), /SEARCH planets USING (COVERING )?INDEX named_az/);
  const found = db.prepare(q).all(...v);
  assert.ok(found.length > 0 && found.every(r => r.name.startsWith('Star 99')));
});
test('stars stay within reach of the zoom, and the first 400 keep their places', () => {
  const s = read('src/universe.js.txt'), from = s.indexOf('  const orbit = n'), body = s.slice(from, s.indexOf('  const locate =', from));
  const make = t => new Function(t + ';return orbit')(), now = make(body), before = make(body.replace('(n - 1) % 400 + 1', 'n'));
  for (let n = 1; n <= 400; n++) assert.deepEqual(now(n), before(n));
  for (let n = 999001; n <= 1000000; n++) assert.ok(now(n).a < 15);
});
