/* ===== Efectos y combate ===== */
const _fm = new THREE.Matrix4(), _fz = new THREE.Matrix4().makeScale(0, 0, 0), _fv = new THREE.Vector3(), _fo = new THREE.Object3D();
const FX = {
  tracers: [], pk: {}, smoke: [], decalIM: null, decalN: 160, booms: [], flashes: [], ti: 0, si: 0, di: 0, bi: 0, fi: 0, mats: null, light: null, mlight: null, _soft: null,
  softTex() {
    if (this._soft) return this._soft;
    return (this._soft = canvasTex(64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }, null, false));
  },
  init(scene) {
    const soft = this.softTex();
    const tg = new THREE.BoxGeometry(0.022, 0.022, 1), tm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 64; i++) { const m = new THREE.Mesh(tg, tm); m.visible = false; m.frustumCulled = false; m.userData.life = 0; scene.add(m); this.tracers.push(m); }
    this.mats = {
      spark: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.5, 1.2), toneMapped: false }), blood: new THREE.MeshBasicMaterial({ color: 0x8a0a12 }),
      dust: new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 1 }), brass: new THREE.MeshStandardMaterial({ color: LC(0xc89a3a), metalness: 1, roughness: 0.3 }),
      ember: new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 3, 0.6), toneMapped: false }),
    };
    // partículas instanciadas: una llamada de dibujo por tipo
    const pg = new THREE.BoxGeometry(0.05, 0.05, 0.05), POOL = { spark: 90, blood: 70, dust: 50, brass: 40, ember: 60 };
    for (const k in POOL) {
      const n = POOL[k], im = new THREE.InstancedMesh(pg, this.mats[k], n); im.frustumCulled = false; im.castShadow = false;
      for (let i = 0; i < n; i++) im.setMatrixAt(i, _fz); scene.add(im);
      this.pk[k] = { im, i: 0, live: 0, it: Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 1, sy: 1, sz: 1, r: 0 })) };
    }
    for (let i = 0; i < 70; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0x9a9a9a, transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; sp.userData = { life: 0, max: 1, vy: 0, s0: 1, s1: 2, a: 0.5 }; scene.add(sp); this.smoke.push(sp); }
    const dt = canvasTex(32, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.3, 'rgba(10,8,6,.85)'); g.addColorStop(0.5, 'rgba(40,36,30,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
    const dm = new THREE.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), dg = new THREE.PlaneGeometry(0.13, 0.13);
    const di = this.decalIM = new THREE.InstancedMesh(dg, dm, this.decalN); di.frustumCulled = false; di.visible = false; for (let i = 0; i < this.decalN; i++) di.setMatrixAt(i, _fz); scene.add(di);
    const sg = new THREE.SphereGeometry(1, 18, 12), rg = new THREE.RingGeometry(0.85, 1, 40);
    for (let i = 0; i < 6; i++) {
      const fire = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.9, 0.18), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.2, 2), transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2;
      const grp = new THREE.Group(); grp.add(fire, ring); grp.visible = false; grp.userData = { life: 0, r: 1, fire, ring, white: false }; scene.add(grp); this.booms.push(grp);
    }
    for (let i = 0; i < 12; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(6, 3.4, 1.3), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.visible = false; sp.userData.life = 0; scene.add(sp); this.flashes.push(sp); }
    this.light = new THREE.PointLight(0xffa040, 0, 26, 2); scene.add(this.light);       // luz de explosiones
    this.mlight = new THREE.PointLight(0xffc070, 0, 9, 2); scene.add(this.mlight);      // fogonazo del jugador
  },
  reset() {
    for (const a of [this.tracers, this.smoke, this.booms, this.flashes]) for (const m of a) { m.visible = false; m.userData.life = 0; }
    for (const k in this.pk) { const p = this.pk[k]; for (let i = 0; i < p.it.length; i++) { p.it[i].life = 0; p.im.setMatrixAt(i, _fz); } p.live = 0; p.im.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < this.decalN; i++) this.decalIM.setMatrixAt(i, _fz); this.decalIM.instanceMatrix.needsUpdate = true; this.light.intensity = 0; this.mlight.intensity = 0;
  },
  part(kind, x, y, z, vx, vy, vz, life, sx, sy, sz) {
    const p = this.pk[kind], q = p.it[p.i = (p.i + 1) % p.it.length]; if (q.life <= 0) p.live++; p.im.visible = true;
    q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.life = life; q.sx = sx; q.sy = sy === undefined ? sx : sy; q.sz = sz === undefined ? sx : sz; q.r = Math.random() * 6;
  },
  tracer(ax, ay, az, bx, by, bz) {
    const len = Math.hypot(bx - ax, by - ay, bz - az); if (len < 0.6) return;
    const m = this.tracers[this.ti = (this.ti + 1) % this.tracers.length], tl = Math.min(len, 9), k = 0.2 + Math.random() * 0.5;
    const cx = ax + (bx - ax) * k, cy = ay + (by - ay) * k, cz = az + (bz - az) * k;
    m.position.set(cx, cy, cz); m.lookAt(bx, by, bz); m.scale.set(1, 1, tl); m.visible = true;
    m.userData = { life: 0.06, vx: (bx - ax) / len * 260, vy: (by - ay) / len * 260, vz: (bz - az) / len * 260, rem: len * (1 - k) };
  },
  burst(x, y, z, n, kind, sp) {
    if (P.settings.quality === 0) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) this.part(kind, x, y, z, rnd(-sp, sp), rnd(0, sp * 1.2), rnd(-sp, sp), 0.25 + Math.random() * 0.35, rnd(0.5, 1.3));
  },
  puff(x, y, z, s0, s1, life, a, col, vy) {
    const sp = this.smoke[this.si = (this.si + 1) % this.smoke.length], u = sp.userData;
    sp.position.set(x, y, z); sp.visible = true; sp.material.color.setHex(col || 0x9a9a9a); sp.material.rotation = Math.random() * 6.28;
    u.life = u.max = life; u.s0 = s0; u.s1 = s1; u.a = a; u.vy = vy || 0.4; sp.scale.setScalar(s0); sp.material.opacity = a;
  },
  decal(x, y, z, n, size) {
    const o = _fo; o.position.set(x + n[0] * 0.005, y + n[1] * 0.005, z + n[2] * 0.005); o.lookAt(x + n[0], y + n[1], z + n[2]); o.rotateZ(Math.random() * 6.28); const s = size || rnd(0.7, 1.2); o.scale.set(s, s, 1); o.updateMatrix();
    this.decalIM.setMatrixAt(this.di = (this.di + 1) % this.decalN, o.matrix); this.decalIM.instanceMatrix.needsUpdate = true; this.decalIM.visible = true;
  },
  impact(x, y, z, n, prop) {
    if (!prop) this.decal(x, y, z, n);
    for (let i = 0; i < 3; i++) this.part('spark', x, y, z, n[0] * 4 + rnd(-3, 3), n[1] * 4 + rnd(0, 3), n[2] * 4 + rnd(-3, 3), 0.12 + Math.random() * 0.18, 0.5);
    this.puff(x + n[0] * 0.1, y + n[1] * 0.1, z + n[2] * 0.1, 0.12, 0.7, 0.55, 0.45, 0x8f8a82, 0.3);
  },
  muzzle(x, y, z, s) { const f = this.flashes[this.fi = (this.fi + 1) % this.flashes.length]; f.position.set(x, y, z); f.scale.setScalar(s || 0.5); f.visible = true; f.userData.life = 0.05; f.material.rotation = Math.random() * 6.28; },
  explode(x, y, z, r, white) {
    const b = this.booms[this.bi = (this.bi + 1) % this.booms.length], u = b.userData; b.position.set(x, y + 0.3, z); b.visible = true; u.life = 0.45; u.r = r; u.white = !!white;
    u.fire.material.color.set(white ? new THREE.Color(3, 3, 3) : new THREE.Color(2.6, 0.9, 0.18)); u.ring.position.y = -0.25;
    this.light.position.set(x, y + 1.2, z); this.light.color.setHex(white ? 0xffffff : 0xff9a40); this.light.intensity = white ? 9 : 14; this.lightT = 0.4;
    if (!white) {
      this.burst(x, y + 0.3, z, 26, 'ember', 10); this.burst(x, y + 0.3, z, 12, 'dust', 6);
      for (let k = 0; k < 9; k++) this.puff(x + rnd(-1, 1), y + rnd(0.3, 1.4), z + rnd(-1, 1), 0.8, 3.6 + Math.random() * 2, 2.6 + Math.random(), 0.75, 0x3c3a38, 0.9);
      this.decal(x, 0.01, z, [0, 1, 0], 16);
    } else for (let k = 0; k < 5; k++) this.puff(x + rnd(-0.6, 0.6), y + rnd(0.3, 1), z + rnd(-0.6, 0.6), 0.6, 2.6, 1.6, 0.6, 0xdfe5ea, 0.5);
  },
  update(dt) {
    for (const m of this.tracers) if (m.visible) { const u = m.userData; if ((u.life -= dt) <= 0) { m.visible = false; continue; } m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt; }
    for (const k in this.pk) {
      const p = this.pk[k]; if (!p.live) continue; let live = 0;
      for (let i = 0; i < p.it.length; i++) {
        const q = p.it[i]; if (q.life <= 0) continue;
        if ((q.life -= dt) <= 0 || q.y < 0) { q.life = 0; p.im.setMatrixAt(i, _fz); continue; }
        live++; q.vy -= 16 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += 12 * dt;
        _fm.makeRotationX(q.r).scale(_fv.set(q.sx, q.sy, q.sz)).setPosition(q.x, q.y, q.z); p.im.setMatrixAt(i, _fm);
      }
      p.live = live; p.im.instanceMatrix.needsUpdate = true; if (!live) p.im.visible = false;
    }
    for (const s of this.smoke) if (s.visible) { const u = s.userData; if ((u.life -= dt) <= 0) { s.visible = false; continue; } const k = 1 - u.life / u.max; s.scale.setScalar(lerp(u.s0, u.s1, 1 - (1 - k) * (1 - k))); s.material.opacity = u.a * (1 - k) * Math.min(1, k * 8); s.position.y += u.vy * dt; s.material.rotation += dt * 0.3; }
    for (const f of this.flashes) if (f.visible && (f.userData.life -= dt) <= 0) f.visible = false;
    for (const b of this.booms) if (b.visible) {
      const u = b.userData; u.life -= dt; if (u.life <= 0) { b.visible = false; continue; } const k = 1 - u.life / 0.45;
      u.fire.scale.setScalar(0.3 + Math.sqrt(k) * u.r * 0.42); u.fire.material.opacity = Math.max(0, 0.85 - k * 1.5);
      u.ring.scale.setScalar(0.5 + k * u.r * 1.4); u.ring.material.opacity = 0.6 * (1 - k);
    }
    if (this.lightT > 0) { this.lightT -= dt; this.light.intensity = Math.max(0, this.lightT / 0.4) * 14; } else this.light.intensity = 0;
    if (this.mlight.intensity > 0) this.mlight.intensity = Math.max(0, this.mlight.intensity - dt * 120);
  },
};

const Combat = {
  nades: [], strikes: [],
  init(scene) {
    const g = new THREE.SphereGeometry(0.08, 10, 8), mt = new THREE.MeshStandardMaterial({ color: LC(0x2c3a24), roughness: 0.6, metalness: 0.3 }), ms = new THREE.MeshStandardMaterial({ color: LC(0x8b9096), roughness: 0.4, metalness: 0.7 });
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(g, mt); m.castShadow = true; m.visible = false; scene.add(m); this.nades.push({ mesh: m, on: false, p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, fuse: 0, owner: null, stun: false, mt, ms }); }
  },
  reset() { for (const n of this.nades) { n.on = false; n.mesh.visible = false; } this.strikes.length = 0; },
  falloff(st, d) { return d <= st.range ? st.dmg : d >= st.range * 2 ? st.min : lerp(st.dmg, st.min, (d - st.range) / st.range); },
  shot(shooter, o, d, st, wid, from) {
    if (G.tacish) return this.tshot(shooter, o, d, st, wid, from);
    let t = World.ray(o.x, o.y, o.z, d.x, d.y, d.z, 220); const n = World.hitN.slice(), hp = World.hitProp; let victim = null, head = false;
    for (const s of G.soldiers) { if (!s.alive || s === shooter || s.team === shooter.team) continue; const h = hitSoldier(s, o.x, o.y, o.z, d.x, d.y, d.z, t); if (h) { t = h.t; victim = s; head = h.head; } }
    const ex = o.x + d.x * t, ey = o.y + d.y * t, ez = o.z + d.z * t; from = from || o;
    FX.tracer(from.x, from.y, from.z, ex, ey, ez);
    let killed = false;
    if (victim) { FX.burst(ex, ey, ez, head ? 7 : 4, 'blood', 2.4); FX.puff(ex, ey, ez, 0.1, 0.5, 0.35, 0.5, 0x6a0a10, 0); const mult = victim.zombie ? (head ? 2 : 1) : (head ? 1.5 : 1); killed = this.damage(victim, this.falloff(st, t) * mult, shooter, { head, wid, dist: t }); }
    else if (t < 219) FX.impact(ex, ey, ez, n, hp);
    return { victim, head, killed };
  },
  // disparo táctico: zonas (cabeza/cuerpo/piernas), penetración de paredes finas y escudos
  tshot(shooter, o, d, st, wid, from) {
    let ox = o.x, oy = o.y, oz = o.z, mult = 1, travelled = 0, res = { victim: null, head: false, killed: false }; from = from || o;
    for (let pass = 0; pass < 2; pass++) {
      let t = World.ray(ox, oy, oz, d.x, d.y, d.z, 220 - travelled); const n = World.hitN.slice(), hp = World.hitProp, hk = World.hitK; let victim = null, zone = 0;
      for (const s of G.soldiers) { if (!s.alive || s === shooter || s.team === shooter.team) continue; const h = hitSoldier(s, ox, oy, oz, d.x, d.y, d.z, t); if (h) { t = h.t; victim = s; zone = h.zone !== undefined ? h.zone : h.head ? 2 : (oy + d.y * h.t) - s.pos.y < 0.82 ? 0 : 1; } }
      const ex = ox + d.x * t, ey = oy + d.y * t, ez = oz + d.z * t;
      if (pass === 0) FX.tracer(from.x, from.y, from.z, ex, ey, ez);
      if (victim) {
        FX.burst(ex, ey, ez, zone === 2 ? 7 : 4, 'blood', 2.4);
        const zm = zone === 2 ? (st.head || 3) : zone === 0 ? (st.leg || 0.85) : 1;
        res.killed = this.damage(victim, this.falloff(st, travelled + t) * zm * mult, shooter, { head: zone === 2, leg: zone === 0, wid, dist: travelled + t, wall: mult < 1 });
        res.victim = victim; res.head = zone === 2; return res;
      }
      if (t >= 219 - travelled) return res;
      FX.impact(ex, ey, ez, n, hp);
      // ¿atraviesa? solo paredes finas y con un arma que penetre lo suficiente
      const b = World.boxes[hk]; if (pass > 0 || !b || !st.pen || b.y1 >= 5.9) return res;
      const out = rayBoxExit(ox, oy, oz, d.x, d.y, d.z, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1), thick = out - t;
      if (!(thick > 0 && thick <= st.pen)) return res;
      travelled += out + 0.02; ox += d.x * (out + 0.02); oy += d.y * (out + 0.02); oz += d.z * (out + 0.02); mult = 0.5 * (1 - thick / (st.pen * 2.2));
      FX.impact(ox, oy, oz, [-n[0], -n[1], -n[2]], hp);
    }
    return res;
  },
  damage(v, dmg, attacker, info) {
    if (!v.alive || Match.over) return false;
    if (Tac.on && Tac.phase === 'end' && attacker && !info.expl) return false;
    if (v.armor > 0 && !info.melee) { const ab = Math.min(v.armor, dmg * 0.66); v.armor -= ab; dmg -= ab; }
    if (attacker && attacker !== v && G.tacish) { attacker.rdmg = (attacker.rdmg || 0) + dmg; attacker.dmgT = (attacker.dmgT || 0) + dmg; v.rtaken = (v.rtaken || 0) + dmg; if (attacker.rdmgTo) attacker.rdmgTo[v.id] = (attacker.rdmgTo[v.id] || 0) + dmg; if (info.head) attacker.hsN = (attacker.hsN || 0) + 1; else if (info.leg) attacker.legN = (attacker.legN || 0) + 1; else attacker.bodyN = (attacker.bodyN || 0) + 1; }
    v.hp -= dmg; v.lastDamageT = G.now;
    if (info.quiet && v.hp > 0) { if (attacker && attacker !== v) v.dmgBy[attacker.id] = (v.dmgBy[attacker.id] || 0) + dmg; if (v.isPlayer && (this._qt = (this._qt || 0) + dmg) > 8) { this._qt = 0; Snd.hurt(); HUD.damageFrom(attacker); } return false; }
    if (attacker && attacker !== v) v.dmgBy[attacker.id] = (v.dmgBy[attacker.id] || 0) + dmg;
    if (v.isPlayer) { if (attacker && attacker !== v) HUD.damageFrom(attacker); G.shake = Math.max(G.shake, 0.012 + dmg * 0.0004); Snd.hurt(); }
    else if (attacker && attacker !== v) Bots.alert(v, attacker);
    if (attacker && attacker.isPlayer && attacker !== v) { P.stats.hits++; const dead = v.hp <= 0; HUD.dnum(dmg, info.head); HUD.hitmarker(dead, info.head); if (!dead) { if (info.head) Snd.head(); else Snd.hit(); } if (Match.mode.id === 'zom' && !info.expl) Match.zPoints(dead ? 0 : 10); }
    if (v.hp <= 0) { Match.kill(v, attacker, info); return true; }
    return false;
  },
  explode(x, y, z, owner, radius, maxDmg, wid) {
    FX.explode(x, y, z, radius);
    const dp = Math.hypot(Pl.pos.x - x, Pl.pos.z - z); Snd.boom(dp); if (dp < 24) G.shake = Math.max(G.shake, 0.08 * (1 - dp / 24));
    for (const s of G.soldiers) {
      if (!s.alive || (owner && s.team === owner.team && s !== owner)) continue;
      const d = Math.hypot(s.pos.x - x, s.pos.y + 0.9 - y, s.pos.z - z); if (d >= radius) continue;
      if (!World.visible(x, y + 0.4, z, s.pos.x, s.pos.y + 1.1, s.pos.z)) continue;
      this.damage(s, maxDmg * (1 - d / radius) * (s === owner ? 0.5 : 1), owner, { head: false, wid, dist: d, expl: true });
    }
  },
  stun(x, y, z, owner) {
    FX.explode(x, y, z, 3, true); Snd.stun(Math.hypot(Pl.pos.x - x, Pl.pos.z - z));
    for (const s of G.soldiers) {
      if (!s.alive || (s.team === owner.team && s !== owner)) continue;
      const d = Math.hypot(s.pos.x - x, s.pos.z - z); if (d > 8 || !World.visible(x, y + 0.4, z, s.pos.x, s.pos.y + 1.2, s.pos.z)) continue;
      const k = 1 - d / 8;
      if (s.isPlayer) HUD.stun(1.2 + 2.4 * k); else { s.stunT = 1.5 + 3 * k; if (owner.isPlayer) { HUD.hitmarker(false, false); Match.award(10, 'Enemigo aturdido'); } }
    }
  },
  throwNade(owner, o, d, stun) {
    const n = this.nades.find(q => !q.on); if (!n) return;
    n.on = true; n.owner = owner; n.stun = !!stun; n.fuse = stun ? 1.4 : 2.1; n.mesh.material = stun ? n.ms : n.mt; n.p.x = o.x + d.x * 0.5; n.p.y = o.y + d.y * 0.5; n.p.z = o.z + d.z * 0.5;
    n.v.x = d.x * 17; n.v.y = d.y * 17 + 3.5; n.v.z = d.z * 17; n.mesh.visible = true;
  },
  airstrike(owner, all) {
    const es = G.soldiers.filter(e => e.alive && e.team !== owner.team).sort(() => Math.random() - 0.5).slice(0, all ? 99 : 4);
    es.forEach((e, i) => this.strikes.push({ t: G.now + 1.3 + i * 0.35, target: e, owner }));
    return es.length;
  },
  update(dt) {
    const hit = (p) => { if (p.y < 0.08) return true; for (const b of World.boxes) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y > b.y0 && p.y < b.y1) return true; return false; };
    for (const n of this.nades) {
      if (!n.on) continue; const p = n.p, v = n.v; v.y -= 18 * dt;
      p.x += v.x * dt; if (hit(p)) { p.x -= v.x * dt; v.x *= -0.45; }
      p.z += v.z * dt; if (hit(p)) { p.z -= v.z * dt; v.z *= -0.45; }
      p.y += v.y * dt; if (hit(p)) { p.y -= v.y * dt; v.y *= -0.4; v.x *= 0.7; v.z *= 0.7; }
      n.mesh.position.set(p.x, p.y, p.z); n.mesh.rotation.x += v.z * dt * 4; n.mesh.rotation.z -= v.x * dt * 4;
      if ((n.fuse -= dt) <= 0) { n.on = false; n.mesh.visible = false; if (n.stun) this.stun(p.x, p.y, p.z, n.owner); else this.explode(p.x, p.y, p.z, n.owner, 6.5, 160, 'Granada'); }
    }
    for (let i = this.strikes.length - 1; i >= 0; i--) { const s = this.strikes[i]; if (G.now < s.t) continue; this.strikes.splice(i, 1); if (s.target.alive) this.explode(s.target.pos.x + rnd(-1, 1), s.target.pos.y, s.target.pos.z + rnd(-1, 1), s.owner, 5.5, 220, 'Ataque aéreo'); }
  },
};
