/* ===== STRYX · servidor multijugador (Cloudflare Worker + Durable Objects) =====
   /ws?sala=&peer=…           → vestíbulo: quién está conectado, grupos, invitaciones y chat (un solo Durable Object)
   /ws?sala=stx-XXXX&peer=…   → partida: un Durable Object por partida que EJECUTA la partida (bots, rondas, economía,
                                 daño) y es la autoridad; los jugadores solo mandan lo que hacen y reciben el estado.
   Protocolo (JSON por WebSocket), el mismo para las dos salas:
     cliente → servidor  {t:'p', d:{…}}               cambia mi "presencia" (las claves a null se borran)
                          {t:'ping'}                   latido (cada 20 s)
     servidor → cliente  {t:'ini', yo, peers:[{p, d}]} al entrar: todos los que hay y lo que publican
                          {t:'p', p, d}                alguien cambia su presencia (en la partida, 'servidor' manda {M: estado})
                          {t:'x', p}                   alguien se va
                          {t:'pong'} */
import { DurableObject } from 'cloudflare:workers';
import { cargarJuego } from './juego.gen.js';

const PEER = /^[a-z0-9]{6,24}$/i, SALA = /^(|stx-[a-z0-9]{3,12})$/i;
const MAX_PRES = 16 * 1024, MAX_CLIENTES = { vestibulo: 400, partida: 12 };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Aquí solo se habla por WebSocket', { status: 426 });
      const sala = url.searchParams.get('sala') || '', peer = url.searchParams.get('peer') || '';
      if (!SALA.test(sala) || !PEER.test(peer)) return new Response('Sala o jugador no válidos', { status: 400 });
      const ns = sala ? env.PARTIDA : env.VESTIBULO, id = ns.idFromName(sala || 'vestibulo');
      return ns.get(id).fetch(req);
    }
    if (url.pathname === '/servidor.json') return Response.json({ ok: true, juego: 'STRYX', ws: '/ws' }, { headers: { 'cache-control': 'no-store' } });
    if (url.pathname === '/estado') return Response.json({ ok: true, juego: 'STRYX', hora: new Date().toISOString() }, { headers: { 'Access-Control-Allow-Origin': '*' } });
    // con [assets] en wrangler.toml, el propio Worker sirve el juego (index.html, assets/…)
    if (env.ASSETS) return env.ASSETS.fetch(req);
    return new Response('Servidor de STRYX funcionando. El juego se abre desde Cloudflare Pages.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};

// ---------- sala con presencias (base común) ----------
class SalaBase extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.cli = new Map(); this.tipo = 'vestibulo'; }
  async fetch(req) {
    const url = new URL(req.url), peer = url.searchParams.get('peer');
    if (this.cli.size >= MAX_CLIENTES[this.tipo] && !this.cli.has(peer)) return new Response('Sala llena', { status: 503 });
    const par = new WebSocketPair(), [cliente, ws] = Object.values(par);
    ws.accept();
    // reconexión: el mismo jugador vuelve a entrar → se cierra la conexión vieja y se conserva lo que publicaba
    const viejo = this.cli.get(peer); if (viejo && viejo.ws) { viejo.cambiado = true; try { viejo.ws.close(4001, 'reconectado en otra conexión'); } catch (e) { } }
    const c = { peer, ws, d: viejo ? viejo.d : {}, t: Date.now() }; this.cli.set(peer, c);
    ws.addEventListener('message', e => this.mensaje(c, e.data));
    ws.addEventListener('close', () => this.cerrar(c));
    ws.addEventListener('error', () => this.cerrar(c));
    this.enviar(c, { t: 'ini', yo: peer, peers: this.lista(peer) });
    this.difundir({ t: 'p', p: peer, d: c.d }, peer);
    this.entra(c);
    return new Response(null, { status: 101, webSocket: cliente });
  }
  lista(salvo) { const a = []; for (const [p, c] of this.cli) if (p !== salvo) a.push({ p, d: c.d }); return a; }
  enviar(c, m) { try { c.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) { } }
  difundir(m, salvo) { const s = JSON.stringify(m); for (const [p, c] of this.cli) if (p !== salvo) this.enviar(c, s); }
  mensaje(c, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_PRES) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    c.t = Date.now();
    if (m.t === 'ping') return this.enviar(c, { t: 'pong' });
    if (m.t === 'p' && m.d && typeof m.d === 'object') {
      for (const k in m.d) { if (k.length > 12) continue; if (m.d[k] === null) delete c.d[k]; else c.d[k] = m.d[k]; }
      this.difundir({ t: 'p', p: c.peer, d: m.d }, c.peer); this.cambio(c, m.d);
    }
  }
  cerrar(c) {
    if (this.cli.get(c.peer) !== c) return;           // ya la sustituyó una reconexión
    this.cli.delete(c.peer); this.difundir({ t: 'x', p: c.peer }); this.sale(c);
  }
  entra(c) { } cambio(c, d) { } sale(c) { }
}

// ---------- vestíbulo: todos los jugadores conectados ----------
export class Vestibulo extends SalaBase { }

// ---------- partida: el servidor ejecuta el juego ----------
export class Partida extends SalaBase {
  constructor(ctx, env) { super(ctx, env); this.tipo = 'partida'; this.srv = null; this.bucle = null; this.mio = {}; }
  // el líder manda la configuración en su presencia (C); con ella se crea la partida una sola vez
  cambio(c, d) {
    if (this.srv || this.creando || !d.C || typeof d.C !== 'object') return;
    this.creando = true; const C = d.C, espera = Math.max(0, Math.min(6000, +C.retardo || 0));
    // se espera lo mismo que la presentación de equipos de los jugadores, para empezar todos a la vez
    setTimeout(() => { try { this.crear(C, c); } catch (e) { this.creando = false; this.enviar(c, { t: 'error', m: 'No se ha podido crear la partida: ' + e.message }); } }, espera);
  }
  entra(c) { if (this.srv) this.enviar(c, { t: 'p', p: 'servidor', d: this.mio }); }
  crear(C, c) {
    if (!Array.isArray(C.peers) || !C.peers.length || C.peers[0] !== c.peer) throw new Error('solo el líder puede crear la partida');
    const S = cargarJuego();
    S.clientes = () => { const a = []; for (const [p, c] of this.cli) a.push({ peer: p, presence: c.d, kind: 'viewer' }); return a; };
    S.publicar = patch => { for (const k in patch) { if (patch[k] === null) delete this.mio[k]; else this.mio[k] = patch[k]; } this.difundir({ t: 'p', p: 'servidor', d: patch }); };
    S.crear(C); this.srv = S; this.t0 = Date.now();
    let ult = Date.now();
    this.bucle = setInterval(() => {
      const ahora = Date.now(), dt = Math.min(0.05, Math.max(0.001, (ahora - ult) / 1000)); ult = ahora;
      try { S.paso(dt); } catch (e) { console.log('paso', e && e.stack); }
      if (S.terminada || (!this.cli.size && ahora - (this.vacia || ahora) > 30000)) this.cerrarPartida();
    }, 1000 / 30);
  }
  sale() { if (!this.cli.size) this.vacia = Date.now(); }
  cerrarPartida() {
    clearInterval(this.bucle); this.bucle = null;
    try { this.srv && this.srv.destruir(); } catch (e) { }
    this.srv = null; this.mio = {};
    for (const [, c] of this.cli) { try { c.ws.close(1000, 'partida terminada'); } catch (e) { } }
    this.cli.clear();
  }
}
