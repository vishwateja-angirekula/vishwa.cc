import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const root = new URL('../', import.meta.url), files = ['play/src/app.js.txt', 'site/src/app.js.txt', 'site/src/universe.js.txt'];
const dir = mkdtempSync(join(tmpdir(), 'vishwa-'));
for (const f of files) test(f + ' has no syntax errors', () => { const out = join(dir, f.replaceAll('/', '_') + '.mjs'); writeFileSync(out, readFileSync(new URL(f, root))); execFileSync(process.execPath, ['--check', out]); });
test('pages never show how players are connected', () => {
  for (const f of ['play/src/play.html', 'site/src/index.html']) assert.doesNotMatch(readFileSync(new URL(f, root), 'utf8'), /connected (through|via|directly)/i);
  const code = readFileSync(new URL(files[0], root), 'utf8').split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  assert.doesNotMatch(code, /connected (through|via|directly)/i);
});
