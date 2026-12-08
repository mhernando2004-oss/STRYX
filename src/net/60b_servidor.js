/* ===== Conexión con el servidor propio de STRYX (Cloudflare Worker + Durable Objects) =====
   Si el juego está publicado con su servidor (ver DEPLOY.md), la "sala" deja de ser la del artefacto de Claude y pasa a
   ser un WebSocket con el Worker. Ofrece la misma interfaz (presence, peers, onPeers, join…), así que el grupo, el chat
   y las invitaciones funcionan igual. Las partidas en grupo las ejecuta el servidor (ver server/servidor_juego.js).
   Dónde está el servidor: lo dice servidor.json (ver DEPLOY.md). Para probar: ?servidor=ws://127.0.0.1:8787/ws
   Se reconecta solo (0,4 s, 0,7 s, 1,2 s… hasta 5 s) y conserva el mismo identificador de jugador en la pestaña. */
const CF = {
  base: null, ok: false,
  peerId() {
    try { let p = sessionStorage.getItem('stx-peer'); if (!p || !/^[a-z0-9]{6,24}$/i.test(p)) { p = 'p' + Math.random().toString(36).slice(2, 12); sessionStorage.setItem('stx-peer', p); } return p; }
    catch (e) { return this._p || (this._p = 'p' + Math.random().toString(36).slice(2, 12)); }
  },
  // ¿hay servidor? Se lee servidor.json (mismo dominio): en Pages es un archivo {"ok":false} o con la dirección del Worker;
  // si el Worker sirve el juego, él mismo responde {"ok":true,"juego":"STRYX","ws":"/ws"}. Nunca da 404 (sin errores en consola).
  async buscar() {
    if (!/^https?:$/.test(location.protocol)) return null;
    const abs = w => /^wss?:\/\//.test(w) ? w : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + (w.startsWith('/') ? w : '/' + w);
    const q = (location.search.match(/[?&]servidor=([^&]+)/) || [])[1];
    const pedir = async (u, ms) => { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms); try { const r = await fetch(u, { signal: ctl.signal, cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(to); } };
    let ws = q ? decodeURIComponent(q) : null;
    if (!ws) { const j = await pedir('servidor.json', 3000); if (!j || !j.ws) return null; if (j.juego === 'STRYX') return (this.base = abs(j.ws)); ws = j.ws; }
    ws = abs(ws);
    const j2 = await pedir(ws.replace(/^ws/, 'http').replace(/\/ws$/, '/estado'), 4000);
    if (j2 && j2.ok && j2.juego === 'STRYX') return (this.base = ws);
    console.info('STRYX: el servidor multijugador no responde (' + ws + '); se juega sin él');
    return null;
  },
  sala(base) {
    const me = this.peerId(), salas = {};
    const mk = name => {
      const R = { name, mine: {}, others: new Map(), subs: new Set(), cs: new Set(), conn: false, ws: null, left: false, retry: 0, caidas: 0 };
      const snap = () => { const a = [{ peer: me, isMe: true, sameTab: true, kind: 'viewer', guest: false, by: null, presence: R.mine, updatedAt: Date.now() }]; for (const [p, o] of R.others) a.push({ peer: p, isMe: false, sameTab: false, kind: 'viewer', guest: false, by: null, presence: o.d, updatedAt: o.t }); return a; };
      let q = false; const fire = () => { if (q) return; q = true; setTimeout(() => { q = false; const p = snap(); for (const f of R.subs) try { f({ peers: p, joined: [], left: [], updated: p }); } catch (e) { } }, 0); };
      const conn = v => { if (R.conn === v) return; R.conn = v; if (!v) R.desde = performance.now(); for (const f of R.cs) try { f(v); } catch (e) { } };
      const abrir = () => {
        if (R.left) return; let ws;
        try { ws = R.ws = new WebSocket(base + '?sala=' + encodeURIComponent(name) + '&peer=' + me); } catch (e) { setTimeout(abrir, 2000); return; }
        ws.onopen = () => { R.retry = 0; conn(true); if (Object.keys(R.mine).length) ws.send(JSON.stringify({ t: 'p', d: R.mine })); };
        ws.onmessage = e => {
          let m; try { m = JSON.parse(e.data); } catch (_) { return; }
          if (m.t === 'ini') { R.others.clear(); for (const o of m.peers || []) R.others.set(o.p, { d: o.d || {}, t: Date.now() }); fire(); }
          else if (m.t === 'p') { let o = R.others.get(m.p); if (!o) R.others.set(m.p, o = { d: {}, t: 0 }); for (const k in m.d) { if (m.d[k] === null) delete o.d[k]; else o.d[k] = m.d[k]; } o.t = Date.now(); if (m.d.M) R.ultM = performance.now(); fire(); }
          else if (m.t === 'x') { R.others.delete(m.p); fire(); }
          else if (m.t === 'error') { R.err = m.m; console.warn('servidor:', m.m); try { HUD.toast(m.m); } catch (_) { } }
        };
        ws.onclose = ev => { if (R.ws === ws) R.ws = null; conn(false); if (R.left || ev.code === 1000) return; R.caidas++; setTimeout(abrir, Math.min(5000, 400 * Math.pow(1.7, R.retry++))); };
        ws.onerror = () => { };
      };
      R.api = {
        name,
        presence(patch) { for (const k in patch) { if (patch[k] === null) delete R.mine[k]; else R.mine[k] = patch[k]; } if (R.ws && R.ws.readyState === 1) try { R.ws.send(JSON.stringify({ t: 'p', d: patch })); } catch (e) { } return Promise.resolve(); },
        peers: () => snap(),
        onPeers(fn) { R.subs.add(fn); setTimeout(fire, 0); return () => R.subs.delete(fn); },
        connected: () => R.conn,
        onConnection(fn) { R.cs.add(fn); setTimeout(() => fn(R.conn), 0); return () => R.cs.delete(fn); },
        emit: () => Promise.reject({ code: 'not_permitted' }), on: () => () => { },
        leave() { R.left = true; try { R.ws && R.ws.close(1000, 'salgo'); } catch (e) { } delete salas[name]; return Promise.resolve(); },
        estado: () => ({ conectado: R.conn, desde: R.desde || 0, caidas: R.caidas, ultM: R.ultM || 0 }),
        cortar() { try { R.ws && R.ws.close(4000, 'prueba de corte'); } catch (e) { } },   // para las pruebas: simula que se cae la conexión
      };
      abrir(); setInterval(() => { if (R.ws && R.ws.readyState === 1) try { R.ws.send('{"t":"ping"}'); } catch (e) { } }, 20000);
      return R;
    };
    salas[''] = mk('');
    return Object.assign({}, salas[''].api, { srv: true, me, join(name) { if (!salas[name]) salas[name] = mk(name); return Promise.resolve(salas[name].api); } });
  },
};
// NET elige la sala: la del artefacto de Claude si existe; si no, el servidor propio; si no, la de prueba local
{ const i0 = NET.init; NET.init = function () {
    let real = false; try { real = !!(window.claude && typeof window.claude.use === 'function'); } catch (e) { }
    if (real) return i0.apply(this, arguments);
    this.pt = this.code; this.pj = Date.now(); setInterval(() => this.tick(), 200);
    CF.buscar().then(base => {
      if (base) { this.srv = true; this.tried = true; this.attach(CF.sala(base)); return; }
      const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) || /[?&]mock\b/.test(location.search);
      this.tried = true; if (local) { this.mock = true; this.attach(MockRoom()); } else if (Menu.tab === 'home' && G.state === 'menu') Menu.render();
    });
  }; }
// ---------- enlace de invitación (…/?grupo=STX-4K9P) y grupo que sobrevive a recargar la página ----------
NET.link = function () { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('grupo', this.partyCode()); return u.toString(); };
{ const m = location.search.match(/[?&]grupo=(STX-?[0-9A-Za-z]{4,5})/i);
  if (m) { NET.pendiente = { c: m[1], t: Date.now() }; try { history.replaceState(null, '', location.pathname); } catch (e) { } }
  else { try { const g = sessionStorage.getItem('stx-grupo'); if (g) NET.pendiente = { c: g, t: Date.now(), quiet: true }; } catch (e) { } } }
{ const tk = NET.tick; NET.tick = function () {
    const r = tk.apply(this, arguments), p = this.pendiente;
    if (p && this.room && this.myPeer()) {
      const c = String(p.c).toUpperCase().replace(/^STX-?/, ''), own = this.online().find(o => o.code === c);
      if (own && (own.st === 'partida' || own.st === 'sel')) { if (Date.now() - p.t > 600000) this.pendiente = null; }   // está jugando: se espera a que acabe
      else if (own) { this.pendiente = null; if (this.pt !== c && c !== this.code) this.joinCode(c, true); }
      else if (Date.now() - p.t > (p.quiet ? 15000 : 20000)) { this.pendiente = null; if (!p.quiet) HUD.toast('El grupo STX-' + c + ' no está conectado ahora'); }
    }
    try { if (this.pt !== this.code) sessionStorage.setItem('stx-grupo', 'STX-' + this.pt); else sessionStorage.removeItem('stx-grupo'); } catch (e) { }
    return r;
  }; }
{ const so = Menu.social; Menu.social = function () {
    const r = so.apply(this, arguments), el = $('lsoc'); if (!el) return r;
    const b = el.querySelector('.cpy'); if (b && !el.querySelector('.cpy.enl')) b.insertAdjacentHTML('afterend', '<button class="cpy enl" data-act="lobenlace"><b>ENLACE DE INVITACIÓN</b><em>COPIAR</em></button>');
    const h = el.querySelector('.nonet.hint'); if (h && NET.srv) h.innerHTML = 'Para jugar con un amigo: pásale el <b>enlace de invitación</b> (entra directo a tu grupo) o tu código <b>' + esc(NET.partyCode()) + '</b>.';
    return r;
  }; }
{ const a0 = Menu.act; Menu.act = function (a) {
    if (a === 'lobenlace') { const l = NET.link(); try { navigator.clipboard && navigator.clipboard.writeText(l); } catch (e) { } HUD.toast('Enlace copiado: ' + l); Snd.ui(); return; }
    return a0.apply(this, arguments);
  }; }
{ const st = document.createElement('style'); st.textContent = '#lsoc .cpy.enl{background:rgba(63,217,195,.1);color:var(--cian)}#lsoc .cpy.enl b{font-size:12px;letter-spacing:.12em}'; document.head.appendChild(st); }
