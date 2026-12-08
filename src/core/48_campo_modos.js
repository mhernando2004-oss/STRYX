/* ===== Campo de tiro (fase 6) · reglas y ejercicios: puestos de bots (de pie, agachado, en movimiento, con escudo),
   prueba de precisión (X bots en Y s, con récord), reflejos con dianas emergentes, circuito de parkour cronometrado,
   práctica de plantado en ataque y en defensa con bots que juegan de verdad, munición infinita, habilidades sin
   enfriamiento, teletransporte y reaparición en la zona donde caes. ===== */
Object.assign(RG, {
  drill: null, result: null, gs: { shots: 0, hit: 0, head: 0, down: 0 }, pk: { armed: false, run: false, t0: 0, cp: 0 },
  // prueba de precisión por dificultad: bots a eliminar, tiempo, cuántos a la vez, tipos y vida (difícil: se escapan)
  PREC: [
    { need: 15, time: 40, conc: 1, kinds: ['stand', 'stand', 'crouch'], life: 0 },
    { need: 20, time: 35, conc: 2, kinds: ['stand', 'crouch', 'move', 'move'], life: 0 },
    { need: 25, time: 32, conc: 3, kinds: ['move', 'fast', 'crouch', 'shield', 'move'], life: 3.6 },
  ],
  REFL: [{ n: 20, up: 1.5 }, { n: 25, up: 1.05 }, { n: 30, up: 0.72 }],
  DOOR: [-17.25, 39.75],    // puerta de la arena desde la armería: los puestos miran hacia aquí
  diffBot() { return [0, 1, 2][this.opt.diff] || 1; },
  bots() { return G.soldiers.filter(s => !s.isPlayer); },
  fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1).replace('.', ','); },

  // ---------- inicio ----------
  start() {
    this.on = true; this.drill = null; this.result = null; this.gs = { shots: 0, hit: 0, head: 0, down: 0 }; this.pk = { armed: false, run: false, t0: 0, cp: 0 }; this.respawnAt = 0;
    this.build(); this.consoleBoxes(); this.stations(); this.screensAll(); this.recClear(); this.recDraw();
    if (typeof RGUI !== 'undefined') RGUI.reset();
  },
  // las consolas son sólidas (el jugador no las atraviesa y las balas chocan)
  consoleBoxes() { for (const c of this.CONS) if (!c.wall && c.box) World.boxes.push({ x0: c.box[0] + 0.08, x1: c.box[3] - 0.08, y0: 0, y1: c.dial ? 1.25 : 1.2, z0: c.box[2] + 0.08, z1: c.box[5] - 0.08, prop: false, kd: 'cont' }); },
  hide(b) { b.alive = false; b.mesh.visible = false; b.deadT = 99; b.respawnT = 1e9; b.station = null; b.prac = null; b.rag = null; b.planting = b.defusing = false; b.target = null; b.vis = false; },
  // reparte los bots por los puestos de la arena
  stations() {
    const bots = this.bots();
    bots.forEach((b, i) => {
      this.hide(b); b.dummy = true; const st = this.ST[i]; if (!st) return;
      b.station = Object.assign({}, st, { ox: 0, dir: 1, pause: 0, ax: 0, az: 1, yaw: Math.atan2(-(this.DOOR[0] - st.x), -(this.DOOR[1] - st.z)) });
      Bots.setWeapon(b, 'kestrel'); b.dummyX = st.x; b.dummyZ = st.z; Bots.spawn(b, st.x, st.z);
    });
  },
  // ---------- teletransporte ----------
  tpXY(x, z, yaw) {
    const p = Pl; p.pos.x = x; p.pos.z = z; p.pos.y = World.floorAt(x, z, 0.2, 60); p.vel.x = p.vel.y = p.vel.z = 0; p.yaw = yaw; p.pitch = 0; p.kick = 0; p.kickY = 0;
    p.ground = true; p.ads = 0; p.sprayN = 0; p.stepOff = 0; p.landDip = 0; Input.lmb = false;
  },
  tp(id) { const t = this.TP.find(q => q.id === id); if (!t) return; this.tpXY(t.x, t.z, t.yaw); Snd.tone(900, 1500, 0.12, 0.12, 'triangle'); FX.puff(t.x, 1, t.z, 0.4, 1.6, 0.45, 0.5, 0x2fd6ff, 0.4); },
  // zona (teletransporte más cercano) para reaparecer donde estabas practicando
  zoneTP(x, z) {
    if (x < -19.5) return z < -7 ? 'parkour' : 'arena';
    if (x > 21 && z > 33.5 && x < 47) return 'retroceso';
    if (x > 15) return 'sitio';
    return z < 28.8 ? 'galeria' : 'armeria';
  },
  respawnPlayer() {
    const id = this.respawnTo || this.zoneTP(Pl.deadPos ? Pl.deadPos[0] : Pl.pos.x, Pl.deadPos ? Pl.deadPos[1] : Pl.pos.z), t = this.TP.find(q => q.id === id) || this.TP[0];
    this.respawnTo = null; Pl.spawn(t.x, t.z); Tac.equipPlayer(); Pl.armor = 50; this.tpXY(t.x, t.z, t.yaw);
    const c = Tac.core; if (!this.drill && c.state !== 'planted') { c.state = 'carried'; c.holder = Pl; c.mesh.visible = false; }
  },

  // ---------- usar lo que tienes delante (F) ----------
  use(p) {
    if (!p) return false;
    if (p.kind === 'gun') {
      const w = D.weapons[p.id], side = w.cls === 'pi';
      if ((side ? Pl.sec : Pl.prim) === p.id) { const i = Pl.slots.findIndex(s => s.wid === p.id); if (i >= 0 && i !== Pl.cur) Pl.swap(i); HUD.toast('Ya llevas ' + w.name); return true; }
      if (Tac.buyWeapon(Pl, p.id)) HUD.toast(w.name + ' · lista'); else Snd.deny(); return true;
    }
    if (p.kind === 'armor') { if (Tac.buyArmor(Pl, p.id)) { Snd.buy(); HUD.toast(D.armor[p.id].name + ' equipado'); } else { Snd.deny(); HUD.toast('Ya llevas ese escudo o uno mejor'); } return true; }
    if (p.kind === 'console') {
      const d = this.drill, same = k => d && d.kind === k;
      switch (p.id) {
        case 'refl': if (same('refl')) this.drillEnd('cancel'); else this.reflStart(); break;
        case 'prec': if (same('prec')) this.drillEnd('cancel'); else this.precStart(); break;
        case 'atk': case 'def': if (same(p.id)) this.drillEnd('cancel'); else this.siteStart(p.id); break;
        case 'dial:refl': case 'dial:prec': case 'dial:site': if (d) { Snd.deny(); HUD.toast('Termina o cancela la prueba antes de cambiar la dificultad'); break; } this.opt.diff = (this.opt.diff + 1) % 3; this.save(); Snd.ui(); this.screensAll(); HUD.toast('Dificultad: ' + this.DIFF[this.opt.diff]); break;
        case 'rec': this.recClear(); this.recDraw(); Snd.ui(); break;
        case 'pk': this.tp('parkour'); break;
        case 'set': if (typeof RGUI !== 'undefined') RGUI.panel(true); break;
      }
      return true;
    }
    return false;
  },
  prompt() {
    const p = this.focus; if (!p) return '';
    if (p.kind === 'gun') { const w = D.weapons[p.id]; return ((w.cls === 'pi' ? Pl.sec : Pl.prim) === p.id ? 'SACAR ' : 'COGER ') + w.name.toUpperCase(); }
    if (p.kind === 'armor') return 'PONERTE ' + D.armor[p.id].name.toUpperCase();
    const d = this.drill;
    return { refl: d && d.kind === 'refl' ? 'CANCELAR REFLEJOS' : 'EMPEZAR REFLEJOS · ' + this.DIFF[this.opt.diff], prec: d && d.kind === 'prec' ? 'CANCELAR LA PRUEBA' : 'EMPEZAR PRUEBA DE PRECISIÓN · ' + this.DIFF[this.opt.diff], atk: d && d.kind === 'atk' ? 'CANCELAR' : 'EMPEZAR ATAQUE · ' + this.DIFF[this.opt.diff], def: d && d.kind === 'def' ? 'CANCELAR' : 'EMPEZAR DEFENSA · ' + this.DIFF[this.opt.diff], rec: 'BORRAR EL TABLERO', pk: 'IR A LA SALIDA DEL PARKOUR', set: 'AJUSTES DEL CAMPO' }[p.id] || ('DIFICULTAD: ' + this.DIFF[this.opt.diff] + ' → ' + this.DIFF[(this.opt.diff + 1) % 3]);
  },
  screensAll() {
    const dn = this.DIFF[this.opt.diff], R = this.rec, c = this.PREC[this.opt.diff], rf = this.REFL[this.opt.diff], rp = R.prec[this.opt.diff], rr = R.refl[this.opt.diff];
    this.screen(0, 'REFLEJOS', [`${rf.n} dianas que aparecen y se esconden`, `Duran ${rf.up.toFixed(2).replace('.', ',')} s en pie · ${dn}`, `Récord: ${rr ? rr.s + ' pts' : '—'}`], 'F · EMPEZAR');
    this.screen(1, 'PRUEBA DE PRECISIÓN', [`Elimina ${c.need} bots en ${c.time} s`, `${c.conc} a la vez · ${dn}`, `Récord: ${rp ? rp.s + ' pts · ' + rp.k + '/' + c.need : '—'}`], 'F · EMPEZAR');
    this.screen(2, 'MURO DE RETROCESO', ['Ponte en una marca: 5, 10 o 15 m', 'Apunta a la cruz roja y vacía el cargador', 'La ráfaga anterior queda en gris'], 'F · BORRAR');
    this.screen(3, 'ATAQUE', ['Planta el núcleo en A y defiéndelo', '3 defensores y 2 de refuerzo', `Ganadas en ${dn}: ${R.atk[this.opt.diff] || 0}`], 'F · EMPEZAR', '#ff7a1f');
    this.screen(4, 'DEFENSA', ['Frena el plantado o desactiva', '3 atacantes llevan el núcleo', `Ganadas en ${dn}: ${R.def[this.opt.diff] || 0}`], 'F · EMPEZAR', '#2fd6ff');
    this.screen(5, 'PARKOUR', ['4 controles en orden, sin tocar el suelo', 'Sal de la SALIDA por los escalones', `Récord: ${R.pk ? this.fmt(R.pk) : '—'}`], 'F · A LA SALIDA');
    this.screen(6, 'AJUSTES DEL CAMPO', ['Bots, munición, enfriamiento, hitboxes', 'dificultad y teletransporte entre zonas'], 'F · ABRIR (K)');
    // las tres perillas de dificultad comparten un hueco del atlas (cuatro etiquetas de 256 × 128)
    const S = this.scr(), x = S.x, DP = Ciudad.dp; x.save(); x.translate(512, 768); x.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 4; i++) { const ox = (i % 2) * 256, oy = Math.floor(i / 2) * 128; x.fillStyle = '#140e1c'; x.fillRect(ox, oy, 256, 128); x.fillStyle = '#ff4fa3'; x.fillRect(ox, oy, 256, 8); x.textAlign = 'center'; x.fillStyle = '#f4ead5'; x.font = `400 34px ${DP}`; x.fillText('DIFICULTAD', ox + 128, oy + 50); x.fillStyle = ['#7ddc5a', '#ffc927', '#e8392b'][this.opt.diff]; x.font = `400 46px ${DP}`; x.fillText(dn, ox + 128, oy + 104); }
    x.restore(); S.tex.needsUpdate = true;
  },

  // ---------- puestos de la arena: el bot mira hacia ti, se mueve de lado (A-D), se agacha, lleva escudo y, si quieres, dispara ----------
  dummy(b, dt) {
    if (!b.alive) return Bots.dead(b, dt);
    const st = b.station; if (!st) { b.mesh.visible = false; return; }
    const p = Pl, dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, dist = Math.hypot(dx, dz) || 1;
    const face = dist < 75 ? Math.atan2(-dx, -dz) : st.yaw; b.yaw += clamp(wrapA(face - b.yaw), -4 * dt, 4 * dt);
    if (b.blindT > 0) b.blindT -= dt; b.speed = 0;
    if (st.move) {
      if (st.pause > 0) st.pause -= dt;
      else {
        const sp = st.sp * this.opt.botSpeed; let o = st.ox + st.dir * sp * dt;
        if (Math.abs(o) > st.move) { o = Math.sign(o) * st.move; st.dir = -st.dir; }
        if (Math.random() < dt * (st.sp > 4 ? 0.5 : 1.1)) { st.dir = -st.dir; if (Math.random() < 0.35) st.pause = rnd(0.12, 0.4); }
        const nx = st.x + st.ax * o, nz = st.z + st.az * o;
        if (World.canStep(b.pos.x, b.pos.z, nx, nz) && World.free(nx, nz, 0.3)) { b.pos.x = nx; b.pos.z = nz; st.ox = o; b.speed = sp; } else st.dir = -st.dir;
      }
    }
    if (!st.test && G.now - b.lastDamageT > 3) { b.hp = b.maxHp; b.armor = st.armor || 0; }
    if (st.test && st.life && G.now > st.life) return this.precEscape(b);
    if (this.opt.fire && !st.test) this.botShoot(b, dt, dist);
    Bots.finish(b, dt);
  },
  botShoot(b, dt, dist) {
    const p = Pl; if (!p.alive || dist > 55) { b._acq = 0; return; }
    if (b.reloadT > 0) { if ((b.reloadT -= dt) <= 0) b.ammo = b.w.mag; return; } else if (b.ammo <= 0) { b.reloadT = b.w.reload; return; }
    if ((b._vt = (b._vt || 0) - dt) <= 0) { b._vt = 0.12; const ey = b.pos.y + (b.crouch ? 1.05 : 1.5), ty = p.pos.y + p.eyeH * 0.8; b._see = World.visible(b.pos.x, ey, b.pos.z, p.pos.x, ty, p.pos.z) && !(Abil.smokes.length && Abil.smoked(b.pos.x, ey, b.pos.z, p.pos.x, ty, p.pos.z)); }
    if (!b._see) { b._acq = 0; return; }
    const df = DIFF[this.diffBot()]; if (!b._acq) { b._acq = G.now; b.errBoost = 1.8; } b.errBoost = Math.max(1, (b.errBoost || 1) - dt * 1.3);
    if (G.now - b._acq < df.react || Math.abs(wrapA(Math.atan2(-(p.pos.x - b.pos.x), -(p.pos.z - b.pos.z)) - b.yaw)) > 0.3) return;
    if ((b.pause -= dt) > 0) return; if (G.now >= b.nextShot) Bots.fire(b, p, df);
  },

  // ---------- prueba de precisión (arena) ----------
  precStart() {
    this.drillEnd('quiet'); const c = this.PREC[this.opt.diff];
    for (const b of this.bots()) { this.hide(b); b.dummy = true; }
    this.drill = { kind: 'prec', diff: this.opt.diff, cfg: c, need: c.need, time: c.time, kills: 0, head: 0, esc: 0, hitShots: 0, lastHitShot: -1, shots0: P.stats.shots, t0: G.now + 3, phase: 'count', nextSpawn: 0 };
    this.tp('arena'); HUD.banner('PRUEBA DE PRECISIÓN', `${this.DIFF[this.opt.diff]} · ${c.need} bots en ${c.time} s`); this.result = null;
  },
  precSpawn() {
    const d = this.drill, c = d.cfg, free = this.bots().filter(b => !b.alive && !b.station).sort((p, q) => (q.deadT || 0) - (p.deadT || 0)); if (!free.length) return false;
    const e = Pl.eye(), others = this.bots().filter(b => b.alive && b.station);
    for (let k = 0; k < 60; k++) {
      const x = rnd(-68, -22.5), z = rnd(1.5, 51); if (World.blocked(x, z) || !World.free(x, z, 0.55) || World.hAt(x, z) > 0.1) continue;
      const dist = Math.hypot(x - Pl.pos.x, z - Pl.pos.z); if (dist < 8 || dist > 34) continue;
      if (others.some(o => Math.hypot(o.pos.x - x, o.pos.z - z) < 3.5)) continue;
      if (!World.visible(e.x, e.y, e.z, x, 1.35, z)) continue;
      const kind = c.kinds[(Math.random() * c.kinds.length) | 0], dx = Pl.pos.x - x, dz = Pl.pos.z - z, l = Math.hypot(dx, dz) || 1, b = free[0];
      b.station = { n: 'OBJETIVO', x, z, test: true, crouch: kind === 'crouch', move: kind === 'move' ? 1.8 : kind === 'fast' ? 2.6 : 0, sp: kind === 'fast' ? 4.6 : 2.6, armor: kind === 'shield' ? 25 : 0, ox: 0, dir: Math.random() < 0.5 ? 1 : -1, pause: 0, ax: -dz / l, az: dx / l, yaw: Math.atan2(-dx, -dz), life: c.life ? G.now + c.life : 0 };
      Bots.setWeapon(b, 'kestrel'); Bots.spawn(b, x, z); FX.puff(x, 1, z, 0.3, 1.2, 0.35, 0.45, 0xff4fa3, 0.6); return true;
    }
    return false;
  },
  precEscape(b) { const d = this.drill; this.hide(b); b.dummy = true; if (d && d.kind === 'prec') { d.esc++; d.nextSpawn = G.now + 0.2; } },
  precTick() {
    const d = this.drill, now = G.now;
    if (d.phase === 'count') { if (now >= d.t0) { d.phase = 'live'; d.shots0 = P.stats.shots; Snd.go(); for (let i = 0; i < d.cfg.conc; i++) this.precSpawn(); } return; }
    d.left = d.time - (now - d.t0);
    const alive = this.bots().filter(b => b.alive && b.station && b.station.test).length;
    if (d.kills + alive < d.need && alive < d.cfg.conc && now >= d.nextSpawn) { if (this.precSpawn()) d.nextSpawn = now + 0.12; else d.nextSpawn = now + 0.25; }
    if (d.kills >= d.need) return this.precEnd(true);
    if (d.left <= 0) return this.precEnd(false);
    if (!Pl.alive) return this.precEnd(false, 'Has caído');
  },
  precEnd(ok, why) {
    const d = this.drill, used = Math.min(d.time, G.now - d.t0), shots = Math.max(1, P.stats.shots - d.shots0), acc = Math.min(1, d.hitShots / shots), hs = d.kills ? d.head / d.kills : 0;
    const score = Math.round(d.kills * 100 + d.head * 50 + (ok ? Math.max(0, d.time - used) * 25 : 0) + acc * 300);
    const best = this.rec.prec[d.diff], rec = !best || score > best.s; if (rec) { this.rec.prec[d.diff] = { s: score, k: d.kills, t: +used.toFixed(1), a: Math.round(acc * 100), h: Math.round(hs * 100) }; this.save(); }
    this.result = { win: ok, title: ok ? '¡PRUEBA SUPERADA!' : 'SE ACABÓ', sub: 'Precisión · ' + this.DIFF[d.diff] + (why ? ' · ' + why : ''), rows: [['Bajas', d.kills + ' / ' + d.need], ['Tiempo', this.fmt(used)], ['Precisión', Math.round(acc * 100) + ' %'], ['A la cabeza', Math.round(hs * 100) + ' %'], ['Puntos', score]].concat(d.esc ? [['Escapados', d.esc]] : []), rec, t: G.now };
    (ok ? Snd.levelup : Snd.deny).call(Snd); this.drillEnd('done');
  },

  // ---------- reflejos (galería): dianas emergentes de una en una ----------
  reflStart() {
    this.drillEnd('quiet'); const c = this.REFL[this.opt.diff];
    this.drill = { kind: 'refl', diff: this.opt.diff, n: c.n, upT: c.up, i: 0, hits: 0, head: 0, miss: 0, react: [], cur: null, last: null, t0: G.now + 3, phase: 'count', next: G.now + 3.3 };
    this.tgHold(true); this.tp('galeria'); HUD.banner('REFLEJOS', `${this.DIFF[this.opt.diff]} · ${c.n} dianas`); this.result = null;
  },
  reflTick() {
    const d = this.drill, now = G.now; if (d.phase === 'count') { if (now >= d.t0) { d.phase = 'live'; Snd.go(); } return; }
    if (d.cur) return;
    if (d.i >= d.n) return this.reflEnd();
    if (now < d.next) return;
    const pops = this.targets.filter(t => t.kind === 'pop' && t.st === 'down' && t !== d.last); const t = pops[(Math.random() * pops.length) | 0]; if (!t) return;
    t.st = 'rising'; t.until = now + 0.11 + d.upT; t.upAt = now + 0.11; t.hp = 100; d.cur = t; d.last = t; d.i++;
  },
  reflHit(t, head) { const d = this.drill; if (!d || d.kind !== 'refl' || d.cur !== t) return; d.hits++; if (head) d.head++; d.react.push(Math.max(0, G.now - (t.upAt || G.now))); t.until = 0; d.cur = null; d.next = G.now + rnd(0.3, 0.75); },
  reflMiss(t) { const d = this.drill; if (!d || d.kind !== 'refl' || d.cur !== t) return; d.miss++; d.cur = null; d.next = G.now + rnd(0.3, 0.6); },
  reflEnd() {
    const d = this.drill, avg = d.react.length ? d.react.reduce((a, b) => a + b, 0) / d.react.length : 0;
    const score = Math.round(d.react.reduce((a, r) => a + 100 + Math.max(0, 1 - r / d.upT) * 100, 0) + d.head * 30);
    const best = this.rec.refl[d.diff], rec = !best || score > best.s; if (rec) { this.rec.refl[d.diff] = { s: score, h: d.hits, r: Math.round(avg * 1000) }; this.save(); }
    this.result = { win: d.hits >= d.n * 0.7, title: d.hits === d.n ? '¡PLENO!' : 'REFLEJOS', sub: this.DIFF[d.diff] + ' · ' + d.n + ' dianas', rows: [['Aciertos', d.hits + ' / ' + d.n], ['Reacción media', avg ? Math.round(avg * 1000) + ' ms' : '—'], ['A la cabeza', d.head], ['Puntos', score]], rec, t: G.now };
    Snd.levelup(); this.drillEnd('done');
  },

  // ---------- parkour: salida → 4 controles → meta, sin tocar el suelo ----------
  pkRect(r) { return [r[0] * 1.5 - 75, r[1] * 1.5 - 57, (r[2] + 1) * 1.5 - 75, (r[3] + 1) * 1.5 - 57]; },
  pkIn(r, pad) { const q = this.pkRect(r), p = Pl.pos; pad = pad || 0; return p.x > q[0] - pad && p.x < q[2] + pad && p.z > q[1] - pad && p.z < q[3] + pad; },
  pkTick() {
    const k = this.pk, p = Pl.pos, P0 = this.PK, inZone = p.x < -19 && p.z < -7.5;
    if (!inZone || !Pl.alive) { if (k.run || k.armed) { k.run = false; k.armed = false; this.pkPaint(-1); } return; }
    if (this.pkIn(P0.start) && p.y < 0.2) { if (!k.armed || k.run) { k.armed = true; k.run = false; k.cp = 0; } return this.pkPaint(0); }
    if (k.armed && !k.run) { if (p.y > 0.3) { k.run = true; k.t0 = G.now; k.cp = 0; Snd.go(); } else if (Pl.ground) k.armed = false; return this.pkPaint(0); }
    if (!k.run) return this.pkPaint(-1);
    const c = P0.cps[k.cp]; if (c && this.pkIn(c, 0.05) && p.y >= c[4] - 0.15) { k.cp++; Snd.tick(); HUD.toast(k.cp < 4 ? 'Control ' + k.cp + ' / 4' : 'Último control · ¡a la meta!'); }
    this.pkPaint(k.cp);
    if (k.cp >= 4 && this.pkIn(P0.finish) && p.y < 0.2) {
      const t = G.now - k.t0, rec = !this.rec.pk || t < this.rec.pk; if (rec) { this.rec.pk = +t.toFixed(2); this.save(); this.screensAll(); }
      this.result = { win: true, title: rec ? '¡NUEVO RÉCORD!' : '¡META!', sub: 'Parkour · 4 controles', rows: [['Tiempo', this.fmt(t)], ['Récord', this.fmt(this.rec.pk)]], rec, t: G.now };
      Snd.levelup(); k.run = false; k.armed = false; return;
    }
    if (p.y < 0.15 && Pl.ground && !this.pkIn(P0.finish)) { k.run = false; k.armed = false; Snd.deny(); HUD.toast('¡Has tocado el suelo! Vuelve a la SALIDA'); this.pkPaint(-1); }
  },

  // ---------- plantado: ataque (planta y aguanta) o defensa (frena y desactiva), con bots de verdad ----------
  siteStart(kind) {
    this.drillEnd('quiet'); const c = Tac.core, S = Match.map.sites.A;
    for (const b of this.bots()) { this.hide(b); b.dummy = true; }
    TacAI.plan = { site: 'A', execOn: true, exec: 0, lurk: -1 }; TacAI.alarm = null;
    c.state = 'none'; c.holder = null; c.mesh.visible = false; c.prog = 0; c.def = 0; c.ck = false; c.defuser = null; Tac.phase = 'live'; Tac.t = 1e9; Tac.rangeReset = 0;
    this.oldDiff = G.diff; G.diff = this.diffBot();
    this.drill = { kind, diff: this.opt.diff, phase: 'count', t0: G.now + 3, limit: 0, planted: false, defused: false, boom: false, kills: 0, spawned: false };
    if (kind === 'atk') { Tac.atk = 0; this.tpXY(60.75, 42.75, 0); c.state = 'carried'; c.holder = Pl; HUD.banner('ATAQUE', 'Planta el núcleo en A: 3 defensores te esperan'); }
    else { Tac.atk = 1; this.tpXY(47.25, -50.2, Math.PI); HUD.banner('DEFENSA', 'Los atacantes vienen a por A con el núcleo'); }
    this.result = null; void S;
  },
  pracBot(b, role, x, z, wid, armor) {
    this.hide(b); b.dummy = false; b.prac = role; b.post = 'A'; b.tkey = ''; b.tw = null; b.holdT = 0; b.abT = G.now + 1e6; b.heard = null; b.coreCd = 0;
    Bots.setWeapon(b, wid); const f = World.freeNear(x, z); Bots.spawn(b, f[0], f[1]); b.armor = armor; b.respawnT = 1e9;
  },
  siteSpawn() {
    const d = this.drill, S = Match.map.sites.A, bots = this.bots(), guns = ['tempestad', 'kestrel', 'vibora', 'bastion', 'colibri'];
    if (d.kind === 'atk') {
      const h = S.holds.slice().sort(() => Math.random() - 0.5); for (let i = 0; i < 3; i++) this.pracBot(bots[i], 'def', h[i][0], h[i][1], guns[i], 50);
    } else {
      for (let i = 0; i < 3; i++) this.pracBot(bots[i], 'atk', 57 + i * 2.6, 44 + (i % 2) * 2.2, guns[(i + 1) % 5], 25);
      const c = Tac.core; c.state = 'carried'; c.holder = bots[0]; c.mesh.visible = false;
    }
    d.spawned = true;
  },
  siteTick() {
    const d = this.drill, now = G.now, c = Tac.core, live = this.bots().filter(b => b.alive && b.prac);
    if (d.phase === 'count') { if (now >= d.t0) { d.phase = 'live'; Snd.go(); this.siteSpawn(); if (d.kind === 'atk') d.limit = now + 60; } return; }
    if (d.kind === 'atk') {
      if (!d.planted) { if (!Pl.alive) return this.siteEnd(false, 'Has caído antes de plantar'); if (now > d.limit) return this.siteEnd(false, 'Se acabó el tiempo para plantar'); if (c.state === 'dropped' && !Pl.alive) return this.siteEnd(false, 'El núcleo se ha quedado en el suelo'); }
      else { if (d.boom) return this.siteEnd(true, 'El núcleo ha explotado'); if (d.defused) return this.siteEnd(false, 'Te lo han desactivado'); if (!live.length) return this.siteEnd(true, 'Has eliminado a todos'); }
    } else {
      if (!d.planted) { if (!live.length) return this.siteEnd(true, 'Ningún atacante ha llegado a plantar'); if (!Pl.alive) return this.siteEnd(false, 'Has caído'); }
      else { if (d.defused) return this.siteEnd(true, '¡Núcleo desactivado!'); if (d.boom) return this.siteEnd(false, 'El núcleo ha explotado'); if (!Pl.alive) return this.siteEnd(false, 'Has caído y nadie puede desactivarlo'); }
    }
  },
  onPlant(s) {
    const d = this.drill; if (!d || (d.kind !== 'atk' && d.kind !== 'def')) return; d.planted = true; d.plantT = G.now; Tac.t = Math.min(Tac.t, 35);
    if (d.kind === 'atk') { const free = this.bots().filter(b => !b.alive), base = [[44, -50], [51, -50.5]]; for (let i = 0; i < 2 && i < free.length; i++) this.pracBot(free[i], 'def', base[i][0], base[i][1], i ? 'vibora' : 'kestrel', 25); HUD.toast('¡Llegan 2 defensores de refuerzo!'); }
    void s;
  },
  siteEnd(win, why) {
    const d = this.drill, k = d.kind; if (win) { const a = this.rec[k]; a[d.diff] = (a[d.diff] || 0) + 1; this.save(); this.screensAll(); }
    this.result = { win, title: win ? '¡RONDA GANADA!' : 'RONDA PERDIDA', sub: (k === 'atk' ? 'Ataque' : 'Defensa') + ' · ' + this.DIFF[d.diff], rows: [['Motivo', why], ['Bajas', d.kills]].concat(d.planted && d.plantT ? [['Plantado a los', this.fmt(d.plantT - d.t0)]] : []), rec: false, t: G.now };
    (win ? Snd.levelup : Snd.deny).call(Snd); this.drillEnd('done');
  },

  // ---------- fin de cualquier ejercicio: todo vuelve a su sitio ----------
  drillEnd(how) {
    const d = this.drill; this.drill = null; if (!d) return;
    if (how === 'cancel') { HUD.toast('Prueba cancelada'); Snd.ui(); }
    if (d.kind === 'refl') { for (const t of this.targets) if (t.kind === 'pop') { t.until = 0; if (t.st !== 'down') t.st = 'falling'; } this.tgHold(false); }
    if (d.kind === 'atk' || d.kind === 'def') {
      if (this.oldDiff !== undefined) G.diff = this.oldDiff; Tac.atk = 0; const c = Tac.core; c.state = 'carried'; c.holder = Pl; c.mesh.visible = false; c.prog = 0; c.def = 0; c.defuser = null; Tac.phase = 'live'; Tac.t = 1e9; Tac.rangeReset = 0; Pl.busy = '';
      for (const w of Tac.drops.slice()) { Match.extras.remove(w.mesh); } Tac.drops.length = 0;
    }
    this.stations(); this.screensAll();
  },
  // bajas (las del ejercicio no reaparecen; la tuya cuenta para el resultado)
  onKill(v, killer, info) {
    const d = this.drill;
    if (v.isPlayer) { Pl.respawnT = 1.6; this.respawnTo = d && (d.kind === 'atk' || d.kind === 'def') ? 'sitio' : null; return; }
    if (v.station && v.station.test) { v.respawnT = 1e9; v.station = null; if (d && d.kind === 'prec' && killer === Pl) { d.kills++; if (info && info.head) d.head++; d.nextSpawn = G.now + 0.15; } return; }
    if (v.prac) { v.respawnT = 1e9; if (d && killer === Pl) d.kills++; }
  },

  // ---------- cada fotograma ----------
  update(dt) {
    const c = Tac.core;
    if (Tac.rangeReset && G.now > Tac.rangeReset) { Tac.rangeReset = 0; if (!this.drill) { c.state = 'carried'; c.holder = Pl; c.mesh.visible = false; } Tac.phase = 'live'; Tac.t = 1e9; }
    if (!this.drill && c.state === 'dropped' && Pl.alive && G.now - (c._dropT || 0) > 0.5) { /* el jugador lo recoge al pasar, como en una ronda */ }
    if (Pl.alive) {
      if (!this.drill && G.now - Pl.lastDamageT > 4 && Pl.hp < Pl.maxHp) Pl.hp = Math.min(Pl.maxHp, Pl.hp + 60 * dt);
      for (const sl of Pl.slots || []) { if (!sl.st) continue; if (sl.reserve < sl.st.mag * 2) sl.reserve = sl.st.mag * 4; if (this.opt.infAmmo && Pl.reloadT <= 0) sl.ammo = sl.st.mag; }
    }
    this.tgUpdate(dt);
    const d = this.drill; if (d) { if (d.kind === 'prec') this.precTick(); else if (d.kind === 'refl') this.reflTick(); else this.siteTick(); }
    this.pkTick(); this.pickUpdate(); this.labUpdate(); this.hbUpdate(); if (this.rc.dirty) this.recDraw();
  },
});

// ---------- enganches con la partida táctica ----------
Tac.rangeStart = function () {
  this.phase = 'live'; this.t = 1e9; this.bar.visible = false; this.round = 1; this.atk = 0;
  Pl.cr = 99999; Pl.prim = 'kestrel'; Pl.sec = 'pnueve'; Pl.armor = 50; Pl.tacSlots = null; Pl.spawn(0, 47.25); this.equipPlayer();
  const c = this.core; c.state = 'carried'; c.holder = Pl; c.mesh.visible = false;
  TacAI.plan = { site: 'A', execOn: true, exec: 0, lurk: -1 };
  RG.start(); RG.tpXY(0, 47.25, 0);
  HUD.banner('CAMPO DE TIRO', 'K: ajustes · F: armas y consolas · armería, galería, arena, retroceso, sitio A y parkour');
};
Tac.rangeUpdate = function (dt) { RG.update(dt || 1 / 60); };
TacAI.dummy = function (b, dt) { return RG.dummy(b, dt); };
{
  const mr = Match.respawn; Match.respawn = function (s) {
    if (Tac.on && Tac.mode.range) { if (s.isPlayer) return RG.respawnPlayer(); if (s.dummy) { if (s.station && !s.station.test) Bots.spawn(s, s.station.x, s.station.z); return; } if (s.prac) return; }
    return mr.apply(this, arguments);
  };
  const ms = Match.start; Match.start = function () { RG.on = false; RG.drill = null; return ms.apply(this, arguments); };
  const mk = Match.kill; Match.kill = function (v, killer, info) { const was = v && v.alive, r = mk.apply(this, arguments); if (was && !v.alive && Tac.on && Tac.mode.range) RG.onKill(v, killer, info); return r; };
  // el puesto decide escudo, agachado y hacia dónde mira al aparecer
  const bs = Bots.spawn; Bots.spawn = function (b) { const r = bs.apply(this, arguments); const st = b.station; if (st && Tac.on && Tac.mode && Tac.mode.range) { b.armor = st.armor || 0; b.crouch = !!st.crouch; b.yaw = st.yaw !== undefined ? st.yaw : b.yaw; b.mesh.rotation.set(0, b.yaw, 0); st.ox = 0; } return r; };
  // un puesto agachado se queda agachado (la IA normal se levanta si no ve a nadie) y los de la arena no saltan
  const bf = Bots.finish; Bots.finish = function (b, dt) {
    if (!(b.dummy && b.station && Tac.on && Tac.mode.range)) return bf.call(this, b, dt);
    const v = b.vis; b.crT = 9; b.crouch = !!b.station.crouch; if (b.crouch) b.vis = true; b.jy = 0; b.jv = 0;
    const r = bf.call(this, b, dt); b.vis = v; return r;
  };
  // disparos del jugador: dianas de la galería, tablero de retroceso y estadística
  const ts = Combat.tshot; Combat.tshot = function (shooter, o, d, st, wid, from) {
    if (!(shooter === Pl && Tac.on && Tac.mode.range && RG.on)) return ts.apply(this, arguments);
    const tw = World.ray(o.x, o.y, o.z, d.x, d.y, d.z, 220); RG.recShot(o, d, tw);
    if (Pl.pos.z < 33 && Pl.pos.z > -33 && Math.abs(Pl.pos.x) < 15.2) RG.gs.shots++;
    const th = RG.tgRay(o, d, tw);
    if (th) {
      for (const s of G.soldiers) if (s.alive && s !== shooter && s.team !== shooter.team && hitSoldier(s, o.x, o.y, o.z, d.x, d.y, d.z, th.t)) return ts.apply(this, arguments);
      const tg = th.tg, ex = o.x + d.x * th.t, ey = o.y + d.y * th.t, ez = o.z + d.z * th.t, head = th.zone === 2; from = from || o;
      FX.tracer(from.x, from.y, from.z, ex, ey, ez); FX.burst(ex, ey, ez, 4, 'wood', 2.2);
      const zm = head ? (st.head || 3) : th.zone === 0 ? (st.leg || 0.85) : 1, dmg = Combat.falloff(st, th.t) * zm;
      tg.hp -= dmg; tg.flash = 1; tg.fc = head ? 2 : 1; const kill = tg.kind === 'pop' || tg.hp <= 0;
      if (tg.kind === 'pop') RG.reflHit(tg, head);
      if (kill) { tg.st = 'falling'; tg.t = 0; RG.gs.down++; }
      RG.gs.hit++; if (head) RG.gs.head++; P.stats.hits++;
      if (P.settings.dmgNums !== 0) HUD.dmgNum(ex, ey + 0.25, ez, Math.round(dmg), head, kill, { head, leg: th.zone === 0 });
      HUD.hitmarker(kill, head); if (kill) Snd.kill(); else if (head) Snd.head(); else Snd.hit();
      return { victim: null, head, killed: false };
    }
    return ts.apply(this, arguments);
  };
  // precisión de la prueba: cuenta disparos que aciertan (una vez por disparo, aunque sea una escopeta)
  const cd = Combat.damage; Combat.damage = function (v, dmg, a, info) {
    const d = RG.drill; if (d && d.kind === 'prec' && a === Pl && v && v.station && v.station.test && d.lastHitShot !== P.stats.shots) { d.lastHitShot = P.stats.shots; d.hitShots++; }
    return cd.apply(this, arguments);
  };
  const tp = Tac.plant; Tac.plant = function (s) { const r = tp.apply(this, arguments); if (this.mode.range) RG.onPlant(s); return r; };
  const td = Tac.defuse; Tac.defuse = function (s) { const r = td.apply(this, arguments); const d = RG.drill; if (this.mode.range && d) { d.defused = true; if (d.kind === 'atk') HUD.banner('DESACTIVADO', 'Los defensores han desactivado el núcleo'); else HUD.banner('DESACTIVADO', '¡Bien hecho! Has salvado el sitio A'); } return r; };
  const te = Tac.explode; Tac.explode = function () { if (this.mode.range && RG.drill) RG.drill.boom = true; return te.apply(this, arguments); };
  // los bots del ejercicio de plantado no usan habilidades (el ejercicio va de disparar, plantar y desactivar)
  const ab = TacAI.abil; TacAI.abil = function (b) { if (Tac.mode && Tac.mode.range) return; return ab.apply(this, arguments); };
  const wn = TacAI.walkNow; TacAI.walkNow = function (b) { if (Tac.mode && Tac.mode.range && b.prac) { const S = Match.map.sites.A; return b.prac === 'atk' && Tac.phase !== 'planted' && Math.hypot(S.center[0] - b.pos.x, S.center[1] - b.pos.z) < 20; } return wn.apply(this, arguments); };
  // sin enfriamiento (opcional): la habilidad vuelve a estar lista al momento
  const au = Abil.use; Abil.use = function (s, key) { const r = au.apply(this, arguments); if (r && s === Pl && Tac.on && Tac.mode.range && RG.opt.nocd && s.cdUntil) s.cdUntil[key] = 0; return r; };
  // teclas: F usa lo que señalas (armas, escudos, consolas); K abre los ajustes del campo
  const tk = Game.tacKey; Game.tacKey = function (k) {
    if (Tac.on && Tac.mode.range && RG.on && Pl.alive) {
      if (k === 'KeyF' && RG.focus) { RG.use(RG.focus); return true; }
      if (k === 'KeyK') { if (typeof RGUI !== 'undefined') RGUI.panel(!RGUI.open); return true; }
    }
    return tk.apply(this, arguments);
  };
}
