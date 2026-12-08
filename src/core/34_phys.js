/* ===== Físicas: caídas de los cuerpos según el disparo (se desploman hacia atrás, resbalan y rebotan), objetos sueltos
   por el mapa que saltan con las balas, las explosiones y al pisarlos, armas que caen y rebotan, y casquillos que salen del arma ===== */
const Phys = {
  props: [], shells: [], drops: [], scene: null,
  KINDS: {
    lata: { r: 0.05, h: 0.13, col: ['#d23b30', '#2f7fd1', '#2fa35a', '#e8b52a'], mk: () => { const g = new THREE.CylinderGeometry(0.035, 0.035, 0.13, 12); return g; }, shape: 'cyl', m: 0.2 },
    botella: { r: 0.06, h: 0.26, col: ['#3f8f4e', '#8a5a2b', '#6fb3c9'], mk: () => { const a = new THREE.CylinderGeometry(0.04, 0.04, 0.17, 10); a.translate(0, -0.045, 0); const b = new THREE.CylinderGeometry(0.014, 0.034, 0.09, 10); b.translate(0, 0.085, 0); return THREE.BufferGeometryUtils.mergeBufferGeometries([a.toNonIndexed(), b.toNonIndexed()]); }, shape: 'cyl', m: 0.3 },
    cono: { r: 0.17, h: 0.46, col: ['#ff6a1f'], mk: () => { const a = new THREE.ConeGeometry(0.13, 0.42, 14); a.translate(0, 0.02, 0); const b = new THREE.BoxGeometry(0.3, 0.035, 0.3); b.translate(0, -0.21, 0); return THREE.BufferGeometryUtils.mergeBufferGeometries([a.toNonIndexed(), b.toNonIndexed()]); }, shape: 'cone', m: 1 },
    cubo: { r: 0.16, h: 0.26, col: ['#3b82c4', '#d9d4c7', '#c94a3a'], mk: () => new THREE.CylinderGeometry(0.15, 0.12, 0.26, 14, 1, false), shape: 'cyl', m: 0.8 },
    caja: { r: 0.2, h: 0.26, col: ['#b48a5a', '#a3784a'], mk: () => new THREE.BoxGeometry(0.34, 0.26, 0.28), shape: 'box', m: 1.2 },
  },
  init(scene) {
    this.scene = scene; this.meshes = {};
    for (const k in this.KINDS) { const K = this.KINDS[k], m = new THREE.InstancedMesh(K.mk(), Ink.soft(Toon.mat({ color: 0xffffff })), 12); m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(12 * 3), 3); scene.add(m); this.meshes[k] = m; }
    const sg = new THREE.CylinderGeometry(0.0055, 0.0055, 0.024, 8); sg.rotateZ(Math.PI / 2);
    this.shellM = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.68, 0.25) }), 48); this.shellM.count = 0; this.shellM.frustumCulled = false; scene.add(this.shellM);
  },
  // objetos sueltos junto a las paredes (lejos de las salidas)
  reset(map) {
    this.props.length = 0; this.shells.length = 0; if (!this.meshes || !map) return; let sd = 0; for (const ch of map.id || 'x') sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const W = map.size[0], Dp = map.size[1], kinds = Object.keys(this.KINDS), count = { lata: 10, botella: 8, cono: 8, cubo: 6, caja: 8 }, used = {};
    for (const k of kinds) used[k] = 0;
    for (let tries = 0; tries < 2500 && this.props.length < 40; tries++) {
      const x = rnd(-W / 2 + 2, W / 2 - 2), z = rnd(-Dp / 2 + 2, Dp / 2 - 2); if (World.blocked(x, z)) continue;
      let nearWall = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (World.blocked(x + dx * 1.1, z + dz * 1.1)) nearWall = true; if (!nearWall) continue;
      if (map.atkRect && x > map.atkRect[0] - 3 && x < map.atkRect[2] + 3 && z > map.atkRect[1] - 3 && z < map.atkRect[3] + 3) continue;
      const k = kinds[(R() * kinds.length) | 0]; if (used[k] >= count[k]) continue; used[k]++;
      const K = this.KINDS[k], y = World.hAt(x, z), c = new THREE.Color(K.col[(R() * K.col.length) | 0]).convertSRGBToLinear();
      this.props.push({ k, K, p: new THREE.Vector3(x, y + K.h / 2, z), v: new THREE.Vector3(), q: new THREE.Quaternion().setFromAxisAngle(_vY, R() * 6.28), w: new THREE.Vector3(), c, rest: true, y0: y });
    }
    this.sync();
  },
  sync() {
    if (!this.meshes) return; const M = new THREE.Matrix4(), S1 = new THREE.Vector3(1, 1, 1), n = {}; for (const k in this.meshes) n[k] = 0;
    for (const o of this.props) { const m = this.meshes[o.k], i = n[o.k]++; if (i >= 12) continue; M.compose(o.p, o.q, S1); m.setMatrixAt(i, m.instanceMatrix ? M : M); m.instanceColor.setXYZ(i, o.c.r, o.c.g, o.c.b); }
    for (const k in this.meshes) { const m = this.meshes[k]; m.count = Math.min(12, n[k]); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  },
  // impulso en un punto (balas)
  hitRay(o, d, tmax) {
    let best = null, bt = tmax; for (const p of this.props) { const ox = p.p.x - o.x, oy = p.p.y - o.y, oz = p.p.z - o.z, t = ox * d.x + oy * d.y + oz * d.z; if (t < 0 || t > bt) continue; const qx = ox - d.x * t, qy = oy - d.y * t, qz = oz - d.z * t; if (qx * qx + qy * qy + qz * qz < p.K.r * p.K.r * 1.3) { bt = t; best = p; } }
    if (!best) return; const f = 5.5 / best.K.m; best.v.x += d.x * f; best.v.z += d.z * f; best.v.y += 1.6 + Math.random() * 1.8; best.w.set(rnd(-14, 14), rnd(-10, 10), rnd(-14, 14)).multiplyScalar(1 / Math.sqrt(best.K.m)); best.rest = false;
    FX.impact && FX.impact(best.p.x, best.p.y, best.p.z, [-d.x, -d.y, -d.z], true);
  },
  blast(x, y, z, r, f) {
    for (const p of this.props) { const dx = p.p.x - x, dz = p.p.z - z, dd = Math.hypot(dx, dz, p.p.y - y); if (dd > r) continue; const k = (1 - dd / r) * f / p.K.m; p.v.x += dx / (dd + 0.1) * k; p.v.z += dz / (dd + 0.1) * k; p.v.y += k * 0.7 + 2; p.w.set(rnd(-20, 20), rnd(-20, 20), rnd(-20, 20)); p.rest = false; }
    for (const s of G.soldiers) if (!s.alive && s.rag) { const dx = s.pos.x - x, dz = s.pos.z - z, dd = Math.hypot(dx, dz); if (dd < r) { const k = (1 - dd / r) * f * 0.35; s.rag.vx += dx / (dd + 0.1) * k; s.rag.vz += dz / (dd + 0.1) * k; s.rag.vy += k * 0.5; } }
    for (const d of this.drops) { const dx = d.p.x - x, dz = d.p.z - z, dd = Math.hypot(dx, dz); if (dd < r) { const k = (1 - dd / r) * f * 0.5; d.v.x += dx / (dd + 0.1) * k; d.v.z += dz / (dd + 0.1) * k; d.v.y += k * 0.6; d.w += rnd(-12, 12); d.rest = false; } }
  },
  // integra un cuerpo con colisión contra suelo (por celda) y muros
  step(o, dt, rad, half, bounce) {
    o.v.y -= 20 * dt; const nx = o.p.x + o.v.x * dt, nz = o.p.z + o.v.z * dt;
    if (World.blocked(nx, o.p.z) || (World.hAt(nx, o.p.z) > o.p.y - half + 0.3)) o.v.x *= -0.35; else o.p.x = nx;
    if (World.blocked(o.p.x, nz) || (World.hAt(o.p.x, nz) > o.p.y - half + 0.3)) o.v.z *= -0.35; else o.p.z = nz;
    o.p.y += o.v.y * dt; const fl = World.hAt(o.p.x, o.p.z) + half;
    if (o.p.y < fl) { o.p.y = fl; if (o.v.y < -1.2) { o.v.y = -o.v.y * bounce; o.v.x *= 0.7; o.v.z *= 0.7; return 'hit'; } o.v.y = 0; o.v.x *= Math.exp(-7 * dt); o.v.z *= Math.exp(-7 * dt); return 'ground'; }
    return 'air';
  },
  update(dt) {
    if (!this.meshes) return; let moved = false; const qd = new THREE.Quaternion(), ax = new THREE.Vector3();
    // los soldados empujan los objetos al pasar
    for (const p of this.props) for (const s of G.soldiers) { if (!s.alive) continue; const dx = p.p.x - s.pos.x, dz = p.p.z - s.pos.z, dd = Math.hypot(dx, dz); if (dd < p.K.r + 0.38 && Math.abs(p.p.y - s.pos.y) < 1.2) { const sp = Math.max(1.2, s.isPlayer ? Math.hypot(Pl.vel.x, Pl.vel.z) : (s.speed || 2)); p.v.x = dx / (dd + 0.01) * sp * 1.1; p.v.z = dz / (dd + 0.01) * sp * 1.1; p.v.y = Math.max(p.v.y, 1.2); p.w.set(rnd(-8, 8), rnd(-6, 6), rnd(-8, 8)); p.rest = false; } }
    for (const p of this.props) {
      if (p.rest) continue; moved = true; const half = p.K.shape === 'box' ? 0.13 : p.K.shape === 'cone' ? 0.1 : p.K.r * 0.7;
      const st = this.step(p, dt, p.K.r, half, 0.35);
      const wl = p.w.length(); if (wl > 1e-4) { ax.copy(p.w).multiplyScalar(1 / wl); qd.setFromAxisAngle(ax, wl * dt); p.q.premultiply(qd); }
      if (st !== 'air') { p.w.multiplyScalar(Math.exp(-5 * dt)); if (p.v.lengthSq() < 0.02 && wl < 0.6) {
        // reposo estable: tumbado (latas, botellas, cubos) o de pie (cono y caja), girando hacia la orientación más cercana
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(p.q), want = p.K.shape === 'cyl' && Math.abs(up.y) < 0.75 ? new THREE.Vector3(up.x, 0, up.z).normalize() : new THREE.Vector3(0, Math.sign(up.y) || 1, 0);
        qd.setFromUnitVectors(up, want); const tq = qd.multiply(p.q.clone()); p.q.slerp(tq, Math.min(1, 10 * dt)); if (up.angleTo(want) < 0.03) { p.rest = true; p.w.set(0, 0, 0); p.v.set(0, 0, 0); if (p.K.shape === 'cyl' && want.y === 0) p.p.y = World.hAt(p.p.x, p.p.z) + p.K.r * 0.7; } } }
    }
    // casquillos
    if (this.shells.length) { moved = true; const M = new THREE.Matrix4(), S1 = new THREE.Vector3(1, 1, 1); let n = 0;
      for (let i = this.shells.length - 1; i >= 0; i--) { const s = this.shells[i]; s.t -= dt; if (s.t <= 0) { this.shells.splice(i, 1); continue; } const r = this.step(s, dt, 0.01, 0.006, 0.45); if (r === 'hit' && !s.tink && Math.hypot(s.p.x - Pl.pos.x, s.p.z - Pl.pos.z) < 6) { s.tink = 1; Snd.noise && Snd.noise(0.03, 5200, 3200, 0.035, 0, 'bandpass'); } if (r !== 'air') s.wv *= Math.exp(-6 * dt); s.q.multiply(qd.setFromAxisAngle(s.ax, s.wv * dt)); }
      for (const s of this.shells) { if (n >= 48) break; M.compose(s.p, s.q, S1); this.shellM.setMatrixAt(n++, M); } this.shellM.count = n; this.shellM.instanceMatrix.needsUpdate = true; }
    // armas tiradas: caen, rebotan y se quedan planas en el suelo
    for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i]; if (!d.mesh.parent) { this.drops.splice(i, 1); continue; } if (d.rest) continue;
      const st = this.step(d, dt, 0.3, 0.05, 0.3); d.ry += d.w * dt; d.w *= Math.exp(-(st === 'air' ? 0.5 : 6) * dt); d.roll += ((st === 'air' ? d.roll + d.w * 0.3 * dt : Math.PI / 2) - d.roll) * Math.min(1, (st === 'air' ? 0 : 12) * dt);
      d.mesh.position.copy(d.p); d.mesh.rotation.set(0, d.ry, d.roll); if (d.ref) { d.ref.x = d.p.x; d.ref.z = d.p.z; } if (st !== 'air' && d.v.lengthSq() < 0.01 && Math.abs(d.w) < 0.3) d.rest = true; }
    if (moved) this.sync();
  },
  shell(o, right, up, fwd, vel) {
    if (this.shells.length >= 48) this.shells.shift(); const p = new THREE.Vector3(o.x, o.y, o.z).addScaledVector(right, 0.12).addScaledVector(up, -0.08).addScaledVector(fwd, 0.32);
    const v = new THREE.Vector3().addScaledVector(right, rnd(2.2, 3.2)).addScaledVector(up, rnd(1.6, 2.4)).addScaledVector(fwd, rnd(-0.4, 0.3)); if (vel) { v.x += vel.x; v.z += vel.z; }
    this.shells.push({ p, v, q: new THREE.Quaternion().setFromAxisAngle(_vY, Math.random() * 6.28), ax: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), wv: rnd(18, 30), t: 2.6 });
  },
  // caída del cuerpo: se vence hacia donde empuja el disparo (o la explosión), resbala, rebota y queda tumbado
  ragStart(v, killer, info) {
    const m = v.mesh; if (!m) return; let dx = Math.sin(v.yaw), dz = Math.cos(v.yaw);
    if (killer && killer !== v) { dx = v.pos.x - killer.pos.x; dz = v.pos.z - killer.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    dx += rnd(-0.25, 0.25); dz += rnd(-0.25, 0.25); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (World.blocked(v.pos.x + dx * 1.6, v.pos.z + dz * 1.6)) { const t = dx; dx = -dz; dz = t; if (World.blocked(v.pos.x + dx * 1.6, v.pos.z + dz * 1.6)) { dx = -dx; dz = -dz; } }
    const ex = info && info.expl, f = ex ? 6 : 1.4 + (info && info.head ? 0.7 : 0) + (info && info.wid && D.weapons[info.wid] && /sg|sr/.test(D.weapons[info.wid].cls) ? 1.6 : 0);
    v.rag = { th: 0, w: f * (ex ? 1.6 : 1.1), dx, dz, vx: dx * f * 0.8, vz: dz * f * 0.8, vy: ex ? 5 : 0, y: v.pos.y, spin: rnd(-1, 1) * (ex ? 5 : 0.8), yaw: v.yaw, t: 0 };
    const rig = m.userData.rig; if (rig && rig.gun) rig.gun.visible = false;
  },
  ragUpdate(b, dt) {
    const R = b.rag, m = b.mesh; R.t += dt;
    if (R.th < 1.52) { R.w += 8.2 * Math.sin(R.th + 0.12) * dt; R.th += R.w * dt; if (R.th >= 1.52) { R.th = 1.52; R.w = R.w > 2.2 ? -R.w * 0.22 : 0; if (R.t < 1.5) Snd.noise && Snd.noise(0.12, 300, 120, 0.12, 0, 'lowpass'); } }
    const grounded = R.th > 1.3, fr = grounded ? 5 : 0.6; R.vx *= Math.exp(-fr * dt); R.vz *= Math.exp(-fr * dt);
    const nx = b.pos.x + R.vx * dt, nz = b.pos.z + R.vz * dt; if (!World.blocked(nx + R.dx * 0.9 * Math.sin(R.th), nz + R.dz * 0.9 * Math.sin(R.th))) { b.pos.x = nx; b.pos.z = nz; } else { R.vx *= -0.2; R.vz *= -0.2; }
    R.vy -= 20 * dt; R.y += R.vy * dt; const fl = World.hAt(b.pos.x, b.pos.z); if (R.y < fl) { R.y = fl; R.vy = R.vy < -2 ? -R.vy * 0.25 : 0; }
    R.yaw += R.spin * dt; R.spin *= Math.exp(-3 * dt);
    const sink = R.t > 5.5 ? Math.min(0.5, (R.t - 5.5) * 0.45) : 0;
    m.position.set(b.pos.x, R.y + 0.08 * Math.sin(R.th) - sink, b.pos.z);
    _qA.setFromAxisAngle(_vB.set(R.dz, 0, -R.dx), R.th); m.quaternion.setFromAxisAngle(_vY, R.yaw).premultiply(_qA);
    if (R.t > 6.6) m.visible = false;
  },
};
// enganches con el resto del juego
{
  const i0 = Combat.init; Combat.init = function (scene) { const r = i0.apply(this, arguments); Phys.init(scene); return r; };
  const ts = Combat.tshot; Combat.tshot = function (shooter, o, d, st, wid, from) { Phys.hitRay(o, d, 60); return ts.apply(this, arguments); };
  const sh = Combat.shot; Combat.shot = function (shooter, o, d, st, wid, from) { if (!G.tacish) Phys.hitRay(o, d, 60); return sh.apply(this, arguments); };
  const ex = Combat.explode; Combat.explode = function (x, y, z, owner, radius) { Phys.blast(x, y, z, (radius || 6) * 1.3, 14); return ex.apply(this, arguments); };
  const kl = Match.kill; Match.kill = function (v, killer, info) { const r = kl.apply(this, arguments); if (!v.isPlayer) Phys.ragStart(v, killer, info || {}); if (killer && killer.isPlayer && v !== killer) { Ink.kill(); Snd.noise && Snd.noise(0.07, 180, 90, 0.22, 0, 'lowpass'); } return r; };
  const dd = Bots.dead; Bots.dead = function (b, dt) { if (!b.rag) return dd.call(this, b, dt); b.deadT += dt; Phys.ragUpdate(b, dt); if (!b.zombie && (b.respawnT -= dt) <= 0 && !Match.over) Match.respawn(b); };
  const sp = Bots.spawn; Bots.spawn = function (b, x, z) { b.rag = null; const r = sp.apply(this, arguments); b.mesh.quaternion.setFromAxisAngle(_vY, b.yaw); const rig = b.mesh.userData.rig; if (rig && rig.gun) rig.gun.visible = true; return r; };
  const wb = World.build; World.build = function (map, scene) { const r = wb.apply(this, arguments); Phys.reset(map); return r; };
  const vf = VM.fire; VM.fire = function (cls) { const r = vf.apply(this, arguments); if (cls !== 'sg' && Game.cam && Pl.alive) { const c = Game.cam; c.updateMatrixWorld(); const e = c.matrixWorld.elements; Phys.shell(c.position, new THREE.Vector3(e[0], e[1], e[2]), new THREE.Vector3(e[4], e[5], e[6]), new THREE.Vector3(-e[8], -e[9], -e[10]), Pl.vel); } return r; };
  const da = Tac.dropAt; Tac.dropAt = function (wid, x, z, ammo) { const d = da.apply(this, arguments); const o = { p: new THREE.Vector3(x, World.hAt(x, z) + 1.1, z), v: new THREE.Vector3(rnd(-1.5, 1.5), 1.5, rnd(-1.5, 1.5)), w: rnd(-8, 8), ry: d.mesh.rotation.y, roll: 0.3, mesh: d.mesh, ref: d, rest: false }; Phys.drops.push(o); return d; };
  const cu = Combat.update; Combat.update = function (dt) { const r = cu.apply(this, arguments); Phys.update(dt); return r; };
}
