/* ===== Fase 5: habilidades y efectos =====
   · Humo: capas (malla con ruido posterizado + "bocanadas" pintadas en el borde), aparece con un golpe y crece,
     se mezcla con el color del patrocinador, se deshace con borde de tinta y tapa la vista a todos (IA y minimapa usan
     World.sees). Se usa una reserva fija de humos (nada de crear y tirar materiales en cada uso).
   · Fuego: lenguas de fuego en 3 tonos, ascuas, líneas de calor, anillo que marca la zona de daño y se apaga con humo.
   · Destello: estrella de cómic y, si te ciega, pantalla blanca con la imagen congelada del último fotograma.
   · Muro, dron, sensor y cura: forma y color de equipo propios y sonido propio.
   · Lanzables: mientras mantienes la tecla ves la parábola y dónde cae; al soltar, animación de lanzar en primera persona. */
const HAB = {
  _v: [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3()), _Y: new THREE.Vector3(0, 1, 0),
  THROW: { frag: 19, flash: 22, molly: 16, concuss: 17, slow: 16 }, GUIDED: { smoke: 45, reveal: 50, drone: 40 },
  tex: {},
  // ---------- texturas pintadas ----------
  // bocanada pintada: unión de círculos con contorno de tinta y 3 tonos (luz arriba a la izquierda, sombra abajo)
  puffTex() {
    if (this.tex.puff) return this.tex.puff; const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const C = [[64, 70, 40], [44, 62, 26], [84, 60, 28], [62, 44, 26]], cloud = (grow, col) => { x.fillStyle = col; for (const [cx, cy, r] of C) { x.beginPath(); x.arc(cx, cy, r + grow, 0, 7); x.fill(); } };
    cloud(5, '#2a2236'); cloud(0, '#b4bac4');
    x.save(); x.beginPath(); for (const [cx, cy, r] of C) { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, 7); } x.clip();
    x.fillStyle = '#d6dbe2'; for (const [cx, cy, r] of C) { x.beginPath(); x.arc(cx - r * 0.18, cy - r * 0.2, r * 0.82, 0, 7); x.fill(); }
    x.fillStyle = '#f2f4f7'; for (const [cx, cy, r] of C) { x.beginPath(); x.arc(cx - r * 0.32, cy - r * 0.36, r * 0.45, 0, 7); x.fill(); } x.restore();
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return (this.tex.puff = t);
  },
  plusTex() { if (this.tex.plus) return this.tex.plus; const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.fillStyle = '#1f1a2a'; x.fillRect(20, 6, 24, 52); x.fillRect(6, 20, 52, 24); x.fillStyle = '#ffffff'; x.fillRect(25, 11, 14, 42); x.fillRect(11, 25, 42, 14); const t = new THREE.CanvasTexture(cv); return (this.tex.plus = t); },
  heatTex() { if (this.tex.heat) return this.tex.heat; const S = 64, cv = document.createElement('canvas'); cv.width = S; cv.height = S * 2; const x = cv.getContext('2d'); x.strokeStyle = 'rgba(255,240,210,0.55)'; x.lineWidth = 2; for (const ox of [14, 32, 50]) { x.beginPath(); for (let y = 0; y <= S * 2; y += 4) { const px = ox + Math.sin(y * 0.12 + ox) * 5; y ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke(); } const t = new THREE.CanvasTexture(cv); t.wrapT = THREE.RepeatWrapping; return (this.tex.heat = t); },
  dashRing(n) { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, a1 = (i + 0.55) / n * 6.283; for (const [a, b] of [[a0, a1]]) { const s = 10; for (let k = 0; k < s; k++) { const u0 = a + (b - a) * k / s, u1 = a + (b - a) * (k + 1) / s; p.push(Math.cos(u0) * 0.96, 0, Math.sin(u0) * 0.96, Math.cos(u0), 0, Math.sin(u0), Math.cos(u1), 0, Math.sin(u1), Math.cos(u0) * 0.96, 0, Math.sin(u0) * 0.96, Math.cos(u1), 0, Math.sin(u1), Math.cos(u1) * 0.96, 0, Math.sin(u1) * 0.96); } } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; },

  // ---------- humo ----------
  pool: [],
  smokeObj() {
    let o = this.pool.find(q => !q.used); if (o) return o;
    const mesh = new THREE.Mesh(VFXC.cluster(11, 9), Ink.soft(VFXC.smokeMat(new THREE.Color(1, 1, 1)))); ESTILO.hull(mesh, 2.0);
    const hull = mesh.children.find(c => c.userData.isHull), sp = [];
    for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puffTex(), color: 0xffffff, transparent: true, alphaTest: 0.5, depthWrite: true })); s.userData = { a: i / 12 * 6.283 + Math.random() * 0.3, h: 0.15 + Math.random() * 0.75, sz: 0.26 + Math.random() * 0.16, sp: (Math.random() - 0.5) * 0.3 }; sp.push(s); }
    o = { mesh, hull, sp, used: false }; this.pool.push(o); return o;
  },
  smoke(x, z, r, dur, s) {
    const o = this.smokeObj(), col = Abil.col(s).lerp(VFXC.lc(ESTILO.vfx.humoAbil), 0.8), gy = World.hAt(x, z), m = o.mesh; o.used = true;
    m.material.color.copy(col); m.material.userData.dis.value = 1; m.position.set(x, gy + r * 0.62, z); m.scale.setScalar(0.05); m.rotation.y = Math.random() * 6.28; m.visible = true; m.renderOrder = 2; Abil.group.add(m);
    for (const sp of o.sp) { sp.material.color.copy(col).multiplyScalar(1.05); sp.material.opacity = 1; Abil.group.add(sp); sp.visible = true; }
    const S = { x, y: gy + r * 0.62, z, r, t: dur, max: dur, mesh: m, hull: o.hull, team: s.team, obj: o };
    Abil.smokes.push(S);
    // golpe al aparecer: bocanadas que salen disparadas y sonido de "puf" + siseo
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; FX.puff(x + Math.cos(a) * 0.4, gy + 0.6, z + Math.sin(a) * 0.4, 0.3, 1.6, 0.7, 0.55, col.getHex(), 1.2); }
    const dp = Math.hypot(Pl.pos.x - x, Pl.pos.z - z), a = 1 / (1 + dp * dp / 300); Snd.nz && Snd.nz(0.35, 700, 160, 0.3 * a, 0, 'lowpass'); Snd.nz && Snd.nz(1.4, 5200, 2600, 0.05 * a, 0, 'highpass', 0.1);
    return S;
  },
  smokeUpdate(S, dt) {
    const m = S.mesh, el = S.max - S.t, back = k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }; // aparece pasándose un poco y se asienta
    const k = Math.min(1, el * 2.2), g = back(k), sc = S.r * Math.max(0.05, g), dis = S.t < 1.1 ? clamp(1 - S.t / 1.1, 0, 1) : el < 0.25 ? 0.6 * (1 - el / 0.25) : 0;
    m.scale.set(sc, sc * 0.85, sc); m.material.userData.dis.value = dis; m.material.transparent = false; m.material.depthWrite = true; m.material.opacity = 1;
    const cam = Game.cam && Game.cam.position; if (S.hull) S.hull.visible = dis < 0.04 && (!cam || Math.hypot(cam.x - S.x, (cam.y - S.y) / 0.85, cam.z - S.z) > S.r * 1.08);
    S.obj.sp.forEach((sp, i) => { const u = sp.userData; u.a += u.sp * dt; const top = u.h > 0.7, rr = S.r * (top ? 0.45 : 0.78) * g, h = S.y - S.r * 0.62 + S.r * (0.2 + u.h) * g * 0.85; sp.position.set(S.x + Math.cos(u.a) * rr, h, S.z + Math.sin(u.a) * rr); const z = S.r * u.sz * g * (1 - dis) * (1 + 0.05 * Math.sin(G.now * 2 + i)); sp.scale.set(z, z, 1); sp.visible = z > 0.05; sp.material.rotation = u.a * 0.3; });
  },
  smokeFree(S) { const o = S.obj; o.used = false; Abil.group.remove(S.mesh); for (const sp of o.sp) Abil.group.remove(sp); },

  // ---------- fuego ----------
  fireExtra(f) {
    const g = new THREE.Group(), y = World.hAt(f.x, f.z);
    const ring = new THREE.Mesh(this._ring || (this._ring = this.dashRing(18)), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.7, 0.2), transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    ring.scale.setScalar(f.r); ring.position.y = 0.05; g.add(ring);
    const hz = []; for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.heatTex().clone(), transparent: true, opacity: 0.35, depthWrite: false })); sp.material.map.needsUpdate = true; sp.material.map.wrapT = THREE.RepeatWrapping; sp.material.map.repeat.set(1, 0.5); sp.center.set(0.5, 0); const a = i / 3 * 6.283; sp.position.set(Math.cos(a) * f.r * 0.35, 0.6, Math.sin(a) * f.r * 0.35); sp.scale.set(1.2, 2.2, 1); g.add(sp); hz.push(sp); }
    g.position.set(f.x, y, f.z); Abil.group.add(g); f.extra = g; f.ring = ring; f.haze = hz;
  },
  // ---------- muro: rejilla hexagonal brillante del color del equipo ----------
  hexTex() { if (this.tex.hex) return this.tex.hex; const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; const r = 16, h = r * Math.sqrt(3); for (let j = -1; j < 6; j++) for (let i = -1; i < 6; i++) { const cx = i * r * 3 + (j % 2 ? r * 1.5 : 0), cy = j * h / 2; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * 6.283; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke(); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return (this.tex.hex = t); },

  // ---------- dron explorador ----------
  drones: [],
  droneMesh(col) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.24), Toon.mat({ color: 0x2a2e36 })), top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.16), Toon.mat({ color: col }));
    top.position.y = 0.07; g.add(body, top); const lm = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2), toneMapped: false });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), lm); eye.position.set(0, -0.02, -0.13); g.add(eye); g.userData.rot = [];
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.03), Toon.mat({ color: 0x1c1f25 })); arm.position.set(sx * 0.17, 0.02, sz * 0.13); arm.rotation.y = sx * sz * 0.6; g.add(arm); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 16), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.3), transparent: true, opacity: 0.55, toneMapped: false })); r.position.set(sx * 0.25, 0.05, sz * 0.19); g.add(r); g.userData.rot.push(r); }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.6), transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.y = -0.8; cone.scale.set(0.9, 1.6, 0.9); g.add(cone); g.userData.cone = cone;
    ESTILO.hull(g, 1.6, o => o === body || o === top); return g;
  },
  drone(s, eye, dir) {
    const col = Abil.col(s), m = this.droneMesh(col), fl = Math.hypot(dir.x, dir.z) || 1, d = { owner: s, team: s.team, x: eye.x + dir.x / fl * 0.6, y: Math.max(eye.y - 0.25, World.hAt(eye.x, eye.z) + 1.4), z: eye.z + dir.z / fl * 0.6, dx: dir.x / fl, dz: dir.z / fl, t: 6, pt: 0.4, hp: 40, mesh: m };
    m.position.set(d.x, d.y, d.z); m.rotation.y = Math.atan2(-d.dx, -d.dz); Abil.group.add(m); this.drones.push(d);
    // zumbido: oscilador propio cuyo volumen depende de la distancia
    if (Snd.ctx) { const c = Snd.ctx, o = c.createOscillator(), o2 = c.createOscillator(), gn = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 118; o2.type = 'square'; o2.frequency.value = 236.5; gn.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; o.connect(f); o2.connect(f); f.connect(gn); gn.connect(Snd.master); o.start(); o2.start(); d.snd = { o, o2, gn }; }
    return d;
  },
  droneEnd(d, shot) {
    const i = this.drones.indexOf(d); if (i >= 0) this.drones.splice(i, 1); Abil.group.remove(d.mesh);
    if (d.snd) { try { d.snd.gn.gain.value = 0; d.snd.o.stop(); d.snd.o2.stop(); } catch (e) { } }
    if (shot) { FX.burst(d.x, d.y, d.z, 6, 'spark', 4); if (typeof VFXC !== 'undefined') VFXC.star(d.x, d.y, d.z, 0.5, 0.1, 0xfff1b0); Snd.tone(900, 200, 0.25, 0.15, 'square'); }
  },
  droneUpdate(dt) {
    for (const d of this.drones.slice()) {
      d.t -= dt; const nx = d.x + d.dx * 7 * dt, nz = d.z + d.dz * 7 * dt; if (!World.blocked(nx, nz) && World.ray(d.x, d.y, d.z, d.dx, 0, d.dz, 0.5) >= 0.5) { d.x = nx; d.z = nz; } // choca y se queda flotando
      const fy = World.hAt(d.x, d.z) + 1.6; d.y += (fy - d.y) * Math.min(1, dt * 3);
      d.mesh.position.set(d.x, d.y + Math.sin(G.now * 6) * 0.04, d.z); d.mesh.rotation.z = Math.sin(G.now * 3) * 0.08; for (const r of d.mesh.userData.rot) r.rotation.y += dt * 60;
      const cn = d.mesh.userData.cone; cn.material.opacity = 0.1 + 0.08 * Math.max(0, Math.sin(G.now * 8));
      if ((d.pt -= dt) <= 0) { d.pt = 1; Abil.ring(d.x, d.z, 7, d.owner, 0.6); for (const e of G.soldiers) if (e.alive && e.team !== d.team && Math.hypot(e.pos.x - d.x, e.pos.z - d.z) < 7 && World.sees(d.x, d.y, d.z, e.pos.x, e.pos.y + 1.2, e.pos.z)) { e.revealT = Math.max(e.revealT || 0, 2.5); e.revealBy = d.team; } if (Math.hypot(Pl.pos.x - d.x, Pl.pos.z - d.z) < 30) Snd.tone(1600, 1200, 0.08, 0.05, 'sine'); }
      if (d.snd) { const dp = Math.hypot(Pl.pos.x - d.x, Pl.pos.y + 1.5 - d.y, Pl.pos.z - d.z); d.snd.gn.gain.value = 0.05 / (1 + dp * dp / 30); }
      if (d.t <= 0 || d.hp <= 0) this.droneEnd(d, d.hp <= 0);
    }
  },
  // ---------- curación: cruces que suben y anillo ----------
  heals: [],
  healFx(s) {
    for (let i = 0; i < 5; i++) { let sp = this.heals.find(h => !h.visible); if (!sp) { sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.plusTex(), color: new THREE.Color(0.55, 2.0, 0.6), transparent: true, depthWrite: false, toneMapped: false })); this.heals.push(sp); Abil.group.add(sp); } sp.visible = true; const a = Math.random() * 6.28; sp.position.set(s.pos.x + Math.cos(a) * 0.45, s.pos.y + 0.4 + Math.random() * 0.8, s.pos.z + Math.sin(a) * 0.45); sp.scale.setScalar(0.22); sp.userData = { t: 0.8 + Math.random() * 0.5, v: 0.9 + Math.random() * 0.5 }; }
  },
  healUpdate(dt) { for (const sp of this.heals) { if (!sp.visible) continue; const u = sp.userData; if ((u.t -= dt) <= 0) { sp.visible = false; continue; } sp.position.y += u.v * dt; sp.material.opacity = Math.min(1, u.t * 2); } },

  // ---------- previsualización de la parábola y animación de lanzar ----------
  aimK: null, dotsN: 48,
  preview() {
    if (!this.dots) { const g = new THREE.SphereGeometry(0.06, 8, 6); this.dots = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthTest: false, transparent: true, opacity: 0.9 }), this.dotsN); this.dots.frustumCulled = false; this.dots.renderOrder = 998; this.land = new THREE.Mesh(this.dashRing(12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); this.land.renderOrder = 998; Abil.group.add(this.dots, this.land); }
    const k = this.aimK, on = !!k && Pl.alive; this.dots.visible = this.land.visible = on; if (!on) return;
    const ab = Abil.def(Pl, k), col = Abil.col(Pl).multiplyScalar(1.6); this.dots.material.color.copy(col); this.land.material.color.copy(col);
    const pts = this.path(Pl, ab), M = this._m || (this._m = new THREE.Matrix4()), Z = new THREE.Matrix4().makeScale(0, 0, 0), n = Math.min(this.dotsN, pts.length);
    for (let i = 0; i < this.dotsN; i++) { if (i < n) { const p = pts[i], e = Pl.eye(), dd = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z), s = (0.45 + dd * 0.07) * (i < 2 ? 0 : 1); M.makeScale(s, s, s).setPosition(p.x, p.y, p.z); this.dots.setMatrixAt(i, M); } else this.dots.setMatrixAt(i, Z); }
    this.dots.instanceMatrix.needsUpdate = true; const L = pts[pts.length - 1]; if (L) { this.land.position.set(L.x, World.hAt(L.x, L.z) + 0.06, L.z); this.land.scale.setScalar(ab.r || (ab.kind === 'smoke' ? ab.r || 4.6 : ab.kind === 'molly' ? 3.2 : 1.2)); this.land.rotation.y = G.now; }
  },
  // la misma física que el proyectil de verdad (gravedad 18, rebotes) o la parábola guiada de humos y dardos
  path(s, ab) {
    const eye = s.eye(), dir = s.aimDir(), pts = [];
    if (this.GUIDED[ab.kind]) {
      const to = Abil.aimPoint(s, this.GUIDED[ab.kind]); if (!to) return pts; if (ab.kind === 'drone') { for (let i = 0; i <= 24; i++) { const t = i / 24, fl = Math.hypot(dir.x, dir.z) || 1; pts.push({ x: eye.x + dir.x / fl * 42 * t, y: eye.y - 0.25, z: eye.z + dir.z / fl * 42 * t }); } return pts; }
      for (let i = 0; i <= 30; i++) { const k = i / 30; pts.push({ x: lerp(eye.x, to.x, k), y: lerp(eye.y, to.y, k) + Math.sin(k * Math.PI) * 2, z: lerp(eye.z, to.z, k) }); } return pts;
    }
    const sp = this.THROW[ab.kind] || 18, q = { x: eye.x + dir.x * 0.6, y: eye.y + dir.y * 0.6, z: eye.z + dir.z * 0.6 }, v = { x: dir.x * sp, y: dir.y * sp + 3, z: dir.z * sp }, land = ab.kind !== 'flash', fuse = { flash: 0.55, molly: 2.5, concuss: 1.6, frag: 1.8, slow: 2.5 }[ab.kind] || 2;
    const hit = p => { if (p.y < World.hAt(p.x, p.z) + 0.06) return true; for (const b of World.boxes) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y > b.y0 && p.y < b.y1) return true; return false; };
    const dt = 1 / 60; for (let t = 0; t < fuse; t += dt) { v.y -= 18 * dt; let landed = false; q.x += v.x * dt; if (hit(q)) { q.x -= v.x * dt; v.x *= -0.4; } q.z += v.z * dt; if (hit(q)) { q.z -= v.z * dt; v.z *= -0.4; } q.y += v.y * dt; if (hit(q)) { q.y -= v.y * dt; if (v.y < 0) landed = true; v.y *= -0.35; v.x *= 0.6; v.z *= 0.6; } if (((t / dt) | 0) % 2 === 0) pts.push({ x: q.x, y: q.y, z: q.z }); if (land && landed) break; }
    return pts;
  },
  press(s, key) {
    const ab = Abil.def(s, key); if (!ab) return Abil.use(s, key);
    const throwable = this.THROW[ab.kind] || this.GUIDED[ab.kind]; if (!throwable) return Abil.use(s, key);
    if (this.aimK === key) return; if (!Abil.ready(s, key)) { Snd.deny(); return; } this.aimK = key; this.aimT = G.now; Snd.tone(700, 900, 0.05, 0.06, 'triangle');
  },
  release(s, key) { if (this.aimK !== key) return; this.aimK = null; if (Abil.use(s, key)) { this.throwT = 0.32; Snd.nz && Snd.nz(0.16, 1800, 500, 0.12, 0, 'bandpass'); } },
  cancel() { this.aimK = null; },
};
// ---------- destello: imagen congelada que se desvanece ----------
const AFT = {
  cv: null, want: false, t: 0, max: 1,
  init() { if (this.cv) return; const c = this.cv = document.createElement('canvas'); c.id = 'afterimg'; Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 6, opacity: 0, mixBlendMode: 'multiply', filter: 'grayscale(1) contrast(1.6) brightness(1.15)' }); document.body.appendChild(c); },
  capture(r) { this.init(); const src = r.domElement, c = this.cv, w = Math.max(2, src.width >> 1), h = Math.max(2, src.height >> 1); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } try { c.getContext('2d').drawImage(src, 0, 0, w, h); } catch (e) { } },
  update(dt) { if (!this.cv) return; if (this.t > 0) { this.t -= dt; this.cv.style.opacity = (clamp(this.t / this.max, 0, 1) * 0.85).toFixed(3); } else if (this.cv.style.opacity !== '0') this.cv.style.opacity = 0; },
};
{
  // ---------- enganches ----------
  // visión: una sola función para "¿se ven?" (pared y humo); la usan la IA, el minimapa y cualquier comprobación de red
  World.sees = function (ax, ay, az, bx, by, bz) { return this.visible(ax, ay, az, bx, by, bz) && !Abil.smoked(ax, ay, az, bx, by, bz); };
  // humo con reserva y capas
  Abil.smoke = function (x, z, r, dur, s) { return HAB.smoke(x, z, r, dur, s); };
  const fire0 = Abil.fire.bind(Abil); Abil.fire = function (x, z, s) { const r = fire0(x, z, s); HAB.fireExtra(this.fires[this.fires.length - 1]); return r; };
  const wall0 = Abil.wall.bind(Abil);
  Abil.wall = function (x, z, yaw, len, dur, s) {
    const r = wall0(x, z, yaw, len, dur, s), w = this.walls[this.walls.length - 1], col = this.col(s);
    const hm = new THREE.MeshBasicMaterial({ map: HAB.hexTex(), color: col.clone().multiplyScalar(1.8), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); hm.map = HAB.hexTex(); const gw = w.mesh.geometry.parameters, hx = new THREE.Mesh(w.mesh.geometry, hm); hx.scale.setScalar(1.01); hm.map.repeat.set(Math.max(gw.width, gw.depth) / 2.5, gw.height / 2.5); w.mesh.add(hx); w.hex = hx;
    Snd.tone(220, 660, 0.45, 0.12, 'sawtooth'); Snd.tone(1320, 1760, 0.3, 0.05, 'sine', 0, 0.35); return r;
  };
  const trap0 = Abil.trap.bind(Abil);
  Abil.trap = function (x, z, s) {
    const r = trap0(x, z, s), t = this.traps[this.traps.length - 1], col = this.col(s), y = World.hAt(x, z);
    // sensor: disco con anillo que late y un abanico de láser a ras de suelo (solo lo ve su equipo)
    const g = new THREE.Group(); g.position.set(x, y, z); const rg = new THREE.Mesh(HAB._ring || (HAB._ring = HAB.dashRing(18)), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.6), transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); rg.scale.setScalar(1.7); rg.position.y = 0.03; g.add(rg);
    const lz = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24, 0, 0.5), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2), transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); lz.rotation.x = -Math.PI / 2; lz.position.y = 0.06; g.add(lz);
    g.visible = s.team === Pl.team; this.group.add(g); t.fx = g; t.lz = lz; Snd.tone(1200, 1200, 0.06, 0.08, 'square'); Snd.tone(1600, 1600, 0.06, 0.08, 'square', 0, 0.09); return r;
  };
  const heal0 = Abil.heal.bind(Abil); Abil.heal = function (s, ab) { const r = heal0(s, ab); const t = G.soldiers.find(o => o.healT >= 2.99) || s; HAB.healFx(t); const dp = Math.hypot(Pl.pos.x - t.pos.x, Pl.pos.z - t.pos.z); if (dp < 25) { Snd.tone(660, 880, 0.25, 0.08, 'sine'); Snd.tone(990, 1320, 0.3, 0.06, 'sine', 0, 0.15); } return r; };
  // dron explorador: lo lanza Lince Óptica (C)
  const L = D.agentById.lince; if (L) { const i = L.ab.findIndex(a => a.key === 'C'); if (i >= 0) L.ab[i] = Object.assign(L.ab[i], { name: 'Dron explorador', kind: 'drone', desc: 'Dron que vuela hacia donde miras durante 6 s y revela a los enemigos cerca de su ruta. Se puede derribar.' }); }
  Abil.CD.drone = 14; Abil.REGEN.drone = 40;
  const use0 = Abil.use.bind(Abil);
  Abil.use = function (s, key, tgt) {
    const ab = this.def(s, key); if (!ab || ab.kind !== 'drone') return use0(s, key, tgt);
    if (!this.ready(s, key)) { if (s.isPlayer) Snd.deny(); return false; }
    const eye = this._eye || (s.isPlayer ? s.eye() : { x: s.pos.x, y: s.pos.y + 1.5, z: s.pos.z }), dir = this._dir || (s.isPlayer ? s.aimDir() : tgt ? (() => { const dx = tgt.x - eye.x, dz = tgt.z - eye.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, y: 0, z: dz / l }; })() : { x: -Math.sin(s.yaw), y: 0, z: -Math.cos(s.yaw) });
    HAB.drone(s, eye, dir); if (!Tac.mode.range) s.ch[key]--; s.cdUntil = s.cdUntil || {}; s.cdUntil[key] = G.now + this.cd(ab) * (Tac.mode.range ? 0.25 : 1); s.lastAbT = G.now; if (s.isPlayer) Snd.tone(520, 900, 0.12, 0.12, 'triangle'); return true;
  };
  // los disparos pueden derribar drones enemigos
  const ts = Combat.tshot; Combat.tshot = function (shooter, o, d) {
    for (const dr of HAB.drones) { if (dr.team === shooter.team) continue; const lx = dr.x - o.x, ly = dr.y - o.y, lz = dr.z - o.z, tc = lx * d.x + ly * d.y + lz * d.z; if (tc < 0) continue; const d2 = lx * lx + ly * ly + lz * lz - tc * tc; if (d2 < 0.35 * 0.35 && World.ray(o.x, o.y, o.z, d.x, d.y, d.z, tc) >= tc - 0.1) { dr.hp -= 40; if (shooter.isPlayer) HUD.hitmarker(false, dr.hp <= 0); } }
    return ts.apply(this, arguments);
  };
  const upd0 = Abil.update.bind(Abil);
  Abil.update = function (dt) {
    // humos: los de la reserva se devuelven aquí (la función original no debe tocar sus materiales)
    for (let i = this.smokes.length - 1; i >= 0; i--) { const S = this.smokes[i]; if (!S.obj) continue; S.t -= dt; HAB.smokeUpdate(S, dt); if (S.t <= 0) { HAB.smokeFree(S); this.smokes.splice(i, 1); } }
    const own = this.smokes; this.smokes = own.filter(S => !S.obj); const pooled = own.filter(S => S.obj);
    // fuego que toca humo se apaga con vapor y siseo
    for (const f of this.fires) for (const S of pooled) if (f.t > 0.35 && S.max - S.t > 0.3 && Math.hypot(f.x - S.x, f.z - S.z) < S.r + f.r * 0.4) { f.t = 0.35; for (let k = 0; k < 8; k++) FX.puff(f.x + rnd(-1, 1) * f.r * 0.6, World.hAt(f.x, f.z) + 0.3, f.z + rnd(-1, 1) * f.r * 0.6, 0.3, 1.4, 0.9, 0.6, 0xf2f4f6, 1.4); const dp = Math.hypot(Pl.pos.x - f.x, Pl.pos.z - f.z); Snd.nz && Snd.nz(1.0, 7000, 3000, 0.12 / (1 + dp * dp / 200), 0, 'highpass'); }
    const fires = this.fires.slice(); upd0(dt);
    this.smokes = this.smokes.concat(pooled);
    for (const f of fires) { if (!f.extra) continue; if (!this.fires.includes(f)) { this.group.remove(f.extra); continue; } const k = clamp(f.t / 0.7, 0, 1); f.ring.material.opacity = 0.9 * k * (0.75 + 0.25 * Math.sin(G.now * 9)); f.ring.rotation.y += dt * 0.4; for (const h of f.haze) { h.material.map.offset.y -= dt * 0.6; h.material.opacity = 0.32 * k; } }
    for (const w of this.walls) if (w.hex) { w.hex.material.map.offset.y -= dt * 0.12; w.hex.material.opacity = 0.35 + 0.2 * Math.sin(G.now * 4); }
    for (const t of this.traps) if (t.fx) { t.fx.visible = t.owner.team === Pl.team; t.lz.rotation.z += dt * 2.2; t.fx.children[0].material.opacity = 0.35 + 0.3 * Math.max(0, Math.sin(G.now * 5)); }
    HAB.droneUpdate(dt); HAB.healUpdate(dt);
    for (const s of G.soldiers) if (s.alive && s.healT > 0 && (s._hfx = (s._hfx || 0) - dt) <= 0) { s._hfx = 0.45; HAB.healFx(s); }
  };
  // sensores que se disparan: también se quita su efecto
  const reset0 = Abil.reset.bind(Abil);
  Abil.reset = function () {
    for (const S of this.smokes) if (S.obj) HAB.smokeFree(S); this.smokes = this.smokes.filter(S => !S.obj);
    for (const f of this.fires) if (f.extra) this.group.remove(f.extra); for (const t of this.traps) if (t.fx) this.group.remove(t.fx);
    for (const d of HAB.drones.slice()) HAB.droneEnd(d); HAB.aimK = null;
    return reset0();
  };
  const tu = Abil.update; // quita el efecto del sensor cuando se activa
  Abil.update = function (dt) { const before = this.traps.slice(), r = tu.call(this, dt); for (const t of before) if (!this.traps.includes(t) && t.fx) this.group.remove(t.fx); return r; };
  // destello: pantalla blanca con la imagen del último fotograma
  const fl0 = HUD.flash.bind(HUD); HUD.flash = function (t) { const r = fl0(t); AFT.want = true; AFT.t = AFT.max = Math.min(3, t + 0.6); return r; };
  const rn = Game.render.bind(Game); Game.render = function (dt) { const r = rn(dt); if (AFT.want) { AFT.want = false; AFT.capture(this.renderer); } AFT.update(dt || 0.016); return r; };
  // teclas: mantener = apuntar con parábola; soltar = lanzar
  addEventListener('keyup', e => { if (['KeyC', 'KeyQ', 'KeyE', 'KeyX'].includes(e.code) && G.state === 'playing' && Tac.on) HAB.release(Pl, e.code.slice(3)); });
  const pu = Pl.update; Pl.update = function (dt) { const r = pu.apply(this, arguments); if (HAB.aimK && (!this.alive || HUD.buyOpen)) HAB.cancel(); HAB.preview(); if (HAB.throwT > 0) HAB.throwT -= dt; return r; };
  // primera persona: el arma baja mientras apuntas el lanzamiento y la mano izquierda lleva el objeto; al soltar, lo lanza
  const vu = VM.update; VM.update = function (dt) {
    const r = vu.apply(this, arguments), m = this.model; if (!m || (Pl.hand && Pl.hand !== 'gun')) return r;
    const aim = !!HAB.aimK, th = HAB.throwT > 0 ? HAB.throwT / 0.32 : 0; HAB.vmK = (HAB.vmK || 0) + ((aim || th > 0 ? 1 : 0) - (HAB.vmK || 0)) * Math.min(1, dt * 12);
    const k = HAB.vmK; if (k > 0.002) { m.position.y -= 0.3 * k; m.position.x += 0.05 * k; m.rotation.x -= 0.6 * k; }
    // objeto en la mano izquierda (bote del color del patrocinador)
    if (!HAB.item) { HAB.item = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12), Toon.mat({ color: 0xffffff })); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); cap.position.y = 0.035; HAB.item.add(cap); ESTILO.hull(HAB.item, ESTILO.contorno.arma); this.root.add(HAB.item); }
    const it = HAB.item, show = (aim || th > 0.45) && k > 0.3; it.visible = show;
    if (show) { const c = Abil.col(Pl); it.material.color.copy(c); it.children[0].material.color.copy(c).multiplyScalar(1.8); const wind = aim ? Math.min(1, (G.now - HAB.aimT) / 0.15) : 1, fw = th > 0 ? 1 - th : 0;
      it.position.set(-0.15 + 0.1 * fw, -0.15 + 0.06 * wind - 0.1 * fw, -0.42 - 0.35 * fw); it.rotation.set(0.4 + G.now * (aim ? 0 : 8), 0, 0.3);
      // la mano izquierda sujeta el bote (si existe el brazo de primera persona)
      if (this.L && this.L.h.root.parent === this.root) { this.L.h.root.position.copy(it.position).add(new THREE.Vector3(-0.03, -0.035, 0.055)); Hands.orient(this.L.h, new THREE.Vector3(-0.6, -0.6, 0.4), new THREE.Vector3(0.2, 0.9, -0.3), this.L.h.root.quaternion); this.L.h.root.updateMatrixWorld(true); const W = new THREE.Vector3(); this.L.h.root.getWorldPosition(W); VMA.arm(this.L, VMA.SH.L, W, VMA.POLE.L); } }
    return r;
  };
}
