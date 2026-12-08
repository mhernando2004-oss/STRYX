/* ===== Primera persona con manos articuladas: arma, cuchillo (agarre invertido) y núcleo ===== */
const _vY = new THREE.Vector3(0, 1, 0), _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _vC = new THREE.Vector3(), _mB = new THREE.Matrix4(), _qA = new THREE.Quaternion();
Object.assign(Hands, {
  // orienta la mano: B = hacia dónde mira el dorso, T = hacia dónde apunta el pulgar (eje del puño)
  orient(h, B, T, q) {
    const b = _vA.copy(B).normalize(), t = _vB.copy(T); t.addScaledVector(b, -t.dot(b)).normalize();
    const F = h.side === 'r' ? _vC.crossVectors(t, b) : _vC.crossVectors(b, t);
    const x = new THREE.Vector3().crossVectors(t, F.clone().negate()); _mB.makeBasis(x, t, F.clone().negate()); (q || h.root.quaternion).setFromRotationMatrix(_mB);
  },
  // orienta con la dirección de los dedos estirados F y la del pulgar T
  orientFT(h, F, T, q) { const f = _vA.copy(F).normalize(), t = _vB.copy(T); t.addScaledVector(f, -t.dot(f)).normalize(); const z = f.clone().negate(), x = new THREE.Vector3().crossVectors(t, z); _mB.makeBasis(x, t, z); (q || h.root.quaternion).setFromRotationMatrix(_mB); },
  // centro del hueco del puño en el espacio de la mano (para colocar empuñaduras)
  gripCenter(h) {
    h.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(h.root.matrixWorld).invert(), c = new THREE.Vector3(), p = new THREE.Vector3(); let n = 0;
    for (const f of this.FING) for (const j of ['phalanx-proximal', 'phalanx-distal']) { h.bones[f + '-' + j].getWorldPosition(p); c.add(p.applyMatrix4(inv)); n++; }
    return c.multiplyScalar(1 / n);
  },
});
const VMH = {
  // pegatina del patrocinador (cromo con borde blanco) en el lado derecho del receptor
  _dc: {},
  decal(m) {
    const a = m.children.find(o => o.userData.slot === 'a'); if (!a) return; const ag = D.agentById[P.tac && P.tac.agent] || D.agents[0]; if (!ag) return;
    const key = ag.id; let t = this._dc[key]; if (!t) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const x = cv.getContext('2d'), col = '#' + new THREE.Color(ag.col).getHexString(); x.scale(2, 2);
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(14, 4); x.lineTo(252, 4); x.lineTo(242, 92); x.lineTo(4, 92); x.closePath(); x.fill(); x.fillStyle = col; x.beginPath(); x.moveTo(22, 12); x.lineTo(242, 12); x.lineTo(234, 84); x.lineTo(14, 84); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.font = 'italic 900 52px "Bebas Neue","Barlow Condensed",Arial Narrow,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ag.short || ag.name, 128, 52); t = this._dc[key] = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; GUN.sharp(t); }
    a.geometry.computeBoundingBox(); const b = a.geometry.boundingBox, w = Math.min(0.08, (b.max.z - b.min.z) * 0.35), h = w * 0.375;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    d.position.set(b.max.x + 0.0012, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2 + w * 0.2); d.rotation.y = Math.PI / 2; d.userData.isHull = true; m.add(d);
  },
  // colores del equipo del jugador (personaje): guante, manga y puño
  outfit() { const o = (D.outfits && D.outfits[P.operator]) || null; return o ? o.vm : { glove: ['#3d434b', '#2c3036', '#555d68'], sleeve: '#2f4a5e', cuff: '#1d232a', band: '#d9822b' }; },
  sleeveGeo: null,
  padGeo() { if (this._pad) return this._pad; const s = new THREE.Shape(), w = 0.07, h = 0.045, r = 0.014; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 3 }); g.rotateY(Math.PI / 2); g.rotateX(Math.PI / 2); return (this._pad = g); },
  // brazo: mano + puño del guante + manga hasta el codo
  arm(side) {
    const o = this.outfit(), h = Hands.make(side, o.glove); if (!h) return null;
    if (!this.sleeveGeo) { const g = new THREE.CylinderGeometry(0.062, 0.05, 1, 16, 1, true); g.translate(0, 0.5, 0); this.sleeveGeo = g; const c = new THREE.CylinderGeometry(0.05, 0.045, 0.075, 16); c.translate(0, 0.036, 0); this.cuffGeo = c; const r = new THREE.TorusGeometry(0.05, 0.007, 6, 16); r.rotateX(Math.PI / 2); this.bandGeo = r; }
    const g = new THREE.Group(), sl = new THREE.Mesh(this.sleeveGeo, Ink.soft(Toon.mat({ color: LC(o.sleeve), side: THREE.DoubleSide }))), cf = new THREE.Mesh(this.cuffGeo, Ink.soft(Toon.mat({ color: LC(o.cuff) }))), bd = new THREE.Mesh(this.bandGeo, Ink.soft(Toon.mat({ color: LC(o.band) })));
    g.add(h.root, sl, cf); cf.add(bd); bd.position.y = 0.045; h.root.scale.setScalar(1.18);
    // parche acolchado en el dorso (nudillos)
    const kb = new THREE.Mesh(this.padGeo(), Ink.soft(Toon.mat({ color: LC(o.pad || '#7a7468') }))); h.root.add(kb); { const B = h.bind, mid = B['index-finger-phalanx-proximal'].p.clone().add(B['pinky-finger-phalanx-proximal'].p).multiplyScalar(0.5).add(B['middle-finger-metacarpal'].p).multiplyScalar(0.5); mid.applyMatrix4(new THREE.Matrix4().compose(h.sc.position, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))).applyQuaternion(h.arm.quaternion); kb.position.copy(mid).add(new THREE.Vector3(side === 'r' ? 0.018 : -0.018, 0, 0)); }
    return { h, g, sl, cf };
  },
  // coloca un brazo: mano con dorso B y pulgar T, el centro del puño en "at" (o la muñeca si wrist), y el codo en "elbow"
  place(A, pose, B, T, at, elbow, wrist) {
    const h = A.h; Hands.pose(h, pose); Hands.orient(h, B, T); h.root.position.set(0, 0, 0); h.root.updateMatrixWorld(true);
    if (wrist) h.root.position.copy(at); else { const c = Hands.gripCenter(h).multiplyScalar(h.root.scale.x).applyQuaternion(h.root.quaternion); h.root.position.copy(at).sub(c); }
    const w = h.root.position, dir = _vA.subVectors(elbow, w), L = dir.length(); dir.normalize();
    A.cf.position.copy(w).addScaledVector(dir, -0.012); A.cf.quaternion.setFromUnitVectors(_vY, dir);
    A.sl.position.copy(w).addScaledVector(dir, 0.04); A.sl.quaternion.setFromUnitVectors(_vY, dir); A.sl.scale.set(1, Math.max(0.05, L - 0.04), 1);
  },
};
Object.assign(VM, {
  set(slot, agentId) {
    if (this.model) { this.root.remove(this.model); }
    const w = P.weapons[slot.wid] || { camo: 'base', att: [] }, m = this.model = Models.weapon(slot.wid, w.camo, w.att), st = slot.st, U = m.userData;
    this.ensureArms();
    if (this.R) {
      const pi = !!U.pistol || st.cls === 'pi', g = new THREE.Vector3(0, (U.gripY || -0.06) + 0.005, U.gripZ !== undefined ? U.gripZ : 0.03);
      m.add(this.R.g); this.R.g.visible = true;
      // mano derecha en la empuñadura con el índice en el gatillo
      VMH.place(this.R, Hands.P.trigger, new THREE.Vector3(1, -0.08, 0.1), new THREE.Vector3(0, 0.96, -0.28), g, pi ? new THREE.Vector3(0.16, -0.3, 0.34) : new THREE.Vector3(0.27, -0.4, 0.26));
      if (pi) { // pistola: la izquierda envuelve a la derecha
        m.add(this.L.g); this.L.g.visible = true; VMH.place(this.L, Hands.P.grip, new THREE.Vector3(-0.85, -0.45, 0.2), new THREE.Vector3(0.1, 0.9, -0.42), new THREE.Vector3(-0.022, g.y - 0.02, g.z + 0.005), new THREE.Vector3(-0.2, -0.32, 0.3));
      } else if (U.foreKind === 'vert') { // empuñadura vertical delantera
        m.add(this.L.g); this.L.g.visible = true; VMH.place(this.L, Hands.P.grip, new THREE.Vector3(-1, -0.1, 0.1), new THREE.Vector3(0, 0.97, -0.2), new THREE.Vector3(0.0, U.leftY, U.leftZ), new THREE.Vector3(-0.2, -0.36, U.leftZ + 0.3));
      } else { // fusil: la izquierda bajo el guardamanos, palma arriba
        m.add(this.L.g); this.L.g.visible = true; VMH.place(this.L, Hands.P.support, new THREE.Vector3(-0.15, -1, 0.05), new THREE.Vector3(-0.25, 0.15, -1), new THREE.Vector3(0.0, (U.leftY || -0.012) - 0.0, U.leftZ || -0.35), new THREE.Vector3(-0.16, -0.36, (U.leftZ || -0.35) + 0.32));
      }
    }
    this.flash.position.set(0, U.muzzleY, U.muzzleZ - 0.06); m.add(this.flash);
    // guía de estilo: contorno grueso en el arma y las manos, y pegatina del patrocinador en el costado
    ESTILO.hull(m, ESTILO.contorno.arma, o => /^[abdm]$/.test(o.userData.slot || ''));
    for (const A of [this.R, this.L]) if (A) ESTILO.hull(A.g, ESTILO.contorno.mano);
    VMH.decal(m);
    this.root.add(m); this.buildHands();
  },
  ensureArms() {
    const key = P.operator || 'x'; if (this.armKey === key && this.R) return; if (!Hands.ready) return; this.armKey = key;
    for (const k of ['R', 'L', 'KR', 'KL', 'CL', 'CR']) if (this[k] && this[k].g.parent) this[k].g.parent.remove(this[k].g);
    this.R = VMH.arm('r'); this.L = VMH.arm('l'); this.KR = VMH.arm('r'); this.KL = VMH.arm('l'); this.CL = VMH.arm('l'); this.CR = VMH.arm('r'); this.handKey = null;
  },
  // cuchillo y núcleo: grupos propios en la escena de primera persona
  buildHands() {
    this.ensureArms(); const kid = (P.tac && P.tac.knife) || 'base', key = kid + '|' + this.armKey; if (this.handKey === key && this.hands) return; this.handKey = key;
    if (this.hands) this.root.remove(this.hands);
    const h = this.hands = new THREE.Group(), kn = this.knifeHand = new THREE.Group(), core = this.coreHand = new THREE.Group(); h.add(kn, core); h.visible = false; this.root.add(h);
    // cuchillo en agarre invertido: la hoja sale por el lado del meñique
    if (this.KR) {
      kn.add(this.KR.g); if (this.KL) kn.add(this.KL.g); const A = this.KR; Hands.pose(A.h, Hands.P.grip);
      this.kWrap = new THREE.Group(); A.h.root.add(this.kWrap); const c = Hands.gripCenter(A.h); this.kWrap.position.copy(c);
      this.kBlade = Blade.make(kid); this.kBlade.scale.setScalar(1.2); this.kBlade.position.set(0, -0.06, 0); this.kSpin = new THREE.Group(); this.kSpin.add(this.kBlade); this.kWrap.add(this.kSpin);
    }
    if (this.CL) {
      const cm = CoreModel.make(); cm.scale.setScalar(0.42); core.add(cm, this.CL.g, this.CR.g); this.coreGlow = cm.userData.glow; this.coreMesh = cm;
      VMH.place(this.CL, Hands.P.relax, new THREE.Vector3(-1, -0.2, 0.1), new THREE.Vector3(0, 0.3, -1), new THREE.Vector3(-0.075, 0.045, 0.0), new THREE.Vector3(-0.2, -0.3, 0.3));
      VMH.place(this.CR, Hands.P.relax, new THREE.Vector3(1, -0.2, 0.1), new THREE.Vector3(0, 0.3, -1), new THREE.Vector3(0.075, 0.045, 0.0), new THREE.Vector3(0.2, -0.3, 0.3));
    }
    // golpe rápido (V) con el arma en la mano: usa el mismo brazo del cuchillo
    this.knife = null; ESTILO.hull(h, ESTILO.contorno.mano);
  },
  // animación del cuchillo: sacar, reposo, tajo, estocada e inspección
  handUpdate(dt, p) {
    this.model.visible = false; if (!this.hands) this.buildHands(); const h = this.hands; if (!h) return; h.visible = true;
    this.knifeHand.visible = p.hand === 'knife' || p.hand === 'qmelee'; this.coreHand.visible = p.hand === 'core';
    this.sx += (clamp(-this.swayX * 0.0009, -0.035, 0.035) - this.sx) * Math.min(1, 9 * dt); this.sy += (clamp(this.swayY * 0.0009, -0.035, 0.035) - this.sy) * Math.min(1, 9 * dt); this.swayX = this.swayY = 0;
    this.landY += (-p.landDip * 0.6 - this.landY) * Math.min(1, 14 * dt);
    const sf = Math.min(1, p.speedNow / 6) * (p.ground ? 1 : 0.2), bt = p.bobT * 1.45, bx = Math.sin(bt) * 0.016 * sf, by = Math.abs(Math.cos(bt)) * 0.018 * sf, br = Math.sin(G.now * 1.6) * 0.004;
    if (p.hand === 'core') {
      const k = p.swapT > 0 ? p.swapT / 0.3 : 0;
      h.position.set(0.0 + bx + this.sx, -0.2 - by + this.sy + this.landY + br - 0.25 * k, -0.42); h.rotation.set(0.42 - 0.5 * k, 0, 0);
      if (this.coreGlow) this.coreGlow.material.color.setRGB(1.6 + Math.sin(G.now * 6) * 0.6, 0.5, 2.4); if (this.coreMesh) this.coreMesh.rotation.y = Math.sin(G.now * 0.8) * 0.15;
      return;
    }
    const A = this.KR; if (!A) return;
    const K = window.__kp || {}, V3 = (a, b, c) => new THREE.Vector3(a, b, c);
    let x = (K.x !== undefined ? K.x : 0.12) + bx + this.sx, y = (K.y !== undefined ? K.y : -0.13) - by + this.sy + this.landY + br, z = K.z !== undefined ? K.z : -0.42, rx = 0, ry = 0, rz = 0, spin = 0, fing = 0;
    let lx = (K.lx !== undefined ? K.lx : -0.17) - bx * 0.6 + this.sx, ly = (K.ly !== undefined ? K.ly : -0.14) - by * 0.8 + this.sy + this.landY + br * 1.3, lz = K.lz !== undefined ? K.lz : -0.44, lrx = 0, lrz = 0;
    if (p.swapT > 0) { const k = p.swapT / 0.3, e = k * k; y -= 0.3 * e; x += 0.06 * e; rx -= 0.8 * e; rz -= 0.7 * e; spin = Math.PI * 1.2 * e; ly -= 0.25 * e; }
    if (p.kAtkT > 0) {
      const k = clamp(1 - p.kAtkT / p.kAtkD, 0, 1), ease = u => u * u * (3 - 2 * u);
      if (p.kHeavy) { // estocada: sube el puño y clava hacia delante y abajo
        const wind = ease(clamp(k / 0.35, 0, 1)), hit = ease(clamp((k - 0.35) / 0.16, 0, 1)), back = ease(clamp((k - 0.6) / 0.4, 0, 1)), s1 = hit * (1 - back), w1 = wind * (1 - hit);
        y += 0.07 * w1 - 0.03 * s1; z += 0.04 * w1 - 0.2 * s1; x -= 0.07 * s1; rx += 0.45 * w1 + 0.25 * s1; rz += 0.35 * w1 - 0.15 * s1; ly -= 0.05 * (w1 + s1);
      } else { // tajo: barrido de derecha a izquierda (alterna)
        const dir = p.kSide ? 1 : -1, a1 = ease(clamp(k / 0.2, 0, 1)), sw = ease(clamp((k - 0.14) / 0.28, 0, 1)), back = ease(clamp((k - 0.5) / 0.5, 0, 1));
        const pre = a1 * (1 - sw), mid = sw * (1 - back);
        x += 0.06 * pre * dir - 0.22 * mid * dir; y += 0.05 * pre + 0.03 * mid; z -= 0.1 * mid; ry += 0.4 * pre * dir - 1.0 * mid * dir; rz += 0.5 * pre * dir - 0.5 * mid * dir; rx += 0.15 * mid; lx -= 0.03 * mid * dir; ly -= 0.04 * mid;
      }
    }
    if (this.inspT > 0) { // inspección: gira la muñeca y hace girar el cuchillo entre los dedos
      this.inspT -= dt; const t = 2.6 - this.inspT, k = Math.sin(Math.PI * clamp(t / 2.6, 0, 1));
      x -= 0.08 * k; y += 0.06 * k; z += 0.02 * k; rz += 1.1 * k; ry -= 0.5 * k; rx -= 0.3 * k; ly -= 0.06 * k;
      if (t > 0.8 && t < 1.8) { const u = (t - 0.8) / 1.0; spin += Math.PI * 2 * (u * u * (3 - 2 * u)); fing = Math.sin(Math.PI * u) * 0.7; }
      if (Input.lmb || Input.rmb) this.inspT = 0;
    }
    Hands.pose(A.h, fing ? Hands.mix(Hands.P.grip, Hands.P.relax, fing) : Hands.P.grip);
    this.kSpin.rotation.y = spin + (K.sp !== undefined ? K.sp : 0);
    const F = V3(K.fx !== undefined ? K.fx : -0.2, K.fy !== undefined ? K.fy : 0.75, K.fz !== undefined ? K.fz : -0.6), T = V3(K.tx !== undefined ? K.tx : -0.9, K.ty !== undefined ? K.ty : -0.1, K.tz !== undefined ? K.tz : 0.4);
    const place = (Ar, F, T, px, py, pz, rx, ry, rz, len) => { Hands.orientFT(Ar.h, F, T); Ar.h.root.position.set(0, 0, 0); Ar.h.root.updateMatrixWorld(true); const c = Hands.gripCenter(Ar.h).multiplyScalar(Ar.h.root.scale.x).applyQuaternion(Ar.h.root.quaternion); Ar.h.root.position.copy(c).negate();
      Ar.g.position.set(px, py, pz); Ar.g.rotation.set(rx, ry, rz); const w = Ar.h.root.position, dir = _vA.copy(F).normalize().negate();
      Ar.cf.position.copy(w).addScaledVector(dir, -0.012); Ar.cf.quaternion.setFromUnitVectors(_vY, dir); Ar.sl.position.copy(w).addScaledVector(dir, 0.05); Ar.sl.quaternion.setFromUnitVectors(_vY, dir); Ar.sl.scale.set(1, len, 1); };
    place(A, F, T, x, y, z, rx, ry, rz, 0.4);
    // mano izquierda abierta y relajada, palma abajo
    const B = this.KL; if (B) { Hands.pose(B.h, Hands.P.relax); place(B, V3(K.lfx !== undefined ? K.lfx : 0.25, K.lfy !== undefined ? K.lfy : 0.45, K.lfz !== undefined ? K.lfz : -0.96), V3(K.ltx !== undefined ? K.ltx : 0.95, K.lty !== undefined ? K.lty : 0.2, K.ltz !== undefined ? K.ltz : 0.1), lx, ly, lz, lrx, 0, lrz, 0.4); }
  },
  inspect() { if (Pl.reloadT > 0 || Pl.swapT > 0) return; this.inspT = Pl.hand === 'knife' ? 2.6 : 2.4; },
});
