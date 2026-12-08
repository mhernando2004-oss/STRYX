/* ===== Partida táctica: rondas, economía, núcleo (plantar/desactivar), cambio de bando, prórroga y campo de tiro ===== */
const Tac = {
  on: false, mode: {}, phase: 'buy', t: 0, round: 0, atk: 0, ot: false, loss: [0, 0], hist: [], core: null, orbs: [], drops: [], spec: null, roster: null,
  bar: null, barRect: null, half: 12, toWin: 13, act: null, endInfo: null, beepT: 0, sumT: 0, firstKill: false, plantN: 0,
  side(team) { return team === this.atk ? 'atk' : 'def'; },
  palette(aid, team) {
    const a = D.agentById[aid] || D.agents[(Math.random() * D.agents.length) | 0]; this._lastPick = a.id;
    const mix = (c1, c2, k) => { const A = new THREE.Color(c1), B = new THREE.Color(c2); return A.lerp(B, k).getHex(); };
    return { uni: mix(a.col2, 0x262a30, 0.35), vest: mix(a.col, 0x23272d, 0.6), helm: mix(a.col2, 0x15181c, 0.4), pants: 0x24272c, acc: a.col, rim: team !== 0 ? D.outlines[P.tac.outline] || '#ff3b3b' : null };
  },
  isAtk(s) { return s.team === this.atk; },
  start() {
    const m = this.mode = Match.mode, map = Match.map; this.on = true; this.hist = []; this.round = 0; this.loss = [0, 0]; this.ot = false; this.drops = []; this.spec = null;
    this.toWin = m.toWin || 13; this.half = this.toWin - 1; this.atk = m.range ? 0 : Math.random() < 0.5 ? 0 : 1; Match.scores = [0, 0];
    const ro = this.roster; const used = [new Set(), new Set()];
    for (const s of G.soldiers) {
      let a = (ro && ro.agents[s.id]) || s.palAgent; if (!a || used[s.team].has(a)) { const free = D.agents.filter(x => !used[s.team].has(x.id)); a = free[(Math.random() * free.length) | 0].id; }
      used[s.team].add(a); s.agent = a; s.cr = D.TAC.start; s.armor = 0; s.ult = 0; s.ch = { C: 0, Q: 0, E: 0 }; s.as = 0; s.cs = 0; s.fk = 0; s.plants = 0; s.defs = 0; s.dmgT = 0; s.hs = 0; s.bodyH = 0; s.legH = 0; s.loadout = null;
    }
    Pl.agent = ro && ro.agents[0] || Pl.agent;
    const g = Match.extras;
    // núcleo (el dispositivo que plantan los atacantes)
    const cm = CoreModel.make(), glow = cm.userData.glow; cm.scale.setScalar(1.7); cm.visible = false; g.add(cm);
    // haz de luz vertical para ver el núcleo en el suelo desde lejos
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 6, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.3, 1.4), transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); beam.position.y = 3 / 1.7; beam.scale.y = 1 / 1.7; cm.add(beam); cm.userData.beam = beam;
    this.core = { state: 'none', holder: null, x: 0, z: 0, site: null, mesh: cm, glow, prog: 0, def: 0, ck: false };
    // orbes de definitiva
    this.orbs = map.orbs.map(p => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.8, 2.4), toneMapped: false })); const oy = World.hAt(p[0], p[1]); o.position.set(p[0], oy + 1, p[1]); g.add(o); return { x: p[0], z: p[1], y: oy, mesh: o, on: true }; });
    // barreras de la fase de compra alrededor de las dos bases
    this.bar = new THREE.Group(); g.add(this.bar); this.barRect = [this.pad(map.atkRect), this.pad(map.defRect)];
    const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.9, 1.6), transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    for (const r of this.barRect) { const w = r[2] - r[0], d = r[3] - r[1], cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2; for (const [x, z, ww, ry] of [[cx, r[1], w, 0], [cx, r[3], w, 0], [r[0], cz, d, Math.PI / 2], [r[2], cz, d, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(ww, 3), bm); p.position.set(x, 1.5, z); p.rotation.y = ry; this.bar.add(p); } }
    // suelo de los sitios
    for (const k of ['A', 'B']) { const s = map.sites[k], r = s.rect; const lab = Models.nameplate(k, '#ffffff', true); lab.position.set(s.center[0], 4.2, s.center[1]); lab.scale.set(3, 0.75, 1); lab.material.opacity = 0.5; g.add(lab); }
    this.sDecal = [];
    Abil.reset(); this.stats = {}; this.firstKill = false;
    if (m.range) return this.rangeStart();
    this.startRound();
  },
  pad(r) { return [r[0] - 0.9, r[1] - 0.9, r[2] + 0.9, r[3] + 0.9]; },
  inRect(r, x, z) { return x > r[0] && x < r[2] && z > r[1] && z < r[3]; },
  // fase de compra: ¿puede estar aquí? (73_preparacion.js da a los defensores toda su mitad del mapa)
  zonaOk(s, x, z) { return this.inRect(this.barRect[this.side(s.team) === 'atk' ? 0 : 1], x, z); },
  // si se sale de su zona, vuelve a la última posición buena (deslizando por el eje que sí vale)
  limitar(s) {
    const x = s.pos.x, z = s.pos.z; if (this.zonaOk(s, x, z)) { s._zx = x; s._zz = z; return; }
    const px = s._zx === undefined ? x : s._zx, pz = s._zz === undefined ? z : s._zz;
    if (this.zonaOk(s, x, pz)) s.pos.z = pz; else if (this.zonaOk(s, px, z)) s.pos.x = px; else { s.pos.x = px; s.pos.z = pz; }
    if (!this.zonaOk(s, s.pos.x, s.pos.z)) { const r = this.barRect[this.side(s.team) === 'atk' ? 0 : 1]; s.pos.x = clamp(s.pos.x, r[0] + 0.05, r[2] - 0.05); s.pos.z = clamp(s.pos.z, r[1] + 0.05, r[3] - 0.05); }
    s._zx = s.pos.x; s._zz = s.pos.z; if (s.isPlayer) { Pl.vel.x *= 0.2; Pl.vel.z *= 0.2; }
  },
  spawnPts(team) { return Match.map.spawns[this.side(team) === 'atk' ? 0 : 1]; },
  startRound() {
    const m = this.mode, map = Match.map; this.round++; this.phase = 'buy'; this.t = m.rush ? 15 : D.TAC.buy; this.firstKill = false; this.plantN = 0;
    const pistol = this.round === 1 || this.round === this.half + 1, otR = this.round > this.half * 2;
    if (m.rush && this.round === this.toWin) this.ot = true;
    Abil.reset(); for (const d of this.drops) Match.extras.remove(d.mesh); this.drops = [];
    const rushGun = m.rush ? D.rushGuns[(this.round - 1) % D.rushGuns.length] : null;
    const cnt = [0, 0];
    for (const s of G.soldiers) {
      const reset = !s.alive || pistol || otR || s.resetGear;
      if (pistol && !m.rush) s.cr = D.TAC.start; if (otR) s.cr = D.TAC.otCredits; s.resetGear = false;
      if (reset) { s.armor = 0; s.prim = null; s.sec = 'pnueve'; }
      if (pistol) { s.ch.C = 0; s.ch.Q = 0; }
      const ag = D.agentById[s.agent]; for (const ab of ag.ab) if (ab.key === 'E') s.ch.E = ab.max;
      if (m.rush) { s.prim = rushGun; s.armor = 50; for (const ab of ag.ab) if (ab.key !== 'X') s.ch[ab.key] = ab.max; s.ult = Math.max(s.ult, this.round === 3 ? 99 : s.ult); }
      s.cdUntil = {}; s.eRegenAt = 0; s.rk = 0; s.rdmg = 0; s.rtaken = 0; s.rdmgTo = {}; s.blindT = s.slowT = s.revealT = s.buffT = s.rampT = s.healT = s.dashT = 0; s.deadPos = null; s.planting = s.defusing = false;
      const pts = this.spawnPts(s.team), p = pts[cnt[s.team]++ % pts.length], f = World.freeNear(p[0] + rnd(-0.5, 0.5), p[1] + rnd(-0.5, 0.5));
      if (s.isPlayer) { Pl.tacSlots = null; Pl.spawn(f[0], f[1]); this.equipPlayer(); }
      else { Bots.setWeapon(s, s.prim || s.sec); Bots.spawn(s, f[0], f[1]); s.respawnT = 1e9; }
      s.yaw = this.side(s.team) === 'atk' ? 0 : Math.PI; if (s.isPlayer) { Pl.yaw = s.yaw; Pl.pitch = 0; } else s.mesh.rotation.y = s.yaw;
    }
    const c = this.core; c.state = 'none'; c.holder = null; c.prog = 0; c.def = 0; c.ck = false; c.mesh.visible = false; c.site = null;
    // el núcleo aparece en el suelo, en la base atacante; cualquiera del equipo lo recoge al pasar por encima
    { const r = map.atkRect, cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2, f = World.freeNear(cx, cz); this.placeCore(f[0], f[1]);
      if (this.side(Pl.team) === 'atk') HUD.toast('El ' + D.CORE.toLowerCase() + ' está en el suelo de vuestra base · pasa por encima para cogerlo'); }
    for (const o of this.orbs) { o.on = false; o.mesh.visible = false; }
    this.bar.visible = true; this.spec = null; TacAI.roundStart();
    const half = this.round === this.half + 1 && !m.rush;
    HUD.tacRound(this.round, this.side(Pl.team), half ? 'CAMBIO DE BANDO' : otR ? 'PRÓRROGA' : pistol ? 'RONDA DE PISTOLAS' : '');
    if (half) Snd.wave(); else Snd.go();
  },
  // reconstruye las armas del jugador según su equipo de la ronda
  equipPlayer() {
    const s = Pl, slots = [];
    if (s.prim) { const k = s.mkSlot(s.prim); if (s.primAmmo) { k.ammo = s.primAmmo[0]; k.reserve = s.primAmmo[1]; } slots.push(k); }
    if (s.sec) { const k = s.mkSlot(s.sec); if (s.secAmmo) { k.ammo = s.secAmmo[0]; k.reserve = s.secAmmo[1]; } slots.push(k); }
    s.primAmmo = s.secAmmo = null; s.slots = slots; s.cur = 0; s.swapT = 0.3; s.reloadT = 0; s.ads = 0; VM.set(s.slot());
  },
  savePlayerAmmo() { const s = Pl; s.primAmmo = s.secAmmo = null; for (const k of s.slots) { if (k.wid === s.prim) s.primAmmo = [k.ammo, k.reserve]; else if (k.wid === s.sec) s.secAmmo = [k.ammo, k.reserve]; } },
  // --- compras ---
  price(id) { return this.mode.range || this.mode.dm ? 0 : D.tacPrice[id] || 0; },
  canBuy() { return this.on && (this.phase === 'buy' || this.mode.range) && Pl.alive && !this.mode.rush; },
  buyWeapon(s, id) {
    const pr = this.price(id), w = D.weapons[id], side = w.cls === 'pi';
    const have = side ? s.sec === id : s.prim === id; if (have) return false;
    if (s.cr < pr) return false; s.cr -= pr;
    if (side) s.sec = id; else s.prim = id;
    if (s.isPlayer) { this.savePlayerAmmo(); if (side) s.secAmmo = null; else s.primAmmo = null; this.equipPlayer(); if (!side) s.cur = 0; else s.cur = s.slots.length - 1; VM.set(s.slot()); Snd.buy(); }
    else Bots.setWeapon(s, s.prim || s.sec);
    return true;
  },
  sellWeapon(s, id) { const w = D.weapons[id]; if (!w) return; if (w.cls === 'pi' ? s.sec === id : s.prim === id) { s.cr += this.price(id); if (w.cls === 'pi') s.sec = 'pnueve'; else s.prim = null; if (s.isPlayer) { this.equipPlayer(); Snd.ui(); } else Bots.setWeapon(s, s.prim || s.sec); } },
  buyArmor(s, k) { const a = D.armor[k], pr = this.mode.range ? 0 : a.price; if ((s.armor || 0) >= a.v || s.cr < pr) return false; s.cr -= pr - (s.armorBought === 'light' && k === 'heavy' && this.phase === 'buy' ? D.armor.light.price : 0); s.armor = a.v; s.armorBought = k; if (s.isPlayer) Snd.buy(); return true; },
  buyAbility(s, key) { const ab = Abil.def(s, key); if (!ab || !ab.cost || s.ch[key] >= ab.max || s.cr < ab.cost) return false; s.cr -= ab.cost; s.ch[key]++; if (s.isPlayer) Snd.buy(); return true; },
  // pedir un arma: el compañero con más créditos te la compra y te la deja a los pies
  request(id) {
    const pr = this.price(id); const mate = G.soldiers.filter(s => !s.isPlayer && s.team === Pl.team && s.alive && s.cr >= pr + (s.prim ? 0 : 2900)).sort((a, b) => b.cr - a.cr)[0];
    if (!mate) { HUD.toast('Ningún compañero puede comprártela ahora'); Snd.deny(); return; }
    mate.cr -= pr; this.dropAt(id, Pl.pos.x - Math.sin(Pl.yaw) * 0.8, Pl.pos.z - Math.cos(Pl.yaw) * 0.8); HUD.toast(mate.name + ' te ha comprado ' + D.weapons[id].name); Snd.buy();
  },
  dropAt(wid, x, z, ammo) {
    const mesh = Models.weapon(wid, 'base', []); mesh.traverse(o => { o.userData.shared = true; }); mesh.rotation.set(0, Math.random() * 6.28, Math.PI / 2); mesh.position.set(x, World.hAt(x, z) + 0.06, z); mesh.scale.setScalar(1.25); Match.extras.add(mesh);
    const d = { wid, x, z, mesh, ammo }; this.drops.push(d); return d;
  },
  dropWeapon(s) {
    if (!s.prim) return; const wid = s.prim, x = s.pos.x - Math.sin(s.yaw) * (s.alive ? 1 : 0.2), z = s.pos.z - Math.cos(s.yaw) * (s.alive ? 1 : 0.2);
    let ammo = null; if (s.isPlayer) { const k = s.slots.find(q => q.wid === wid); if (k) ammo = [k.ammo, k.reserve]; }
    s.prim = null; const f = World.freeNear(x, z); this.dropAt(wid, f[0], f[1], ammo); s.pickCd = G.now + 1;
    if (s.isPlayer && s.alive) { this.savePlayerAmmo(); this.equipPlayer(); } else if (s.alive) Bots.setWeapon(s, s.sec);
  },
  pickup(s, d) {
    if (s.prim) this.dropWeapon(s); s.prim = d.wid; Match.extras.remove(d.mesh); this.drops.splice(this.drops.indexOf(d), 1);
    if (s.isPlayer) { this.savePlayerAmmo(); s.primAmmo = d.ammo; this.equipPlayer(); s.cur = 0; VM.set(s.slot()); Snd.pickup(); } else Bots.setWeapon(s, s.prim);
  },
  nearDrop(s, r) { let best = null, bd = r || 1.6; for (const d of this.drops) { const k = Math.hypot(d.x - s.pos.x, d.z - s.pos.z); if (k < bd) { bd = k; best = d; } } return best; },
  // --- bucle de la ronda ---
  update(dt) {
    const m = this.mode, c = this.core;
    this.t -= dt;
    if (this.phase === 'buy') {
      for (const s of G.soldiers) if (s.alive) this.limitar(s);
      if (this.t <= 0) { this.phase = 'live'; this.t = m.rush ? 80 : D.TAC.live; this.bar.visible = false; HUD.buyMenu(false); HUD.banner('¡ADELANTE!', this.side(Pl.team) === 'atk' ? 'Planta el ' + D.CORE.toLowerCase() + ' en A o B' : 'Defiende los sitios A y B'); Snd.go(); }
    } else if (this.phase === 'live') {
      if (this.t <= 0) return this.endRound(1 - this.atk, 'time');
    } else if (this.phase === 'planted') {
      c.glow.material.color.setRGB(1.6 + Math.sin(G.now * 10) * 0.8, 0.4, 2.2);
      const left = this.t, iv = left > 20 ? 1 : left > 10 ? 0.5 : left > 5 ? 0.25 : 0.12;
      if ((this.beepT -= dt) <= 0) { this.beepT = iv; const d = Math.hypot(Pl.pos.x - c.x, Pl.pos.z - c.z); Snd.tone(1500, 1500, 0.06, 0.18 / (1 + d * d / 300), 'square'); }
      if (this.t <= 0) return this.explode();
    } else if (this.phase === 'end') {
      if (this.t <= 0) return this.next();
      return;
    }
    // el núcleo cae si muere quien lo lleva y lo recoge el atacante que pase por encima
    if (c.state === 'carried' && (!c.holder || !c.holder.alive)) { const h = c.holder; this.placeCore(h ? h.pos.x : 0, h ? h.pos.z : 0); if (h && h.team === Pl.team) HUD.toast('¡El ' + D.CORE.toLowerCase() + ' ha caído!'); }
    if (c.state === 'dropped') for (const s of G.soldiers) if (s.alive && s.team === this.atk && (s.coreCd || 0) < G.now && Math.hypot(s.pos.x - c.x, s.pos.z - c.z) < 1.1 && Math.abs(s.pos.y - c.mesh.position.y) < 1.2) { c.state = 'carried'; c.holder = s; c.mesh.visible = false; if (s.isPlayer) { HUD.toast('Tienes el ' + D.CORE.toLowerCase() + ' · 4: sacarlo · G: soltarlo · F en A/B: plantar'); Snd.pickup(); } else if (s.team === Pl.team) HUD.toast(s.name + ' ha cogido el ' + D.CORE.toLowerCase()); break; }
    if (c.state === 'dropped' || c.state === 'planted') c.mesh.rotation.y += dt;
    // orbes de definitiva
    for (const o of this.orbs) { if (!o.on) continue; o.mesh.rotation.y += dt * 2; o.mesh.position.y = o.y + 1 + Math.sin(G.now * 3) * 0.12; for (const s of G.soldiers) if (s.alive && Math.hypot(s.pos.x - o.x, s.pos.z - o.z) < 1) { o.on = false; o.mesh.visible = false; this.ultPt(s, 1); if (s.isPlayer) { HUD.toast('Orbe recogido: +1 punto de definitiva'); Snd.pickup(); } break; } }
    // armas en el suelo: los bots sin arma principal recogen la más cercana al pasar
    for (const s of G.soldiers) if (!s.isPlayer && s.alive && !s.prim && (s.pickCd || 0) < G.now) { const d = this.nearDrop(s, 1.2); if (d) this.pickup(s, d); }
    this.interact(dt);
    if (!Pl.alive) this.specUpdate();
    if (m.range) this.rangeUpdate(dt);
  },
  // plantar y desactivar (jugador con F mantenida; los bots lo piden con s.planting/s.defusing)
  interact(dt) {
    const c = this.core, K = Input.keys;
    for (const s of G.soldiers) {
      if (!s.alive) { s.planting = s.defusing = false; continue; }
      let want = false, kind = '';
      if (c.state === 'carried' && c.holder === s && this.phase === 'live') { const site = Match.map.siteAt(s.pos.x, s.pos.z); if (site && (s.isPlayer ? K.KeyF || (Pl.hand === 'core' && Input.lmb) : s.planting) && (s.isPlayer ? Pl.ground && Math.hypot(Pl.vel.x, Pl.vel.z) < 0.6 : true)) { want = true; kind = 'plant'; s.site = site; } }
      if (c.state === 'planted' && this.phase === 'planted' && (s.team !== this.atk || this.mode.range) && Math.hypot(s.pos.x - c.x, s.pos.z - c.z) < 1.8 && (s.isPlayer ? K.KeyF && Pl.ground : s.defusing)) { want = true; kind = 'def'; }
      if (s.isPlayer) Pl.busy = want ? kind : '';
      if (!want) { if (s === c.holder) c.prog = 0; if (s === c.defuser) { c.defuser = null; if (!c.ck) c.def = 0; else c.def = Math.max(c.def, D.TAC.defuse / 2); } continue; }
      if (kind === 'plant') { c.prog += dt; if (s.isPlayer) HUD.prog('PLANTANDO ' + D.CORE.toUpperCase(), c.prog / D.TAC.plant); if (c.prog >= D.TAC.plant) this.plant(s); }
      else { if (c.defuser && c.defuser !== s && c.defuser.alive) continue; c.defuser = s; c.def += dt; if (c.def >= D.TAC.defuse / 2) c.ck = true; if (s.isPlayer) HUD.prog('DESACTIVANDO', c.def / D.TAC.defuse, c.ck ? 0.5 : 0); if (c.def >= D.TAC.defuse) this.defuse(s); }
    }
    if (!Pl.busy) HUD.prog(null);
  },
  placeCore(x, z) { const c = this.core; c.state = 'dropped'; c.holder = null; c.x = x; c.z = z; c.mesh.position.set(x, World.hAt(x, z), z); c.mesh.visible = true; c.mesh.userData.beam.visible = true; },
  // soltar el núcleo (G con el núcleo en la mano): cae delante
  dropCore(s) {
    const c = this.core; if (c.holder !== s || this.phase === 'end') return; const yaw = s.isPlayer ? Pl.yaw : s.yaw, dx = -Math.sin(yaw) * 1.2, dz = -Math.cos(yaw) * 1.2;
    const f = World.walkLine && World.walkLine(s.pos.x, s.pos.z, s.pos.x + dx, s.pos.z + dz) ? [s.pos.x + dx, s.pos.z + dz] : [s.pos.x, s.pos.z];
    this.placeCore(f[0], f[1]); s.coreCd = G.now + 1.5; if (s.isPlayer) { Pl.setHand('gun'); HUD.toast('Has soltado el ' + D.CORE.toLowerCase()); Snd.noise(0.1, 900, 400, 0.15); }
  },
  plant(s) {
    const c = this.core; c.state = 'planted'; c.holder = null; c.x = s.pos.x; c.z = s.pos.z; c.site = s.site; c.mesh.position.set(c.x, World.hAt(c.x, c.z), c.z); c.mesh.visible = true; c.mesh.userData.beam.visible = false; c.def = 0; if (s.isPlayer && Pl.hand === 'core') Pl.setHand('gun'); c.ck = false; c.defuser = null;
    this.phase = 'planted'; this.t = D.TAC.fuse; this.beepT = 0; this.plantN++; s.plants++; this.ultPt(s, 1); if (s.isPlayer) { P.tac.st.plants++; Match.award(150, D.CORE + ' plantado'); }
    if (!this.mode.range) for (const o of G.soldiers) if (o.team === this.atk) o.cr = Math.min(D.TAC.max, o.cr + D.TAC.plantBonus);
    HUD.banner(D.CORE.toUpperCase() + ' PLANTADO', 'Sitio ' + c.site + ' · ' + (this.side(Pl.team) === 'atk' ? 'defiéndelo' : 'desactívalo antes de que explote')); Snd.tone(300, 900, 0.5, 0.22, 'sawtooth');
    TacAI.onPlant();
  },
  defuse(s) {
    const c = this.core; c.state = 'none'; c.mesh.visible = false; s.defs++; this.ultPt(s, 1); if (s.isPlayer) { P.tac.st.defuses++; Match.award(200, D.CORE + ' desactivado'); Match.chal('match', 0); }
    Snd.ok(); if (this.mode.range) { HUD.banner('DESACTIVADO', 'Muy bien. El ' + D.CORE.toLowerCase() + ' vuelve a ti en 2 s'); this.phase = 'live'; this.rangeReset = G.now + 2; return; }
    this.endRound(1 - this.atk, 'defuse');
  },
  explode() {
    const c = this.core; c.state = 'none'; c.mesh.visible = false; FX.explode(c.x, 0.5, c.z, 14); Snd.boom(Math.hypot(Pl.pos.x - c.x, Pl.pos.z - c.z) * 0.5); G.shake = 0.1;
    for (const s of G.soldiers) if (s.alive) { const d = Math.hypot(s.pos.x - c.x, s.pos.z - c.z); if (d < 16) Combat.damage(s, d < 9 ? 999 : 999 * (1 - (d - 9) / 7), null, { wid: D.CORE, expl: true, dist: d }); }
    if (this.mode.range) { this.phase = 'live'; this.rangeReset = G.now + 2.5; return; }
    if (this.phase !== 'end') this.endRound(this.atk, 'boom');
  },
  ultPt(s, n) { const x = Abil.def(s, 'X'); if (!x) return; const was = s.ult >= x.pts; s.ult = Math.min(x.pts, s.ult + n); if (!was && s.ult >= x.pts && s.isPlayer) { HUD.banner('DEFINITIVA LISTA', 'Pulsa X: ' + x.name); Snd.streak(); } },
  revive(s) {
    if (!s.deadPos) return; const f = World.freeNear(s.deadPos[0], s.deadPos[1]);
    if (s.isPlayer) { Pl.alive = true; Pl.hp = 100; Pl.armor = 0; Pl.pos.x = f[0]; Pl.pos.z = f[1]; Pl.pos.y = 0; Pl.eyeH = 1.62; Pl.roll = 0; Pl.prim = null; Pl.sec = Pl.sec || 'pnueve'; this.equipPlayer(); HUD.dead(false); this.spec = null; }
    else { Bots.setWeapon(s, s.sec || 'pnueve'); Bots.spawn(s, f[0], f[1]); s.respawnT = 1e9; s.hp = 100; }
    s.deadPos = null; HUD.toast(s.name + ' ha vuelto a la lucha'); Snd.ok();
  },
  // --- bajas ---
  onKill(v, killer, info) {
    v.deadPos = [v.pos.x, v.pos.z]; if (!this.mode.range) v.respawnT = 1e9; else v.respawnT = v.dummy ? 1.5 : 2;
    const self = !killer || killer === v;
    if (!self) { if (!this.mode.range) killer.cr = Math.min(D.TAC.max, killer.cr + D.TAC.kill); killer.rk = (killer.rk || 0) + 1; killer.cs += 150; this.ultPt(killer, 1); if (!this.firstKill) { this.firstKill = true; killer.fk++; } if (info.head) killer.hs++; }
    this.ultPt(v, 1);
    for (const id in v.dmgBy) { const a = G.soldiers[id]; if (a && a !== killer && a.team !== v.team && v.dmgBy[id] >= 40) { a.as++; a.cs += 50; } }
    for (const a of G.soldiers) if (a !== killer && a.team !== v.team && a.assistT && G.now - a.assistT < 3) { a.as++; a.assistT = 0; }
    this.dropWeapon(v);
    if (v.isPlayer) { this.savePlayerAmmo(); Pl.respawnT = 1e9; Pl.tacSlots = null; }
  },
  afterKill(v) {
    if (this.mode.range || this.phase === 'end' || this.phase === 'buy' && false) return;
    const alive = t => G.soldiers.some(s => s.alive && s.team === t);
    const A = this.atk, Dd = 1 - A;
    if (!alive(Dd)) return this.endRound(A, 'elim');
    if (!alive(A) && this.phase !== 'planted') return this.endRound(Dd, 'elim');
    // situación de "clutch": el jugador es el último de su equipo
    if (Pl.alive && !G.soldiers.some(s => s.alive && s.team === Pl.team && !s.isPlayer)) { const n = G.soldiers.filter(s => s.alive && s.team !== Pl.team).length; if (n && !this.clutchN) { this.clutchN = n; HUD.toast('1 contra ' + n); } }
    if (v.isPlayer) this.specNext();
  },
  endRound(win, reason) {
    if (this.phase === 'end') return; const m = this.mode; this.phase = 'end'; this.t = m.rush ? 5 : D.TAC.end; Pl.busy = ''; HUD.prog(null); HUD.buyMenu(false);
    Match.scores[win]++; const lose = 1 - win;
    if (!m.range) for (const s of G.soldiers) {
      if (s.team === win) s.cr = Math.min(D.TAC.max, s.cr + D.TAC.win);
      else s.cr = Math.min(D.TAC.max, s.cr + D.TAC.loss[Math.min(2, this.loss[lose])]);
      // si los atacantes pierden por tiempo, los que siguen vivos no cobran (como en los tácticos clásicos)
      if (reason === 'time' && s.team === lose && s.alive && s.team === this.atk) s.cr = Math.max(0, s.cr - D.TAC.loss[Math.min(2, this.loss[lose])]);
      if (s.alive) { s.prim = s.prim; } else s.resetGear = true;
      s.cs += s.rdmg || 0;
    }
    this.loss[win] = 0; this.loss[lose]++;
    if (Pl.alive) this.savePlayerAmmo();
    const won = win === Pl.team;
    if (won && this.clutchN && Pl.alive) { P.tac.st.clutch++; Match.award(100, 'Clutch 1 contra ' + this.clutchN); }
    if (Pl.rk >= 5) { P.tac.st.aces++; Match.award(200, 'As'); HUD.medal('AS'); }
    this.clutchN = 0;
    // MVP de la ronda y resumen
    const rs = G.soldiers.slice().sort((a, b) => (b.rk * 150 + b.rdmg) - (a.rk * 150 + a.rdmg)), mvp = rs.find(s => s.team === win) || rs[0];
    this.hist.push({ win, reason, atk: this.atk, mvp: mvp && mvp.name });
    if (won) Match.award(100, 'Ronda ganada');
    P.tac.st.rounds++;
    HUD.tacRoundEnd(won, reason, mvp);
  },
  next() {
    const m = this.mode, s0 = Match.scores[0], s1 = Match.scores[1], T = this.toWin, otOn = !m.rush && T >= 5;
    const done = otOn && s0 >= T - 1 && s1 >= T - 1 ? Math.abs(s0 - s1) >= 2 : Math.max(s0, s1) >= T;
    if (done) return this.finish();
    if (this.round === this.half) { this.atk = 1 - this.atk; this.swapReset(); }
    else if (this.round >= this.half * 2) { this.ot = true; this.atk = 1 - this.atk; this.swapReset(); }
    this.startRound();
  },
  swapReset() { for (const s of G.soldiers) { s.prim = null; s.sec = 'pnueve'; s.armor = 0; s.resetGear = true; } Pl.primAmmo = Pl.secAmmo = null; },
  // --- espectador ---
  specNext() { const mates = G.soldiers.filter(s => s.alive && s.team === Pl.team && !s.isPlayer); if (!mates.length) { this.spec = null; return; } const i = mates.indexOf(this.spec); this.spec = mates[(i + 1) % mates.length]; },
  specUpdate() { if (!this.spec || !this.spec.alive) { if (Pl.deadT === undefined || G.now - (Pl.deadAt || 0) > 2.2) this.specNext(); } },
  // --- final de la partida ---
  finish() {
    if (Match.over) return; Match.over = true; const m = this.mode, my = Match.scores[Pl.team], th = Match.scores[1 - Pl.team], res = my > th ? 'win' : 'loss';
    const rounds = Math.max(1, this.round), acs = s => Math.round(s.cs / rounds);
    const team = G.soldiers.filter(s => s.team === Pl.team).sort((a, b) => b.cs - a.cs), place = team.indexOf(Pl) + 1;
    // rango: solo el competitivo cuenta (clasificación o RR con ajuste por rendimiento, ver Rank.matchEnd)
    const rr = m.ranked ? Rank.matchEnd({ res, my, th, place, acs: acs(Pl), k: Pl.kills, d: Pl.deaths, plants: Pl.plants || 0, defs: Pl.defs || 0, fk: Pl.fk || 0 }) : null;
    // historial y estadísticas por operativo/arma
    const t = P.tac, ag = t.agents[Pl.agent] = t.agents[Pl.agent] || { m: 0, w: 0, k: 0, d: 0, a: 0, r: 0 }; ag.m++; if (res === 'win') ag.w++; ag.k += Pl.kills; ag.d += Pl.deaths; ag.a += Pl.as; ag.r += rounds; t.games++;
    if (typeof Spons !== 'undefined' && !m.range) Spons.award(Pl.agent, 700 + Pl.kills * 120 + (res === 'win' ? 800 : 0));
    t.history.unshift({ date: today(), mode: m.name, map: Match.map.name, res, score: my + ' - ' + th, k: Pl.kills, d: Pl.deaths, a: Pl.as, acs: acs(Pl), agent: Pl.agent, rr: rr && rr.d !== undefined ? rr.d : null }); t.history = t.history.slice(0, 10);
    const st = P.stats; st.matches++; if (res === 'win') st.wins++; else st.losses++; st.time += Match.t;
    Match.chal('match'); if (res === 'win') Match.chal('win');
    const rows = [['Puntuación de combate', Match.xp], ['Partida completada', 300], ['Rondas jugadas', rounds * 15]]; if (res === 'win') { rows.push(['Victoria', 600]); if (P.firstWin !== today()) { P.firstWin = today(); rows.push(['Primera victoria del día', 500]); } }
    for (const b of Match.bonus) rows.push(b);
    const total = rows.reduce((a, r) => a + r[1], 0), cr = 120 + (res === 'win' ? 120 : 0);
    const lvB = Prog.level(); P.credits += cr; const up = Prog.addXp(total); const passB = P.pass.tier, passGot = Prog.passAdd(total); Save.save();
    const mvp = G.soldiers.slice().sort((a, b) => b.cs - a.cs)[0];
    Game.onMatchEnd({ tac: true, res, rows, total, credits: cr + Match.credits, lvB, up, passB, passGot, rr, my, th, mvp: mvp && mvp.name, acs: acs(Pl) });
  },
  abandon() {
    if (!this.on || Match.over) return null; Match.over = true; const m = this.mode;
    if (m.ranked) { const ch = Rank.abandon(); P.tac.history.unshift({ date: today(), mode: m.name, map: Match.map.name, res: 'aban', score: Match.scores[Pl.team] + ' - ' + Match.scores[1 - Pl.team], k: Pl.kills, d: Pl.deaths, a: Pl.as, acs: 0, agent: Pl.agent, rr: ch ? -30 : null }); P.tac.history = P.tac.history.slice(0, 10); Save.save(); return ch; }
    return null;
  },
  // --- campo de tiro ---
  rangeStart() {
    const map = Match.map; this.phase = 'live'; this.t = 1e9; this.bar.visible = false; this.round = 1;
    Pl.cr = 99999; Pl.prim = 'kestrel'; Pl.sec = 'pnueve'; Pl.armor = 50; Pl.tacSlots = null; const sp = map.spawns[0][0]; Pl.spawn(sp[0], sp[1]); this.equipPlayer(); Pl.yaw = 0;
    const lane = [-24, -15, -6, 3, 12, 21];
    G.soldiers.filter(s => !s.isPlayer).forEach((b, i) => { b.dummy = true; b.dummyX = lane[i % lane.length]; b.dummyZ = i < 6 ? -2 - (i % 3) * 3 : -12; b.respawnT = 1e9; Bots.setWeapon(b, 'kestrel'); Bots.spawn(b, b.dummyX, b.dummyZ); b.yaw = Math.PI; });
    const c = this.core; c.state = 'carried'; c.holder = Pl; c.mesh.visible = false;
    HUD.banner('CAMPO DE TIRO', 'Dispara a los bots · B: armas gratis · habilidades sin límite · F: plantar en A/B');
  },
  rangeUpdate() {
    const c = this.core; if (this.rangeReset && G.now > this.rangeReset) { this.rangeReset = 0; c.state = 'carried'; c.holder = Pl; c.mesh.visible = false; this.phase = 'live'; this.t = 1e9; }
    if (this.phase === 'planted' && this.t < 1e8 && this.t > D.TAC.fuse) this.t = D.TAC.fuse;
    if (!Pl.alive && Pl.respawnT < 1e8) { Pl.respawnT = 1e9; setTimeout(() => { if (this.on && !Pl.alive) { const sp = Match.map.spawns[0][0]; Pl.spawn(sp[0], sp[1]); this.equipPlayer(); } }, 1500); }
    for (const b of G.soldiers) if (b.dummy && !b.alive && b.respawnT < 1e8 && (b.respawnT -= 1 / 60) <= 0) { b.respawnT = 1e9; Bots.spawn(b, b.dummyX, b.dummyZ); }
  },
};
D.rushGuns = ['kestrel', 'vibora', 'bastion', 'lince', 'trueno', 'tempestad', 'goliat', 'aguijon'];
