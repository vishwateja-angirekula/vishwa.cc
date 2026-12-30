// The browser code is one file with no exports, so the tests lift out the rule engines by their markers.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../play/src/app.js.txt', import.meta.url), 'utf8');
export const lift = (from, to, names) => {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('Marker not found: ' + (a < 0 ? from : to));
  return new Function('const count = n => Number.isInteger(n) && n >= 0 && n < 1e9; const mystar = { n: 7, name: "" };' + src.slice(a, b) + ';return{' + names + '}')();
};
export const source = src;
