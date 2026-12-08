/* ===== Jugador, entrada y arma en primera persona ===== */
const Input = { keys: {}, lmb: false, rmb: false };

const VM = {
  scene: null, cam: null, root: null, model: null, flash: null, kz: 0, swayX: 0, swayY: 0, sx: 0, sy: 0, sprintL: 0, flashT: 0, landY: 0, dir: null, hemi: null,
  init() {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.01, 10);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x4a5462, 0.42); this.scene.add(this.hemi);
    this.dir = new THREE.DirectionalLight(0xffffff, 0.85); this.dir.position.set(0.4, 1, 0.6); this.scene.add(this.dir);
    const fill = new THREE.DirectionalLight(0x8fb4ff, 0.25); fill.position.set(-1, 0.3, -0.5); this.scene.add(fill);
    this.root = new THREE.Group(); this.scene.add(this.root);
    const tex = canvasTex(64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.3, 'rgba(255,200,90,.85)'); g.addColorStop(1, 'rgba(255,120,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) { x.save(); x.translate(s / 2, s / 2); x.rotate(i * 1.047); x.fillStyle = 'rgba(255,220,140,.6)'; x.fillRect(0, -1.5, s / 2, 3); x.restore(); } });
    const fm = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(3, 2.6, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.flash = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), fm), b = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), fm); b.rotation.y = Math.PI / 2; b.position.z = -0.12; this.flash.add(a, b); this.flash.visible = false;
  },
  mapLight(map) { this.dir.color.copy(LC(map.sun || 0xffffff)); this.dir.position.fromArray(map.sunDir || [0.4, 1, 0.6]); this.dir.position.y = Math.max(0.4, this.dir.position.y); this.hemi.color.copy(LC(map.skyTop || 0x8fb4ff)).lerp(new THREE.Color(1, 1, 1), 0.6); },
  set(slot, agentId) {
    if (this.model) { this.root.remove(this.model); this.model.traverse(o => { if (o.userData.vmMerged) o.geometry.dispose(); }); }
    const w = P.weapons[slot.wid] || { camo: 'base', att: [] }, m = this.model = Models.weapon(slot.wid, w.camo, w.att), st = slot.st, s = st.sh, op = D.ops[P.operator] || D.ops.recluta;
    const ag = G.tacish && D.agentById[agentId || Pl.agent], sleeve = Toon.mat({ color: LC(ag ? ag.col2 : op.uni).multiplyScalar(ag ? 0.8 : 0.5) }), cuff = Toon.mat({ color: LC(ag ? ag.col : op.vest) }), glove = VM._glove || (VM._glove = Toon.mat({ color: new THREE.Color(0x1c1e24) }));
    // guantes redondeados (elipsoide) y mangas cilíndricas: nada de cajas en primera persona
    if (!VM._sph) { VM._sph = new THREE.SphereGeometry(0.5, 14, 10); VM._cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14); VM._cyl.rotateX(Math.PI / 2); }
    const mk = (a, b, c, mat, x, y, z, rx, ry, rz) => { const lim = b === a && c > a * 2 && mat !== glove; const q = new THREE.Mesh(lim ? VM.limb(a, c) : mat === glove ? VM._sph : VM._cyl, mat); if (!lim) q.scale.set(a * (mat === glove ? 1.15 : 1), b * (mat === glove ? 1.15 : 1), c * (mat === glove ? 1.1 : 1)); q.position.set(x, y, z); q.rotation.set(rx || 0, ry || 0, rz || 0); m.add(q); };
    const U = m.userData, gz = U.real ? 0.0 : st.cls === 'pi' ? -0.03 : -0.07;
    mk(0.062, 0.075, 0.075, glove, 0.005, U.gripY || -0.06, gz); mk(0.062, 0.062, 0.34, sleeve, 0.06, -0.16, gz + 0.19, 0.55, 0.3, 0); mk(0.07, 0.035, 0.035, cuff, 0.03, -0.09, gz + 0.045, 0.55, 0.3, 0);
    const lz = U.leftZ, ly = U.leftY;
    mk(0.064, 0.062, 0.085, glove, -0.008, ly - 0.005, lz); mk(0.06, 0.06, 0.4, sleeve, -0.11, ly - 0.115, lz + 0.19, 0.5, -0.55, 0); mk(0.068, 0.035, 0.035, cuff, -0.035, ly - 0.04, lz + 0.05, 0.5, -0.55, 0);
    // brazos: se unen en una malla por material (menos llamadas de dibujo)
    { const parts = m.children.filter(o => o.isMesh && [sleeve, cuff, glove].includes(o.material)); if (parts.length && THREE.BufferGeometryUtils) { for (const mat of [sleeve, cuff, glove]) { const ps = parts.filter(o => o.material === mat); if (ps.length < 2) continue; const gs = ps.map(o => { o.updateMatrix(); const g = o.geometry.clone(); g.applyMatrix4(o.matrix); return g.index ? g.toNonIndexed() : g; }); const mg = THREE.BufferGeometryUtils.mergeBufferGeometries(gs); if (!mg) continue; gs.forEach(g => g.dispose()); for (const o of ps) m.remove(o); const mm = new THREE.Mesh(mg, mat); mm.userData.vmMerged = 1; m.add(mm); } } }
    this.flash.position.set(0, m.userData.muzzleY, m.userData.muzzleZ - 0.06); m.add(this.flash);
    this.root.add(m);
    this.buildHands();
  },
  // manos para el cuchillo y el núcleo (se rehacen al cambiar de operativo o de cuchillo)
  buildHands() {
    const key = (Pl.agent || '') + '|' + ((P.tac && P.tac.knife) || 'base'); if (this.handKey === key && this.hands) return; this.handKey = key;
    if (this.hands) this.root.remove(this.hands); if (this.knife && this.knife.parent) this.knife.parent.remove(this.knife);
    const ag = G.tacish && D.agentById[Pl.agent], op = D.ops[P.operator] || D.ops.recluta, sleeve = Toon.mat({ color: LC(ag ? ag.col2 : op.uni).multiplyScalar(ag ? 0.8 : 0.5) }), glove = VM._glove || (VM._glove = Toon.mat({ color: new THREE.Color(0x1c1e24) }));
    const arm = (g, x, y, z, rx, ry) => { const gl = new THREE.Mesh(VM._sph, glove); gl.scale.set(0.075, 0.08, 0.09); gl.position.set(x, y, z); g.add(gl); const sl = new THREE.Mesh(VM.limb(0.062, 0.36), sleeve); sl.position.set(x + 0.04, y - 0.1, z + 0.19); sl.rotation.set(rx, ry, 0); g.add(sl); };
    // cuchillo en mano (hoja hacia delante)
    const h = this.hands = new THREE.Group(), kn = this.knifeHand = new THREE.Group(), blade = Blade.make(((P.tac && P.tac.knife) || 'base')); blade.rotation.set(0, 0, 0); kn.add(blade); arm(kn, 0, 0.0, 0.06, 0.55, 0.25);
    const core = this.coreHand = new THREE.Group(), cm = CoreModel.make(); cm.scale.setScalar(0.36); cm.position.set(0, -0.05, -0.02); core.add(cm); arm(core, 0.065, -0.03, 0.03, 0.5, 0.3); arm(core, -0.065, -0.03, 0.03, 0.5, -0.3); this.coreGlow = cm.userData.glow;
    h.add(kn, core); h.visible = false; this.root.add(h);
    // cuchillo para el golpe rápido (V) con el arma en la mano
    this.knife = Blade.make(((P.tac && P.tac.knife) || 'base')); this.knife.visible = false; this.root.add(this.knife);
  },
  limb(r, len) { const k = r.toFixed(3) + len; if (!this._limb) this._limb = {}; if (!this._limb[k]) { const g = new THREE.CylinderGeometry(r * 0.52, r * 0.62, len, 10); g.rotateX(Math.PI / 2); this._limb[k] = g; } return this._limb[k]; },
  // espectador: arma del compañero observado en primera persona
  specSet(b) { this.specWid = b.wid; this.specAg = b.agent; this.specShot = b.lastShotT || 0; this.set({ wid: b.wid, st: Object.assign({}, D.weapons[b.wid], { id: b.wid }) }, b.agent); this.handKey = null; if (this.hands) this.hands.visible = false; },
  specUpdate(b, dt) {
    if (this.specWid !== b.wid || this.specAg !== b.agent || !this.model) this.specSet(b); const m = this.model, w = D.weapons[b.wid] || {}, sh = w.sh || { stock: 0.2 };
    m.visible = true; if (this.hands) this.hands.visible = false; if (this.knife) this.knife.visible = false;
    if ((b.lastShotT || 0) !== this.specShot) { this.specShot = b.lastShotT; this.fire(w.cls); }
    if (this.flashT > 0 && (this.flashT -= dt) <= 0) this.flash.visible = false; this.kz *= Math.exp(-16 * dt);
    this.specBob = (this.specBob || 0) + dt * (b.speed || 0) * 1.6; const sf = Math.min(1, (b.speed || 0) / 5), bx = Math.sin(this.specBob) * 0.012 * sf, by = Math.abs(Math.cos(this.specBob)) * 0.013 * sf;
    let x = 0.16 + bx, y = -0.185 - by, z = -0.42 - sh.stock * 0.9 + this.kz, rx = this.kz * 1.4, rz = 0;
    if (b.reloadT > 0) { const k = Math.sin(Math.PI * clamp(1 - b.reloadT / (w.reload || 2), 0, 1)); y -= 0.13 * k; rx += 0.55 * k; rz += 0.35 * k; }
    m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
  },
  handUpdate(dt, p) {
    this.model.visible = false; if (!this.hands) this.buildHands(); const h = this.hands; h.visible = true; this.knifeHand.visible = p.hand === 'knife'; this.coreHand.visible = p.hand === 'core';
    this.springs(dt, p, 0);
    const sf = Math.min(1, p.speedNow / 6) * (p.ground ? 1 : 0.2) * (1 + 0.7 * this.sprintL), bx = Math.sin(p.bobT * 1.45) * 0.014 * sf, by = Math.abs(Math.cos(p.bobT * 1.45)) * 0.016 * sf;
    let x = 0.15 + bx + this.sx, y = -0.15 - by + this.sy + this.landY, z = -0.36, rx = 0.32, ry = 0.38, rz = -0.55;
    if (p.hand === 'core') { x = 0.12 + bx + this.sx; y = -0.16 - by + this.sy; z = -0.46; rx = 0.3; ry = 0.3; rz = 0; if (this.coreGlow) this.coreGlow.material.color.setRGB(1.6 + Math.sin(G.now * 6) * 0.6, 0.5, 2.4); }
    if (p.swapT > 0) { const k = p.swapT / 0.3; y -= 0.3 * k; rx -= 0.6 * k; }
    // golpes: rápido (barrido lateral) y fuerte (estocada)
    if (p.hand === 'knife' && p.kAtkT > 0) { const k = clamp(1 - p.kAtkT / p.kAtkD, 0, 1), sw = Math.sin(Math.PI * k);
      if (p.kHeavy) { z -= 0.32 * sw; y += 0.06 * sw; rx -= 0.4 * sw; } else { const dir = p.kSide ? 1 : -1; x += -0.22 * sw * dir; ry += 1.4 * (k - 0.5) * dir; rz += 0.9 * sw * dir; z -= 0.12 * sw; } }
    if (this.inspT > 0) { this.inspT -= dt; const k = Math.sin(Math.PI * clamp(1 - this.inspT / 2.4, 0, 1)), w = Math.sin((2.4 - this.inspT) * 2.4); x -= 0.12 * k; y += 0.06 * k; ry += k * (1.6 + w * 0.6); rz += k * 0.9 * w; rx += 0.3 * k * w; if (Input.lmb || Input.rmb) this.inspT = 0; }
    h.position.set(x, y, z); h.rotation.set(rx, ry, rz);
  },
  inspect() { if (Pl.reloadT > 0 || Pl.swapT > 0) return; this.inspT = 2.4; },
  // muelle crítico/subamortiguado: w = frecuencia (rad/s), z = amortiguamiento (1 = sin rebote); pasos de 1/120 s para que sea estable
  spring(k, target, w, z, dt) {
    let x = this[k] || 0, v = this[k + 'V'] || 0; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) { v += (w * w * (target - x) - 2 * z * w * v) * h; x += v * h; }
    this[k] = x; this[k + 'V'] = v; return x;
  },
  springs(dt, p, ads) {
    this.spring('kz', 0, 30, 0.5, dt); this.spring('krx', 0, 24, 0.45, dt); this.spring('krz', 0, 18, 0.5, dt);
    this.spring('sx', clamp(-this.swayX * 0.0009, -0.03, 0.03), 19, 0.55, dt); this.spring('sy', clamp(this.swayY * 0.0009, -0.03, 0.03), 19, 0.55, dt); this.swayX = this.swayY = 0;
    this.spring('sprintL', p.sprint ? 1 : 0, 13, 0.85, dt); this.spring('crouchK', p.crouch || p.slideT > 0 ? 1 : 0, 15, 0.8, dt);
    if (p.landDip > (this._ld || 0) + 0.005) this.landYV = (this.landYV || 0) - p.landDip * 7.5; this._ld = p.landDip; // impulso al aterrizar
    this.spring('landY', 0, 17, 0.42, dt);
  },
  fire(cls) { this.inspT = 0; this.kz = cls === 'sr' || cls === 'sg' ? 0.11 : cls === 'pi' ? 0.05 : 0.04; this.krx = (this.krx || 0) * 0.5 + (cls === 'sr' || cls === 'sg' ? 0.16 : cls === 'pi' ? 0.1 : 0.045); this.krz = rnd(-0.035, 0.035); this.flashT = 0.04; this.flash.visible = true; this.flash.rotation.z = Math.random() * 6.28; const s = rnd(0.7, 1.25); this.flash.scale.set(s, s, s); },
  update(dt) {
    const m = this.model; if (!m) return; const p = Pl, st = p.slot().st, ads = p.ads * p.ads * (3 - 2 * p.ads);
    if (p.hand && p.hand !== 'gun') return this.handUpdate(dt, p);
    if (this.hands) this.hands.visible = false;
    if (this.flashT > 0 && (this.flashT -= dt) <= 0) this.flash.visible = false;
    // todo el movimiento del arma va con muelles amortiguados (posición + velocidad): el retroceso da el golpe y vuelve
    // con un pequeño rebote, el balanceo del ratón se pasa un poco y se asienta, y al aterrizar el arma cae y rebota
    this.springs(dt, p, ads);
    const sf = Math.min(1, p.speedNow / 6) * (p.ground ? 1 : 0.2) * (1 - ads * 0.88) * (1 + 0.7 * this.sprintL), bf = 1.45 + 0.25 * this.sprintL, bx = Math.sin(p.bobT * bf) * 0.012 * sf, by = Math.abs(Math.cos(p.bobT * bf)) * 0.013 * sf;
    const GP = window.__gp || (typeof VMFIT !== 'undefined' && VMFIT.of(m, st)) || {}, U0 = m.userData, pis = !!U0.pistol, hipX = GP.x !== undefined ? GP.x : pis ? 0.07 : 0.095, hipY = GP.y !== undefined ? GP.y : pis ? -0.1 : -0.113, hipZ = GP.z !== undefined ? GP.z : pis ? -0.4 : -0.25, sk = U0.sightKind, adsD = GP.ad !== undefined ? GP.ad : sk === 'dot' || sk === 'holo' ? 0.38 : 0.2, adsZ = pis ? (GP.pz !== undefined ? GP.pz : -0.34) : st.scope ? -0.13 : U0.sightZ !== undefined ? -adsD - U0.sightZ : -0.24, sw = 1 - ads * 0.88;
    let x = lerp(hipX, 0, ads) + bx + this.sx * sw, y = lerp(hipY, -U0.sightY, ads) - by + (this.sy + this.landY + (p.ground ? 0 : clamp(-p.vel.y * 0.003, -0.02, 0.02))) * sw, z = lerp(hipZ, adsZ, ads) + this.kz * (1 - ads * 0.5);
    let rx = this.kz * 1.4 * sw + this.krx * (1 - ads * 0.82) + 0.02 * (1 - ads), ry = (GP.ry !== undefined ? GP.ry : pis ? 0.04 : 0.11) * (1 - ads), rz = this.sx * 2 * sw - p.roll * 1.5 * (1 - ads) + (GP.rz !== undefined ? GP.rz : -0.07) * (1 - ads);
    const sp = this.sprintL;
    if (sp > 0.001 && typeof AFP !== 'undefined' && AFP.ready) { const u = ((p.bobT * 1.45) / (Math.PI * 2)) % 1, a = AFP.s('correr', u < 0 ? u + 1 : u, 'arma_pos', _afA), b = AFP.s('correr', u < 0 ? u + 1 : u, 'arma_rot', _afB); x += a.x * sp; y += a.y * sp; z += a.z * sp; rx += b.x * sp; ry += b.y * sp; rz += b.z * sp; }
    else { x -= 0.05 * sp; y -= 0.05 * sp; ry += 0.55 * sp; rx -= 0.12 * sp; rz += Math.sin(p.bobT * 1.45) * 0.05 * sp; }
    // inclinación al moverse de lado y respiración en reposo (el arma "pesa" y acompaña el movimiento)
    { const lat = p.vel.x * Math.cos(p.yaw) - p.vel.z * Math.sin(p.yaw); this.lat = (this.lat || 0) + (lat - (this.lat || 0)) * Math.min(1, 8 * dt); const k = 1 - ads * 0.9, br = Math.sin(G.now * 1.5);
      rz -= this.lat * 0.014 * k; x -= this.lat * 0.0035 * k; y += br * 0.0022 * k * (1 - sf); rx += br * 0.004 * k * (1 - sf); }
    if (p.reloadT > 0 && typeof AFP !== 'undefined' && AFP.ready) { // coreografía hecha en Blender (57d_anim_fp.js)
      const u = 1 - p.reloadT / p.reloadDur, mk = U0.magKind, cl = U0.pistol ? 'recarga_pistola' : mk === 'tube' ? 'recarga_escopeta' : 'recarga', a = AFP.s(cl, u, 'arma_pos', _afA), b = AFP.s(cl, u, 'arma_rot', _afB);
      x += a.x; y += a.y; z += a.z; rx += b.x; ry += b.y; rz += b.z; }
    else if (p.reloadT > 0) { const u = 1 - p.reloadT / p.reloadDur, k = Math.sin(Math.PI * Math.min(1, u * 1.15)), mk = U0.magKind;
      // con cargador: el arma gira hacia la derecha y enseña el brocal para que se vea salir y entrar el cargador
      if (U0.pistol || (mk && mk !== 'tube' && mk !== 'top')) { y += (U0.pistol ? 0.07 : 0.085) * k; x -= 0.06 * k; z += 0.02 * k; rx += (U0.pistol ? 0.3 : 0.12) * k; ry += 0.26 * k; rz -= (U0.pistol ? 0.45 : 0.6) * k; }
      else { y -= 0.05 * k; x -= 0.025 * k; rx += 0.16 * k; rz += 0.42 * k; ry -= 0.12 * k; } }
    if (p.swapT > 0) { if (typeof AFP !== 'undefined' && AFP.ready) { const u = 1 - p.swapT / 0.35, a = AFP.s('sacar', u, 'arma_pos', _afA), b = AFP.s('sacar', u, 'arma_rot', _afB); x += a.x; y += a.y; z += a.z; rx += b.x; ry += b.y; rz += b.z; } else { const k = p.swapT / 0.35; y -= 0.3 * k; rx -= 0.5 * k; } }
    if (p.meleeT > 0) { const k = Math.sin(Math.PI * clamp(1 - p.meleeT / 0.5, 0, 1)); if (this.knife) { y -= 0.35 * k; rx -= 0.6 * k; this.knife.visible = true; this.knife.position.set(0.12 - 0.08 * k, -0.16 + 0.04 * k, -0.25 - 0.28 * k); this.knife.rotation.set(0.1, 0.25 - 0.35 * k, -0.3); } else { z -= 0.22 * k; ry += 0.7 * k; x -= 0.1 * k; } }
    else if (this.knife) this.knife.visible = false;
    if (p.slideT > 0) { rz += 0.25; x -= 0.03; }
    // agachado: el arma se inclina y baja un poco
    { const c = this.crouchK * (1 - ads * 0.85); rz += 0.1 * c; y -= 0.012 * c; x -= 0.006 * c; }
    if (this.inspT > 0) { this.inspT -= dt; if (typeof AFP !== 'undefined' && AFP.ready) { const u = 1 - this.inspT / 2.4, a = AFP.s('inspeccion', u, 'arma_pos', _afA), b = AFP.s('inspeccion', u, 'arma_rot', _afB); x += a.x; y += a.y; z += a.z; rx += b.x; ry += b.y; rz += b.z; }
      else { const k = Math.sin(Math.PI * clamp(1 - this.inspT / 2.4, 0, 1)), w = Math.sin((2.4 - this.inspT) * 2.1); x -= 0.08 * k; y += 0.04 * k; z += 0.08 * k; ry += k * (0.9 + w * 0.5); rz += k * 0.5 * w; rx += 0.15 * k; } if (p.ads > 0.1 || Input.lmb) this.inspT = 0; }
    rz += (this.krz || 0) * sw;
    // recarga: la mano izquierda va al cargador, lo saca, mete uno nuevo y vuelve al guardamanos
    if (this.L && this.L.g.parent === m) { let ox = 0, oy = 0, oz = 0;
      if (p.reloadT > 0 && !U0.pistol) { const u = 1 - p.reloadT / p.reloadDur, e = t => t * t * (3 - 2 * t), mz = 0.07 - (-(U0.leftZ || -0.35)) * -1 - 0.14, my = -0.06 - (U0.leftY || 0); let a;
        const tz = -0.07 - (U0.leftZ || -0.35);
        if (u < 0.2) { a = e(u / 0.2); oy = my * a; oz = tz * a; } else if (u < 0.4) { a = e((u - 0.2) / 0.2); oy = my - 0.22 * a; oz = tz; ox = 0.03 * a; }
        else if (u < 0.6) { a = e((u - 0.4) / 0.2); oy = my - 0.22 * (1 - a); oz = tz; ox = 0.03 * (1 - a); } else if (u < 0.72) { oy = my + 0.02 * Math.sin((u - 0.6) / 0.12 * Math.PI); oz = tz; }
        else { a = e((u - 0.72) / 0.28); oy = my * (1 - a); oz = tz * (1 - a); } }
      this.L.g.position.set(ox, oy, oz); }
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.visible = !(st.scope && p.ads > 0.9);
  },
};

const MOVE = { accel: 12, airAccel: 1.8, friction: 8, stop: 2.4, slideFric: 1.4, jump: 6.7, grav: 20, fallGrav: 25, coyote: 0.12, buffer: 0.15 };
const Pl = {
  id: 0, name: '', team: 0, isPlayer: true, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, kick: 0, hp: 100, maxHp: 100, alive: false,
  eyeH: 1.62, stepOff: 0, ground: true, crouch: false, slideT: 0, slideCd: 0, sprint: false, sprintOut: 0, ads: 0, airT: 0, jumpBuf: 0, landDip: 0, roll: 0,
  slots: [], cur: 0, swapT: 0, reloadT: 0, reloadDur: 1, nextShot: 0, bloom: 0, trigBuf: 0, nades: 1, tacs: 1, meleeT: 0, nadeCd: 0, autoRel: 0,
  kills: 0, deaths: 0, score: 0, streak: 0, caps: 0, tier: 0, respawnT: 0, lastDamageT: -99, lastShotT: -99, dmgBy: {}, perks: [], ready: { radar: false, air: false, swarm: false },
  stepAcc: 0, bobT: 0, killer: null, speedNow: 0,
  hasPerk(p) { return this.perks.includes(p); },
  slot() { return this.slots[this.cur]; },
  mkSlot(wid) { const st = G.tacish ? Object.assign({}, D.weapons[wid], { id: wid }) : Prog.stats(wid), k = st.cls === 'pi' ? 3 : st.cls === 'sg' || st.cls === 'sr' ? 5 : 4; return { wid, st, ammo: st.mag, reserve: G.tacish && st.res ? st.res : st.mag * k }; },
  resetMatch() { this.kills = this.deaths = this.score = this.streak = this.caps = this.tier = 0; this.ready = { radar: false, air: false, swarm: false }; this.killer = null; this.name = P.name; },
  spawn(x, z) {
    const c = P.classes[P.activeClass]; this.perks = G.tacish ? [] : c.perks.slice(); this.hand = 'gun'; this.kAtkT = 0; this.burstLeft = 0; this.kickY = 0; this.sprayN = 0; this.busy = ''; this.dashT = 0; this.slowT = 0; this.buffT = 0; this.healT = 0; this.blindT = 0;
    this.maxHp = 100 + (this.hasPerk('acorazado') ? 15 : 0); this.hp = this.maxHp; this.alive = true; this.dmgBy = {};
    this.pos.x = x; this.pos.y = 0; this.pos.z = z; this.vel.x = this.vel.y = this.vel.z = 0; this.yaw = Math.atan2(x, z); this.pitch = 0; this.kick = 0; this.eyeH = 1.62;
    this.slideT = 0; this.slideCd = 0; this.ads = 0; this.reloadT = 0; this.meleeT = 0; this.bloom = 0; this.landDip = 0; this.nextShot = 0; this.autoRel = 0; this.trigBuf = 0; this.nadeCd = 0; this.sprintOut = 0; this.kick = 0; this.jumped = false; this.roll = 0; this.airT = 0; this.jumpBuf = 0; this.ground = true;
    this.nades = 1 + (this.hasPerk('granadero') ? 1 : 0); this.tacs = this.nades; this.lastDamageT = -99;
    const m = Match.mode.id;
    if (Match.mode.tac || Match.mode.range) this.slots = [this.mkSlot('pnueve')];
    else if (Match.mode.dm) this.slots = [this.mkSlot(P.tac.dmGun || 'kestrel'), this.mkSlot(P.tac.dmSide || 'pnueve')];
    else if (m === 'gun') this.slots = [this.mkSlot(D.gunOrder[Math.min(this.tier, D.gunOrder.length - 1)])];
    else if (m === 'zom') this.slots = [this.mkSlot('pnueve')];
    else this.slots = [this.mkSlot(Prog.unlocked(c.primary) ? c.primary : 'kestrel'), this.mkSlot(Prog.unlocked(c.secondary) ? c.secondary : 'pnueve')];
    if (m === 'zom') this.slots[0].reserve = 72;
    this.cur = 0; this.swapT = 0.3; VM.set(this.slot()); HUD.dead(false);
  },
  setGunTier() { this.slots = [this.mkSlot(D.gunOrder[Math.min(this.tier, D.gunOrder.length - 1)])]; this.cur = 0; this.swapT = 0.3; this.reloadT = 0; this.ads = 0; VM.set(this.slot()); },
  giveWeapon(wid) {
    const have = this.slots.findIndex(s => s.wid === wid);
    if (have >= 0) { const s = this.slots[have]; s.ammo = s.st.mag; s.reserve = s.st.mag * 5; this.cur = have; }
    else { const s = this.mkSlot(wid); s.reserve = s.st.mag * 5; if (this.slots.length < 2) { this.slots.push(s); this.cur = this.slots.length - 1; } else this.slots[this.cur] = s; }
    this.swapT = 0.35; this.reloadT = 0; this.ads = 0; VM.set(this.slot());
  },
  look(dx, dy) {
    if (!this.alive) return; const st = this.slot().st, zoom = lerp(1, P.settings.adsSens / Game.adsZoom(st), this.ads), k = 0.0022 * P.settings.sens * zoom * (HUD.stunT > 0 ? 0.35 : 1);
    this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1.5, 1.5); VM.swayX += dx; VM.swayY += dy;
  },
  aimDir() { const p = this.pitch + this.kick, y = this.yaw + (this.kickY || 0), cp = Math.cos(p); return { x: -Math.sin(y) * cp, y: Math.sin(p), z: -Math.cos(y) * cp }; },
  eye() { return { x: this.pos.x, y: this.pos.y + this.eyeH, z: this.pos.z }; },
  // mano: arma, cuchillo o núcleo
  setHand(h) {
    if (!this.alive || this.hand === h) return; if (h === 'core' && !(Tac.on && Tac.core.holder === this)) return;
    this.qmRet = false; this.hand = h; this.swapT = 0.3; this.reloadT = 0; this.ads = 0; this.kAtkT = 0; VM.inspT = 0; Snd.noise(0.06, 3000, 900, 0.06, 0, 'bandpass'); if (h === 'gun') VM.set(this.slot());
  },
  knifeAtk(heavy) {
    if (this.kAtkT > 0 || this.swapT > 0) return; this.kHeavy = heavy; this.kSide = !this.kSide; this.kAtkD = this.kAtkT = heavy ? 0.75 : 0.42; VM.inspT = 0;
    Snd.noise(0.12, heavy ? 1600 : 2600, 500, 0.2, 0, 'bandpass');
    const o = this.eye(), d = this.aimDir();
    for (const e of G.soldiers) {
      if (!e.alive || e.team === this.team) continue; const dx = e.pos.x - o.x, dy = e.pos.y + 1.1 - o.y, dz = e.pos.z - o.z, dist = Math.hypot(dx, dy, dz);
      if (dist < (heavy ? 2.2 : 2.6) && (dx * d.x + dy * d.y + dz * d.z) / dist > 0.7 && World.visible(o.x, o.y, o.z, e.pos.x, e.pos.y + 1.1, e.pos.z)) {
        const back = Math.cos(e.yaw - this.yaw) > 0.5, dmg = heavy ? (back ? 150 : 75) : (back ? 100 : 50);
        FX.burst(e.pos.x, e.pos.y + 1.2, e.pos.z, 6, 'blood', 2.5); Combat.damage(e, dmg, this, { head: false, wid: 'Cuchillo', melee: true, dist }); HUD.hitmarker(false, !e.alive); break;
      }
    }
  },
  swap(i) {
    if (this.hand && this.hand !== 'gun') { this.setHand('gun'); if (i === undefined || i === this.cur || i >= this.slots.length) return; }
    if (!this.alive || this.slots.length < 2) return; if (i === undefined) i = 1 - this.cur; if (i === this.cur || i >= this.slots.length) return;
    this.cur = i; this.swapT = 0.35 * (this.hasPerk('manos') ? 0.7 : 1); this.reloadT = 0; this.ads = 0; this.bloom = 0; VM.set(this.slot());
  },
  reload() {
    const s = this.slot(); if (this.hand && this.hand !== 'gun') return; if (!this.alive || this.reloadT > 0 || s.ammo >= s.st.mag || s.reserve <= 0 || this.swapT > 0) return;
    this.reloadDur = this.reloadT = s.st.reload * (this.hasPerk('manos') ? 0.7 : 1); Snd.reload();
  },
  sprintSpeed() { return this.walkSpeed() * 1.46; },
  walkSpeed() { return (G.tacish ? 5.6 : 5.2) * this.slot().st.mob * (this.hasPerk('ligero') ? 1.07 : 1); },
  slide() {
    if (!this.alive || !this.ground || this.slideCd > 0) return false;
    const v = Math.hypot(this.vel.x, this.vel.z); if (!this.sprint && v < this.walkSpeed() * 1.15) return false;
    const k = Math.max(v, this.sprintSpeed()) * 1.18 / (v || 1);
    if (v < 0.5) { this.vel.x = -Math.sin(this.yaw) * this.sprintSpeed(); this.vel.z = -Math.cos(this.yaw) * this.sprintSpeed(); } else { this.vel.x *= k; this.vel.z *= k; }
    this.slideT = 0.85; this.slideCd = 0.75; Snd.slide(); return true;
  },
  melee() {
    if (!this.alive || this.meleeT > 0) return; if (this.hand === 'knife') return this.knifeAtk(true); if (this.hand === 'core') return; if (G.tacish) { this.hand = 'knife'; this.swapT = 0; this.qmRet = true; this.reloadT = 0; this.ads = 0; this.kAtkT = 0; return this.knifeAtk(false); } this.meleeT = 0.5; Snd.noise(0.12, 2400, 500, 0.2, 0, 'bandpass');
    const o = this.eye(), d = this.aimDir();
    for (const e of G.soldiers) {
      if (!e.alive || e.team === this.team) continue; const dx = e.pos.x - o.x, dy = e.pos.y + 1.1 - o.y, dz = e.pos.z - o.z, dist = Math.hypot(dx, dy, dz);
      if (dist < 2.4 && (dx * d.x + dy * d.y + dz * d.z) / dist > 0.72 && World.visible(o.x, o.y, o.z, e.pos.x, e.pos.y + 1.1, e.pos.z)) { FX.burst(e.pos.x, e.pos.y + 1.2, e.pos.z, 6, 'blood', 2.5); Combat.damage(e, e.zombie ? 150 : G.tacish ? (Math.cos(e.yaw - this.yaw) > 0.5 ? 150 : 75) : 200, this, { head: false, wid: 'Cuerpo a cuerpo', melee: true, dist }); break; }
    }
  },
  nade() { if (!this.alive || this.nades <= 0 || this.nadeCd > 0) return; this.nades--; this.nadeCd = 0.7; Combat.throwNade(this, this.eye(), this.aimDir()); Snd.noise(0.1, 1800, 600, 0.12, 0, 'bandpass'); },
  tac() { if (!this.alive || this.tacs <= 0 || this.nadeCd > 0) return; this.tacs--; this.nadeCd = 0.7; Combat.throwNade(this, this.eye(), this.aimDir(), true); Snd.noise(0.1, 1800, 600, 0.12, 0, 'bandpass'); },
  useStreak(k) {
    if (!this.alive || !this.ready[k]) { Snd.deny(); return; } this.ready[k] = false; Snd.streak();
    if (k === 'radar') { Match.radarT = 28; HUD.banner('RADAR ACTIVO', 'Los enemigos aparecen en tu minimapa'); }
    else { Combat.airstrike(this, k === 'swarm'); HUD.banner(k === 'swarm' ? 'ENJAMBRE EN CAMINO' : 'ATAQUE AÉREO EN CAMINO', 'Impacto en unos segundos'); }
  },
  // disparo táctico: el primer disparo parado es exacto, moverse abre mucho la dispersión (apuntar la reduce) y el retroceso sigue un patrón fijo
  tshoot(sl, st) {
    const spd = Math.hypot(this.vel.x, this.vel.z), walk = this.walkSpeed(), mv = clamp((spd - 0.7) / Math.max(0.5, walk - 0.7), 0, 1.4), ads = this.ads > 0.5;
    let err = st.base + st.move * mv * (ads ? 0.42 : 1) + (this.ground ? 0 : 7) + Math.min(this.sprayN, 9) * st.base * (st.auto ? 0.22 : 0.4);
    if (this.crouch && mv < 0.2) err *= 0.8; if (ads) err *= 0.78; if (st.scope && !ads) err += 6;
    if (this.sprayN === 0 && mv < 0.12 && this.ground) err = st.cls === 'sg' ? st.base : 0;
    if (this.blindT > 0) err += 2;
    const sprd = err * 0.01745, o = this.eye(), d = this.aimDir(), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), k = 1 - this.ads;
    const from = { x: o.x + d.x * 0.8 + cy * 0.15 * k, y: o.y + d.y * 0.8 - 0.04 - 0.09 * k, z: o.z + d.z * 0.8 - sy * 0.15 * k };
    const pel = st.pellets || 1; for (let i = 0; i < pel; i++) Combat.shot(this, o, spreadDir(d, pel > 1 ? Math.max(sprd, st.base * 0.01745) : sprd), st, sl.wid, from);
    const pat = (this._pat && this._patW === sl.wid) ? this._pat : (this._patW = sl.wid, this._pat = D.recoil(sl.wid)), r = pat(this.sprayN), rk = st.rec * (ads ? 0.85 : 1) * (this.crouch ? 0.85 : 1);
    this.kick = Math.min(0.3, this.kick + r[0] * rk); this.kickY = clamp(this.kickY + r[1] * rk * 0.7, -0.2, 0.2); this.sprayN++;
    VM.fire(st.cls); Snd.shot(st.cls); G.shake = Math.max(G.shake, rk * 0.12);
    FX.mlight.position.set(from.x, from.y, from.z); FX.mlight.intensity = st.cls === 'sr' || st.cls === 'sg' ? 7 : 4;
    const bx = o.x + d.x * 0.8 + cy * 0.26, bz = o.z + d.z * 0.8 - sy * 0.26; FX.part('brass', bx, o.y - 0.12, bz, cy * 2.5 + rnd(-0.5, 0.5), 2 + Math.random(), -sy * 2.5 + rnd(-0.5, 0.5), 0.5, 0.3, 0.3, 0.6);
    if (sl.ammo === 0 && sl.reserve > 0) this.autoRel = 0.3;
  },
  // empuja al jugador fuera de los demás soldados sin meterlo en una pared
  separate() {
    for (const s of G.soldiers) {
      if (s === this || !s.alive) continue; const dx = this.pos.x - s.pos.x, dz = this.pos.z - s.pos.z, d = Math.hypot(dx, dz), R = 0.7;
      if (d < R && d > 1e-4) { const nx = this.pos.x + dx / d * (R - d), nz = this.pos.z + dz / d * (R - d); if (World.free(nx, nz, 0.35)) { this.pos.x = nx; this.pos.z = nz; } }
    }
  },
  update(dt) {
    const now = G.now, K = Input.keys;
    if (!this.alive) {
      this.eyeH += (0.4 - this.eyeH) * Math.min(1, 5 * dt); this.kick = 0; this.roll += (0.4 - this.roll) * Math.min(1, 4 * dt);
      if (this.killer && this.killer !== this) { const ty = Math.atan2(-(this.killer.pos.x - this.pos.x), -(this.killer.pos.z - this.pos.z)); this.yaw += wrapA(ty - this.yaw) * Math.min(1, 3 * dt); this.pitch += (0.2 - this.pitch) * Math.min(1, 3 * dt); }
      if (Match.mode.id === 'zom' || (Tac.on && this.respawnT > 1e8)) return;
      this.respawnT -= dt; HUD.deadTimer(this.respawnT); if (this.respawnT <= 0 && !Match.over) Match.respawn(this);
      return;
    }
    const sl = this.slot(), st = sl.st;
    if (!G.tacish && this.hp < this.maxHp && now - this.lastDamageT > (this.hasPerk('vigor') ? 2.2 : 4)) this.hp = Math.min(this.maxHp, this.hp + 45 * dt);
    let f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); if (this.busy) f = s = 0; const il = Math.hypot(f, s); if (il > 0) { f /= il; s /= il; }
    if (this.kAtkT > 0) { this.kAtkT -= dt; if (this.kAtkT <= 0 && this.qmRet) { this.qmRet = false; this.setHand('gun'); this.swapT = 0.22; } }
    const moving = il > 0, wantAds = (!this.hand || this.hand === 'gun') && Input.rmb && this.swapT <= 0 && this.meleeT <= 0 && !(st.scope && this.reloadT > 0);
    if (Input.lmbP) { this.trigBuf = 0.13; Input.lmbP = false; }
    // estados: correr, agacharse, deslizarse
    const cHeld = !!((K.KeyC && !G.tacish) || K.ControlLeft || K.ControlRight); this.silent = G.tacish && !!(K.AltLeft || K.AltRight || K.ShiftLeft || K.ShiftRight);
    let sprint = !G.tacish && !this.silent && !this.busy && !!(K.ShiftLeft || K.ShiftRight) && f > 0.3 && !wantAds && this.slideT <= 0 && !(cHeld && this.slideT <= 0 && this.ground && this.crouch) && this.reloadT <= 0;
    if (sprint && (Input.lmb || this.trigBuf > 0)) sprint = false;
    this.sprint = sprint && this.ground || (sprint && this.sprint); if (this.sprint) this.sprintOut = G.tacish ? 0.2 : 0.14; else this.sprintOut -= dt;
    this.crouch = cHeld && this.slideT <= 0;
    // velocidad deseada
    const walk = this.walkSpeed(); let ws = this.sprint ? this.sprintSpeed() : this.crouch ? walk * 0.5 : walk; if (this.ads > 0.5) ws *= 0.62; if (HUD.stunT > 0) ws *= 0.55; if (this.silent && !this.crouch) ws *= 0.52; if (this.hand === 'knife') ws *= 1.1; if (this.slowT > 0) ws *= 0.5; if (this.buffT > 0) ws *= 1.1;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), wx = -sy * f + cy * s, wz = -cy * f - sy * s;
    const v = this.vel;
    if (this.ground) {
      // fricción (más baja al deslizarse)
      const sp = Math.hypot(v.x, v.z);
      if (sp > 0 && !(this.dashT > 0)) { const fr = this.slideT > 0 ? MOVE.slideFric : G.tacish ? 10.5 : MOVE.friction, drop = Math.max(sp, G.tacish ? 3 : MOVE.stop) * fr * dt, ns = Math.max(0, sp - drop) / sp; v.x *= ns; v.z *= ns; }
      if (this.slideT > 0) {
        this.slideT -= dt; if (moving) { const cur = v.x * wx + v.z * wz; if (cur < 2) { v.x += wx * 4 * dt; v.z += wz * 4 * dt; } }
        if (this.slideT <= 0 || Math.hypot(v.x, v.z) < walk * 0.75) { this.slideT = 0; this.crouch = cHeld; }
      } else if (moving) { const cur = v.x * wx + v.z * wz, add = ws - cur; if (add > 0) { const a = Math.min((G.tacish ? 15 : MOVE.accel) * ws * dt, add); v.x += wx * a; v.z += wz * a; } }
      // limita la velocidad si nos pasamos (al dejar de correr, etc.), sin cortar un deslizamiento
      const sp2 = Math.hypot(v.x, v.z); if (this.slideT <= 0 && !(this.dashT > 0) && sp2 > ws * 1.02) { const k = Math.max(ws, sp2 - 18 * dt) / sp2; v.x *= k; v.z *= k; }
    } else if (moving) {
      const cur = v.x * wx + v.z * wz, add = Math.min(ws, walk) - cur; if (add > 0) { const a = Math.min(MOVE.airAccel * ws * dt, add); v.x += wx * a; v.z += wz * a; }
    }
    // salto con búfer y tiempo de gracia
    if (Input.jumpP) { this.jumpBuf = MOVE.buffer; Input.jumpP = false; } else this.jumpBuf -= dt;
    if (this.jumpBuf > 0 && (this.ground || this.airT < MOVE.coyote) && !this.jumped) {
      v.y = MOVE.jump * (this.crouch ? 0.85 : 1); this.ground = false; this.jumped = true; this.jumpBuf = 0; this.airT = MOVE.coyote; Snd.jump();
      if (this.slideT > 0) { this.slideT = 0; const sp = Math.hypot(v.x, v.z), k = Math.min(1.08, (this.sprintSpeed() * 1.35) / Math.max(sp, 0.01)); v.x *= k; v.z *= k; }
    }
    v.y -= (v.y < 0 ? MOVE.fallGrav : MOVE.grav) * dt;
    const vyBefore = v.y, wasGround = this.ground;
    const py = this.pos.y, g = World.move(this.pos, v, dt, 0.35, wasGround && !this.jumped);
    if (g && wasGround && this.pos.y - py > 0.05) this.stepOff -= this.pos.y - py; this.stepOff *= Math.exp(-14 * dt);
    this.separate();
    if (g) {
      if (!wasGround) { const imp = -vyBefore; if (imp > 3) { this.landDip = Math.min(0.16, imp * 0.012); if (imp > 6) Snd.land(); } this.jumped = false; }
      this.ground = true; this.airT = 0; this.jumped = false;
    } else { this.ground = false; this.airT += dt; }
    this.landDip *= Math.exp(-7 * dt);
    const hs = Math.hypot(v.x, v.z); this.speedNow = hs;
    // inclinación de cámara al moverse de lado
    const side = v.x * cy - v.z * sy; this.roll += ((G.tacish ? 0 : clamp(-side * 0.0038, -0.04, 0.04)) + (this.slideT > 0 ? 0.05 : 0) - this.roll) * Math.min(1, 8 * dt);
    this.eyeH += ((this.slideT > 0 ? 0.85 : this.crouch ? 1.05 : 1.62) - this.eyeH) * Math.min(1, 13 * dt);
    if (this.ground && this.slideT <= 0 && hs > 1) { this.bobT += hs * dt; if ((this.stepAcc += hs * dt) > (this.sprint ? 2.7 : this.crouch ? 1.6 : 2.2)) { this.stepAcc = 0; if (!this.crouch && !this.silent) Snd.step(); } }
    this.slideCd -= dt; this.nadeCd -= dt; this.trigBuf -= dt; if (this.meleeT > 0) this.meleeT -= dt; if (this.swapT > 0) this.swapT -= dt;
    this.ads = clamp(this.ads + (wantAds ? 1 : -1) * dt / st.adsT, 0, 1);
    this.bloom = Math.max(0, this.bloom - st.hip * 2.2 * dt);
    if (G.tacish) { const idle = now - this.lastShotT > 60 / st.rpm + 0.06; if (idle) { const k = Math.exp(-7 * dt); this.kick *= k; this.kickY *= k; if (now - this.lastShotT > 0.32) this.sprayN = 0; } }
    else this.kick *= Math.exp(-9 * dt);
    if (this.reloadT > 0 && (this.reloadT -= dt) <= 0) { const take = Math.min(st.mag - sl.ammo, sl.reserve); sl.ammo += take; sl.reserve -= take; Snd.reloadEnd(); }
    if (this.autoRel > 0 && (this.autoRel -= dt) <= 0) this.reload();
    if (this.hand === 'knife') { if (Input.lmb && !this.busy) this.knifeAtk(false); else if (Input.rmb && !this.busy) this.knifeAtk(true); return; }
    if (this.hand === 'core') return;
    // ráfaga: un clic dispara varias balas seguidas
    if (st.burst && this.burstLeft > 0 && now >= this.nextShot && sl.ammo > 0 && !this.busy) { this.burstLeft--; this.shoot(sl, st, moving); if (this.burstLeft <= 0) this.nextShot = now + st.burstCd; return; }
    const trig = st.burst ? this.trigBuf > 0 : st.auto ? Input.lmb : this.trigBuf > 0;
    if (trig && !this.busy && this.swapT <= 0 && this.reloadT <= 0 && this.meleeT <= 0 && this.sprintOut <= 0 && now >= this.nextShot) {
      if (sl.ammo <= 0) { if (this.trigBuf > 0 || !st.auto) Snd.empty(); this.trigBuf = 0; this.nextShot = now + 0.25; this.reload(); }
      else { this.shoot(sl, st, moving); if (st.burst) { this.burstLeft = st.burst - 1; this.sprayN = Math.min(this.sprayN, 1); } }
    }
  },
  shoot(sl, st, moving) {
    const now = G.now; sl.ammo--; this.nextShot = now + 60 / st.rpm / (this.buffT > 0 ? this.buffK || 1.1 : 1); this.lastShotT = now; this.trigBuf = 0; P.stats.shots++;
    if (this.rampT > 0) sl.ammo = Math.max(sl.ammo, 1);
    if (G.tacish) return this.tshoot(sl, st);
    const hip = st.hip * (this.hasPerk('firme') ? 0.7 : 1) * (moving ? 1.25 : 1) * (this.ground ? 1 : 1.8) * (this.crouch ? 0.8 : 1) * (this.slideT > 0 ? 1.3 : 1) + this.bloom;
    const sprd = lerp(hip, st.ads, this.ads) * 0.01745; this.bloom = Math.min(this.bloom + st.hip * 0.18, st.hip * 1.1);
    const o = this.eye(), d = this.aimDir(), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), k = 1 - this.ads;
    const from = { x: o.x + d.x * 0.8 + cy * 0.15 * k, y: o.y + d.y * 0.8 - 0.04 - 0.09 * k, z: o.z + d.z * 0.8 - sy * 0.15 * k };
    const pel = st.pellets || 1; for (let i = 0; i < pel; i++) Combat.shot(this, o, spreadDir(d, sprd), st, sl.wid, from);
    const r = st.rec * (this.ads > 0.5 ? 0.75 : 1) * (this.crouch ? 0.85 : 1);
    this.pitch = clamp(this.pitch + r * 0.35, -1.5, 1.5); this.kick += r * 0.65; this.yaw += (Math.random() - 0.5) * 2 * st.recH;
    VM.fire(st.cls); Snd.shot(st.cls); G.shake = Math.max(G.shake, r * 0.25);
    FX.mlight.position.set(from.x, from.y, from.z); FX.mlight.intensity = st.cls === 'sr' || st.cls === 'sg' ? 7 : 4;
    const bx = o.x + d.x * 0.8 + cy * 0.26, bz = o.z + d.z * 0.8 - sy * 0.26; FX.part('brass', bx, o.y - 0.12, bz, cy * 2.5 + rnd(-0.5, 0.5), 2 + Math.random(), -sy * 2.5 + rnd(-0.5, 0.5), 0.5, 0.3, 0.3, 0.6);
    if (sl.ammo === 0 && sl.reserve > 0) this.autoRel = 0.3;
  },
};
