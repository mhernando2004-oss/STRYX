/* ===== Partida online en el mismo equipo =====
   El líder del grupo (anfitrión) simula la partida entera: bots, rondas, economía, núcleo y daño. Cada amigo juega en su
   navegador con su propio movimiento y puntería; manda su posición, sus disparos acertados, compras y habilidades, y
   recibe del anfitrión el estado de todos (posiciones, vida, créditos, núcleo, armas en el suelo) y los sucesos
   (bajas, rondas, plantar, habilidades…), que se reproducen con las mismas funciones del juego.
   Índices: G.soldiers del anfitrión = [anfitrión, amigo 1, amigo 2…, bots]. Cada invitado se pone a sí mismo en el 0. */
const NM = {
  role: null, id: null, peers: [], gi: 0, hostPeer: null, ch: null, atk: undefined,
  evs: [], evSeq: 0, sn: 0, snapT: 0, orders: [], oseq: 0, lastO: {}, lastEv: 0, lastN: -1, seenHost: 0, stT: 0, endAt: 0, ended: false,
  pend: {}, pdm: {}, replaying: false, allowEnd: false, allowRound: false, mirror: false,
  WIDS: Object.keys(D.weapons),
  wi(id) { return id ? this.WIDS.indexOf(id) : -1; }, wd(i) { return typeof i === 'number' && i >= 0 ? this.WIDS[i] || null : null; },
  L(h) { if (this.role !== 'guest') return h; const g = this.gi; return h === g ? 0 : h < g ? h + 1 : h; },
  H(l) { if (this.role !== 'guest') return l; const g = this.gi; return l === 0 ? g : l <= g ? l - 1 : l; },
  sold(h) { return typeof h === 'number' && h >= 0 ? G.soldiers[this.L(h)] || null : null; },
  sid(s) { return s ? this.H(s.id) : -1; },
  live() { return !!this.role && Tac.on && !Match.over; },
  // ---- canal de la partida: sala con nombre (o la sala general si no hay) ----
  async channel() {
    const name = 'stx-' + this.id; this.ch = null;
    try { if (NET.room && NET.room.join) this.ch = await NET.room.join(name); } catch (e) { this.ch = null; }
    if (!this.ch && NET.room) this.ch = { lobby: true, presence: p => NET.room.presence(p), peers: () => NET.room.peers() };
  },
  pres(o) { if (this.ch) this.ch.presence(o).catch(() => { }); },
  chPeers() { try { return this.ch ? this.ch.peers() : []; } catch (e) { return []; } },
  reset() { this.started = false; this.hostHere = 0; this.evs = []; this.evSeq = 0; this.sn = 0; this.orders = []; this.oseq = 0; this.lastO = {}; this.lastEv = 0; this.lastN = -1; this.pend = {}; this.pdm = {}; this.ended = false; this.endAt = 0; this.drSig = ''; this.seenHost = performance.now(); },
  hostPrep(peers) { this.reset(); this.role = 'host'; this.id = Math.random().toString(36).slice(2, 8); this.peers = peers; this.gi = 0; this.hostPeer = peers[0]; this.atk = undefined; this.channel(); },
  guestPrep(mt) { this.reset(); this.role = 'guest'; this.id = mt.id; this.peers = mt.peers.slice(); this.gi = this.peers.indexOf(NET.myPeer()); this.hostPeer = this.peers[0]; this.atk = undefined; this.channel(); },
  end() {
    if (!this.role) return; const ch = this.ch, r = this.role; this.role = null;
    try { if (ch) { if (ch.lobby) ch.presence(r === 'host' ? { M: null } : { G: null }); else if (ch.leave) ch.leave(); } } catch (e) { }
    this.ch = null; if (r === 'host') NET.set({ mt: null, q: null }); else NET.set({ sel: null });
  },
  ev(type, data) { this.evs.push([++this.evSeq, type, data]); if (this.evs.length > 24) this.evs.shift(); },
  order(type, data) { if (this.role !== 'guest' || this.replaying) return; this.orders.push([++this.oseq, type, data]); if (this.orders.length > 32) this.orders.shift(); },
  r: v => Math.round(v),
  v3(v) { return v ? [Math.round(v.x * 100), Math.round(v.y * 100), Math.round(v.z * 100)] : 0; },
  u3(a) { return Array.isArray(a) ? { x: a[0] / 100, y: a[1] / 100, z: a[2] / 100 } : null; },

  // ================= ANFITRIÓN =================
  snapshot() {
    const S = [], ST = [], R = Math.round;
    for (const s of G.soldiers) {
      const isP = s.isPlayer; let pitch = 0;
      if (isP) pitch = Pl.pitch; else if (s.net) pitch = s.net.pitch || 0; else if (s.target && s.vis) { const t = s.target; pitch = Math.atan2(t.pos.y + 1.2 - (s.pos.y + 1.5), Math.hypot(t.pos.x - s.pos.x, t.pos.z - s.pos.z) || 1); }
      const busy = isP ? Pl.busy : '', fl = (s.alive ? 1 : 0) | (s.planting || busy === 'plant' ? 2 : 0) | (s.defusing || busy === 'def' ? 4 : 0) | ((isP ? Pl.crouch || Pl.slideT > 0 : s.crouch) ? 8 : 0) | ((isP ? !Pl.ground : s.jy > 0) ? 16 : 0) | ((isP ? Pl.reloadT > 0 : s.reloadT > 0) ? 32 : 0);
      const w = isP ? (Pl.slot() ? Pl.slot().wid : null) : s.wid, sp = isP ? Math.hypot(Pl.vel.x, Pl.vel.z) : s.speed || 0, ch = s.ch || {};
      S.push([R(s.pos.x * 100), R(s.pos.y * 100), R(s.pos.z * 100), R(s.yaw * 100), R(pitch * 100), Math.ceil(Math.max(0, s.hp)), R(s.armor || 0), fl, this.wi(w), (s._fc || 0) % 1000, R(sp * 10)]);
      ST.push([s.cr | 0, s.ult | 0, ch.C | 0, ch.Q | 0, ch.E | 0, s.kills | 0, s.deaths | 0, s.as | 0, R(s.cs || 0), this.wi(s.prim), this.wi(s.sec)]);
    }
    for (const k in this.pdm) { const d = this.pdm[k]; this.ev('dm', [+k, d.a, R(d.n), d.h ? 1 : 0]); } this.pdm = {};
    const c = Tac.core, CS = ['none', 'dropped', 'carried', 'planted'];
    const M = { id: this.id, n: ++this.sn, ph: ['buy', 'live', 'planted', 'end'].indexOf(Tac.phase), tt: R(Tac.t * 10), r: Tac.round, a: Tac.atk, sc: Match.scores.slice(), S, ST,
      c: c ? [CS.indexOf(c.state), c.holder ? c.holder.id : -1, R(c.x * 100), R(c.z * 100), R((c.prog || 0) * 100), R((c.def || 0) * 100), c.ck ? 1 : 0, c.site || ''] : null,
      ob: (Tac.orbs || []).reduce((a, o, i) => a | (o.on ? 1 << i : 0), 0), dr: (Tac.drops || []).map(d => [this.wi(d.wid), R(d.x * 10), R(d.z * 10)]),
      ak: this.peers.map(p => this.lastO[p] || 0), E: this.evs };
    // la presencia tiene un límite de 4 KiB: si no cabe, se quitan los sucesos más viejos
    const cap = this.ch && this.ch.lobby ? 3200 : 3900; while (JSON.stringify(M).length > cap && M.E.length > 4) M.E = M.E.slice(1);
    return M;
  },
  hostTick() {
    const now = performance.now(), ps = this.chPeers(); if (!this.started) return;
    if (Tac.on && G.state !== 'menu') for (let i = 1; i < this.peers.length; i++) {
      const b = G.soldiers[i]; if (!b || !b.remote) continue;
      const p = ps.find(x => x.peer === b.remote), g = p && p.presence && p.presence.G;
      if (g && g.id === this.id && !g.q) { b.lastSeen = now; this.applyRemote(b, g); }
      else if (now - (b.lastSeen || now) > 8000 || (g && g.q)) this.dropRemote(b, g && g.q);
    }
    if (now - this.snapT > 45) { this.snapT = now; this.pres({ M: this.snapshot() }); }
  },
  applyRemote(b, g) {
    if (!Array.isArray(g.p)) return; const n = b.net || (b.net = {});
    const gx = g.p[0] / 100, gz = g.p[2] / 100;
    // tras empezar la ronda se espera a que el invitado aparezca en su nueva posición
    if (b.netHold && performance.now() < b.netHold && Math.hypot(gx - b.pos.x, gz - b.pos.z) > 3) { n.sp = 0; } else { b.netHold = 0; n.x = gx; n.y = g.p[1] / 100; n.z = gz; }
    n.yaw = g.p[3] / 100; n.pitch = g.p[4] / 100; n.sp = (g.p[5] || 0) / 10; n.f = g.f;
    b.planting = !!(g.fl & 1); b.defusing = !!(g.fl & 2); n.cr = !!(g.fl & 4); n.air = !!(g.fl & 8); n.rl = !!(g.fl & 16);
    const w = this.wd(g.w); if (w && w !== b.wid && b.alive) Bots.setWeapon(b, w);
    const last = this.lastO[b.remote] || 0, O = (Array.isArray(g.O) ? g.O : []).filter(o => Array.isArray(o) && o[0] > last).sort((a, c) => a[0] - c[0]);
    for (const o of O) { try { this.doOrder(b, o[1], o[2]); } catch (e) { console.warn('orden', e); } this.lastO[b.remote] = o[0]; }
  },
  doOrder(b, t, d) {
    this.ordering = true;
    try {
      if (t === 'h') { const v = G.soldiers[d[0]]; if (!v || !v.alive || v.team === b.team || !b.alive) return; FX.burst(v.pos.x, v.pos.y + (d[2] ? 1.6 : 1.15), v.pos.z, d[2] ? 6 : 3, 'blood', 2.2); Combat.damage(v, +d[1] || 0, b, { head: !!d[2], leg: !!d[3], wid: String(d[4] || ''), dist: +d[5] || 0, wall: !!d[6], melee: !!d[7] }); return; }
      if (t === 'bw') { if (Tac.canBuyFor(b)) Tac.buyWeapon(b, d); return; }
      if (t === 'sw') { if (Tac.phase === 'buy') Tac.sellWeapon(b, d); return; }
      if (t === 'ba') { if (Tac.canBuyFor(b)) Tac.buyArmor(b, d); return; }
      if (t === 'bb') { if (Tac.canBuyFor(b)) Tac.buyAbility(b, d); return; }
      if (t === 'pk') { let best = null, bd = 2.6; for (const q of Tac.drops) { const k = Math.hypot(q.x - d[1] / 10, q.z - d[2] / 10); if (q.wid === this.wd(d[0]) && k < bd) { bd = k; best = q; } } if (best && b.alive) Tac.pickup(b, best); return; }
      if (t === 'dw') { if (b.alive) Tac.dropWeapon(b); return; }
      if (t === 'dc') { Tac.dropCore(b); return; }
      if (t === 'c') { if (b.alive) this.replayCast(b, d[0], d[1], d[2], d[3]); return; }
    } finally { this.ordering = false; }
  },
  dropRemote(b, quit) { const n = b.name; b.remote = null; b.net = null; b.planting = b.defusing = false; b.thinkT = 0; HUD.toast(n + (quit ? ' ha salido' : ' se ha desconectado') + ' · le sustituye un bot'); },

  // ================= INVITADO =================
  myState() {
    const R = Math.round, sl = Pl.slot(), sp = Math.hypot(Pl.vel.x, Pl.vel.z);
    this.flushHits();
    return { id: this.id, p: [R(Pl.pos.x * 100), R(Pl.pos.y * 100), R(Pl.pos.z * 100), R(Pl.yaw * 100), R(Pl.pitch * 100), R(sp * 10)], f: (Pl._fc || 0) % 1000, w: this.wi(sl && Pl.hand !== 'knife' ? sl.wid : null), fl: (Pl.busy === 'plant' ? 1 : 0) | (Pl.busy === 'def' ? 2 : 0) | (Pl.crouch || Pl.slideT > 0 ? 4 : 0) | (!Pl.ground ? 8 : 0) | (Pl.reloadT > 0 ? 16 : 0), O: this.orders };
  },
  flushHits() { for (const k in this.pend) { const h = this.pend[k]; this.order('h', [+k, Math.round(h.dmg * 10) / 10, h.head ? 1 : 0, h.leg ? 1 : 0, h.wid, Math.round(h.dist), h.wall ? 1 : 0, h.melee ? 1 : 0]); } this.pend = {}; },
  guestTick() {
    const now = performance.now(); if (!this.started) { this.seenHost = now; return; }
    const ps = this.chPeers(), hp = ps.find(p => p.peer === this.hostPeer), M = hp && hp.presence && hp.presence.M; if (hp) this.hostHere = now;
    // si el anfitrión dice que has caído y no llega la baja, se aplica igualmente
    if (this.deadWait && now - this.deadWait > 1500 && Pl.alive && Tac.on && !Match.over) { this.deadWait = 0; this.replaying = true; try { Match.kill(Pl, null, { wid: '' }); } finally { this.replaying = false; } }
    if (M && M.id === this.id) { this.seenHost = now; if (M.n !== this.lastN) { this.lastSnapT = now; this.lastN = M.n; try { this.applySnap(M); } catch (e) { console.warn('estado', e); } } }
    else if (!this.ended && (now - (this.hostHere || now) > (this.lastN >= 0 ? 8000 : 25000) || now - this.seenHost > 25000)) return this.hostLost('Se ha perdido la conexión con el líder del grupo');   // hasta la primera instantánea, el líder puede estar aún cargando el mapa (más margen)
    if (this.role === 'guest' && now - this.stT > 33 && !this.ended) { this.stT = now; this.pres({ G: this.myState() }); }
  },
  applySnap(M) {
    // sucesos (en orden) antes que el estado
    for (const e of Array.isArray(M.E) ? M.E : []) { if (!Array.isArray(e) || e[0] <= this.lastEv) continue; this.lastEv = e[0]; this.replaying = true; try { this.doEvent(e[1], e[2]); } catch (err) { console.warn('suceso', e[1], err); } finally { this.replaying = false; } if (!this.role) return; }
    if (!Tac.on || Match.over) return;
    const PH = ['buy', 'live', 'planted', 'end'], ph = PH[M.ph] || Tac.phase;
    if (Tac.phase === 'buy' && ph === 'live') { Tac.bar.visible = false; HUD.buyMenu(false); HUD.banner('¡ADELANTE!', Tac.side(Pl.team) === 'atk' ? 'Planta el ' + D.CORE.toLowerCase() + ' en A o B' : 'Defiende los sitios A y B'); Snd.go(); }
    if (ph !== 'end' || Tac.phase === 'end') Tac.phase = ph;
    if (Math.abs(Tac.t - M.tt / 10) > 0.3) Tac.t = M.tt / 10;
    if (Array.isArray(M.sc)) Match.scores = [M.sc[0] | 0, M.sc[1] | 0];
    const ack = Array.isArray(M.ak) ? M.ak[this.gi] | 0 : 0, mine = ack >= this.oseq;
    for (let h = 0; h < M.S.length; h++) {
      const s = this.sold(h), a = M.S[h], st = M.ST[h]; if (!s || !a || !st) continue;
      if (s === Pl) {
        if (Pl.alive) Pl.hp = a[5];
        if (mine) { Pl.armor = a[6]; Pl.cr = st[0]; Pl.ult = st[1]; Pl.ch.C = st[2]; Pl.ch.Q = st[3]; Pl.ch.E = st[4]; }
        Pl.kills = st[5]; Pl.deaths = st[6]; Pl.as = st[7]; Pl.cs = st[8];
        if (Pl.alive && !(a[7] & 1) && !this.deadWait) this.deadWait = performance.now();
        continue;
      }
      const n = s.net || (s.net = {}); n.x = a[0] / 100; n.y = a[1] / 100; n.z = a[2] / 100; n.yaw = a[3] / 100; n.pitch = a[4] / 100; n.f = a[9]; n.sp = a[10] / 10;
      s.hp = a[5]; s.armor = a[6]; s.planting = !!(a[7] & 2); s.defusing = !!(a[7] & 4); n.cr = !!(a[7] & 8); n.air = !!(a[7] & 16); n.rl = !!(a[7] & 32);
      const alive = !!(a[7] & 1);
      if (alive && !s.alive && Tac.phase !== 'end') { Bots.spawn(s, n.x, n.z); s.respawnT = 1e9; s.hp = a[5]; }
      else if (!alive && s.alive) { s._dw = s._dw || performance.now(); if (performance.now() - s._dw > 1500) { s.alive = false; s.hp = 0; Bots.onDeath(s); s.respawnT = 1e9; s._dw = 0; } } else s._dw = 0;
      const w = this.wd(a[8]); if (w && w !== s.wid && D.weapons[w]) Bots.setWeapon(s, w);
      s.cr = st[0]; s.ult = st[1]; s.ch = s.ch || {}; s.ch.C = st[2]; s.ch.Q = st[3]; s.ch.E = st[4]; s.kills = st[5]; s.deaths = st[6]; s.as = st[7]; s.cs = st[8]; s.prim = this.wd(st[9]); s.sec = this.wd(st[10]);
    }
    // núcleo
    if (M.c && Tac.core) {
      const c = Tac.core, CS = ['none', 'dropped', 'carried', 'planted'], st = CS[M.c[0]] || 'none', h = this.sold(M.c[1]), was = c.holder;
      c.state = st; c.holder = st === 'carried' ? h : null; c.x = M.c[2] / 100; c.z = M.c[3] / 100; c.prog = M.c[4] / 100; c.def = M.c[5] / 100; c.ck = !!M.c[6]; if (M.c[7]) c.site = M.c[7];
      c.mesh.visible = st === 'dropped' || st === 'planted'; c.mesh.userData.beam.visible = st === 'dropped'; if (c.mesh.visible) c.mesh.position.set(c.x, World.hAt(c.x, c.z), c.z);
      if (c.holder === Pl && was !== Pl) { HUD.toast('Tienes el ' + D.CORE.toLowerCase() + ' · 4: sacarlo · G: soltarlo · F en A/B: plantar'); Snd.pickup(); }
      if (was === Pl && c.holder !== Pl && Pl.hand === 'core') Pl.setHand('gun');
    }
    // orbes y armas en el suelo
    (Tac.orbs || []).forEach((o, i) => { const on = !!(M.ob & (1 << i)); if (o.on !== on) { o.on = on; o.mesh.visible = on; } });
    const sig = JSON.stringify(M.dr || []); if (sig !== this.drSig) { this.drSig = sig; for (const d of Tac.drops) Match.extras.remove(d.mesh); Tac.drops = []; this.mirror = true; try { for (const q of M.dr || []) { const w = this.wd(q[0]); if (w) Tac.dropAt(w, q[1] / 10, q[2] / 10); } } finally { this.mirror = false; } }
  },
  doEvent(t, d) {
    if (t === 'rs') {
      const [round, atk, pos, loads] = d;
      if (Tac.round !== round) { Tac.round = round - 1; Tac.atk = atk; this.allowRound = true; try { Tac.startRound(); } finally { this.allowRound = false; } }
      (pos || []).forEach((p, h) => {
        const s = this.sold(h); if (!s) return; const x = p[0] / 100, z = p[1] / 100, yaw = p[2] / 100;
        if (s === Pl) { Pl.pos.x = x; Pl.pos.z = z; Pl.yaw = yaw; Pl.pitch = 0; Pl.vel.x = Pl.vel.z = 0; return; }
        s.pos.x = x; s.pos.z = z; s.yaw = yaw; s.mesh.rotation.y = yaw; s.net = { x, y: s.pos.y, z, yaw, pitch: 0, sp: 0, f: s.net && s.net.f };
        const L = loads && loads[h]; if (L) { s.prim = this.wd(L[0]); s.sec = this.wd(L[1]) || 'pnueve'; s.armor = L[2] | 0; Bots.setWeapon(s, s.prim || s.sec); }
      });
      this.deadWait = 0; return;
    }
    if (t === 're') { this.allowEnd = true; try { Tac.endRound(d[0], d[1]); } finally { this.allowEnd = false; } return; }
    if (t === 'k') {
      const v = this.sold(d[0]), k = this.sold(d[1]), f = d[2] | 0; if (!v || !v.alive) return; v.hp = 0;
      Match.kill(v, k || null, { head: !!(f & 1), wall: !!(f & 2), expl: !!(f & 4), melee: !!(f & 8), leg: !!(f & 16), wid: String(d[3] || ''), dist: d[4] || 0 }); this.deadWait = 0; return;
    }
    if (t === 'dm') { const v = this.sold(d[0]); if (v !== Pl) return; const a = this.sold(d[1]); if (a && a !== Pl) HUD.damageFrom(a); Snd.hurt(); G.shake = Math.max(G.shake, 0.012 + (d[2] || 0) * 0.0004); return; }
    if (t === 'c') { const s = this.sold(d[0]); if (!s || s === Pl) return; this.replayCast(s, d[1], d[2], d[3], d[4]); return; }
    if (t === 'pl') { const s = this.sold(d[0]); if (!s) return; s.site = d[1]; const px = s.pos.x, pz = s.pos.z; s.pos.x = d[2] / 100; s.pos.z = d[3] / 100; try { Tac.plant(s); } finally { if (s !== Pl) { s.pos.x = px; s.pos.z = pz; } } return; }
    if (t === 'df') { const s = this.sold(d[0]); if (!s) return; this.allowEnd = true; try { Tac.defuse(s); } finally { this.allowEnd = false; } return; }
    if (t === 'ex') { this.allowEnd = true; try { Tac.explode(); } finally { this.allowEnd = false; } return; }
    if (t === 'rv') { const s = this.sold(d[0]); if (s && !s.alive) Tac.revive(s); return; }
    if (t === 'fin') { if (Array.isArray(d)) Match.scores = [d[0] | 0, d[1] | 0]; this.allowEnd = true; this.ended = true; try { Tac.finish(); } finally { this.allowEnd = false; } setTimeout(() => this.end(), 300); return; }
    if (t === 'bye') { this.hostLost('El líder ha abandonado la partida'); return; }
  },
  hostLost(msg) {
    if (this.ended) return; this.ended = true;
    if (G.state !== 'menu') { Match.over = true; if (Game.locked()) document.exitPointerLock(); HUD.buyMenu(false); HUD.show(false); $('pause').classList.add('hidden'); Menu.tab = 'home'; Menu.show(); }
    HUD.toast(msg); this.end();
  },
  // ---- habilidades: se reproduce el lanzamiento exacto ----
  replayCast(s, key, eye, dir, at) {
    const A = Abil; A._eye = this.u3(eye); A._dir = this.u3(dir); A._at = this.u3(at); A._force = true; s.ch = s.ch || {};
    const ab = A.def(s, key); if (ab && key !== 'X' && !(s.ch[key] > 0)) s.ch[key] = 1;
    try { this.inCast = true; Abil.use(s, key); } finally { A._eye = A._dir = A._at = null; A._force = false; this.inCast = false; }
  },
  // ---- títeres: soldados que mueve la red ----
  puppet(b, dt) {
    if (!b.alive) return Bots.dead(b, dt);
    const n = b.net;
    if (n && n.x !== undefined) {
      const dx = n.x - b.pos.x, dz = n.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d > 4) { b.pos.x = n.x; b.pos.z = n.z; } else { const k = Math.min(1, dt * 16); b.pos.x += dx * k; b.pos.z += dz * k; }
      b.yaw += wrapA(n.yaw - b.yaw) * Math.min(1, dt * 18); b.speed = n.sp || 0;
      if (n.f !== undefined && n.f !== b._lf) { if (b._lf !== undefined && b.w) { const c = Math.min(3, (n.f - b._lf + 1000) % 1000); for (let i = 0; i < c; i++) this.shotFx(b, n.pitch || 0); } b._lf = n.f; }
      // agacharse, saltar y recargar también se ven desde fuera
      b.crouch = !!n.cr; if (n.rl) { if (!(b.reloadT > 0)) b.reloadT = b.w ? b.w.reload || 2 : 2; b.reloadT = Math.max(0.05, b.reloadT - dt); } else b.reloadT = 0;
      const fy = World.hAt(b.pos.x, b.pos.z), jy = n.air ? Math.max(0, (n.y || 0) - fy) : 0; b.jv = (jy - (b.jy || 0)) / Math.max(dt, 1e-3); b.jy = jy; b.ground = !n.air;
    } else b.speed = 0;
    Bots.finish(b, dt);
  },
  shotFx(b, pitch) {
    const yaw = b.yaw, w = b.w, from = { x: b.pos.x - Math.sin(yaw) * 0.8 + Math.cos(yaw) * 0.14, y: b.pos.y + 1.28, z: b.pos.z - Math.cos(yaw) * 0.8 - Math.sin(yaw) * 0.14 };
    FX.muzzle(from.x, from.y, from.z, w.cls === 'sg' || w.cls === 'sr' ? 0.7 : 0.45);
    const cp = Math.cos(pitch), d = { x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp }, o = { x: b.pos.x, y: b.pos.y + 1.5, z: b.pos.z }, t = World.ray(o.x, o.y, o.z, d.x, d.y, d.z, 120);
    FX.tracer(from.x, from.y, from.z, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
    const px = b.pos.x - Pl.pos.x, pz = b.pos.z - Pl.pos.z, pd = Math.hypot(px, pz); Snd.shot(w.cls, pd + 4, pd > 0.1 ? (px * Math.cos(Pl.yaw) - pz * Math.sin(Pl.yaw)) / pd : 0);
    b.lastShotT = G.now;
  },
  // ---- bucle propio: sigue simulando aunque abras el menú de pausa ----
  loop(ts) {
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (ts - (this._lt || ts)) / 1000 || 0); this._lt = ts;
    if (!this.role) return;
    if (G.state === 'paused' && Tac.on && !Match.over) { try { Game.step(dt); } catch (e) { console.warn(e); } }
    try { if (this.role === 'host') { this.hostTick(); if (this.endAt && performance.now() > this.endAt) this.end(); } else if (G.state !== 'menu' || !this.ended) this.guestTick(); } catch (e) { console.warn('red', e); }
  },
};
requestAnimationFrame(t => NM.loop(t));
// con la pestaña oculta el navegador para requestAnimationFrame: un temporizador en un worker mantiene viva la partida
{ let last = performance.now(); const bg = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!document.hidden || !NM.role) return;
    try { if (NM.role === 'host' && Tac.on && !Match.over && (G.state === 'playing' || G.state === 'paused')) Game.step(dt); if (NM.role === 'host') NM.hostTick(); else NM.guestTick(); } catch (e) { console.warn('red', e); }
  };
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},40)'], { type: 'text/javascript' }))); w.onmessage = bg; } catch (e) { setInterval(bg, 40); } }
// aviso al invitado si deja de recibir al líder
{ const iv = () => { const el = $('netw') || (() => { const d = document.createElement('div'); d.id = 'netw'; d.textContent = 'Esperando al líder del grupo…'; document.body.appendChild(d); return d; })();
    el.classList.toggle('on', NM.role === 'guest' && NM.started && !NM.ended && G.state !== 'menu' && performance.now() - (NM.lastSnapT || performance.now()) > 1500); };
  setInterval(iv, 300);
  const st = document.createElement('style'); st.textContent = '#netw{position:fixed;z-index:40;left:50%;top:96px;transform:translateX(-50%);padding:8px 16px;background:rgba(10,12,18,.9);box-shadow:inset 0 0 0 1px var(--rojo);color:var(--rojo);font:700 13px var(--hd);letter-spacing:.14em;opacity:0;transition:opacity .3s;pointer-events:none}#netw.on{opacity:1}'; document.head.appendChild(st); }
Tac.canBuyFor = function (s) { return this.on && (this.phase === 'buy' || this.mode.range) && s.alive && !this.mode.rush; };

// ---------- ganchos en el juego ----------
// bots: los soldados de la red no piensan
{ const u0 = Bots.update.bind(Bots); Bots.update = function (b, dt) { if (NM.role && (b.remote || b.puppet)) return NM.puppet(b, dt); return u0(b, dt); }; }
{ const f0 = Bots.fire.bind(Bots); Bots.fire = function (b) { b._fc = (b._fc || 0) + 1; return f0.apply(this, arguments); }; }
if (typeof VM !== 'undefined' && VM.fire) { const vf = VM.fire.bind(VM); VM.fire = function () { Pl._fc = (Pl._fc || 0) + 1; return vf.apply(this, arguments); }; }
// partida: quién es remoto (anfitrión) o títere (invitado)
{ const s0 = Match.start.bind(Match); Match.start = function () {
    const r = s0.apply(this, arguments);
    if (NM.role === 'host') { for (let i = 1; i < NM.peers.length; i++) { const b = G.soldiers[i]; if (b) { b.remote = NM.peers[i]; b.lastSeen = performance.now(); } } }
    else if (NM.role === 'guest') for (let i = 1; i < G.soldiers.length; i++) G.soldiers[i].puppet = true;
    if (NM.role) NM.started = true;
    return r;
  }; }
// el bando atacante lo decide el anfitrión
{ const t0 = Tac.start; Tac.start = function () {
    if (!NM.role || NM.atk === undefined) return t0.apply(this, arguments);
    const r0 = Math.random; let first = true; Math.random = function () { if (first) { first = false; return NM.atk ? 0.75 : 0.25; } return r0(); };
    NM.allowRound = true; try { return t0.apply(this, arguments); } finally { Math.random = r0; NM.allowRound = false; }
  }; }
{ const sr = Tac.startRound; Tac.startRound = function () {
    if (NM.role === 'guest' && !NM.allowRound) return;
    const r = sr.apply(this, arguments);
    if (NM.role === 'host') for (const b of G.soldiers) if (b.remote) b.netHold = performance.now() + 2500;
    if (NM.role === 'host') NM.ev('rs', [this.round, this.atk, G.soldiers.map(s => [Math.round(s.pos.x * 100), Math.round(s.pos.z * 100), Math.round((s.isPlayer ? Pl.yaw : s.yaw) * 100)]), G.soldiers.map(s => [NM.wi(s.prim), NM.wi(s.sec), Math.round(s.armor || 0)])]);
    return r;
  }; }
{ const er = Tac.endRound; Tac.endRound = function (win, reason) {
    if (NM.role === 'guest' && !NM.allowEnd) return;
    const was = this.phase; const r = er.apply(this, arguments);
    if (NM.role === 'host' && was !== 'end' && this.phase === 'end') NM.ev('re', [win, reason]);
    return r;
  }; }
{ const nx = Tac.next; Tac.next = function () { if (NM.role === 'guest') return; return nx.apply(this, arguments); }; }
{ const fi = Tac.finish; Tac.finish = function () {
    if (NM.role === 'guest' && !NM.allowEnd) return;
    if (NM.role === 'host' && !Match.over) { NM.ev('fin', Match.scores.slice()); NM.endAt = performance.now() + 6000; NM.pres({ M: NM.snapshot() }); }
    return fi.apply(this, arguments);
  }; }
{ const pl = Tac.plant; Tac.plant = function (s) { const r = pl.apply(this, arguments); if (NM.role === 'host') NM.ev('pl', [s.id, this.core.site, Math.round(this.core.x * 100), Math.round(this.core.z * 100)]); return r; }; }
{ const df = Tac.defuse; Tac.defuse = function (s) { if (NM.role === 'host') NM.ev('df', [s.id]); return df.apply(this, arguments); }; }
{ const ex = Tac.explode; Tac.explode = function () { if (NM.role === 'host') NM.ev('ex', 0); return ex.apply(this, arguments); }; }
{ const rv = Tac.revive; Tac.revive = function (s) { const was = s.alive; const r = rv.apply(this, arguments); if (NM.role === 'host' && !was && s.alive) NM.ev('rv', [s.id]); return r; }; }
// bajas y daño
{ const k0 = Match.kill.bind(Match); Match.kill = function (v, killer, info) {
    const was = v.alive; const r = k0(v, killer, info);
    if (NM.role === 'host' && was && !v.alive) NM.ev('k', [v.id, killer && killer !== v ? killer.id : -1, (info.head ? 1 : 0) | (info.wall ? 2 : 0) | (info.expl ? 4 : 0) | (info.melee ? 8 : 0) | (info.leg ? 16 : 0), String(info.wid || ''), Math.round(info.dist || 0)]);
    return r;
  }; }
{ const d0 = Combat.damage.bind(Combat); Combat.damage = function (v, dmg, attacker, info) {
    if (NM.role === 'guest' && NM.live()) {
      // el invitado no decide el daño: sus impactos de arma y cuchillo se mandan al anfitrión; lo demás lo calcula él
      if (attacker !== Pl || v === Pl || !v.alive || NM.inCast) return false;
      if (!(D.weapons[info.wid] || info.melee)) return false;
      const h = NM.pend[NM.sid(v)] || (NM.pend[NM.sid(v)] = { dmg: 0, wid: info.wid, dist: info.dist || 0 }); h.dmg += dmg; if (info.head) h.head = 1; if (info.leg) h.leg = 1; if (info.wall) h.wall = 1; if (info.melee) h.melee = 1;
      const left = (v.hp || 0) - dmg * ((v.armor || 0) > 0 && !info.melee ? 0.34 : 1) - (h.dmg - dmg), dead = left <= 0;
      v.dmgBy[0] = (v.dmgBy[0] || 0) + dmg; P.stats.hits++; HUD.dnum(dmg, info.head); HUD.hitmarker(dead, info.head); if (!dead) { if (info.head) Snd.head(); else Snd.hit(); }
      return false;
    }
    const hp0 = v.hp, r = d0(v, dmg, attacker, info);
    if (NM.role === 'host' && v.remote && v.hp < hp0) { const k = v.id, p = NM.pdm[k] || (NM.pdm[k] = { a: attacker ? attacker.id : -1, n: 0, h: 0 }); p.n += hp0 - Math.max(0, v.hp); if (attacker) p.a = attacker.id; if (info.head) p.h = 1; }
    return r;
  }; }
// habilidades: se mandan con su origen, dirección y destino exactos
{ const MAXK = { smoke: 45, reveal: 50, trap: 12, wall: 25, strike: 70 };
  const u0 = Abil.use; Abil.use = function (s, key, tgt) {
    if (!NM.role || NM.inCast) return u0.apply(this, arguments);
    const ab = this.def(s, key); if (!ab) return u0.apply(this, arguments);
    const eye = s.isPlayer ? s.eye() : { x: s.pos.x, y: s.pos.y + 1.5, z: s.pos.z };
    const dir = s.isPlayer ? s.aimDir() : !tgt ? { x: -Math.sin(s.yaw), y: 0, z: -Math.cos(s.yaw) } : (() => { const dx = tgt.x - eye.x, dy = (tgt.y || 0.5) - eye.y, dz = tgt.z - eye.z, l = Math.hypot(dx, dy, dz) || 1; return { x: dx / l, y: dy / l, z: dz / l }; })();
    const at = tgt ? { x: tgt.x, y: World.hAt(tgt.x, tgt.z) + 0.05, z: tgt.z } : s.isPlayer ? this.aimPoint(s, MAXK[ab.kind] || 70) : null;
    this._eye = eye; this._dir = dir; this._at = at; let ok;
    try { ok = u0.call(this, s, key, tgt); } finally { this._eye = this._dir = this._at = null; }
    if (ok) { const pk = [key, NM.v3(eye), NM.v3(dir), at ? NM.v3(at) : 0]; if (NM.role === 'host') NM.ev('c', [s.id].concat(pk)); else if (s === Pl) NM.order('c', pk); }
    return ok;
  };
  const rc = NM.replayCast.bind(NM); NM.replayCast = function (s, key, eye, dir, at) { rc(s, key, eye, dir, at); if (NM.role === 'host') NM.ev('c', [s.id, key, eye, dir, at || 0]); };
}
// el invitado: sus acciones se piden al anfitrión (y se ven al momento en su pantalla)
for (const k of ['buyWeapon', 'sellWeapon', 'buyArmor', 'buyAbility']) { const f = Tac[k]; Tac[k] = function (s, id) { const ok = f.apply(this, arguments); if (NM.role === 'guest' && s === Pl && ok !== false) NM.order({ buyWeapon: 'bw', sellWeapon: 'sw', buyArmor: 'ba', buyAbility: 'bb' }[k], id); return ok; }; }
{ const pk = Tac.pickup; Tac.pickup = function (s, d) {
    if (NM.role === 'host' && s.remote && !NM.ordering) return;
    if (NM.role === 'guest' && s === Pl && !NM.replaying) { NM.order('pk', [NM.wi(d.wid), Math.round(d.x * 10), Math.round(d.z * 10)]); this.savePlayerAmmo(); s.prim = d.wid; s.primAmmo = d.ammo; this.equipPlayer(); s.cur = 0; VM.set(s.slot()); Snd.pickup(); return; }
    return pk.apply(this, arguments);
  }; }
{ const dw = Tac.dropWeapon; Tac.dropWeapon = function (s) { if (NM.role === 'guest' && s === Pl && s.alive && !NM.replaying) { if (!s.prim) return; NM.order('dw', 1); this.savePlayerAmmo(); s.prim = null; s.pickCd = G.now + 1; this.equipPlayer(); return; } return dw.apply(this, arguments); }; }
{ const dc = Tac.dropCore; Tac.dropCore = function (s) { if (NM.role === 'guest' && s === Pl) { if (this.core.holder !== Pl) return; NM.order('dc', 1); Pl.setHand('gun'); HUD.toast('Has soltado el ' + D.CORE.toLowerCase()); return; } return dc.apply(this, arguments); }; }
{ const da = Tac.dropAt; Tac.dropAt = function () { if (NM.role === 'guest' && !NM.mirror) return null; return da.apply(this, arguments); }; }
{ const rq = Tac.request; Tac.request = function (id) {
    if (NM.role === 'guest') { HUD.toast('En online pídeselo por el chat a tu grupo'); Snd.deny(); return; }
    if (NM.role === 'host') { const sv = G.soldiers.filter(s => s.remote); sv.forEach(s => { s._ip = s.isPlayer; s.isPlayer = true; }); try { return rq.apply(this, arguments); } finally { sv.forEach(s => { s.isPlayer = s._ip; }); } }
    return rq.apply(this, arguments);
  }; }
{ const rs = TacAI.roundStart.bind(TacAI); TacAI.roundStart = function () { if (NM.role === 'guest') return; return rs(); }; }
// ronda del invitado: el reloj, las fases y el núcleo vienen del anfitrión
{ const tu = Tac.update; Tac.update = function (dt) {
    if (NM.role !== 'guest' || this.mode.range) return tu.apply(this, arguments);
    const c = this.core, K = Input.keys; this.t = Math.max(0, this.t - dt);
    if (this.phase === 'buy' && Pl.alive) this.limitar(Pl);
    if (this.phase === 'planted') { c.glow.material.color.setRGB(1.6 + Math.sin(G.now * 10) * 0.8, 0.4, 2.2); const left = this.t, iv = left > 20 ? 1 : left > 10 ? 0.5 : left > 5 ? 0.25 : 0.12; if ((this.beepT -= dt) <= 0) { this.beepT = iv; const d = Math.hypot(Pl.pos.x - c.x, Pl.pos.z - c.z); Snd.tone(1500, 1500, 0.06, 0.18 / (1 + d * d / 300), 'square'); } }
    if (c.state === 'dropped' || c.state === 'planted') c.mesh.rotation.y += dt;
    for (const o of this.orbs) if (o.on) { o.mesh.rotation.y += dt * 2; o.mesh.position.y = o.y + 1 + Math.sin(G.now * 3) * 0.12; }
    // plantar / desactivar: el invitado solo avisa de que lo intenta; el progreso lo lleva el anfitrión
    let busy = '';
    if (Pl.alive && c.state === 'carried' && c.holder === Pl && this.phase === 'live') { const site = Match.map.siteAt(Pl.pos.x, Pl.pos.z); if (site && (K.KeyF || (Pl.hand === 'core' && Input.lmb)) && Pl.ground && Math.hypot(Pl.vel.x, Pl.vel.z) < 0.6) busy = 'plant'; }
    if (Pl.alive && c.state === 'planted' && this.phase === 'planted' && Pl.team !== this.atk && Math.hypot(Pl.pos.x - c.x, Pl.pos.z - c.z) < 1.8 && K.KeyF && Pl.ground) busy = 'def';
    Pl.busy = busy;
    if (busy === 'plant') HUD.prog('PLANTANDO ' + D.CORE.toUpperCase(), c.prog / D.TAC.plant); else if (busy === 'def') HUD.prog('DESACTIVANDO', c.def / D.TAC.defuse, c.ck ? 0.5 : 0); else HUD.prog(null);
    if (!Pl.alive) this.specUpdate();
  }; }
// salir: el anfitrión avisa a todos; el invitado deja su hueco a un bot
{ const q0 = Game.quit.bind(Game); Game.quit = function () {
    if (NM.role === 'host') { NM.ev('bye', 0); NM.pres({ M: NM.snapshot() }); NM.endAt = performance.now() + 2500; }
    else if (NM.role === 'guest') { NM.pres({ G: { id: NM.id, q: 1 } }); NM.ended = true; setTimeout(() => NM.end(), 1500); }
    return q0();
  }; }
{ const oe = Game.onMatchEnd.bind(Game); Game.onMatchEnd = function (r) { const x = oe(r); if (NM.role === 'host' && !NM.endAt) NM.endAt = performance.now() + 6000; return x; }; }

// ---------- selección de patrocinador en grupo ----------
{ const ao = AgentSel.open; AgentSel.open = function () {
    const md = D.modes[P.sel.mode];
    if (!(NET.inParty() && NET.isLead() && md && md.tac)) { NM.role = null; this.party = 0; this.net = null; return ao.apply(this, arguments); }
    ao.apply(this, arguments); this.net = null;
    const ord = NET.order(); NM.hostPrep(ord.map(o => o.peer));
    for (let i = 1; i < ord.length; i++) { const f = NET.find(ord[i].peer); this.ro.names[i] = f ? f.n : ord[i].n; this.ro.agents[i] = null; }
    this.plan = this.plan.filter(p => p.i >= ord.length); this.party = ord.length;
    NM.mt = { id: NM.id, m: P.sel.mode, peers: NM.peers, names: this.ro.names.slice(), ag: this.ro.agents.slice(), t0: Date.now(), go: null };
    NET.set({ mt: NM.mt, q: null }); this._built = false; this.render();
  }; }
{ const tk = AgentSel.tick; AgentSel.tick = function () {
    if (this.net) return this.netTick();
    if (NM.role === 'host' && this.party > 1) {
      const used = new Set();
      for (let i = 1; i < this.party; i++) {
        const o = NET.find(NM.peers[i]), s = o && o.s.sel;
        if (!o) { if (!this.ro.agents[i]) { const f = D.agents.filter(a => !this.taken(0).has(a.id) && a.id !== this.sel); this.ro.agents[i] = f[(Math.random() * f.length) | 0].id; } continue; }
        if (s && s.m === NM.id && s.l && D.agentById[s.a] && !this.ro.agents[i]) { const tk0 = this.taken(0); if (!tk0.has(s.a) && !(this.sel === s.a && !this.locked) && !used.has(s.a)) this.ro.agents[i] = s.a; }
        if (this.ro.agents[i]) used.add(this.ro.agents[i]);
      }
      if (this.t <= 0.3) for (let i = 1; i < this.party; i++) if (!this.ro.agents[i]) { const o = NET.find(NM.peers[i]), want = o && o.s.sel && o.s.sel.a, tk1 = this.taken(0); if (this.sel) tk1.add(this.sel); const f = D.agents.filter(a => !tk1.has(a.id)); this.ro.agents[i] = want && !tk1.has(want) && D.agentById[want] ? want : f[(Math.random() * f.length) | 0].id; }
      const ag = this.ro.agents.slice(); if (JSON.stringify(ag) !== JSON.stringify(NM.mt.ag)) { NM.mt = Object.assign({}, NM.mt, { ag }); NET.set({ mt: NM.mt }); }
    }
    return tk.apply(this, arguments);
  }; }
{ const pr = AgentSel.present; AgentSel.present = function () {
    if (this.net) { const go = this.netGo, ids = D.tacMapIds; D.tacMapIds = [go.map]; try { return pr.apply(this, arguments); } finally { D.tacMapIds = ids; this.net = null; } }
    if (NM.role === 'host' && this.party > 1) { NM.atk = Math.random() < 0.5 ? 0 : 1; const r = pr.apply(this, arguments); NM.mt = Object.assign({}, NM.mt, { ag: this.ro.agents.slice(), go: { map: Game.nextMap, ag: this.ro.agents.slice(), atk: NM.atk } }); NET.set({ mt: NM.mt }); return r; }
    return pr.apply(this, arguments);
  }; }
{ const lk = AgentSel.lock; AgentSel.lock = function () { const r = lk.apply(this, arguments); if (this.net) NET.set({ sel: { m: NM.id, a: this.sel, l: this.locked ? 1 : 0 } }); return r; }; }
{ const hv = AgentSel.hover; AgentSel.hover = function (id) { if (this.net && this.taken(0).has(id)) { Snd.deny(); return; } const r = hv.apply(this, arguments); if (this.net) NET.set({ sel: { m: NM.id, a: this.sel, l: this.locked ? 1 : 0 } }); return r; }; }
Object.assign(AgentSel, {
  netOpen(mt) {
    const md = D.modes[mt.m]; if (!md) return; P.sel.mode = mt.m; NM.guestPrep(mt); if (NM.gi <= 0) { NM.role = null; return; }
    const n = md.players, ro = { names: [], agents: [] };
    for (let h = 0; h < n; h++) { const l = NM.L(h); ro.names[l] = l === 0 ? P.name : String(mt.names[h] || 'Bot'); ro.agents[l] = l === 0 ? null : mt.ag[h] || null; }
    this.ro = ro; this.n = n; this.half = n / 2; this.t = 80 - (Date.now() - mt.t0) / 1000; this.locked = false; this.plan = []; this.goT = 0; this.net = mt.id; this.netGo = null; this._built = false;
    const tk = this.taken(0); this.sel = P.tac.agent && D.agentById[P.tac.agent] && !tk.has(P.tac.agent) ? P.tac.agent : null;
    clearInterval(Menu.qi); Menu.q = null;
    let el = $('agsel'); if (!el) { el = document.createElement('div'); el.id = 'agsel'; document.body.appendChild(el); }
    el.classList.remove('hidden'); $('menu').classList.add('hidden'); this.render(); clearInterval(this.timer); this.last = performance.now();
    this.timer = setInterval(() => this.tick(), 200); Snd.wave(); NET.set({ sel: { m: NM.id, a: this.sel, l: 0 } });
  },
  netTick() {
    const L = NET.leader(), mt = L && L !== 'me' ? L.s.mt : null;
    if (!mt || mt.id !== this.net) { clearInterval(this.timer); this.net = null; NM.end(); $('agsel').classList.add('hidden'); Menu.show(); HUD.toast('El líder ha cancelado la partida'); return; }
    for (let h = 0; h < this.n; h++) { const l = NM.L(h); if (l === 0) { const mine = mt.ag[h]; if (mine && !this.locked) { this.sel = mine; this.locked = true; this.ro.agents[0] = mine; P.tac.agent = mine; Save.save(); } continue; } this.ro.agents[l] = mt.ag[h] || null; }
    this.t = 80 - (Date.now() - mt.t0) / 1000;
    if (this.t <= 0 && !this.locked) { if (!this.sel || this.taken(0).has(this.sel)) { const f = D.agents.filter(a => !this.taken(0).has(a.id)); this.sel = f[(Math.random() * f.length) | 0].id; } this.lock(); }
    if (this.locked && this.ro.agents.slice(1, this.half).every(Boolean)) this.t = Math.min(this.t, 6);
    if (mt.go && !this.netGo) { this.netGo = mt.go; for (let h = 0; h < this.n; h++) { const l = NM.L(h); if (mt.go.ag[h]) this.ro.agents[l] = mt.go.ag[h]; } P.tac.agent = this.ro.agents[0] || P.tac.agent; NM.atk = mt.go.atk; clearInterval(this.timer); return this.present(); }
    this.render(true);
  },
});
// los miembros del grupo entran a la selección cuando el líder encuentra partida
setInterval(() => {
  if (NET.isLead() || G.state !== 'menu' || NM.role) return; const L = NET.leader(); if (!L || L === 'me') return; const mt = L.s.mt, me = NET.myPeer();
  if (mt && typeof mt.id === 'string' && Array.isArray(mt.peers) && mt.peers.includes(me) && (!mt.go || (!mt.srv && Date.now() - mt.t0 < 150000)) && mt.id !== NM.done && D.modes[mt.m]) { NM.done = mt.id; Menu.q = null; AgentSel.netOpen(mt); }
}, 250);
// al volver al menú tras una partida online, el grupo sigue junto
{ const a2 = Menu.act; Menu.act = function (a) { if (a === 'again' && NET.inParty() && !NET.isLead()) { $('results').classList.add('hidden'); this.tab = 'home'; this.show(); HUD.toast('El líder buscará la siguiente partida'); return; } return a2.apply(this, arguments); }; }
{ const mi = Menu.init; Menu.init = function () { const r = mi.apply(this, arguments); try { NET.init(); } catch (e) { console.warn('red', e); } return r; }; }
