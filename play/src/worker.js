import { DurableObject } from 'cloudflare:workers';
import html from './play.html';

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
    if (url.pathname === '/play/') return Response.redirect(url.origin + '/play', 302);
    if (url.pathname !== '/play') return new Response('Not found', { status: 404 });
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
  }
};

// A room only introduces two browsers to each other. It never sees or stores the game.
export class Room extends DurableObject {
  async fetch(request) {
    const q = new URL(request.url).searchParams, side = q.get('side') === 'X' ? 'X' : 'O', id = (q.get('id') || '').slice(0, 60);
    const [client, server] = Object.values(new WebSocketPair());
    const others = this.ctx.getWebSockets().filter(w => w.readyState === 1);
    const same = others.filter(w => w.deserializeAttachment()?.side === side);
    this.ctx.acceptWebSocket(server);
    if (same.some(w => w.deserializeAttachment().id !== id)) {
      server.serializeAttachment({ side: '', id });
      server.send('{"t":"full"}');
      server.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: client });
    }
    for (const w of same) { w.serializeAttachment({ side: '', id }); w.close(4000, 'replaced'); }
    server.serializeAttachment({ side, id });
    const peer = this.peer(side);
    if (peer) {
      const ready = JSON.stringify({ t: 'ready', ice: await this.ice() });
      server.send(ready);
      peer.send(ready);
    } else server.send('{"t":"wait"}');
    return new Response(null, { status: 101, webSocket: client });
  }
  peer(side) {
    return this.ctx.getWebSockets().find(w => w.readyState === 1 && w.deserializeAttachment()?.side === (side === 'X' ? 'O' : 'X'));
  }
  // short-lived relay login, only once both players are here
  async ice() {
    const stun = [{ urls: ['stun:stun.cloudflare.com:3478'] }];
    if (!this.env.TURN_KEY_ID || !this.env.TURN_KEY_API_TOKEN) return stun;
    try {
      const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + this.env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
        method: 'POST', headers: { authorization: 'Bearer ' + this.env.TURN_KEY_API_TOKEN, 'content-type': 'application/json' }, body: '{"ttl":7200}' });
      return r.ok ? (await r.json()).iceServers : stun;
    } catch { return stun; }
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 20000) return ws.close(1009, 'too big');
    let m;
    try { m = JSON.parse(text); } catch { return; }
    const side = ws.deserializeAttachment()?.side;
    if (side && ['offer', 'answer', 'ice'].includes(m?.t)) this.peer(side)?.send(text);
  }
  webSocketClose(ws) {
    const side = ws.deserializeAttachment()?.side;
    if (side) this.peer(side)?.send('{"t":"left"}');
  }
}
