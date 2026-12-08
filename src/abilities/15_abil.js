/* ===== Habilidades de los operativos: humo, destellos, fuego, muros, revelado, trampas, curas y definitivas ===== */
const Abil = {
  group: null, proj: [], smokes: [], fires: [], fields: [], traps: [], walls: [], pulses: [], strikes: [], locks: [], orbMeshes: [],
  init(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.sg = new THREE.SphereGeometry(1, 18, 12); this.dg = new THREE.CircleGeometry(1, 32); this.dg.rotateX(-Math.PI / 2); this.rg = new THREE.RingGeometry(0.92, 1, 48); this.rg.rotateX(-Math.PI / 2);
    this.pg = new THREE.SphereGeometry(0.09, 8, 6);
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(this.pg, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; this.group.add(m); this.proj.push({ on: false, mesh: m, p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } }); }
  },
  // objetos temporales con los materiales de las habilidades, para compilar sus shaders antes de jugar
  warmObjs() {
    const o = [new THREE.Mesh(this.sg, new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, emissive: 0x111111 })), new THREE.Mesh(this.sg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x111111 })),
      new THREE.Mesh(this.dg, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), new THREE.Mesh(this.rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })),
      new THREE.Mesh(this.pg, new THREE.MeshBasicMaterial({ toneMapped: false })), new THREE.Mesh(this.pg, new THREE.MeshLambertMaterial({ transparent: true, emissive: 0x111111 }))];
    for (const m of o) { m.position.set(0, -50, 0); this.group.add(m); } return o;
  },
  reset() {
    for (const p of this.proj) { p.on = false; p.mesh.visible = false; }
    for (const w of this.walls) this.removeWall(w);
    for (const l of [this.smokes, this.fires, this.fields, this.traps, this.pulses, this.locks]) for (const o of l) if (o.mesh) { this.group.remove(o.mesh); if (o.mesh.material) o.mesh.material.dispose(); }
    this.smokes = []; this.fires = []; this.fields = []; this.traps = []; this.walls = []; this.pulses = []; this.strikes = []; this.locks = [];
  },
  def(s, key) { const a = D.agentById[s.agent]; return a && a.ab.find(b => b.key === key); },
  // enfriamiento entre usos (s) y recarga de la habilidad gratuita (E) por tipo
  CD: { smoke: 8, flash: 6, molly: 12, concuss: 10, slow: 12, reveal: 15, trap: 10, wall: 25, heal: 30, dash: 12, stim: 20, shield: 25 },
  REGEN: { smoke: 30, flash: 30, reveal: 35, dash: 22, heal: 40, wall: 40, trap: 35, concuss: 35, slow: 30, molly: 40 },
  cd(ab) { return ab.cd || this.CD[ab.kind] || 10; },
  regen(ab) { return ab.regen || this.REGEN[ab.kind] || 35; },
  cdLeft(s, key) { return Math.max(0, ((s.cdUntil || {})[key] || 0) - G.now); },
  ready(s, key) {
    const ab = this.def(s, key); if (!ab || !s.alive) return false; if (this._force) return true;
    if (key !== 'X' && this.cdLeft(s, key) > 0) return false;
    // en la compra solo los defensores pueden preparar (habilidades normales, no la definitiva)
    if (Tac.on && ((Tac.phase === 'buy' && !(key !== 'X' && Tac.side(s.team) === 'def')) || Tac.phase === 'end') && !['heal', 'shield'].includes(ab.kind)) return Tac.mode.range;
    if (key === 'X') return s.ult >= ab.pts || Tac.mode.range;
    return (s.ch[key] || 0) > 0 || Tac.mode.range;
  },
  col(s) { const a = D.agentById[s.agent]; return new THREE.Color(a ? a.col : 0xffffff); },
  // punto al que apunta el jugador (o el objetivo que pasa un bot)
  aimPoint(s, max) {
    if (!s.isPlayer) return null; const o = s.eye(), d = s.aimDir(), t = World.ray(o.x, o.y, o.z, d.x, d.y, d.z, max);
    const n = World.hitN; return { x: o.x + d.x * t + n[0] * 0.4, y: Math.max(0.05, o.y + d.y * t + n[1] * 0.1), z: o.z + d.z * t + n[2] * 0.4, hit: t < max };
  },
  use(s, key, tgt) {
    if (!this.ready(s, key)) { if (s.isPlayer) Snd.deny(); return false; }
    const ab = this.def(s, key), k = ab.kind; let ok = true;
    // en partidas online se reproduce el lanzamiento exacto de otro jugador (_eye, _dir, _at)
    const eye = this._eye || (s.isPlayer ? s.eye() : { x: s.pos.x, y: s.pos.y + 1.5, z: s.pos.z });
    const dir = this._dir || (s.isPlayer ? s.aimDir() : !tgt ? { x: -Math.sin(s.yaw), y: 0, z: -Math.cos(s.yaw) } : (() => { const dx = tgt.x - eye.x, dy = (tgt.y || 0.5) - eye.y, dz = tgt.z - eye.z, l = Math.hypot(dx, dy, dz) || 1; return { x: dx / l, y: dy / l, z: dz / l }; })());
    const at = max => this._at ? { x: this._at.x, y: this._at.y, z: this._at.z, hit: true } : tgt ? { x: tgt.x, y: World.hAt(tgt.x, tgt.z) + 0.05, z: tgt.z } : this.aimPoint(s, max);
    switch (k) {
      case 'smoke': { const p = at(45); this.throwTo(s, eye, p, () => this.smoke(p.x, p.z, ab.r || 4.6, ab.dur || 15, s)); break; }
      case 'flash': this.thrown(s, eye, dir, 22, 0.55, p => this.flash(p, s)); break;
      case 'molly': this.thrown(s, eye, dir, 16, 2.5, p => this.fire(p.x, p.z, s), true); break;
      case 'concuss': this.thrown(s, eye, dir, 17, 1.6, p => this.concuss(p, s), true); break;
      case 'frag': this.thrown(s, eye, dir, 19, 1.8, p => { Combat.explode(p.x, (p.y || World.hAt(p.x, p.z)) + 0.2, p.z, s, ab.r || 5, ab.dmg || 100, ab.name); }, true); break;
      case 'slow': this.thrown(s, eye, dir, 16, 2.5, p => this.field(p.x, p.z, s), true); break;
      case 'reveal': { const p = at(50); this.throwTo(s, eye, p, () => this.pulse(p, s, 14, 4)); break; }
      case 'trap': { const p = at(12); if (!p || Math.hypot(p.x - s.pos.x, p.z - s.pos.z) > 13) { ok = false; break; } this.trap(p.x, p.z, s); break; }
      case 'wall': { const p = at(25); if (!p) { ok = false; break; } this.wall(p.x, p.z, s.isPlayer && !this._dir ? s.yaw : Math.atan2(-dir.x, -dir.z), ab.len || 8, ab.dur || 15, s); break; }
      case 'heal': this.heal(s, ab); break;
      case 'dash': this.dash(s, dir); break;
      case 'stim': for (const o of G.soldiers) if (o.alive && o.team === s.team && Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) < 10) { o.buffT = 8; o.buffK = 1.15; } this.ring(s.pos.x, s.pos.z, 10, s, 0.8); break;
      case 'shield': s.armor = Math.max(s.armor || 0, 50); this.ring(s.pos.x, s.pos.z, 2, s, 0.6); break;
      case 'strike': { const p = at(70); if (!p) { ok = false; break; } const n = ab.n || 3; for (let i = 0; i < n; i++) { const a = i * 2.4, r = n > 1 ? 2.6 : 0; this.strikes.push({ t: G.now + 1.4 + i * 0.35, x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, owner: s, dmg: ab.dmg || 150, r: ab.r || 5, m: this.ring(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, ab.r || 5, s, 1.4 + i * 0.35, 0xff3a2a) }); } break; }
      case 'rampage': s.buffT = 10; s.buffK = 1.25; s.rampT = 10; if (s.isPlayer) { const sl = s.slot(); sl.ammo = sl.st.mag; } break;
      case 'blindAll': for (const e of G.soldiers) if (e.alive && e.team !== s.team && Math.hypot(e.pos.x - s.pos.x, e.pos.z - s.pos.z) < 50 && World.visible(eye.x, eye.y, eye.z, e.pos.x, e.pos.y + 1.5, e.pos.z)) this.blind(e, 3, s); break;
      case 'revealAll': for (const e of G.soldiers) if (e.alive && e.team !== s.team) e.revealT = 8, e.revealBy = s.team; break;
      case 'revive': { const d = G.soldiers.filter(o => !o.alive && o.team === s.team && o !== s && o.deadPos).sort((a, b) => Math.hypot(a.deadPos[0] - s.pos.x, a.deadPos[1] - s.pos.z) - Math.hypot(b.deadPos[0] - s.pos.x, b.deadPos[1] - s.pos.z))[0]; if (!d) { ok = false; break; } Tac.revive(d); break; }
      case 'lockdown': this.locks.push({ x: s.pos.x, z: s.pos.z, t: G.now + 4, owner: s, mesh: this.ring(s.pos.x, s.pos.z, 18, s, 4.2) }); break;
    }
    if (!ok) { if (s.isPlayer) Snd.deny(); return false; }
    if (!Tac.mode.range) { if (key === 'X') s.ult = 0; else s.ch[key]--; }
    if (key !== 'X') { s.cdUntil = s.cdUntil || {}; s.cdUntil[key] = G.now + this.cd(ab) * (Tac.mode.range ? 0.25 : 1); if (key === 'E' && !s.eRegenAt && !Tac.mode.range) s.eRegenAt = G.now + this.regen(ab); }
    s.lastAbT = G.now; if (s.isPlayer) { Snd.tone(520, 900, 0.12, 0.12, 'triangle'); VM.kz = 0.03; }
    if (key === 'X') { HUD.toast((s.isPlayer ? 'Has usado' : s.name + ' usa') + ' ' + ab.name.toUpperCase()); Snd.streak(); }
    return true;
  },
  thrown(s, eye, dir, speed, fuse, cb, land) {
    const p = this.proj.find(q => !q.on); if (!p) return; p.on = true; p.owner = s; p.cb = cb; p.fuse = fuse; p.land = !!land; p.to = null;
    p.p.x = eye.x + dir.x * 0.6; p.p.y = eye.y + dir.y * 0.6; p.p.z = eye.z + dir.z * 0.6; p.v.x = dir.x * speed; p.v.y = dir.y * speed + 3; p.v.z = dir.z * speed;
    p.mesh.material.color.copy(this.col(s)).multiplyScalar(1.6); p.mesh.visible = true;
  },
  // proyectil guiado hasta un punto concreto (humos y dardos): tarda según la distancia
  throwTo(s, eye, to, cb) {
    const p = this.proj.find(q => !q.on); if (!p || !to) { if (cb) cb(); return; } p.on = true; p.owner = s; p.cb = cb; p.to = to; p.from = { x: eye.x, y: eye.y, z: eye.z };
    p.dur = Math.max(0.25, Math.hypot(to.x - eye.x, to.z - eye.z) / 40); p.k = 0; p.mesh.material.color.copy(this.col(s)).multiplyScalar(1.6); p.mesh.visible = true;
  },
  smoke(x, z, r, dur, s) {
    const c = this.col(s).lerp(new THREE.Color(0x9aa3ad), 0.72);
    const m = new THREE.Mesh(this.sg, new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, emissive: c.clone().multiplyScalar(0.35) }));
    const gy = World.hAt(x, z); m.position.set(x, gy + r * 0.62, z); m.scale.set(0.1, 0.1, 0.1); m.renderOrder = 2; this.group.add(m);
    this.smokes.push({ x, y: gy + r * 0.62, z, r, t: dur, max: dur, mesh: m, team: s.team }); Snd.noise(0.6, 900, 200, 0.25);
  },
  // ¿el segmento a→b atraviesa algún humo?
  smoked(ax, ay, az, bx, by, bz) {
    for (const s of this.smokes) {
      const rr = s.r * Math.min(1, (s.max - s.t) * 3 + 0.2) * 0.92; let dx = bx - ax, dy = by - ay, dz = bz - az; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      const lx = s.x - ax, ly = s.y - ay, lz = s.z - az, t = clamp(lx * dx + ly * dy + lz * dz, 0, L), qx = ax + dx * t - s.x, qy = (ay + dy * t - s.y) / 0.85, qz = az + dz * t - s.z;
      if (qx * qx + qy * qy + qz * qz < rr * rr) return true;
    }
    return false;
  },
  flash(p, s) {
    FX.explode(p.x, p.y, p.z, 1.5, true); Snd.stun(Math.hypot(Pl.pos.x - p.x, Pl.pos.z - p.z));
    for (const e of G.soldiers) {
      if (!e.alive || e.team === s.team) continue;
      const ex = e.pos.x, ey = e.pos.y + (e.isPlayer ? e.eyeH : 1.55), ez = e.pos.z, d = Math.hypot(ex - p.x, ey - p.y, ez - p.z); if (d > 40) continue;
      if (!World.visible(p.x, p.y, p.z, ex, ey, ez) || this.smoked(p.x, p.y, p.z, ex, ey, ez)) continue;
      const fy = e.isPlayer ? e.yaw : e.yaw, fx = -Math.sin(fy), fz = -Math.cos(fy), dot = ((p.x - ex) * fx + (p.z - ez) * fz) / Math.max(0.1, Math.hypot(p.x - ex, p.z - ez));
      const k = dot > 0.35 ? 1 : dot > -0.2 ? 0.5 : 0.18; this.blind(e, (0.6 + 1.8 * k) * (d < 12 ? 1 : 0.7), s);
    }
  },
  blind(e, t, s) { if (e.isPlayer) HUD.flash(t); else { e.blindT = Math.max(e.blindT || 0, t); e.vis = false; } if (s && s.isPlayer) { HUD.hitmarker(false, false); Match.award(10, 'Enemigo cegado'); } if (s) s.assistT = G.now; },
  fire(x, z, s) {
    const m = new THREE.Mesh(this.dg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.8, 0.15), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(x, World.hAt(x, z) + 0.04, z); m.scale.setScalar(3.2); this.group.add(m); this.fires.push({ x, z, r: 3.2, t: 7, owner: s, mesh: m, et: 0 }); Snd.boom(Math.hypot(Pl.pos.x - x, Pl.pos.z - z) + 6);
  },
  field(x, z, s) {
    const m = new THREE.Mesh(this.dg, new THREE.MeshBasicMaterial({ color: this.col(s).multiplyScalar(0.9), transparent: true, opacity: 0.35, depthWrite: false })); m.position.set(x, World.hAt(x, z) + 0.04, z); m.scale.setScalar(4); this.group.add(m);
    this.fields.push({ x, z, r: 4, t: 5, owner: s, mesh: m });
  },
  concuss(p, s) {
    FX.explode(p.x, p.y, p.z, 3, true); Snd.stun(Math.hypot(Pl.pos.x - p.x, Pl.pos.z - p.z));
    for (const e of G.soldiers) {
      if (!e.alive || e.team === s.team) continue; const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (d > 6.5 || !World.visible(p.x, p.y + 0.3, p.z, e.pos.x, e.pos.y + 1.2, e.pos.z)) continue;
      if (e.isPlayer) HUD.stun(2.6); else e.stunT = 3; e.slowT = 2.5; if (s.isPlayer) { HUD.hitmarker(false, false); Match.award(10, 'Enemigo aturdido'); }
    }
  },
  pulse(p, s, r, dur) {
    this.ring(p.x, p.z, r, s, 0.9); Snd.tone(1400, 700, 0.3, 0.12, 'sine');
    for (const e of G.soldiers) if (e.alive && e.team !== s.team && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < r && World.visible(p.x, p.y + 0.5, p.z, e.pos.x, e.pos.y + 1.2, e.pos.z)) { e.revealT = dur; e.revealBy = s.team; if (s.isPlayer) HUD.toast('Enemigo revelado'); }
  },
  ring(x, z, r, s, life, hex) {
    const m = new THREE.Mesh(this.rg, new THREE.MeshBasicMaterial({ color: hex ? new THREE.Color(hex) : this.col(s), transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(x, World.hAt(x, z) + 0.06, z); m.scale.setScalar(hex ? r : 0.5); this.group.add(m); this.pulses.push({ mesh: m, t: life, max: life, r, grow: !hex }); return m;
  },
  trap(x, z, s) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 10), new THREE.MeshBasicMaterial({ color: this.col(s).multiplyScalar(1.5), toneMapped: false }));
    g.position.set(x, World.hAt(x, z) + 0.06, z); this.group.add(g); this.traps.push({ x, z, owner: s, mesh: g }); g.visible = s.team === Pl.team;
  },
  wall(x, z, yaw, len, dur, s) {
    const cx = Math.cos(yaw), sz = -Math.sin(yaw), hw = len / 2, th = 0.35, ax = Math.abs(cx) > Math.abs(sz);
    // muro alineado con la rejilla (perpendicular a la vista) para que las colisiones sean exactas
    const w = ax ? len : th * 2, d = ax ? th * 2 : len, b = { x0: x - w / 2, x1: x + w / 2, y0: 0, y1: 3.4, z0: z - d / 2, z1: z + d / 2, tmp: true };
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), new THREE.MeshLambertMaterial({ color: this.col(s).lerp(new THREE.Color(0xdfe8f0), 0.35), transparent: true, opacity: 0.9, emissive: this.col(s).multiplyScalar(0.25) }));
    m.position.set(x, 1.7, z); m.scale.y = 0.05; this.group.add(m); World.boxes.push(b);
    const cells = []; for (let j = Math.floor(b.z0 - 0.42 - World.oz); j <= Math.floor(b.z1 + 0.42 - World.oz); j++) for (let i = Math.floor(b.x0 - 0.42 - World.ox); i <= Math.floor(b.x1 + 0.42 - World.ox); i++) { if (i < 0 || j < 0 || i >= World.gw || j >= World.gh) continue; const k = j * World.gw + i; cells.push([k, World.grid[k]]); World.grid[k] = 1; }
    this.walls.push({ b, mesh: m, t: dur, cells, hp: 800 }); Snd.noise(0.4, 600, 150, 0.3);
  },
  removeWall(w) { const i = World.boxes.indexOf(w.b); if (i >= 0) World.boxes.splice(i, 1); for (const [k, v] of w.cells) World.grid[k] = v; this.group.remove(w.mesh); w.mesh.geometry.dispose(); w.mesh.material.dispose(); },
  heal(s, ab) {
    let t = s; if (ab.ally && s.isPlayer) { const d = s.aimDir(), o = s.eye(); for (const a of G.soldiers) { if (!a.alive || a === s || a.team !== s.team || a.hp >= a.maxHp) continue; const dx = a.pos.x - o.x, dz = a.pos.z - o.z, dd = Math.hypot(dx, dz); if (dd < 14 && (dx * d.x + dz * d.z) / dd > 0.9) { t = a; break; } } }
    else if (ab.ally) { const a = G.soldiers.filter(o => o.alive && o.team === s.team && o.hp < 70 && Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) < 14).sort((p, q) => p.hp - q.hp)[0]; if (a) t = a; }
    t.healT = 3; t.healR = (ab.amt || 50) / 3; if (t !== s && s.isPlayer) HUD.toast('Curando a ' + t.name);
  },
  dash(s, dir) {
    if (s.isPlayer) { const K = Input.keys; let f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), r = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); if (!f && !r) f = 1; const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), l = Math.hypot(f, r), wx = (-sy * f + cy * r) / l, wz = (-cy * f - sy * r) / l; s.vel.x = wx * 17; s.vel.z = wz * 17; s.vel.y = Math.max(s.vel.y, 1.5); s.ground = false; s.dashT = 0.3; Snd.slide(); }
    else { s.dashT = 0.35; s.dashX = dir.x; s.dashZ = dir.z; }
  },
  // se llama cada paso de simulación
  update(dt) {
    const now = G.now;
    const hit = p => { if (p.y < 0.06) return true; for (const b of World.boxes) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y > b.y0 && p.y < b.y1) return true; return false; };
    for (const p of this.proj) {
      if (!p.on) continue;
      if (p.to) { p.k += dt / p.dur; const k = Math.min(1, p.k), q = p.mesh.position; q.set(lerp(p.from.x, p.to.x, k), lerp(p.from.y, p.to.y, k) + Math.sin(k * Math.PI) * 2, lerp(p.from.z, p.to.z, k)); if (k >= 1) { p.on = false; p.mesh.visible = false; if (p.cb) p.cb(); } continue; }
      const q = p.p, v = p.v; v.y -= 18 * dt; let landed = false;
      q.x += v.x * dt; if (hit(q)) { q.x -= v.x * dt; v.x *= -0.4; }
      q.z += v.z * dt; if (hit(q)) { q.z -= v.z * dt; v.z *= -0.4; }
      q.y += v.y * dt; if (hit(q)) { q.y -= v.y * dt; if (v.y < 0) landed = true; v.y *= -0.35; v.x *= 0.6; v.z *= 0.6; }
      p.mesh.position.set(q.x, q.y, q.z);
      if ((p.land && landed) || (p.fuse -= dt) <= 0) { p.on = false; p.mesh.visible = false; if (p.cb) p.cb({ x: q.x, y: Math.max(0.1, q.y), z: q.z }); }
    }
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i]; s.t -= dt; const k = Math.min(1, (s.max - s.t) * 3), f = s.t < 1 ? s.t : 1; s.mesh.scale.set(s.r * (0.2 + 0.8 * k), s.r * 0.85 * (0.2 + 0.8 * k), s.r * (0.2 + 0.8 * k)); s.mesh.material.opacity = f * Math.min(1, k * 1.5); s.mesh.material.transparent = s.mesh.material.opacity < 0.999; s.mesh.material.depthWrite = !s.mesh.material.transparent;
      if (s.t <= 0) { this.group.remove(s.mesh); s.mesh.material.dispose(); this.smokes.splice(i, 1); }
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]; f.t -= dt; f.mesh.material.opacity = 0.4 + Math.sin(now * 13 + i) * 0.12;
      if ((f.et -= dt) <= 0) { f.et = 0.05; const a = Math.random() * 6.28, r = Math.random() * f.r; FX.part('ember', f.x + Math.cos(a) * r, 0.1, f.z + Math.sin(a) * r, rnd(-0.5, 0.5), 2.5 + Math.random() * 2, rnd(-0.5, 0.5), 0.6, 0.12, 0.12, 0.12); }
      for (const e of G.soldiers) if (e.alive && (e.team !== f.owner.team || e === f.owner) && e.pos.y - World.hAt(f.x, f.z) < 1 && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < f.r) Combat.damage(e, 45 * dt * (e === f.owner ? 0.5 : 1), f.owner, { head: false, wid: 'Fuego', dist: 0, expl: true, quiet: true });
      if (f.t <= 0) { this.group.remove(f.mesh); f.mesh.material.dispose(); this.fires.splice(i, 1); }
    }
    for (let i = this.fields.length - 1; i >= 0; i--) { const f = this.fields[i]; f.t -= dt; for (const e of G.soldiers) if (e.alive && e.team !== f.owner.team && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < f.r) e.slowT = 0.3; if (f.t <= 0) { this.group.remove(f.mesh); f.mesh.material.dispose(); this.fields.splice(i, 1); } }
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i]; for (const e of G.soldiers) if (e.alive && e.team !== t.owner.team && Math.hypot(e.pos.x - t.x, e.pos.z - t.z) < 1.7) {
        e.revealT = 5; e.revealBy = t.owner.team; e.slowT = 2.5; Snd.tone(1800, 1800, 0.25, 0.15, 'square'); if (t.owner.team === Pl.team) HUD.toast('Trampa activada: enemigo revelado'); if (e.isPlayer) HUD.toast('¡Has pisado una trampa!');
        this.group.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); this.traps.splice(i, 1); break;
      }
    }
    for (let i = this.walls.length - 1; i >= 0; i--) { const w = this.walls[i]; w.t -= dt; w.mesh.scale.y = Math.min(1, w.mesh.scale.y + dt * 4); if (w.t <= 0) { this.removeWall(w); this.walls.splice(i, 1); } }
    for (let i = this.pulses.length - 1; i >= 0; i--) { const p = this.pulses[i]; p.t -= dt; const k = 1 - p.t / p.max; if (p.grow) p.mesh.scale.setScalar(0.5 + k * p.r); p.mesh.material.opacity = 0.85 * (p.grow ? 1 - k : 0.4 + 0.4 * Math.sin(now * 12)); if (p.t <= 0) { this.group.remove(p.mesh); p.mesh.material.dispose(); this.pulses.splice(i, 1); } }
    for (let i = this.strikes.length - 1; i >= 0; i--) { const s = this.strikes[i]; if (now < s.t) continue; this.strikes.splice(i, 1); Combat.explode(s.x, World.hAt(s.x, s.z) + 0.2, s.z, s.owner, s.r, s.dmg, 'Definitiva'); }
    for (let i = this.locks.length - 1; i >= 0; i--) {
      const l = this.locks[i]; if (now < l.t) continue; this.locks.splice(i, 1); FX.explode(l.x, 0.5, l.z, 6, true); Snd.stun(Math.hypot(Pl.pos.x - l.x, Pl.pos.z - l.z));
      for (const e of G.soldiers) if (e.alive && e.team !== l.owner.team && Math.hypot(e.pos.x - l.x, e.pos.z - l.z) < 18) { if (e.isPlayer) HUD.stun(4); else e.stunT = 5; e.slowT = 5; }
    }
    // estados temporales de cada soldado
    for (const s of G.soldiers) {
      if (!s.alive) continue;
      if (s.healT > 0) { s.healT -= dt; s.hp = Math.min(s.maxHp, s.hp + s.healR * dt); }
      if (s.blindT > 0) s.blindT -= dt; if (s.slowT > 0) s.slowT -= dt; if (s.revealT > 0) s.revealT -= dt; if (s.buffT > 0) s.buffT -= dt; if (s.rampT > 0) s.rampT -= dt;
      if (s.dashT > 0) s.dashT -= dt;
      // la habilidad gratuita se recarga sola con el tiempo
      if (s.eRegenAt && G.now >= s.eRegenAt) { const ab = this.def(s, 'E'); if (ab && s.ch.E < ab.max) { s.ch.E++; if (s.isPlayer) { Snd.tone(900, 1300, 0.12, 0.08, 'triangle'); } } s.eRegenAt = ab && s.ch.E < ab.max ? G.now + this.regen(ab) : 0; }
    }
  },
};
