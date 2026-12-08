/* ===== Bots con IA (soldados y zombis) ===== */
const DIFF = [
  { n: 'Recluta', react: 0.75, err: 0.1, turn: 5 },
  { n: 'Regular', react: 0.48, err: 0.068, turn: 7 },
  { n: 'Veterano', react: 0.3, err: 0.045, turn: 9.5 },
  { n: 'Élite', react: 0.18, err: 0.03, turn: 12 },
];
const IDEAL = { sg: 5, smg: 9, pi: 9, ar: 16, lmg: 20, mr: 26, sr: 36 };
const spd = s => s.isPlayer ? Math.hypot(s.vel.x, s.vel.z) : s.speed;
const Bots = {
  create(id, team, name, wid, scene, ally) {
    const pal = ally ? { uni: 0x34506e, vest: 0x1d2c3e, acc: 0x4db8ff } : { uni: 0x5e3e36, vest: 0x2e1c1a, acc: 0xff4a3d };
    let rig = null, mesh;
    const hp = this.palHook && this.palHook(id, team);
    // el operador es procedural (no depende de modelos descargados): se usa en todos los modos
    rig = Rig.make(hp || (ally ? { uni: 0x3a5068, vest: 0x26313d, helm: 0x2d3b49, pants: 0x2a2f36, acc: 0x4db8ff } : { uni: 0x6b4c33, vest: 0x3b2d22, helm: 0x4d3c2b, pants: 0x3b3226, acc: 0xff4a3d })); mesh = rig.outer; mesh.userData.rig = rig;
    mesh.add(this.blob()); if (ally) mesh.add(Models.nameplate(name, '#7fd0ff')); scene.add(mesh); mesh.visible = false;
    const b = { palAgent: hp ? Tac._lastPick : null, id, name, team, isPlayer: false, pos: { x: 0, y: 0, z: 0 }, yaw: 0, hp: 100, maxHp: 100, alive: false, speed: 0, mesh, kills: 0, deaths: 0, score: 0, streak: 0, caps: 0, tags: 0, tier: 0, respawnT: 0, deadT: 0, lastDamageT: -99, lastShotT: -99, dmgBy: {}, anim: Math.random() * 6, stunT: 0 };
    this.setWeapon(b, wid); return b;
  },
  createZombie(id, scene) {
    let mesh; if (true) { const rig = Rig.make({ uni: 0x3c3b2f, vest: 0x2b2820, pants: 0x29251f, skin: 0x485a3e, acc: 0x000000 }, { zombie: true }); mesh = rig.outer; mesh.userData.rig = rig; const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 2.2, 0.2), toneMapped: false }); for (const sx of [-0.035, 0.035]) { const e = new THREE.Mesh(Models.box(0.03, 0.015, 0.01), eye); e.position.set(sx, 1.69, 0.1); rig.model.add(e); rig.model.updateMatrixWorld(true); const hb = rig.bones.head; const inv = new THREE.Matrix4().copy(hb.matrixWorld).invert().multiply(rig.model.matrixWorld); e.applyMatrix4(inv); rig.model.remove(e); hb.add(e); } } else mesh = Models.zombie();
    scene.add(mesh); mesh.visible = false;
    return { id, name: 'Zombi', team: 1, zombie: true, isPlayer: false, pos: { x: 0, y: 0, z: 0 }, yaw: 0, hp: 100, maxHp: 100, alive: false, speed: 0, mesh, kills: 0, deaths: 0, score: 0, streak: 0, caps: 0, tags: 0, tier: 0, deadT: 0, lastDamageT: -99, lastShotT: -99, dmgBy: {}, anim: Math.random() * 6, stunT: 0, w: { cls: 'zm', mob: 1 } };
  },
  setWeapon(b, wid) { b.wid = wid; b.w = D.weapons[wid]; b.ammo = b.w.mag; b.reloadT = 0; b.nextShot = 0; const r = b.mesh.userData.rig; if (r) Rig.setGun(r, wid); },
  spawn(b, x, z) {
    b.pos.x = x; b.pos.y = World.hAt ? World.hAt(x, z) : 0; b.pos.z = z; b.yaw = Math.atan2(x, z); b.hp = b.maxHp; b.alive = true; b.dmgBy = {}; b.stunT = 0;
    if (!b.zombie) { b.ammo = b.w.mag; b.reloadT = 0; }
    b.target = null; b.vis = false; b.path = null; b.pi = 0; b.holdT = 0; b.holdNext = 0; b.thinkT = Math.random() * 0.2; b.strafe = 1; b.strafeT = 0; b.burst = 0; b.burstN = 4; b.pause = 0; b.acqT = 0; b.errBoost = 1; b.lastSeenT = -99; b.stuckT = 0; b.sx = x; b.sz = z; b.atkT = 0; b.growlT = 2 + Math.random() * 4;
    b.mesh.visible = true; b.mesh.rotation.set(0, b.yaw, 0); b.mesh.position.set(x, b.pos.y, z);
  },
  blob() { if (!this._blobG) { this._blobG = new THREE.CircleGeometry(0.45, 16); this._blobG.rotateX(-Math.PI / 2); this._blobM = new THREE.MeshBasicMaterial({ map: FX.softTex(), color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }); } const m = new THREE.Mesh(this._blobG, this._blobM); m.position.y = 0.03; m.renderOrder = 1; m.userData.blob = 1; return m; },
  alert(b, a) {
    if (b.zombie || (b.target && b.vis)) return;
    b.target = a; b.vis = true; b.acqT = G.now - DIFF[G.diff].react * 0.4; b.lastSeenT = G.now; b.lsx = a.pos.x; b.lsz = a.pos.z; b.errBoost = 1.6; b.thinkT = 0.25;
  },
  goTo(b, x, z) { b.path = World.path(b.pos.x, b.pos.z, x, z); b.pi = 0; b.holdT = 0; },
  pickGoal(b) {
    let gx, gz; const m = Match.mode.id;
    if (m === 'kc' && Match.tags.length && Math.random() < 0.7) {
      let best = null, bd = 18; for (const t of Match.tags) { const d = Math.hypot(t.x - b.pos.x, t.z - b.pos.z); if (d < bd) { bd = d; best = t; } }
      if (best) { this.goTo(b, best.x, best.z); b.holdNext = 0.1; return; }
    }
    if (m === 'dom') {
      let c = Match.zones.filter(z => z.owner !== b.team); if (!c.length || Math.random() < 0.25) c = Match.zones.slice();
      c.sort((p, q) => Math.hypot(p.x - b.pos.x, p.z - b.pos.z) - Math.hypot(q.x - b.pos.x, q.z - b.pos.z));
      const z = c[Math.random() < 0.6 ? 0 : (Math.random() * c.length) | 0], a = Math.random() * 6.28, r = 1.8 + Math.random() * 2;
      gx = z.x + Math.cos(a) * r; gz = z.z + Math.sin(a) * r; b.holdNext = 2 + Math.random() * 3;
    } else {
      if (Math.random() < 0.45) { const es = G.soldiers.filter(e => e.alive && e.team !== b.team); if (es.length) { const e = es[(Math.random() * es.length) | 0]; gx = e.pos.x + rnd(-4, 4); gz = e.pos.z + rnd(-4, 4); } }
      if (gx === undefined) { const h = World.map.hot[(Math.random() * World.map.hot.length) | 0]; gx = h[0] + rnd(-1, 1); gz = h[1] + rnd(-1, 1); }
      b.holdNext = 0.2 + Math.random() * 1.2;
    }
    this.goTo(b, gx, gz);
  },
  think(b) {
    const now = G.now, ex = b.pos.x, ey = b.pos.y + 1.5, ez = b.pos.z; let best = null, bd = 1e9;
    if (b.blindT > 0) { b.vis = false; if (Tac.on) TacAI.think(b); return; }
    const smk = Abil.smokes.length > 0;
    for (const e of G.soldiers) {
      if (!e.alive || e.team === b.team) continue;
      const dx = e.pos.x - ex, dz = e.pos.z - ez, d = Math.hypot(dx, dz); if (d > 60) continue;
      const ang = Math.abs(wrapA(Math.atan2(-dx, -dz) - b.yaw)), sneaky = e.isPlayer && Pl.hasPerk('sigilo');
      if (!(ang < 1.15 || d < (sneaky ? 3 : 6) || (now - e.lastShotT < 1.2 && d < 28) || e === b.target)) continue;
      const ty = e.pos.y + (e.isPlayer ? e.eyeH * 0.8 : 1.2);
      if (!World.visible(ex, ey, ez, e.pos.x, ty, e.pos.z)) continue;
      if (smk && Abil.smoked(ex, ey, ez, e.pos.x, ty, e.pos.z)) continue;
      const sc = d * (e === b.target ? 0.6 : 1); if (sc < bd) { bd = sc; best = e; }
    }
    if (best) {
      if (b.target !== best || !b.vis) { if (b.target !== best) b.acqT = now; b.target = best; b.errBoost = 1.8; }
      b.vis = true; b.lastSeenT = now; b.lsx = best.pos.x; b.lsz = best.pos.z;
    } else {
      if (b.vis && b.target && b.target.alive) {
        const dl = Math.hypot(b.lsx - b.pos.x, b.lsz - b.pos.z);
        if (!Tac.on) this.goTo(b, b.lsx, b.lsz);
        else if (b.team === Tac.atk ? dl < 14 : dl < 7) { this.goTo(b, b.lsx, b.lsz); b.holdNext = 1.5; }
        else { b.holdT = Math.max(b.holdT, 2.5); b.holdYaw = Math.atan2(-(b.lsx - b.pos.x), -(b.lsz - b.pos.z)); b.watchUntil = now + 2.5; }
      }
      b.vis = false; if (b.target && (now - b.lastSeenT > 3 || !b.target.alive)) b.target = null;
    }
    if (Tac.on) TacAI.think(b);
  },
  dead(b, dt) {
    const m = b.mesh; b.deadT += dt; m.rotation.x = -Math.min(1.5, b.deadT * 5); m.position.y = b.pos.y + Math.max(-0.3, 0.1 - b.deadT * (b.deadT > 1.6 ? 0.6 : 0));
    if (b.deadT > 2.4) m.visible = false;
    if (!b.zombie && (b.respawnT -= dt) <= 0 && !Match.over) Match.respawn(b);
  },
  move(b, mx, mz, sp, dt) {
    const l = Math.hypot(mx, mz); b.speed = 0; if (l < 0.01) return false;
    const sx = mx / l * sp * dt, sz = mz / l * sp * dt; let mv = false;
    if (World.canStep(b.pos.x, b.pos.z, b.pos.x + sx, b.pos.z)) { b.pos.x += sx; mv = true; }
    if (World.canStep(b.pos.x, b.pos.z, b.pos.x, b.pos.z + sz)) { b.pos.z += sz; mv = true; }
    if (mv) b.speed = sp; return mv;
  },
  finish(b, dt) {
    for (const o of G.soldiers) { if (o === b || !o.alive || o.isPlayer || o.id < b.id) continue; const dx = b.pos.x - o.pos.x, dz = b.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.75 && d > 0.001) { const px = dx / d * (0.75 - d) * 0.5, pz = dz / d * (0.75 - d) * 0.5; if (!World.blocked(b.pos.x + px, b.pos.z + pz)) { b.pos.x += px; b.pos.z += pz; } } }
    if (!b.zombie) { const fy = World.floorAt(b.pos.x, b.pos.z, 0.15, b.pos.y + 0.6); b.pos.y += (fy - b.pos.y) * Math.min(1, dt * 18); if (Math.abs(fy - b.pos.y) < 0.01) b.pos.y = fy; }
    const m = b.mesh, u = m.userData; m.position.set(b.pos.x, b.pos.y, b.pos.z); m.rotation.y = b.yaw;
    if (b.speed > 0) b.anim += dt * b.speed * (b.zombie ? 2.2 : 1.9);
    if (G.tacish && b.speed > 4.2 && !b.zombie) { if ((b.stepAcc = (b.stepAcc || 0) + b.speed * dt) > 2.3) { b.stepAcc = 0; const dx = b.pos.x - Pl.pos.x, dz = b.pos.z - Pl.pos.z, d = Math.hypot(dx, dz); if (d < 26) Snd.stepAt(d, d > 0.1 ? (dx * Math.cos(Pl.yaw) - dz * Math.sin(Pl.yaw)) / d : 0, b); } }
    if (u.rig) {
      // solo se anima con detalle lo que está a la vista; lo de detrás o lejos, con menos frecuencia
      const dx = b.pos.x - Pl.pos.x, dz = b.pos.z - Pl.pos.z, d = Math.hypot(dx, dz), inView = d < 6 || (dx * -Math.sin(Pl.yaw) + dz * -Math.cos(Pl.yaw)) / d > 0.25;
      Rig.setLod(u.rig, d); b.poseK = (b.poseK || 0) + 1;
      if (m.visible && (inView ? (d < 30 || b.poseK % 2 === 0) : b.poseK % 5 === 0)) Rig.pose(u.rig, { speed: b.speed, anim: b.anim, attack: b.atkT > 0.6 ? 1 : 0, pitch: 0 });
      return;
    }
    const sw = b.speed > 0 ? Math.sin(b.anim) * 0.7 : 0; u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
    if (u.armL) { const t = b.anim * 0.5 + G.now * 2; u.armL.rotation.x = 1.45 + Math.sin(t) * 0.25 - (b.atkT > 0.6 ? 0.8 : 0); u.armR.rotation.x = 1.45 + Math.cos(t) * 0.25 - (b.atkT > 0.6 ? 0.8 : 0); }
  },
  zombieUpdate(b, dt) {
    const p = Pl, dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, d = Math.hypot(dx, dz); let mx = 0, mz = 0;
    if (b.stunT > 0) b.stunT -= dt;
    if ((b.growlT -= dt) <= 0) { b.growlT = 3 + Math.random() * 5; if (d < 25) Snd.zgrowl(d, d > 0.1 ? (dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / -d : 0); }
    if (b.atkT > 0) b.atkT -= dt;
    if (b.hitT > 0 && (b.hitT -= dt) <= 0 && p.alive && !Match.over && Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 1.6) { Combat.damage(p, b.dmg, b, { head: false, wid: 'Garras', dist: 1 }); FX.burst(p.pos.x, 1.3, p.pos.z, 4, 'blood', 2); }
    if (p.alive && d < 1.25) {
      b.yaw += clamp(wrapA(Math.atan2(-dx, -dz) - b.yaw), -8 * dt, 8 * dt);
      if (b.atkT <= 0 && b.stunT <= 0) { b.atkT = 1.0; b.hitT = 0.26; }
      b.speed = 0;
    } else if (p.alive) {
      if (World.walkLine(b.pos.x, b.pos.z, p.pos.x, p.pos.z)) { mx = dx; mz = dz; b.path = null; }
      else {
        if ((b.thinkT -= dt) <= 0 || !b.path) { b.thinkT = 0.5 + Math.random() * 0.3; this.goTo(b, p.pos.x, p.pos.z); }
        if (b.path && b.pi < b.path.length) { const wp = b.path[b.pi], wx = wp[0] - b.pos.x, wz = wp[1] - b.pos.z, wd = Math.hypot(wx, wz); if (wd < 0.45) b.pi++; else { mx = wx; mz = wz; } }
      }
      const sp = b.zspd * (b.stunT > 0 ? 0.35 : 1);
      if (mx || mz) { b.yaw += clamp(wrapA(Math.atan2(-mx, -mz) - b.yaw), -7 * dt, 7 * dt); this.move(b, mx, mz, sp, dt); }
    }
    this.finish(b, dt);
  },
  update(b, dt) {
    if (b.dummy) return TacAI.dummy(b, dt);
    if (!b.alive) return this.dead(b, dt);
    if (World.blocked(b.pos.x, b.pos.z)) { const f = World.freeNear(b.pos.x, b.pos.z); b.pos.x = f[0]; b.pos.z = f[1]; }
    if (b.zombie) return this.zombieUpdate(b, dt);
    const now = G.now;
    if (!G.tacish && b.hp < 100 && now - b.lastDamageT > 5) b.hp = Math.min(100, b.hp + 30 * dt);
    if (b.stunT > 0) b.stunT -= dt;
    if ((b.thinkT -= dt) <= 0) { b.thinkT = 0.14 + Math.random() * 0.06; this.think(b); }
    if (b.reloadT > 0) { if ((b.reloadT -= dt) <= 0) b.ammo = b.w.mag; } else if (b.ammo <= 0) b.reloadT = b.w.reload;
    const df = DIFF[G.diff], t = b.target, stun = b.stunT > 0; let mx = 0, mz = 0, sp = 0, face = b.yaw;
    if (t && b.vis && t.alive) {
      const dx = t.pos.x - b.pos.x, dz = t.pos.z - b.pos.z, dist = Math.hypot(dx, dz) || 1, fx = dx / dist, fz = dz / dist;
      face = Math.atan2(-dx, -dz);
      const ideal = IDEAL[b.w.cls], f = dist > ideal * 1.25 ? 1 : dist < ideal * 0.45 ? -0.7 : 0;
      if (G.tacish) {
        // estilo táctico: al ver a alguien se para y dispara; entre ráfagas da pasitos cortos a los lados
        if ((b.strafeT -= dt) <= 0) { b.strafeT = 0.35 + Math.random() * 0.45; b.strafe = Math.random() < 0.45 ? 0 : Math.random() < 0.5 ? -1 : 1; }
        const peek = now - b.acqT < 0.18, shooting = b.burst > 0 || now < b.nextShot + 0.05, low = b.hp < 40 && dist < 12;
        const st = shooting && !peek ? 0 : b.strafe; mx = fx * (low ? -0.8 : 0) - fz * st; mz = fz * (low ? -0.8 : 0) + fx * st; sp = (st || low ? 2.6 : 0) * b.w.mob;
      } else {
        if ((b.strafeT -= dt) <= 0) { b.strafeT = 0.5 + Math.random() * 1.1; b.strafe = Math.random() < 0.15 ? 0 : Math.random() < 0.5 ? -1 : 1; }
        mx = fx * f - fz * b.strafe; mz = fz * f + fx * b.strafe; sp = 3.6 * b.w.mob;
      }
      b.errBoost = Math.max(1, b.errBoost - dt * 1.3);
      const react = df.react * (t.isPlayer && Pl.hasPerk('sigilo') ? 1.5 : 1) * (b.w.cls === 'sr' ? 1.7 : 1);
      if (!stun && b.reloadT <= 0 && b.ammo > 0 && Math.abs(wrapA(face - b.yaw)) < 0.3 && now - b.acqT > react) {
        b.pause -= dt;
        if (b.pause <= 0 && now >= b.nextShot) this.fire(b, t, df);
      }
    } else if (Tac.on && ((Tac.phase === 'buy' && (b.team === Tac.atk || !b.bought)) || b.planting || b.defusing)) { face = b.planting || b.defusing ? b.yaw : (b.team === Tac.atk ? 0 : Math.PI); }   // en la compra los defensores que ya han comprado salen a preparar
    else if (b.holdT > 0) { b.holdT -= dt; face = b.holdYaw !== undefined ? b.holdYaw + Math.sin(now * 0.35 + b.id * 1.7) * 0.22 : (Tac.on ? b.yaw : b.yaw + 1.2 * dt * (b.id % 2 ? 1 : -1)); if (b.holdT <= 0) (Tac.on ? TacAI.goal(b) : this.pickGoal(b)); }
    else {
      if (!b.path || b.pi >= b.path.length) { if (b.holdNext > 0 && b.path) { b.holdT = b.holdNext; b.holdNext = 0; } else (Tac.on ? TacAI.goal(b) : this.pickGoal(b)); }
      if (b.path && b.pi < b.path.length) {
        const wp = b.path[b.pi], dx = wp[0] - b.pos.x, dz = wp[1] - b.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.45) b.pi++; else { mx = dx / d; mz = dz / d; sp = (Tac.on && TacAI.walkNow(b) ? 3.2 : 5.5) * b.w.mob; face = Math.atan2(-mx, -mz);
          // al llegar a una esquina mira hacia donde va a aparecer (pre-apuntado)
          if (Tac.on && b.pi + 1 < b.path.length && d < 2.5) { const n = b.path[b.pi + 1]; face = Math.atan2(-(n[0] - wp[0]), -(n[1] - wp[1])); } }
      }
      if ((b.stuckT += dt) > 1.5) { if (Math.hypot(b.pos.x - b.sx, b.pos.z - b.sz) < 0.5) { if (Tac.on) { b.tkey = ''; const f = World.freeNear(b.pos.x + rnd(-1, 1), b.pos.z + rnd(-1, 1)); b.pos.x = f[0]; b.pos.z = f[1]; } else this.pickGoal(b); } b.stuckT = 0; b.sx = b.pos.x; b.sz = b.pos.z; }
    }
    const turn = df.turn * (stun ? 0.25 : 1);
    b.yaw += clamp(wrapA(face - b.yaw), -turn * dt, turn * dt);
    if (stun) sp *= 0.4; if (b.slowT > 0) sp *= 0.5; if (b.buffT > 0) sp *= 1.1;
    if (b.dashT > 0 && b.dashX !== undefined) { mx = b.dashX; mz = b.dashZ; sp = 15; }
    if (!this.move(b, mx, mz, sp, dt) && b.vis && sp > 0) b.strafe = -b.strafe;
    this.finish(b, dt);
  },
  fire(b, t, df) {
    const now = G.now, o = { x: b.pos.x, y: b.pos.y + 1.5, z: b.pos.z }, head = Math.random() < 0.06 + G.diff * 0.04;
    const ty = t.pos.y + (t.isPlayer ? t.eyeH * (head ? 1 : 0.7) : (head ? 1.58 : 1.12));
    let dx = t.pos.x - o.x, dy = ty - o.y, dz = t.pos.z - o.z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
    const err = df.err * (1 + d / 30) * b.errBoost * (b.blindT > 0 ? 6 : 1) * (G.tacish && b.speed > 0 ? 1.25 : 1) * (spd(t) > 4 ? 1.35 : 1) * (b.speed > 0 ? 1.15 : 1) * (t.isPlayer && t.slideT > 0 ? 1.4 : 1);
    const base = spreadDir({ x: dx, y: dy, z: dz }, err), pel = b.w.pellets || 1;
    const from = { x: o.x - Math.sin(b.yaw) * 0.8 + Math.cos(b.yaw) * 0.14, y: 1.28, z: o.z - Math.cos(b.yaw) * 0.8 - Math.sin(b.yaw) * 0.14 };
    for (let p = 0; p < pel; p++) Combat.shot(b, o, pel > 1 ? spreadDir(base, b.w.hip * 0.0175) : base, b.w, b.wid, from);
    FX.muzzle(from.x, from.y, from.z, b.w.cls === 'sg' || b.w.cls === 'sr' ? 0.7 : 0.45);
    b.ammo--; b.lastShotT = now; b.nextShot = now + 60 / b.w.rpm / (b.buffT > 0 ? b.buffK || 1.1 : 1) + (b.w.auto ? 0 : 0.1 + Math.random() * 0.22);
    if (++b.burst >= b.burstN) { b.burst = 0; b.burstN = 3 + ((Math.random() * 6) | 0); b.pause = 0.2 + Math.random() * 0.45; }
    const px = b.pos.x - Pl.pos.x, pz = b.pos.z - Pl.pos.z, pd = Math.hypot(px, pz);
    Snd.shot(b.w.cls, pd + 4, pd > 0.1 ? (px * Math.cos(Pl.yaw) - pz * Math.sin(Pl.yaw)) / pd : 0);
  },
  onDeath(b) { b.deadT = 0; b.speed = 0; b.target = null; },
};
