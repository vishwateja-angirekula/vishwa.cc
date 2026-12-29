import html from './index.html';

const KINDS = ['building', 'learning', 'exploring'];
export default { async fetch(request, env) {
  const url = new URL(request.url), path = url.pathname, post = request.method === 'POST';
  const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } });
  const counts = async () => Object.fromEntries((await env.DB.prepare("SELECT planet, n FROM visits WHERE planet IN ('building','learning','exploring')").all()).results.map(r => [r.planet, r.n]));
  if (path.startsWith('/api/')) {
    if (path === '/api/planets' && request.method === 'GET') {
      const [list, max, c] = await Promise.all([
        env.DB.prepare('SELECT n, name FROM planets ORDER BY n DESC LIMIT 120').all(),
        env.DB.prepare('SELECT MAX(n) AS m FROM planets').first(), counts()]);
      return json({ total: max.m || 0, planets: list.results, counts: c });
    }
    if (path === '/api/visits' && request.method === 'GET') return json(await counts());
    if (!post) return json({ error: 'Not found' }, 404);
    if (request.headers.get('origin') !== url.origin) return json({ error: 'Forbidden' }, 403);
    let body;
    try { body = JSON.parse((await request.text()).slice(0, 1000)); } catch { body = null; }
    if (!body || typeof body !== 'object') return json({ error: 'Please refresh the page and try again.' }, 400);
    if (path === '/api/planets') {
      if (body.token) {
        const known = await env.DB.prepare('SELECT n, name, token, pick FROM planets WHERE n = ? AND token = ?').bind(Number(body.n) || 0, String(body.token)).first();
        if (known) return json(known);
      }
      const token = crypto.randomUUID();
      const row = await env.DB.prepare('INSERT INTO planets (token) VALUES (?) RETURNING n').bind(token).first();
      return json({ n: row.n, token });
    }
    const token = String(body.token || '');
    const naming = path.match(/^\/api\/planets\/(\d{1,9})$/);
    if (naming) {
      const name = String(body.name || '').normalize('NFC').replace(/\s+/g, ' ').trim();
      if (!/^[\p{L}\p{M}\p{N} .'’-]{1,20}$/u.test(name) || !/\p{L}/u.test(name) || /\.\S/.test(name)) return json({ error: 'Use up to 20 letters, numbers or spaces.' }, 400);
      const row = await env.DB.prepare('UPDATE planets SET name = ? WHERE n = ? AND token = ? AND name IS NULL RETURNING name').bind(name, Number(naming[1]), token).first();
      return row ? json({ name: row.name }) : json({ error: 'This planet already has a name.' }, 409);
    }
    const kind = path.slice('/api/visits/'.length);
    if (path.startsWith('/api/visits/') && KINDS.includes(kind)) {
      const n = Number(body.n) || 0;
      const row = await env.DB.prepare('UPDATE planets SET pick = ? WHERE n = ? AND token = ? AND pick IS NULL RETURNING pick').bind(kind, n, token).first();
      if (row) await env.DB.prepare('UPDATE visits SET n = n + 1 WHERE planet = ?').bind(kind).run();
      const mine = row || await env.DB.prepare('SELECT pick FROM planets WHERE n = ? AND token = ?').bind(n, token).first();
      return mine ? json({ pick: mine.pick, counts: await counts() }) : json({ error: 'Please refresh the page and try again.' }, 403);
    }
    return json({ error: 'Not found' }, 404);
  }
  if (path === '/about' || path === '/about/') return Response.redirect(new URL('/', url).toString(), 302);
  if (path !== '/') return new Response('Not found', { status: 404 });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
} };
