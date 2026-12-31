import { DurableObject } from 'cloudflare:workers';
import html from './play.html';
import app from './app.js.txt';

const CODE = /^[A-HJ-NP-Z2-9]{5}$/;
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/play/ws') {
      const room = url.searchParams.get('room') || '';
      if (request.headers.get('upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      if (request.headers.get('origin') !== url.origin) return new Response('Forbidden', { status: 403 });
      if (!CODE.test(room)) return new Response('Bad room', { status: 400 });
      return env.ROOMS.getByName(room).fetch(request);
    }
    if (url.pathname === '/play/app.js') return new Response(app, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
    if (url.pathname === '/play/health') return Response.json({ relay: (await iceServers(env)).some(s => [].concat(s.urls).some(u => u.startsWith('turn'))) }, { headers: { 'cache-control': 'public, max-age=60' } });
    if (url.pathname === '/play/') return Response.redirect(url.origin + '/play', 302);
    if (url.pathname !== '/play') return new Response('Not found', { status: 404 });
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
  }
};

// Cloudflare STUN, plus a two-hour relay login for networks that block direct links
async function iceServers(env) {
  const stun = [{ urls: ['stun:stun.cloudflare.com:3478'] }];
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return stun;
  try {
    const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
      method: 'POST', headers: { authorization: 'Bearer ' + env.TURN_KEY_API_TOKEN, 'content-type': 'application/json' }, body: '{"ttl":7200}' });
    if (!r.ok) console.error('TURN login failed', r.status);
    return r.ok ? (await r.json()).iceServers : stun;
  } catch (e) { console.error('TURN login failed', String(e)); return stun; }
}

// A room introduces browsers to each other. If they can't link up directly, it also passes their messages on ('data'), and never stores them.
// The first two people play (X and O). Everyone after that is audience (W) and is introduced to X.
const HOLD = 30000; // a player who drops out keeps their seat this long
export class Room extends DurableObject {
  async fetch(request) {
    const q = new URL(request.url).searchParams, side = ['X', 'W'].includes(q.get('side')) ? q.get('side') : 'O';
    const id = side === 'W' ? crypto.randomUUID() : (q.get('id') || '').slice(0, 60);
    const [client, server] = Object.values(new WebSocketPair());
    const same = this.all(side), kept = side === 'W' ? null : await this.ctx.storage.get(side);
    const full = side === 'W' ? same.length >= 20 : same.some(w => w.deserializeAttachment().id !== id) || (kept && kept.id !== id && Date.now() - kept.at < HOLD);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ side: full ? '' : side, id });
    if (full) {
      server.send('{"t":"full"}');
      server.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: client });
    }
    if (side === 'W') {
      const ice = await iceServers(this.env);
      server.send(JSON.stringify({ t: 'watching', ice }));
      this.one('X')?.send(JSON.stringify({ t: 'watch', w: id, ice }));
      return new Response(null, { status: 101, webSocket: client });
    }
    for (const w of same) { w.serializeAttachment({ side: '', id }); w.close(4000, 'replaced'); }
    await this.ctx.storage.put(side, { id, at: Date.now() });
    await this.ctx.storage.setAlarm(Date.now() + 864e5);
    const peer = this.one(side === 'X' ? 'O' : 'X'), crowd = side === 'X' ? this.all('W') : [];
    const ice = peer || crowd.length ? await iceServers(this.env) : null;
    if (peer) {
      const ready = JSON.stringify({ t: 'ready', ice });
      server.send(ready);
      peer.send(ready);
    } else server.send('{"t":"wait"}');
    for (const w of crowd) server.send(JSON.stringify({ t: 'watch', w: w.deserializeAttachment().id, ice }));
    return new Response(null, { status: 101, webSocket: client });
  }
  all(side) { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && w.deserializeAttachment()?.side === side); }
  one(side) { return this.all(side)[0]; }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 60000) return ws.close(1009, 'too big');
    let m;
    try { m = JSON.parse(text); } catch { return; }
    const { side, id } = ws.deserializeAttachment() || {};
    if (!side || !['offer', 'answer', 'ice', 'data'].includes(m?.t)) return;
    if (side === 'W') this.one('X')?.send(JSON.stringify({ ...m, from: id }));
    else if (side === 'X' && m.to) this.all('W').find(w => w.deserializeAttachment().id === m.to)?.send(text);
    else this.one(side === 'X' ? 'O' : 'X')?.send(JSON.stringify({ ...m, from: undefined }));
  }
  async webSocketClose(ws) {
    const { side, id } = ws.deserializeAttachment() || {};
    if (side === 'W') this.one('X')?.send(JSON.stringify({ t: 'unwatch', w: id }));
    else if (side) {
      this.one(side === 'X' ? 'O' : 'X')?.send('{"t":"left"}');
      await this.ctx.storage.put(side, { id, at: Date.now() });
    }
  }
  async alarm() { if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + 864e5); else await this.ctx.storage.deleteAll(); }
}
