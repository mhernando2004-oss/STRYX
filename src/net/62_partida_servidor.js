/* ===== Partidas en grupo con servidor dedicado (cuando hay servidor propio, NET.srv) =====
   - El líder sigue organizando la selección de patrocinador, pero al terminarla NO simula la partida: manda la
     configuración al Durable Object de la partida y entra como un invitado más (índice 0). El servidor es la autoridad.
   - Los bots llevan "BOT " delante del nombre en las partidas en grupo (también con la sala del artefacto).
   - Interpolación: los demás jugadores se dibujan 100 ms en el pasado, entre dos estados del servidor (sin tirones).
   - Movimiento propio predicho en el cliente; si el servidor no lo acepta, manda una corrección ('tp').
   - Reconexión: el WebSocket se recupera solo; si recargas la página durante una partida, vuelves a ella. */
const NMS = {
  RETARDO: 3600,                           // lo que tarda la presentación de equipos antes de cargar el mapa
  guardar(mt) { try { sessionStorage.setItem('stx-partida', JSON.stringify({ mt, t: Date.now() })); } catch (e) { } },
  olvidar() { try { sessionStorage.removeItem('stx-partida'); } catch (e) { } },
  leer() { try { const o = JSON.parse(sessionStorage.getItem('stx-partida') || 'null'); return o && Date.now() - o.t < 3600e3 ? o.mt : null; } catch (e) { return null; } },
};
// ---------- nombres de los bots ----------
{ const ao = AgentSel.open; AgentSel.open = function () {
    const r = ao.apply(this, arguments);
    if (NM.role === 'host' && this.party > 1) {
      for (let i = this.party; i < this.n; i++) if (this.ro.names[i] && !/^BOT /.test(this.ro.names[i])) this.ro.names[i] = 'BOT ' + this.ro.names[i];
      NM.mt = Object.assign({}, NM.mt, { names: this.ro.names.slice(), srv: NET.srv ? 1 : 0 }); NET.set({ mt: NM.mt }); this._built = false; this.render();
    }
    return r;
  }; }
// ---------- el invitado: con servidor, el "anfitrión" es el servidor ----------
{ const gp = NM.guestPrep.bind(NM); NM.guestPrep = function (mt) {
    gp(mt); this.srvMode = !!mt.srv; this.srvLead = false; this.rejoin = false;
    if (this.srvMode) { this.hostPeer = 'servidor'; this.off = undefined; NMS.guardar(mt); }
  }; }
// ---------- el líder: al acabar la selección, crea la partida en el servidor y pasa a ser invitado ----------
{ const pr = AgentSel.present; AgentSel.present = function () {
    const lead = NM.role === 'host' && this.party > 1 && NET.srv;
    const r = pr.apply(this, arguments);
    if (lead && NM.mt && NM.mt.go) {
      const go = NM.mt.go, C = { id: NM.id, m: P.sel.mode, peers: NM.peers.slice(), names: this.ro.names.slice(), ag: go.ag.slice(), map: go.map, atk: go.atk, retardo: NMS.RETARDO };
      NM.mt = Object.assign({}, NM.mt, { srv: 1 }); NET.set({ mt: NM.mt });
      NM.role = 'guest'; NM.gi = 0; NM.hostPeer = 'servidor'; NM.srvMode = true; NM.srvLead = true; NM.rejoin = false;
      NM.off = undefined; NMS.guardar(NM.mt);
      const mandar = () => { if (NM.ch) NM.pres({ C }); else setTimeout(mandar, 100); }; mandar();
    }
    // los invitados guardan también el mapa y los patrocinadores (por si recargan la página durante la partida)
    if (!lead && NM.srvMode && this.netGo) { const m = NMS.leer(); if (m && m.id === NM.id) NMS.guardar(Object.assign(m, { go: this.netGo })); }
    return r;
  }; }
// los invitados normales entran por AgentSel.netOpen → guestPrep (ya con el servidor como anfitrión)
// ---------- sucesos nuevos del servidor ----------
{ const de = NM.doEvent.bind(NM); NM.doEvent = function (t, d) {
    if (t === 'tp') { const s = this.sold(d[0]); if (s === Pl && Pl.alive) { Pl.pos.x = d[1] / 100; Pl.pos.z = d[2] / 100; Pl.pos.y = World.hAt(Pl.pos.x, Pl.pos.z); Pl.vel.x = Pl.vel.z = 0; } return; }
    if (t === 'vu') { const s = this.sold(d[0]); if (s && s !== Pl) HUD.toast(s.name + ' ha vuelto a la partida'); return; }
    return de(t, d);
  }; }
// ---------- interpolación de los demás (estado del servidor de hace 100 ms) ----------
{ const as = NM.applySnap.bind(NM); NM.applySnap = function (M) {
    const now = performance.now();
    // al volver a una partida (recarga): ronda, bando y armas del servidor
    if (this.rejoin && Tac.on && !Match.over && Array.isArray(M.S)) {
      this.rejoin = false; if (typeof M.r === 'number') Tac.round = M.r; if (typeof M.a === 'number') Tac.atk = M.a;
      // las órdenes siguen numeradas desde la última que el servidor tiene de mí (si no, las ignoraría)
      const ack = Array.isArray(M.ak) ? +M.ak[this.gi] || 0 : 0; if (ack > this.oseq) this.oseq = ack;
      const st = M.ST && M.ST[this.gi]; if (st) { Pl.prim = this.wd(st[9]); Pl.sec = this.wd(st[10]) || 'pnueve'; try { Tac.equipPlayer(); VM.set(Pl.slot()); } catch (e) { } }
      HUD.toast('Has vuelto a la partida');
    }
    as(M);
    if (typeof M.st !== 'number') return;
    const o = now - M.st; this.off = this.off === undefined ? o : Math.min(this.off + 1.5, o);   // retraso mínimo visto (sube despacio)
    for (let h = 0; h < M.S.length; h++) {
      const s = this.sold(h), a = M.S[h]; if (!s || s === Pl || !a) continue;
      const b = s.nbuf || (s.nbuf = []); b.push([M.st, a[0] / 100, a[2] / 100, a[3] / 100]); if (b.length > 24) b.shift();
    }
  }; }
{ const pu = NM.puppet.bind(NM); NM.puppet = function (b, dt) {
    const n = b.net, buf = b.nbuf;
    if (this.srvMode && n && buf && buf.length > 1 && b.alive && this.off !== undefined) {
      const T = performance.now() - this.off - 100;
      let i = buf.length - 1; while (i > 0 && buf[i - 1][0] > T) i--;
      const A = buf[Math.max(0, i - 1)], B = buf[i], span = B[0] - A[0], k = span > 0 ? clamp((T - A[0]) / span, 0, 1.15) : 1;
      const x = A[1] + (B[1] - A[1]) * k, z = A[2] + (B[2] - A[2]) * k, yaw = A[3] + wrapA(B[3] - A[3]) * k;
      b.pos.x = x; b.pos.z = z;
      b.yaw = yaw; n.x = x; n.z = z; n.yaw = yaw;
    }
    return pu(b, dt);
  }; }
// ---------- fin, abandono y pérdida de conexión ----------
{ const en = NM.end.bind(NM); NM.end = function () {
    const lead = this.srvLead; this.srvMode = false; this.srvLead = false; NMS.olvidar();
    const r = en(); if (lead) NET.set({ mt: null, q: null }); return r;
  }; }
{ const gt = NM.guestTick.bind(NM); NM.guestTick = function () {
    if (this.srvMode && this.started && !this.ended && this.ch && this.ch.estado) {
      const e = this.ch.estado(); if (!e.conectado && e.desde && performance.now() - e.desde > 30000) return this.hostLost('Se ha perdido la conexión con el servidor');
    }
    return gt();
  }; }
// aviso: con servidor, "reconectando" en vez de "esperando al líder"
setInterval(() => { const el = $('netw'); if (el) el.textContent = NM.srvMode ? 'Reconectando con el servidor…' : 'Esperando al líder del grupo…'; }, 500);
// ---------- volver a la partida tras recargar la página ----------
NM.volver = async function (mt) {
  const md = D.modes[mt.m]; if (!md || !mt.go || G.state !== 'menu' || this.role) return;
  // primero se comprueba que la partida sigue viva en el servidor
  const ch = await NET.room.join('stx-' + mt.id); let vivo = false;
  for (let i = 0; i < 30 && !vivo; i++) { await new Promise(r => setTimeout(r, 100)); const s = ch.peers().find(p => p.peer === 'servidor'); vivo = !!(s && s.presence && s.presence.M && s.presence.M.id === mt.id && !(s.presence.M.E || []).some(e => e[1] === 'fin')); }
  if (!vivo) { ch.leave(); NMS.olvidar(); return; }
  this.done = mt.id; P.sel.mode = mt.m; this.guestPrep(mt); if (this.gi < 0) { this.role = null; NMS.olvidar(); return; }
  this.rejoin = true; this.atk = mt.go.atk;
  const ro = { names: [], agents: [] }; for (let h = 0; h < md.players; h++) { const l = this.L(h); ro.names[l] = l === 0 ? P.name : String(mt.names[h] || 'Bot'); ro.agents[l] = mt.go.ag[h] || null; }
  P.tac.agent = ro.agents[0] || P.tac.agent; Tac.roster = ro; Game.nextMap = mt.go.map; Menu.q = null;
  HUD.toast('Volviendo a la partida en curso…'); Game.deploy();
};
{ let probado = false; setInterval(() => {
    if (probado || !NET.srv || !NET.room || G.state !== 'menu' || NM.role) return; probado = true;
    const mt = NMS.leer(); if (mt && mt.srv) NM.volver(mt).catch(e => console.warn('volver', e));
  }, 1000); }
// ---------- selección en grupo: si el líder "desaparece" un momento (su pestaña cargando el mapa), se espera ----------
{ const nt = AgentSel.netTick; AgentSel.netTick = function () {
    const L = NET.leader(), mt = L && L !== 'me' ? L.s.mt : null;
    if (!mt && this.net && !this.netGo) { this._sinL = this._sinL || performance.now(); if (performance.now() - this._sinL < 8000) return; }
    else this._sinL = 0;
    // los nombres pueden llegar en dos tandas (el líder añade "BOT " a los bots justo después de abrir la selección):
    // el invitado los copia en cada vuelta para que los bots salgan marcados también en su pantalla de carga y su marcador
    if (mt && mt.id === this.net && Array.isArray(mt.names) && this.ro) for (let h = 0; h < this.n; h++) { const l = NM.L(h); if (l !== 0 && typeof mt.names[h] === 'string' && mt.names[h]) this.ro.names[l] = mt.names[h].slice(0, 24); }
    return nt.apply(this, arguments);
  }; }
