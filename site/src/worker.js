import favicon from './favicon.svg';
import icon from './icon.png';
import html from './index.html';
import universe from './universe.js.txt';
import app from './app.js.txt';

// Files for search engines. The last one is the public IndexNow key, which proves to Bing that we own the site.
const FILES = {
  '/favicon.svg': ['image/svg+xml', favicon],
  '/icon.png': ['image/png', icon],
  '/favicon.ico': ['image/png', icon],
  '/robots.txt': ['text/plain', 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://vishwa.cc/sitemap.xml\n'],
  '/sitemap.xml': ['application/xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://vishwa.cc/</loc></url><url><loc>https://vishwa.cc/play</loc></url></urlset>\n'],
  '/f081b86a2bc0388fa013e68ba78ef3d6.txt': ['text/plain', 'f081b86a2bc0388fa013e68ba78ef3d6']
};
const KINDS = ['building', 'learning', 'exploring'];
export default { async fetch(request, env) {
  const url = new URL(request.url), path = url.pathname, post = request.method === 'POST';
  const json = (d, status = 200, headers = {}) => Response.json(d, { status, headers: { 'cache-control': 'no-store', ...headers } });
  const counts = async () => Object.fromEntries((await env.DB.prepare("SELECT planet, n FROM visits WHERE planet IN ('building','learning','exploring')").all()).results.map(r => [r.planet, r.n]));
  if (path === '/play' || path.startsWith('/play/')) return env.PLAY.fetch(request);
  if (path.startsWith('/api/')) {
    if (path === '/api/planets' && request.method === 'GET') {
      const [list, max, c] = await Promise.all([
        env.DB.prepare('SELECT n, name FROM planets WHERE name IS NOT NULL ORDER BY n DESC LIMIT 500').all(),
        env.DB.prepare('SELECT MAX(n) AS m FROM planets').first(), counts()]);
      return json({ total: max.m || 0, planets: list.results, counts: c });
    }
    // find stars by visitor number, or by the start of a name (both use an index, so it stays quick with any number of stars)
    if (path === '/api/stars' && request.method === 'GET') {
      const q = (url.searchParams.get('q') || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 20);
      if (!q) return json({ stars: [] });
      const [byNumber, byName] = await Promise.all([
        /^\d{1,9}$/.test(q) ? env.DB.prepare('SELECT n, name FROM planets WHERE n = ?').bind(Number(q)).first() : null,
        env.DB.prepare('SELECT n, name FROM planets WHERE name IS NOT NULL AND name COLLATE NOCASE >= ? AND name COLLATE NOCASE < ? ORDER BY name COLLATE NOCASE LIMIT 30').bind(q, q + '\u{10FFFF}').all()]);
      return json({ stars: [...(byNumber ? [byNumber] : []), ...byName.results.filter(r => !byNumber || r.n !== byNumber.n)] });
    }
    if (!post) return json({ error: 'Not found' }, 404);
    if (request.headers.get('origin') !== url.origin) return json({ error: 'Forbidden' }, 403);
    let body;
    try { body = JSON.parse((await request.text()).slice(0, 1000)); } catch { body = null; }
    if (!body || typeof body !== 'object') return json({ error: 'Please refresh the page and try again.' }, 400);
    // a visitor is recognised by their cookie, or by the copy the page keeps
    const jar = (request.headers.get('cookie') || '').match(/(?:^|;\s*)star=(\d{1,9})\.([\w-]{36})/);
    const n = jar ? Number(jar[1]) : Number(body.n) || 0, token = jar ? jar[2] : String(body.token || '');
    const known = token ? await env.DB.prepare('SELECT n, name, token, pick FROM planets WHERE n = ? AND token = ?').bind(n, token).first() : null;
    const cookie = (n, t) => ({ 'set-cookie': 'star=' + n + '.' + t + '; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax' });
    if (path === '/api/planets') {
      if (known) return json({ ...known, back: true }, 200, cookie(known.n, known.token));
      const fresh = crypto.randomUUID();
      const row = await env.DB.prepare('INSERT INTO planets (token) VALUES (?) RETURNING n').bind(fresh).first();
      return json({ n: row.n, token: fresh }, 200, cookie(row.n, fresh));
    }
    if (!known) return json({ error: 'Please refresh the page and try again.' }, 403);
    if (path === '/api/name') {
      const name = String(body.name || '').normalize('NFC').replace(/\s+/g, ' ').trim();
      if (!/^[\p{L}\p{M}\p{N} .'’-]{1,20}$/u.test(name) || !/\p{L}/u.test(name) || /\.\S/.test(name)) return json({ error: 'Use up to 20 letters, numbers or spaces.' }, 400);
      const row = await env.DB.prepare('UPDATE planets SET name = ? WHERE n = ? AND name IS NULL RETURNING name').bind(name, known.n).first();
      return row ? json({ name: row.name }) : json({ error: 'This star already has a name.' }, 409);
    }
    const kind = path.slice('/api/visits/'.length);
    if (path.startsWith('/api/visits/') && KINDS.includes(kind)) {
      const row = await env.DB.prepare('UPDATE planets SET pick = ? WHERE n = ? AND pick IS NULL RETURNING pick').bind(kind, known.n).first();
      if (row) await env.DB.prepare('UPDATE visits SET n = n + 1 WHERE planet = ?').bind(kind).run();
      return json({ pick: row ? row.pick : known.pick || kind, counts: await counts() });
    }
    return json({ error: 'Not found' }, 404);
  }
  if (path === '/about' || path === '/about/') return Response.redirect(new URL('/', url).toString(), 302);
  if (path === '/universe.js' || path === '/app.js') return new Response(path === '/app.js' ? app : universe, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
  if (Object.hasOwn(FILES, path)) return new Response(FILES[path][1], { headers: { 'content-type': FILES[path][0] + (FILES[path][0] === 'image/png' ? '' : '; charset=utf-8'), 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
  if (path !== '/') return new Response('Not found', { status: 404 });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
} };
