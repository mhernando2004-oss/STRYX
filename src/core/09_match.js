/* ===== Partida: modos, puntuación, reapariciones y recompensas ===== */
const ZBUYS = [['vibora', 750], ['trueno', 1000], ['kestrel', 1200], ['goliat', 2000], ['yunque', 1600], ['tempestad', 1500]];
const Match = {
  mode: D.modes.tdm, map: null, t: 0, over: true, scores: [0, 0], zones: [], zoneGroup: null, radarT: 0, xp: 0, bonus: [], credits: 0,
  domT: 0, firstBlood: false, lastKillT: -99, multi: 0, nemesis: null, tags: [], extras: null,
  wave: 0, zLeft: 0, zToSpawn: 0, zBreak: 0, zSpawnT: 0, pts: 0, buys: [], buyHold: 0, zKills: 0,
  start(modeId, mapId) {
    const sc = G.scene; this.mode = D.modes[modeId]; this.map = D.maps[mapId] || D.tacMaps[mapId];
    G.tacish = !!(this.mode.tac || this.mode.dm || this.mode.range); Tac.on = false; Abil.reset();
    const ro = this.mode.tac ? Tac.roster : null;
    Bots.palHook = G.tacish ? (id, team) => Tac.palette(ro && ro.agents[id], team) : null;
    World.build(this.map, sc); VM.mapLight(this.map); FX.reset(); Combat.reset();
    for (const s of G.soldiers) if (!s.isPlayer) { sc.remove(s.mesh); if (s.mesh.userData.rig) Rig.dispose(s.mesh.userData.rig); s.mesh.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); }
    if (this.extras) { sc.remove(this.extras); this.extras.traverse(o => { if (o.userData.keep) return; if (o.material && !o.userData.shared) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (m.map && o.isSprite) m.map.dispose(); m.dispose(); } } if (o.geometry && !o.userData.shared && !o.userData.sharedGeo) o.geometry.dispose(); }); } this.extras = new THREE.Group(); sc.add(this.extras);
    this.zoneGroup = null; this.zones = []; this.tags = []; this.buys = [];
    G.soldiers = [Pl]; G.now = 0; G.shake = 0; this.t = 0; this.over = false; this.scores = [0, 0]; this.radarT = 0; this.xp = 0; this.bonus = []; this.credits = 0;
    this.domT = 0; this.firstBlood = false; this.lastKillT = -99; this.multi = 0; this.nemesis = null;
    this.endT = 0; this.wave = 0; this.zLeft = 0; this.zToSpawn = 0; this.zBreak = 3; this.zSpawnT = 0; this.pts = 500; this.buyHold = 0; this.zKills = 0;
    Pl.resetMatch(); Pl.team = 0;
    const n = this.mode.players, names = D.botNames.slice().sort(() => Math.random() - 0.5), teams = this.mode.teams;
    if (modeId === 'zom') { for (let i = 1; i <= 24; i++) G.soldiers.push(Bots.createZombie(i, sc)); this.setupBuys(); }
    else for (let i = 1; i < n; i++) {
      const team = this.mode.range ? 1 : teams ? (i < n / 2 ? 0 : 1) : i, wid = modeId === 'gun' ? D.gunOrder[0] : D.botGuns[(Math.random() * D.botGuns.length) | 0];
      G.soldiers.push(Bots.create(i, team, ro && ro.names[i] ? ro.names[i] : names[i - 1], this.mode.range ? 'kestrel' : G.tacish && !this.mode.dm ? 'pnueve' : wid, sc, teams && team === 0));
    }
    if (modeId === 'dom') {
      this.map.zones.forEach((p, i) => {
        const [x, z] = p, g = new THREE.Group(); g.position.set(x, 0, z);
        const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.15, 1.15), transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.6, 64), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
        const dm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
        const disc = new THREE.Mesh(new THREE.CircleGeometry(4.3, 64), dm); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05;
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 30, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); beam.position.y = 15;
        const lab = Models.nameplate('ABC'[i], '#ffffff', true); lab.position.y = 4.4; lab.scale.set(4.4, 1.1, 1);
        g.add(ring, disc, beam, lab); this.extras.add(g);
        this.zones.push({ x, z, owner: -1, prog: 0, capBy: -1, mats: [mat, dm, beam.material, lab.material], n: 'ABC'[i], plIn: false });
      });
    }
    if (modeId === 'zom') { const p = World.freeNear(this.map.hot[0][0], this.map.hot[0][1]); Pl.spawn(p[0], p[1]); }
    else {
      const cnt = [0, 0]; let k = 0;
      for (const s of G.soldiers) {
        const p = teams ? this.map.spawns[s.team][cnt[s.team]++ % 6] : this.map.ffa[k++ % this.map.ffa.length];
        if (s.isPlayer) Pl.spawn(p[0], p[1]); else Bots.spawn(s, p[0], p[1]);
      }
    }
    if (this.mode.tac || this.mode.range) Tac.start();
    HUD.setup();
  },
  // ---------- Zombis ----------
  setupBuys() {
    const pts = this.map.hot.slice(2).filter((_, i) => i % 2 === 0).slice(0, ZBUYS.length);
    pts.forEach((p, i) => {
      const [wid, price] = ZBUYS[i], f = World.freeNear(p[0], p[1]), g = new THREE.Group(); g.position.set(f[0], 0, f[1]);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.12, 24), new THREE.MeshStandardMaterial({ color: LC(0x22262c), roughness: 0.5, metalness: 0.6 })); base.position.y = 0.06; base.receiveShadow = true;
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.2, 0.4), side: THREE.DoubleSide, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.125;
      const gun = Models.weapon(wid, 'base', []); gun.scale.setScalar(2.2); gun.position.y = 1.2; gun.rotation.y = Math.PI / 2;
      const lab = Models.nameplate(D.weapons[wid].name + ' · ' + price, '#d9f74a', true); lab.position.y = 2.1; lab.scale.set(2.6, 0.65, 1);
      g.add(base, glow, gun, lab); this.extras.add(g); this.buys.push({ x: f[0], z: f[1], wid, price, gun });
    });
  },
  nearBuy() { if (this.mode.id !== 'zom' || !Pl.alive) return null; for (const b of this.buys) if (Math.hypot(b.x - Pl.pos.x, b.z - Pl.pos.z) < 1.8) return b; return null; },
  buyCost(b) { return Pl.slots.some(s => s.wid === b.wid) ? Math.round(b.price / 2) : b.price; },
  buy() {
    const b = this.nearBuy(); if (!b) return; const c = this.buyCost(b);
    if (this.pts < c) { Snd.deny(); HUD.toast('Te faltan ' + (c - this.pts) + ' puntos'); return; }
    this.pts -= c; Pl.giveWeapon(b.wid); Snd.buy(); HUD.pop(c === b.price ? D.weapons[b.wid].name : 'Munición', -c);
  },
  zPoints(n) { if (n) { this.pts += n; } },
  nextWave() {
    this.wave++; const n = this.wave; this.zToSpawn = 5 + n * 3; this.zLeft = this.zToSpawn; this.zSpawnT = 0.5;
    HUD.banner('OLEADA ' + n, n === 1 ? 'Compra armas en los puntos verdes (E)' : 'Vienen más'); Snd.wave();
    if (n > 1) { this.award(100 + n * 20, 'Oleada superada'); this.chal('wave'); }
    if (n > P.best.wave) P.best.wave = n;
    if (n % 5 === 0) { for (const s of Pl.slots) s.reserve = s.st.mag * 5; Pl.nades = Math.max(Pl.nades, 2); HUD.toast('Munición y granadas recargadas'); }
  },
  zSpawn() {
    const z = G.soldiers.find(s => s.zombie && !s.alive && (s.deadT > 2.5 || !s.mesh.visible)); if (!z) return false;
    const n = this.wave, pts = this.map.ffa.concat(this.map.spawns[0], this.map.spawns[1]).filter(p => Math.hypot(p[0] - Pl.pos.x, p[1] - Pl.pos.z) > 14);
    const p = pts.length ? pts[(Math.random() * pts.length) | 0] : this.map.ffa[0], f = World.freeNear(p[0] + rnd(-1, 1), p[1] + rnd(-1, 1));
    z.maxHp = Math.min(650, 55 + n * 28); z.zspd = Math.min(5.6, 2.2 + n * 0.28) * rnd(0.85, 1.15); z.dmg = Math.min(55, 28 + n * 2.5);
    if (z.mesh.userData.up) z.mesh.userData.up.rotation.x = 0.22; Bots.spawn(z, f[0], f[1]); z.deadT = 0; return true;
  },
  zUpdate(dt) {
    if (this.zBreak > 0) { if ((this.zBreak -= dt) <= 0) this.nextWave(); return; }
    const alive = G.soldiers.reduce((a, s) => a + (s.zombie && s.alive ? 1 : 0), 0), cap = Math.min(8 + this.wave, 22);
    if (this.zToSpawn > 0 && alive < cap && (this.zSpawnT -= dt) <= 0) { if (this.zSpawn()) this.zToSpawn--; this.zSpawnT = Math.max(0.35, 1.6 - this.wave * 0.1); }
    if (this.zLeft <= 0) this.zBreak = 8;
  },
  // ---------- Baja confirmada ----------
  dropTag(v) {
    const m = Models.tag(v.team); m.position.set(v.pos.x, 0.9, v.pos.z); this.extras.add(m);
    this.tags.push({ x: v.pos.x, z: v.pos.z, team: v.team, mesh: m, t: G.now });
  },
  tagUpdate() {
    for (let i = this.tags.length - 1; i >= 0; i--) {
      const t = this.tags[i]; t.mesh.rotation.y += 0.05; t.mesh.position.y = 0.9 + Math.sin(G.now * 3 + i) * 0.12;
      let taker = null; for (const s of G.soldiers) if (s.alive && Math.hypot(s.pos.x - t.x, s.pos.z - t.z) < 1.3) { taker = s; break; }
      if (!taker && G.now - t.t < 40) continue;
      this.extras.remove(t.mesh); this.tags.splice(i, 1); if (!taker) continue;
      if (taker.team !== t.team) { this.scores[taker.team]++; taker.score += 50; taker.tags++; if (taker.isPlayer) { this.award(100, 'Baja confirmada'); this.chal('tag'); Snd.pickup(); } }
      else { taker.score += 50; if (taker.isPlayer) { this.award(50, 'Baja denegada'); Snd.pickup(); } }
      this.checkEnd();
    }
  },
  // ---------- Comunes ----------
  spawnPoint(s) {
    const score = p => { let m = 99; for (const e of G.soldiers) { if (!e.alive || e.team === s.team) continue; const d = Math.hypot(e.pos.x - p[0], e.pos.z - p[1]); if (d < m) m = d; } return m + Math.random() * 5; };
    const rank = pts => pts.map(p => [score(p), p]).sort((a, b) => b[0] - a[0]);
    let r = rank(this.mode.teams ? this.map.spawns[s.team] : this.map.ffa);
    if (this.mode.teams && r[0][0] < 13) { const r2 = rank(this.map.ffa); if (r2[0][0] > r[0][0]) r = r2; }
    return r[0][1];
  },
  respawn(s) {
    const p = this.spawnPoint(s), f = World.freeNear(p[0] + rnd(-0.6, 0.6), p[1] + rnd(-0.6, 0.6));
    if (s.dummy) { Bots.spawn(s, s.dummyX, s.dummyZ); s.yaw = Math.PI; return; }
    if (s.isPlayer) { Pl.spawn(f[0], f[1]); if (Tac.on) Tac.equipPlayer(); }
    else {
      if (this.mode.dm) Bots.setWeapon(s, D.botGuns.filter(g => D.weapons[g].cls !== 'pi')[(Math.random() * 8) | 0] || 'kestrel'); if (this.mode.id === 'gun') Bots.setWeapon(s, D.gunOrder[Math.min(s.tier, D.gunOrder.length - 1)]); Bots.spawn(s, f[0], f[1]); }
  },
  award(pts, label) { this.xp += pts; HUD.pop(label, pts); },
  chal(ev, n) { for (const c of Prog.event(ev, n)) { this.bonus.push(['Desafío: ' + c.text, c.xp]); HUD.toast('Desafío completado: ' + c.text); Snd.ok(); } },
  kill(v, killer, info) {
    if (!v.alive) return; v.alive = false; v.deaths++; const vStreak = v.streak; v.streak = 0;
    const self = !killer || killer === v, m = this.mode.id, GN = D.gunOrder.length;
    if (!self) { killer.kills++; killer.streak++; killer.score += 100; }
    if (m === 'tdm' && !self) this.scores[killer.team]++;
    if (m === 'kc' && !v.zombie) this.dropTag(v);
    if (m === 'gun' && !self) { killer.tier++; if (killer.tier < GN) { if (killer.isPlayer) { Pl.setGunTier(); HUD.banner('ARMA ' + (Pl.tier + 1) + ' / ' + GN, Pl.slot().st.name); } else Bots.setWeapon(killer, D.gunOrder[killer.tier]); } }
    const wname = D.weapons[info.wid] ? D.weapons[info.wid].name : info.wid;
    if (!v.zombie) HUD.feed(self ? null : killer, v, wname, info.head, info.wid);
    if (!v.isPlayer && !v.zombie && killer !== Pl && (v.dmgBy[0] || 0) >= 30) { this.award(40, 'Asistencia'); Pl.score += 40; }
    if (Tac.on) Tac.onKill(v, killer, info);
    v.dmgBy = {};
    if (v.isPlayer) {
      Pl.respawnT = 3.5; Pl.killer = self ? null : killer; this.nemesis = self || v.zombie ? null : killer; P.stats.deaths++;
      if (m === 'zom') { HUD.dead(true, null, 'Has caído en la oleada ' + this.wave); this.endT = G.now + 2.4; }
      else HUD.dead(true, self ? null : killer, wname);
    } else { v.respawnT = 3 + Math.random() * 1.5; Bots.onDeath(v); }
    if (v.isPlayer) Pl.deadAt = G.now;
    if (this.mode.dm) { v.respawnT = 1.6; if (v.isPlayer) Pl.respawnT = 1.6; if (!self && killer.alive) killer.hp = killer.maxHp; }
    if (Tac.on) { v.respawnT = Tac.mode.range ? 2 : 1e9; if (v.isPlayer) { Pl.respawnT = v.respawnT; HUD.dead(false); } }
    if (v.zombie) { this.zLeft--; this.zKills++; if (killer && killer.isPlayer) this.zPoints(60 + (info.head ? 40 : 0) + (info.melee ? 70 : 0)); this.chal('zkill'); }
    if (!self && killer.isPlayer) this.playerKill(v, info, vStreak);
    if (Tac.on) Tac.afterKill(v); else this.checkEnd();
  },
  playerKill(v, info, vStreak) {
    const now = G.now, st = P.stats, z = v.zombie; st.kills++;
    this.award(z ? 50 : 100, info.melee ? 'Baja cuerpo a cuerpo' : info.expl ? 'Baja explosiva' : z ? 'Zombi abatido' : 'Baja');
    if (info.head) { this.award(z ? 25 : 50, 'Tiro en la cabeza'); st.hs++; this.chal('hs'); }
    Snd.kill();
    if (!this.firstBlood && !z) { this.firstBlood = true; this.award(100, 'Primera sangre'); HUD.medal('PRIMERA SANGRE'); }
    if (now - this.lastKillT < 3.5) {
      this.multi++;
      if (this.multi === 1) { this.award(50, 'Doble baja'); HUD.medal('DOBLE BAJA'); this.chal('double'); }
      else if (this.multi === 2) { this.award(100, 'Triple baja'); HUD.medal('TRIPLE BAJA'); }
      else { this.award(150, 'Multibaja'); HUD.medal('MULTIBAJA'); }
    } else this.multi = 0;
    this.lastKillT = now;
    if (this.nemesis === v) { this.award(25, 'Venganza'); this.nemesis = null; }
    if (vStreak >= 3) this.award(50, 'Racha cortada');
    if (info.dist > 35 && !info.expl) this.award(25, 'Tiro lejano');
    if (Pl.alive && Pl.hp < 25) this.award(25, 'Por los pelos');
    const wd = D.weapons[info.wid];
    if (wd) {
      const pw = P.weapons[info.wid], a = Prog.wLevel(info.wid); pw.kills++; if (info.head) pw.hs++;
      const b = Prog.wLevel(info.wid); if (b > a) HUD.toast(wd.name + ': nivel de arma ' + b);
      for (const id in D.camos) if (D.camos[id].need && D.camos[id].need === pw.kills) HUD.toast('Camuflaje desbloqueado: ' + D.camos[id].name);
      this.chal('kill_' + wd.cls);
    }
    if (info.melee) this.chal('kill_melee');
    this.chal('kill'); P.credits += z ? 4 : 10; this.credits += z ? 4 : 10;
    if (G.tacish) return;
    const s = Pl.streak, off = Pl.hasPerk('racha') ? 1 : 0, zm = z ? 3 : 1; if (s > st.bestStreak) st.bestStreak = s;
    const give = (k, t) => { if (!Pl.ready[k]) { Pl.ready[k] = true; HUD.banner(t + ' LISTO', 'Pulsa ' + { radar: 3, air: 4, swarm: 5 }[k] + ' para usarlo'); Snd.streak(); } };
    if (s === (3 - off) * zm) give('radar', 'RADAR'); if (s === (5 - off) * zm) give('air', 'ATAQUE AÉREO'); if (s === (8 - off) * zm) give('swarm', 'ENJAMBRE');
    if (s === 5 && !z) { this.chal('streak5'); HUD.medal('RACHA DE 5'); this.award(50, 'Racha de 5'); }
    if (s === 10 && !z) { HUD.medal('IMPARABLE'); this.award(100, 'Racha de 10'); }
    if (Pl.hasPerk('carronero') && Pl.alive) { const sl = Pl.slot(); sl.reserve += Math.ceil(sl.st.mag * 0.5); }
  },
  update(dt) {
    this.t += dt; if (this.radarT > 0) this.radarT -= dt;
    if (Tac.on) return Tac.update(dt);
    const m = this.mode.id;
    if (m === 'zom') { if (this.endT && G.now >= this.endT) { this.endT = 0; return this.end(); } this.zUpdate(dt); }
    if (m === 'kc') this.tagUpdate();
    if (m === 'dom') {
      const COL = [new THREE.Color(0.35, 1.1, 2), new THREE.Color(2, 0.3, 0.22)];
      for (const z of this.zones) {
        const c = [0, 0]; z.plIn = false;
        for (const s of G.soldiers) if (s.alive && s.pos.y < 2.5 && Math.hypot(s.pos.x - z.x, s.pos.z - z.z) < 4.6) { c[s.team]++; if (s.isPlayer) z.plIn = true; }
        const cap = c[0] && !c[1] ? 0 : c[1] && !c[0] ? 1 : -1;
        if (cap >= 0 && cap !== z.owner) {
          if (z.capBy !== cap) { z.capBy = cap; z.prog = 0; }
          z.prog += dt * (0.75 + 0.25 * Math.min(c[cap], 3)) / 6;
          if (z.prog >= 1) {
            z.owner = cap; z.prog = 0; z.capBy = -1; for (const mt of z.mats) mt.color.copy(COL[cap]);
            for (const s of G.soldiers) if (s.alive && s.team === cap && Math.hypot(s.pos.x - z.x, s.pos.z - z.z) < 4.6) { s.score += 150; s.caps++; }
            if (z.plIn && cap === 0) { this.award(150, 'Zona ' + z.n + ' capturada'); this.chal('cap'); }
            Snd.cap(); HUD.banner(cap === 0 ? 'ZONA ' + z.n + ' CAPTURADA' : 'HEMOS PERDIDO LA ZONA ' + z.n, cap === 0 ? 'Defiéndela' : 'Recupérala');
          }
        } else if (z.prog > 0) { z.prog = Math.max(0, z.prog - dt / 3); if (z.prog === 0) z.capBy = -1; }
      }
      if ((this.domT += dt) >= 3) { this.domT -= 3; for (const z of this.zones) if (z.owner >= 0) this.scores[z.owner]++; this.checkEnd(); }
    }
    if (m !== 'zom' && this.t >= (this.mode.time || D.MATCH_TIME)) this.end();
  },
  checkEnd() {
    if (this.over) return; const m = this.mode, L = m.limit; if (m.id === 'zom') return;
    if (m.teams ? (this.scores[0] >= L || this.scores[1] >= L) : G.soldiers.some(s => (m.id === 'gun' ? s.tier : s.kills) >= L)) this.end();
  },
  ranking() { const g = this.mode.id === 'gun'; return G.soldiers.filter(s => !s.zombie).sort((a, b) => g ? (b.tier - a.tier || b.kills - a.kills) : (b.score - a.score || b.kills - a.kills)); },
  end() {
    if (this.over) return; this.over = true;
    const m = this.mode; let res;
    if (m.id === 'zom') res = 'zom';
    else if (m.teams) res = this.scores[0] > this.scores[1] ? 'win' : this.scores[0] < this.scores[1] ? 'loss' : 'tie';
    else { const r = G.soldiers.slice().sort((a, b) => m.id === 'gun' ? (b.tier - a.tier || b.kills - a.kills) : (b.kills - a.kills || a.deaths - b.deaths)); res = r[0] === Pl ? 'win' : 'loss'; }
    this.chal('match'); if (res === 'win') this.chal('win');
    const rows = [['Puntuación de combate', this.xp], ['Partida completada', 200]];
    if (res === 'zom') rows.push(['Oleadas superadas (' + Math.max(0, this.wave - 1) + ')', Math.max(0, this.wave - 1) * 150]);
    if (res === 'win') { rows.push(['Victoria', 500]); if (P.firstWin !== today()) { P.firstWin = today(); rows.push(['Primera victoria del día', 500]); } }
    for (const b of this.bonus) rows.push(b);
    const total = rows.reduce((a, r) => a + r[1], 0), cr = 100 + (res === 'win' ? 100 : 0) + (res === 'zom' ? this.wave * 15 : 0);
    const st = P.stats; st.matches++; if (res === 'win') st.wins++; else if (res === 'loss') st.losses++; st.time += this.t;
    const lvB = Prog.level(); P.credits += cr; const up = Prog.addXp(total); const passB = P.pass.tier, passGot = Prog.passAdd(total); Save.save();
    Game.onMatchEnd({ res, rows, total, credits: cr + this.credits, lvB, up, passB, passGot });
  },
  abandon() {
    if (Tac.on) { const r = Tac.abandon(); Tac.on = false; this.over = true; return r; }
    if (this.over) return; this.over = true;
    const x = this.xp + this.bonus.reduce((a, r) => a + r[1], 0); Prog.addXp(x); Prog.passAdd(x); P.stats.time += this.t; Save.save();
  },
};
