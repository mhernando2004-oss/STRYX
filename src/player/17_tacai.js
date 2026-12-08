/* ===== IA táctica: compras, plan de ataque, plantar, defender sitios, rotar, desactivar y usar habilidades ===== */
const TacAI = {
  plan: null, alarm: null,
  roundStart() {
    const map = Match.map, atks = G.soldiers.filter(s => s.team === Tac.atk && !s.isPlayer), defs = G.soldiers.filter(s => s.team !== Tac.atk && !s.isPlayer);
    const site = Math.random() < 0.5 ? 'A' : 'B';
    this.plan = { site, exec: rnd(10, 26), execOn: false, lurk: atks.length > 2 && Math.random() < 0.6 ? atks[(Math.random() * atks.length) | 0].id : -1, smoked: false };
    this.alarm = null;
    const posts = defs.length >= 4 ? ['A', 'A', 'B', 'B', 'mid'] : ['A', 'B', 'mid'];
    defs.sort(() => Math.random() - 0.5).forEach((b, i) => { b.post = posts[i % posts.length]; });
    for (const b of G.soldiers) if (!b.isPlayer) { b.tkey = ''; b.buyAt = rnd(0.8, 6); b.bought = false; b.planting = b.defusing = false; b.heard = null; b.holdYaw = undefined; b.abT = G.now + rnd(1, 3); b.trapDone = false; }
  },
  // --- compras de los bots, con algo de economía de equipo ---
  buy(b) {
    b.bought = true; if (Tac.mode.rush || Tac.mode.range) return;
    const team = G.soldiers.filter(s => s.team === b.team), avg = team.reduce((a, s) => a + s.cr, 0) / team.length, pistol = Tac.round === 1 || Tac.round === Tac.half + 1;
    const role = D.agentById[b.agent].role, buyAb = keep => { for (const ab of D.agentById[b.agent].ab) if (ab.cost && b.cr - ab.cost >= keep) while (b.ch[ab.key] < ab.max && b.cr - ab.cost >= keep) { b.cr -= ab.cost; b.ch[ab.key]++; } };
    if (pistol) { if (Math.random() < 0.5) Tac.buyArmor(b, 'light'); else if (b.cr >= 450 && Math.random() < 0.5) Tac.buyWeapon(b, Math.random() < 0.5 ? 'silbido' : 'cobre'); buyAb(0); return; }
    const eco = avg < 2600 && b.cr < 3900 && !Tac.ot;
    if (!b.prim) {
      if (b.cr >= 3900 && !eco) { let g = ['kestrel', 'bastion', 'tempestad', 'kestrel', 'bastion'][(Math.random() * 5) | 0]; if (role === 'Centinela' && b.cr >= 5700 && Math.random() < 0.35) g = 'aguijon'; else if (Math.random() < 0.08) g = 'goliat'; Tac.buyWeapon(b, g); }
      else if (b.cr >= 2400 && !eco) Tac.buyWeapon(b, ['vibora', 'yunque', 'trueno', 'colibri', 'lince'][(Math.random() * 5) | 0]);
      else if (eco && b.cr >= 1500 && Math.random() < 0.3) Tac.buyWeapon(b, 'cobre');
    }
    if (b.prim && b.cr >= 1000) Tac.buyArmor(b, 'heavy'); else if (b.cr >= 400 && (!eco || Math.random() < 0.3)) Tac.buyArmor(b, 'light');
    buyAb(eco ? 300 : 0);
  },
  siteOf(x, z) { const S = Match.map.sites, a = Math.hypot(S.A.center[0] - x, S.A.center[1] - z), b = Math.hypot(S.B.center[0] - x, S.B.center[1] - z); return a < b ? 'A' : 'B'; },
  pick(arr, b, salt) { return arr[((b.id * 7 + (salt || 0)) % arr.length + arr.length) % arr.length]; },
  yawTo(fx, fz, tx, tz) { return Math.atan2(-(tx - fx), -(tz - fz)); },
  // objetivo estratégico del bot ahora mismo: { key, x, z, hold, watch }
  want(b) {
    const map = Match.map, c = Tac.core, pl = this.plan, atk = b.team === Tac.atk, now = G.now, S = map.sites, el = (Tac.mode.rush ? 80 : D.TAC.live) - Tac.t;
    if (Tac.phase === 'buy') return null;
    if (atk) {
      if (Tac.phase === 'planted') { const s = S[c.site], h = this.pick(s.holds.concat(s.entries.slice(0, 1)), b, 1); return { key: 'post:' + c.site + ':' + h, x: h[0], z: h[1], hold: 30, watch: [c.x, c.z] }; }
      if (c.state === 'dropped') { const near = G.soldiers.filter(s => s.alive && !s.isPlayer && s.team === b.team && (s.coreCd || 0) < now).sort((p, q) => Math.hypot(p.pos.x - c.x, p.pos.z - c.z) - Math.hypot(q.pos.x - c.x, q.pos.z - c.z))[0]; if (near === b) return { key: 'core', x: c.x, z: c.z, hold: 0.1 }; }
      const site = pl.site, s = S[site]; if (!pl.execOn && (el > pl.exec || Tac.t < 35 || (this.alarm && now - this.alarm.t < 2 && el > 8))) { pl.execOn = true; }
      if (b.id === pl.lurk && !pl.execOn) { const o = S[site === 'A' ? 'B' : 'A'], e = o.entries[0]; return { key: 'lurk', x: e[0], z: e[1], hold: 40, watch: o.center }; }
      if (!pl.execOn) { const st = s.stage.length ? this.pick(s.stage, b) : map.mid[0]; return { key: 'stage:' + site, x: st[0] + ((b.id % 3) - 1) * 1.2, z: st[1] + ((b.id >> 1) % 2) * 1.2, hold: 60, watch: s.center }; }
      if (c.holder === b) { const sp = this.plantSpot(site, b); return { key: 'plant:' + site, x: sp[0], z: sp[1], hold: 30, plant: true, watch: s.entries[0] }; }
      const h = this.pick(s.holds, b, 2); return { key: 'exec:' + site + ':' + h, x: h[0], z: h[1], hold: 8, watch: s.entries[(b.id) % s.entries.length] };
    }
    // defensores
    if (Tac.phase === 'planted') { if (Math.hypot(b.pos.x - c.x, b.pos.z - c.z) < 1.4) return { key: 'defuse', x: c.x, z: c.z, hold: 20, defuse: true }; return { key: 'retake:' + c.site, x: c.x + Math.cos(b.id) * 0.6, z: c.z + Math.sin(b.id) * 0.6, hold: 0.1 }; }
    let post = b.post || 'mid';
    if (this.alarm && now - this.alarm.t < 14 && post !== this.alarm.site && (b.id % 2 === 0 || this.alarm.n >= 3)) post = this.alarm.site;
    if (post === 'mid') { const m = map.mid[b.id % map.mid.length]; return { key: 'mid', x: m[0], z: m[1], hold: 60, watch: map.mid[(b.id + 1) % map.mid.length] }; }
    const s = S[post], h = this.pick(s.holds, b), e = s.entries.slice().sort((p, q) => Math.hypot(p[0] - h[0], p[1] - h[1]) - Math.hypot(q[0] - h[0], q[1] - h[1]))[0];
    return { key: 'hold:' + post + ':' + h, x: h[0], z: h[1], hold: 60, watch: e };
  },
  // andar (sin hacer ruido) cuando hay peligro cerca; correr en las rotaciones y al principio de la ronda
  walkNow(b) {
    const S = Match.map.sites, pl = this.plan, atk = b.team === Tac.atk, now = G.now;
    if (b.heard) return true;
    if (this.alarm && now - this.alarm.t < 6 && Math.hypot(this.alarm.x - b.pos.x, this.alarm.z - b.pos.z) < 22) return !(atk ? false : b.post !== this.alarm.site);
    if (atk) { if (Tac.phase === 'planted') return false; const s = S[pl.site]; const d = Math.hypot(s.center[0] - b.pos.x, s.center[1] - b.pos.z); return pl.execOn ? d < 30 && d > 12 : d < 34; }
    const w = b.tw; return w && Math.hypot(w.x - b.pos.x, w.z - b.pos.z) < 8;
  },
  plantSpot(site, b) { const s = Match.map.sites[site], cells = [...s.cells], k = cells[(b.id * 13 + Tac.round * 7) % cells.length].split(',').map(Number), m = Match.map; return [(k[0] + 0.5) * m.cell - m.size[0] / 2, (k[1] + 0.5) * m.cell - m.size[1] / 2]; },
  // llamado desde Bots.think: reordena el objetivo si cambia la situación
  think(b) {
    if (!Tac.on) return;
    if (Tac.phase === 'buy') { if (!b.bought && Tac.t < (Tac.mode.rush ? 15 : D.TAC.buy) - b.buyAt) this.buy(b); return; }
    if (b.vis && b.target && b.team !== Tac.atk && b.target.team === Tac.atk) { const st = this.siteOf(b.target.pos.x, b.target.pos.z); const n = G.soldiers.filter(s => s.alive && s.team === Tac.atk && this.siteOf(s.pos.x, s.pos.z) === st && Math.hypot(s.pos.x - b.pos.x, s.pos.z - b.pos.z) < 30).length; if (!this.alarm || G.now - this.alarm.t > 1) this.alarm = { site: st, t: G.now, n, x: b.target.pos.x, z: b.target.pos.z }; }
    if (b.vis && b.target && b.team === Tac.atk && (!this.alarm || G.now - this.alarm.t > 1)) this.alarm = { site: this.plan.site, t: G.now, n: 1, x: b.target.pos.x, z: b.target.pos.z };
    // oído: pasos de enemigos corriendo cerca e información de revelados
    b.heard = null;
    for (const e of G.soldiers) {
      if (!e.alive || e.team === b.team) continue; const d = Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z);
      const loud = e.isPlayer ? (Pl.speedNow > 3.8 && !Pl.silent && Pl.ground) || G.now - Pl.lastShotT < 0.6 : e.speed > 4.5 || G.now - e.lastShotT < 0.6;
      if ((loud && d < (G.now - e.lastShotT < 0.6 ? 40 : 17)) || (e.revealT > 0 && e.revealBy === b.team)) { if (!b.heard || d < b.heard.d) b.heard = { x: e.pos.x, z: e.pos.z, d, e }; }
    }
    const w = this.want(b); if (!w) return;
    b.planting = !!(w.plant && Tac.core.holder === b && Match.map.siteAt(b.pos.x, b.pos.z) && !b.vis && (!b.path || b.pi >= b.path.length));
    b.defusing = !!(w.defuse && !b.vis && Math.hypot(b.pos.x - Tac.core.x, b.pos.z - Tac.core.z) < 1.7);
    if (w.key !== b.tkey) { b.tkey = w.key; b.tw = w; Bots.goTo(b, w.x, w.z); b.holdNext = w.hold; b.holdT = 0; b.holdYaw = undefined; }
    // si cree que ha llegado pero está lejos del objetivo (camino roto o empujones), recalcula
    else if ((!b.path || b.pi >= b.path.length) && Math.hypot(b.pos.x - w.x, b.pos.z - w.z) > 3 && (b.repathT || 0) < G.now) { b.repathT = G.now + 1.5; Bots.goTo(b, w.x, w.z); b.holdNext = w.hold; }
    if (b.holdT > 0 && !(b.watchUntil > G.now)) { const tw = b.heard ? [b.heard.x, b.heard.z] : w.watch; b.holdYaw = tw ? this.yawTo(b.pos.x, b.pos.z, tw[0], tw[1]) : undefined; }
    if (b.heard && b.heard.e.revealT > 0 && !b.vis && Math.random() < 0.05 && b.team !== Tac.atk) { /* los defensores no persiguen: esperan con la mira puesta */ }
    if (G.now > b.abT) { b.abT = G.now + rnd(0.6, 1.4); this.abil(b, w); }
  },
  // cuando termina el camino: espera en el punto (o vuelve a pedir objetivo)
  goal(b) {
    const w = this.want(b); if (!w) { b.holdT = 0.5; return; }
    if (w.key === b.tkey && b.path && b.pi >= b.path.length) { b.holdT = w.hold; return; }
    b.tkey = w.key; b.tw = w; Bots.goTo(b, w.x, w.z); b.holdNext = w.hold;
  },
  onPlant() { for (const b of G.soldiers) if (!b.isPlayer) { b.tkey = ''; b.holdT = 0; } },
  // --- uso de habilidades por los bots ---
  abil(b, w) {
    if (!b.alive || b.stunT > 0) return; const ag = D.agentById[b.agent]; if (!ag) return;
    const S = Match.map.sites, atk = b.team === Tac.atk, t = b.target, vis = b.vis && t && t.alive, now = G.now, pl = this.plan;
    const has = k => Abil.ready(b, k), kinds = k => ag.ab.filter(a => a.kind === k && has(a.key)).map(a => a.key), use = (key, p) => Abil.use(b, key, p ? { x: p[0], y: p[2] || 0.5, z: p[1] } : null);
    const tp = vis ? [t.pos.x, t.pos.z, 1.2] : null, dist = vis ? Math.hypot(t.pos.x - b.pos.x, t.pos.z - b.pos.z) : 99;
    // definitiva
    const x = ag.ab.find(a => a.key === 'X');
    if (has('X')) {
      const k = x.kind;
      if (k === 'strike' && (vis || (atk && pl.execOn) || (this.alarm && now - this.alarm.t < 3))) { const p = vis ? tp : atk ? S[pl.site].center : [this.alarm.x, this.alarm.z]; if (p) return use('X', p); }
      if (k === 'revealAll' && ((atk && pl.execOn) || Tac.phase === 'planted')) return use('X');
      if (k === 'blindAll' && vis) return use('X');
      if (k === 'rampage' && vis) return use('X');
      if (k === 'revive' && !vis && G.soldiers.some(o => !o.alive && o.team === b.team && o.deadPos && Math.hypot(o.deadPos[0] - b.pos.x, o.deadPos[1] - b.pos.z) < 25)) return use('X');
      if (k === 'lockdown' && ((!atk && this.alarm && now - this.alarm.t < 3 && Math.hypot(this.alarm.x - b.pos.x, this.alarm.z - b.pos.z) < 16) || (atk && Tac.phase === 'planted'))) return use('X');
      if (k === 'wall' && !atk && this.alarm && now - this.alarm.t < 3) { const e = S[this.alarm.site].entries[0]; return use('X', e); }
    }
    if (b.hp < 60 && !vis) { const h = kinds('heal')[0]; if (h) return use(h); }
    if (vis) {
      if (dist > 7 && dist < 30 && Math.random() < 0.3) { const f = kinds('flash')[0] || kinds('concuss')[0]; if (f) return use(f, [t.pos.x, t.pos.z, 2]); }
      if (Math.random() < 0.15) { const d = kinds('dash')[0]; if (d) { const a = b.yaw + (Math.random() < 0.5 ? 1.57 : -1.57); return use(d, [b.pos.x - Math.sin(a) * 5, b.pos.z - Math.cos(a) * 5]); } }
      if (Math.random() < 0.2) { const s = kinds('stim')[0] || kinds('shield')[0]; if (s) return use(s); }
      if (Math.random() < 0.2 && dist < 18) { const m = kinds('molly')[0] || kinds('slow')[0]; if (m) return use(m, [t.pos.x, t.pos.z, 0.5]); }
      return;
    }
    if (atk) {
      if (pl.execOn && Tac.phase === 'live') {
        const s = S[pl.site], d = Math.hypot(s.center[0] - b.pos.x, s.center[1] - b.pos.z);
        if (d < 30) { const sm = kinds('smoke')[0]; if (sm && s.smokes.length) { const p = s.smokes[(b.id + (b.ch[sm] || 0)) % s.smokes.length]; return use(sm, [p[0], p[1]]); }
          const rv = kinds('reveal')[0]; if (rv) return use(rv, [s.center[0], s.center[1]]);
          if (d < 20 && Math.random() < 0.5) { const f = kinds('flash')[0] || kinds('concuss')[0]; if (f) return use(f, [s.center[0], s.center[1], 2]); } }
      }
      if (Tac.phase === 'planted' && Tac.core.defuser && Math.hypot(Tac.core.x - b.pos.x, Tac.core.z - b.pos.z) < 25) { const m = kinds('molly')[0] || kinds('slow')[0] || kinds('concuss')[0]; if (m) return use(m, [Tac.core.x, Tac.core.z, 0.3]); }
    } else {
      // defensores: trampa en la entrada al llegar, humo y muro si atacan su sitio
      const site = b.post && b.post !== 'mid' ? b.post : this.siteOf(b.pos.x, b.pos.z), s = S[site];
      if (!b.trapDone && b.holdT > 0) { const tr = kinds('trap')[0]; if (tr) { const e = s.entries.slice().sort((p, q) => Math.hypot(p[0] - b.pos.x, p[1] - b.pos.z) - Math.hypot(q[0] - b.pos.x, q[1] - b.pos.z))[0]; if (Math.hypot(e[0] - b.pos.x, e[1] - b.pos.z) < 12) { use(tr, e); } b.trapDone = true; return; } }
      if (this.alarm && now - this.alarm.t < 2.5 && this.alarm.site === site) {
        const e = s.entries.slice().sort((p, q) => Math.hypot(p[0] - this.alarm.x, p[1] - this.alarm.z) - Math.hypot(q[0] - this.alarm.x, q[1] - this.alarm.z))[0];
        const k = kinds('wall')[0] || kinds('smoke')[0] || kinds('slow')[0] || kinds('molly')[0] || kinds('reveal')[0]; if (k && Math.hypot(e[0] - b.pos.x, e[1] - b.pos.z) < 25) return use(k, e);
      }
      if (Tac.phase === 'planted' && Math.hypot(Tac.core.x - b.pos.x, Tac.core.z - b.pos.z) < 22) { const k = kinds('smoke')[0] || kinds('reveal')[0] || kinds('flash')[0]; if (k && Math.random() < 0.5) return use(k, [Tac.core.x, Tac.core.z, 1]); }
    }
  },
  // bots de práctica del campo de tiro: se mueven de lado a lado y no disparan
  dummy(b, dt) {
    if (!b.alive) return Bots.dead(b, dt);
    const tx = b.dummyX + Math.sin(G.now * 0.9 + b.id) * 2.5, dx = tx - b.pos.x; b.speed = 0;
    if (b.id % 3 !== 0 && Math.abs(dx) > 0.05) { const st = clamp(dx, -3 * dt, 3 * dt); if (!World.blocked(b.pos.x + st, b.pos.z)) { b.pos.x += st; b.speed = 3; } }
    b.yaw = Math.PI; b.hp = Math.min(b.maxHp, b.hp + (G.now - b.lastDamageT > 3 ? 100 : 0)); Bots.finish(b, dt);
  },
};
