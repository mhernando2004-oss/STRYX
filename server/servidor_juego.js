/* ===== Modo servidor dedicado (solo se incluye en el paquete del Durable Object) =====
   El servidor ejecuta EL MISMO código del juego que el navegador, sin pantalla, en el papel de "anfitrión" de NM:
   simula bots, rondas, economía, núcleo, habilidades y daño, y manda el estado a ~30 Hz. Todos los humanos son invitados.
   Diferencias con el anfitrión del navegador:
   - El soldado 0 (Pl) es el líder del grupo, pero lo mueve la red (no el teclado): posición, vista, agacharse, plantar…
   - Todo lo que manda un cliente se valida antes de aplicarlo:
       · posición: velocidad máxima (con margen para impulsos y habilidades), no atravesar paredes ni salir del mapa,
         y en la fase de compra no salir de la zona de salida; si no cuadra, se corrige al cliente (suceso 'tp').
       · disparos: el arma tiene que ser suya, tiene que haber disparado (contador de disparos), el objetivo tiene que
         estar a la distancia que dice y a la vista (con compensación de latencia: posiciones de los últimos 350 ms),
         y el daño se recalcula con las estadísticas del arma (caída por distancia, cabeza/piernas, pared).
       · compras, habilidades y plantar/desactivar ya pasan por las reglas del propio juego (créditos, fase, cargas…). */
const SRV = {
  activo: true, clientes: () => [], publicar: () => { }, rel: 0, hist: new Map(), pos: new Map(), arma: new Map(), tiros: new Map(), tpT: new Map(),
  log: [],
  avisar(t) { this.log.push(t); if (this.log.length > 40) this.log.shift(); },
  // ---------- arranque sin pantalla ----------
  init(comodin) {
    Game.renderer = comodin('renderer'); Save.load(); P.settings.diff = 1; G.diff = 1;
    G.scene = new THREE.Scene(); Game.cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 700);
    G.hemi = new THREE.HemisphereLight(0xffffff, 0x6a707a, 0.7); G.scene.add(G.hemi); G.fill = new THREE.DirectionalLight(0x9fc0ff, 0.22); G.scene.add(G.fill);
    G.sun = new THREE.DirectionalLight(0xffffff, 2.2); G.scene.add(G.sun); G.scene.add(G.sun.target);
    Models.init(); FX.init(G.scene); Combat.init(G.scene); Abil.init(G.scene); VM.init(); HUD.init(); G.state = 'menu';
  },
  // ---------- crear la partida con la configuración que manda el líder ----------
  // C = { id, m: modo, peers: [líder, amigos…], names: [10 nombres], ag: [10 patrocinadores], map, atk }
  crear(C) {
    const md = D.modes[C.m]; if (!md || !md.tac || md.range) throw new Error('modo no válido');
    if (!D.tacMaps[C.map] || C.map === 'campo') throw new Error('mapa no válido');
    const n = md.players, peers = C.peers.slice(0, Math.min(5, n / 2)).map(String);
    const names = Array.from({ length: n }, (_, i) => String((C.names || [])[i] || 'Jugador').slice(0, 24));
    // los bots se marcan como bots en el nombre (los humanos son los primeros de cada lista)
    for (let i = peers.length; i < n; i++) if (!/^BOT /.test(names[i])) names[i] = 'BOT ' + names[i];
    const ag = Array.from({ length: n }, (_, i) => D.agentById[(C.ag || [])[i]] ? C.ag[i] : null);
    P.sel.mode = C.m; Game.nextMap = C.map; P.name = names[0]; if (ag[0]) P.tac.agent = ag[0];
    NM.hostPrep(peers); NM.id = String(C.id).slice(0, 12); NM.atk = C.atk ? 1 : 0; NM.srv = true;
    Tac.roster = { names, agents: ag }; G.noLock = true;
    Game.deploy(); HUD.countdown(null); if (G.state === 'countdown') G.state = 'playing';
    this.rel = 0; this.hist.clear(); this.pos.clear(); this.tiros.clear(); this.tpT.clear();
    this.creada = { id: NM.id, mapa: Match.map.id, modo: C.m };
  },
  // ---------- paso del servidor ----------
  paso(dt) {
    if (!NM.role) return;
    if (NM.endAt && performance.now() > NM.endAt) { NM.end(); this.terminada = true; return; }
    this.rel += dt;
    if (Tac.on && !Match.over && (G.state === 'playing' || G.state === 'paused' || G.state === 'countdown')) { G.state = 'playing'; Game.step(dt); }
    // historial de posiciones para la compensación de latencia (1 s)
    for (const s of G.soldiers) { let h = this.hist.get(s); if (!h) { h = []; this.hist.set(s, h); } h.push([this.rel, s.pos.x, s.pos.y, s.pos.z, s.alive]); while (h.length && h[0][0] < this.rel - 1) h.shift(); }
    NM.snapT = -1e9; NM.hostTick();                               // una instantánea por paso (~30 Hz)
  },
  // ---------- validación de posiciones ----------
  mover(s, x, y, z, flags) {
    const now = this.rel; let st = this.pos.get(s); if (!st) { st = { x: s.pos.x, z: s.pos.z, t: now, bolsa: 8 }; this.pos.set(s, st); }
    const dt = Math.max(0.001, now - st.t), dx = x - st.x, dz = z - st.z, d = Math.hypot(dx, dz);
    st.bolsa = Math.min(8, st.bolsa + dt * 4);                       // margen para impulsos (habilidades de movimiento, empujones)
    const lim = 7.6 * dt + 0.25;                                     // andar/correr en táctico ~5,4 m/s; margen por la red
    let ok = true;
    if (!isFinite(x) || !isFinite(z) || Math.abs(x) > 400 || Math.abs(z) > 400) ok = false;
    else if (d > lim) { if (d - lim <= st.bolsa) st.bolsa -= d - lim; else ok = false; }
    if (ok && d > 0.05 && !World.free(x, z, 0.22)) ok = false;
    if (ok && d > 0.3) { const yb = (s.pos.y || 0) + 0.6, t = World.ray(st.x, yb, st.z, dx / d, 0, dz / d, d); if (t < d - 0.3) ok = false; }
    if (ok && Tac.on && Tac.phase === 'buy' && !Tac.zonaOk(s, x, z)) ok = false;          // atacantes tras la barrera, defensores en su mitad
    if (!ok && now < (this.hold || 0)) { s.pos.x = st.x; s.pos.z = st.z; st.t = now; return false; }   // tras empezar la ronda se espera al cliente sin corregirle
    if (!ok) {
      const t0 = this.tpT.get(s) || -9; if (now - t0 > 0.4) { this.tpT.set(s, now); NM.ev('tp', [NM.sid(s), Math.round(st.x * 100), Math.round(st.z * 100)]); this.avisar('posición corregida de ' + s.name); }
      s.pos.x = st.x; s.pos.z = st.z; st.t = now; return false;
    }
    st.x = x; st.z = z; st.t = now; s.pos.x = x; s.pos.z = z; if (typeof y === 'number' && isFinite(y)) { const fy = World.hAt(x, z); s.pos.y = clamp(y, fy - 0.2, fy + 4); }
    return true;
  },
  // ---------- validación de disparos ----------
  // o = [víctima, daño, cabeza, pierna, arma, distancia, pared, cuchillo]
  disparo(b, o) {
    const v = G.soldiers[o[0]]; if (!v || !v.alive || !b.alive || v.team === b.team) return null;
    const melee = !!o[7], head = !!o[2], leg = !head && !!o[3], wall = !!o[6], wid = String(o[4] || '');
    const eye = { x: b.pos.x, y: b.pos.y + (b.crouch ? 1.1 : 1.55), z: b.pos.z };
    // el objetivo: alguna de sus posiciones de los últimos 350 ms tiene que encajar (latencia)
    const h = this.hist.get(v) || [[this.rel, v.pos.x, v.pos.y, v.pos.z, true]];
    let mejor = null;
    for (let i = h.length - 1; i >= 0; i--) {
      const q = h[i]; if (q[0] < this.rel - 0.35) break; if (!q[4]) continue;
      const dist = Math.hypot(q[1] - eye.x, q[3] - eye.z);
      if (melee) { if (dist <= 2.8) { mejor = { dist }; break; } continue; }
      const vis = World.visible(eye.x, eye.y, eye.z, q[1], q[2] + (head ? 1.55 : leg ? 0.5 : 1.1), q[3]);
      if (vis || wall) { mejor = { dist }; if (vis) break; }
    }
    if (!mejor) { this.avisar('impacto rechazado (no se ve o lejos): ' + b.name + ' → ' + v.name); return null; }
    if (!melee) {
      const st = D.weapons[wid]; if (!st) return null;
      if (wid !== b.prim && wid !== b.sec && !(b.isPlayer && (Pl.prim === wid || Pl.sec === wid))) { this.avisar('arma que no lleva: ' + b.name + ' ' + wid); return null; }
      if (wall && !(st.pen > 0)) return null;
      // munición disparada desde la última comprobación (contador que manda el cliente)
      const t = this.tiros.get(b) || { f: null, credito: 0 };
      const f = b.isPlayer ? (Pl._fc || 0) % 1000 : (b.net && b.net.f) | 0;
      if (t.f === null) t.f = f; t.credito = Math.min(12, t.credito + ((f - t.f + 1000) % 1000)); t.f = f; this.tiros.set(b, t);
      if (t.credito <= 0) { this.avisar('impacto sin disparo: ' + b.name); return null; }
      // daño máximo de una bala (o de un disparo de escopeta) a esa distancia y en esa zona; cada bala gasta un disparo
      const zona = head ? (st.head || 3) : leg ? (st.leg || 0.85) : 1, max = Combat.falloff(st, Math.max(0, mejor.dist - 1.5)) * zona * (wall ? 0.5 : 1) * (st.pellets || 1) * 1.05;
      const pide = Math.max(0, +o[1] || 0), balas = Math.max(1, Math.ceil(pide / max - 1e-6)), usa = Math.min(balas, t.credito);
      t.credito -= usa;
      return { dmg: Math.min(pide, max * usa), head, leg, wall, wid, dist: mejor.dist };
    }
    return { dmg: clamp(+o[1] || 0, 0, 150), head: false, leg: false, melee: true, wid: 'knife', dist: mejor.dist };
  },
  // ---------- el líder (Pl en el servidor) lo mueve la red ----------
  aplicarPl(g) {
    if (!Array.isArray(g.p)) return; const x = g.p[0] / 100, y = g.p[1] / 100, z = g.p[2] / 100;
    const ox = Pl.pos.x, oz = Pl.pos.z;
    if (Pl.alive) this.mover(Pl, x, y, z, g.fl);
    Pl.yaw = (g.p[3] || 0) / 100; Pl.pitch = (g.p[4] || 0) / 100;
    const sp = (g.p[5] || 0) / 10, d = Math.hypot(Pl.pos.x - ox, Pl.pos.z - oz) || 1; Pl.vel.x = (Pl.pos.x - ox) / d * sp; Pl.vel.z = (Pl.pos.z - oz) / d * sp;
    const fl = g.fl | 0; Pl.crouch = !!(fl & 4); Pl.ground = !(fl & 8); Pl.reloadT = fl & 16 ? 1 : 0; Input.keys.KeyF = !!(fl & 3);
    Pl._fc = g.f | 0; this.plW = typeof g.w === 'number' ? g.w : -1;
    const w = NM.wd(g.w); if (w) { const i = Pl.slots ? Pl.slots.findIndex(sl => sl && sl.wid === w) : -1; if (i >= 0) Pl.cur = i; }
  },
};
// ---------- ganchos del modo servidor ----------
// Pl no lee el teclado: si está vivo, su posición la pone aplicarPl; si está muerto, sigue la lógica normal (cámara de muerte, temporizadores)
{ const u0 = Pl.update.bind(Pl); Pl.update = function (dt) { if (!this.alive) return u0(dt); this.eyeH = this.crouch ? 1.05 : 1.62; }; }
// en el servidor nunca hay pantalla de pausa ni cuenta atrás: la partida sigue sola
Game.lock = function () { }; Game.locked = () => false; Game.pause = function () { };
// los soldados de la red: posición validada en vez de copiarla tal cual
{ const ar = NM.applyRemote.bind(NM); NM.applyRemote = function (b, g) {
    if (!Array.isArray(g.p)) return; const bx = b.pos.x, bz = b.pos.z;
    const ok = !b.alive || SRV.mover(b, g.p[0] / 100, g.p[1] / 100, g.p[2] / 100, g.fl);
    const q = { p: g.p.slice(), f: g.f, w: g.w, fl: g.fl, O: g.O, id: g.id };
    if (!ok || !b.alive) { q.p[0] = Math.round(b.pos.x * 100); q.p[2] = Math.round(b.pos.z * 100); }
    b.pos.x = bx; b.pos.z = bz;                                      // NM.puppet lo lleva hasta ahí con suavizado
    return ar(b, q);
  }; }
// los impactos: validados y con el daño recalculado
{ const d0 = NM.doOrder.bind(NM); NM.doOrder = function (b, t, d) {
    if (t === 'h') { const r = SRV.disparo(b, d || []); if (!r) return; const v = G.soldiers[d[0]]; this.ordering = true; try { Combat.damage(v, r.dmg, b, { head: r.head, leg: r.leg, wid: r.wid, dist: r.dist, wall: r.wall, melee: r.melee }); } finally { this.ordering = false; } return; }
    if (t === 'c' && Array.isArray(d) && Array.isArray(d[1])) { const e = NM.u3(d[1]); if (!e || Math.hypot(e.x - b.pos.x, e.z - b.pos.z) > 2.5) { SRV.avisar('habilidad desde lejos: ' + b.name); return; } }
    return d0(b, t, d);
  }; }
// el anfitrión del servidor también recibe al líder (índice 0) y vuelve a unir a quien se reconecta
{ const ht = NM.hostTick.bind(NM); NM.hostTick = function () {
    if (!this.started) return ht();
    const ps = this.chPeers(), now = performance.now();
    const lp = ps.find(x => x.peer === this.peers[0]), g = lp && lp.presence && lp.presence.G;
    if (g && g.id === this.id && !g.q) {
      Pl.lastSeen = now; SRV.aplicarPl(g);
      const last = this.lastO[this.peers[0]] || 0, O = (Array.isArray(g.O) ? g.O : []).filter(o => Array.isArray(o) && o[0] > last).sort((a, c) => a[0] - c[0]);
      for (const o of O) { try { this.doOrder(Pl, o[1], o[2]); } catch (e) { console.warn('orden', e); } this.lastO[this.peers[0]] = o[0]; }
    } else { Input.keys.KeyF = false; }
    // amigos que vuelven tras perder la conexión: recuperan su soldado
    for (let i = 1; i < this.peers.length; i++) {
      const b = G.soldiers[i]; if (!b || b.remote) continue; const p = ps.find(x => x.peer === this.peers[i]), q = p && p.presence && p.presence.G;
      if (q && q.id === this.id && !q.q && !b.gone) { b.remote = this.peers[i]; b.lastSeen = now; b.net = null; SRV.avisar(b.name + ' ha vuelto'); NM.ev('vu', [i]); }
    }
    return ht();
  }; }
// quien sale con "abandonar" ya no recupera el soldado
{ const dr = NM.dropRemote.bind(NM); NM.dropRemote = function (b, quit) { if (quit) b.gone = true; return dr(b, quit); }; }
// la instantánea del servidor: arma del líder tal y como la lleva en su pantalla
{ const sn = NM.snapshot.bind(NM); NM.snapshot = function () { const M = sn(); if (M.S[0] && SRV.plW !== undefined) M.S[0][8] = SRV.plW; M.srv = 1; M.st = Math.round(SRV.rel * 1000); return M; }; }
// sin límite de 4 KiB: el canal del servidor no es la presencia del artefacto
NM.channel = async function () { this.ch = { srv: true, presence: p => { SRV.publicar(p); return Promise.resolve(); }, peers: () => SRV.clientes() }; };
// al empezar cada ronda (y al revivir) el servidor coloca a todos: se olvidan las posiciones anteriores
{ const sr = Tac.startRound; Tac.startRound = function () { const r = sr.apply(this, arguments); SRV.pos.clear(); SRV.tpT.clear(); SRV.hold = SRV.rel + 2.5; return r; }; }
{ const rv = Tac.revive; Tac.revive = function (s) { const r = rv.apply(this, arguments); SRV.pos.delete(s); return r; }; }
