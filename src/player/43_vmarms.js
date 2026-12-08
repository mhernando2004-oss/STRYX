/* ===== Fase 2: brazos en primera persona con IK y agarre por sockets =====
   Cada arma trae dos empties: grip_R (la mano derecha cuelga de él) y grip_L (donde va la palma izquierda).
   Los brazos son cadenas hombro → codo → muñeca resueltas cada fotograma con IK de dos huesos y vector polo
   (codos abajo y hacia fuera). La mano izquierda va al socket con peso 1; al recargar o inspeccionar el peso baja a 0,
   la mano sigue su propia animación (cargador, cinturón, descanso) y vuelve al agarre al terminar.
   F9: modo depuración (ejes de los sockets y cadenas de IK, en primera y en tercera persona). */
Object.assign(Hands.P, {
  supportTight: Hands.mix(Hands.P.support, Hands.P.grip, 0.45),
  mag: { f: [[0.95, 0.85, 0.45], [1.05, 0.9, 0.45], [1.1, 0.9, 0.45], [1.15, 0.9, 0.45]], t: [0.75, 0.35, 0.3], spread: -0.01 },
});
const VMA = {
  // hombros fuera de cámara (espacio de la cámara del arma) y largo de brazo y antebrazo
  SH: { R: new THREE.Vector3(0.19, -0.34, 0.08), L: new THREE.Vector3(-0.21, -0.36, -0.04) }, UA: 0.3, FA: 0.3,
  POLE: { R: new THREE.Vector3(0.75, -1, 0.15), L: new THREE.Vector3(-0.8, -1, 0.2) },
  debug: false, w: 1, _fk: null,
  _v: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3()), _q: [0, 0, 0].map(() => new THREE.Quaternion()), _Y: new THREE.Vector3(0, 1, 0),
  setup(vm) {
    const m = vm.model; if (!m || !vm.R || !vm.L) return; const u = m.userData;
    vm.gR = m.getObjectByName('grip_R'); vm.gL = m.getObjectByName('grip_L'); if (!vm.gR || !vm.gL) return;
    if (!this.elbowGeo) this.elbowGeo = new THREE.SphereGeometry(0.056, 14, 10);
    for (const [A, side] of [[vm.R, 'R'], [vm.L, 'L']]) {
      // el brazo (mangas y puño) vive en el espacio de la cámara; la mano, en su socket o colocada por IK
      vm.root.add(A.g); A.g.position.set(0, 0, 0); A.g.rotation.set(0, 0, 0); A.g.visible = true;
      if (!A.up) {
        A.up = new THREE.Mesh(VMH.sleeveGeo, A.sl.material); A.up.scale.set(1.14, 1, 1.14); A.el = new THREE.Mesh(this.elbowGeo, A.cf.material); A.g.add(A.up, A.el);
        ESTILO.hull(A.g, ESTILO.contorno.mano);
      }
      A.side = side;
    }
    // derecha: hija de grip_R, con el centro del puño en el origen del socket
    const R = vm.R; Hands.pose(R.h, Hands.P[u.fingR] || Hands.P.trigger); this.center(R); vm.gR.add(R.h.root); R.h.root.quaternion.identity(); R.h.root.position.copy(R.c).negate();
    // izquierda: en la escena de la cámara; su transformación sale del IK cada fotograma
    const L = vm.L; L.fing = Hands.P[u.fingL] || Hands.P.support; Hands.pose(L.h, L.fing); this.center(L); vm.root.add(L.h.root); this._fk = null; this.w = 1;
  },
  // centro del hueco del puño en el espacio del padre de la mano (con su escala)
  center(A) { const r = A.h.root; r.position.set(0, 0, 0); r.quaternion.identity(); r.updateMatrixWorld(true); A.c = Hands.gripCenter(A.h).multiplyScalar(r.scale.x); return A.c; },
  // IK de dos huesos: codo con vector polo; si la muñeca queda lejos, el hombro (fuera de cámara) se acerca
  arm(A, S0, W, pole, dbg) {
    const [S, d, p, E, t] = this._v, UA = this.UA, FA = this.FA; S.copy(S0); d.subVectors(W, S); let L = d.length(); d.multiplyScalar(1 / (L || 1));
    if (L > UA + FA - 0.002) { S.copy(W).addScaledVector(d, -(UA + FA - 0.002)); L = UA + FA - 0.002; }
    const ca = clamp((UA * UA + L * L - FA * FA) / (2 * UA * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
    p.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); E.copy(S).addScaledVector(d, UA * ca).addScaledVector(p, UA * sa);
    // antebrazo (muñeca → codo), puño en la muñeca, brazo (codo → hombro) y codera
    t.subVectors(E, W); const lf = t.length(); t.multiplyScalar(1 / lf);
    A.cf.position.copy(W).addScaledVector(t, -0.012); A.cf.quaternion.setFromUnitVectors(this._Y, t);
    A.sl.position.copy(W).addScaledVector(t, 0.04); A.sl.quaternion.setFromUnitVectors(this._Y, t); A.sl.scale.set(1, Math.max(0.05, lf - 0.02), 1);
    t.subVectors(S, E); const lu = t.length(); t.multiplyScalar(1 / lu); A.up.position.copy(E); A.up.quaternion.setFromUnitVectors(this._Y, t); A.up.scale.y = lu + 0.06; A.el.position.copy(E);
    if (dbg) dbg.push(S.clone(), E.clone(), E.clone(), W.clone());
  },
  // peso del IK de la mano izquierda (1 = en el arma) y su objetivo animado cuando suelta el arma
  update(vm, dt) {
    const m = vm.model, R = vm.R, L = vm.L, p = Pl, ok = !!(m && R && L && vm.gR && R.h.root.parent === vm.gR);
    const on = ok && m.visible && (!p.hand || p.hand === 'gun' || vm._spec);
    for (const A of [R, L]) if (A && A.g) A.g.visible = on;
    if (L && L.h.root.parent === vm.root) L.h.root.visible = on;
    if (!on) { if (this.dbgVM) this.dbgVM.visible = false; return; }
    m.updateMatrixWorld(true); const u = m.userData, V = this._v, [qik, qa] = this._q;
    // brazo derecho: la mano ya está en grip_R; el IK coloca codo y mangas
    const dbg = this.debug ? [] : null, sway = V[9].set(m.position.x * 0.35, m.position.y * 0.35, 0);
    R.h.root.getWorldPosition(V[5]); V[6].copy(this.SH.R).add(sway); this.arm(R, V[6], V[5], this.POLE.R, dbg);
    // mano izquierda: socket grip_L con peso w; si no, su animación
    vm.gL.getWorldPosition(V[7]); vm.gL.getWorldQuaternion(qik);
    let wT = 1, uR = -1, uI = -1;
    if (!vm._spec && p.reloadT > 0 && p.reloadDur > 0) { uR = 1 - p.reloadT / p.reloadDur; wT = 1 - this.ss(0, 0.08, uR) + this.ss(0.86, 1, uR); }
    else if (vm.inspT > 0) { uI = 1 - vm.inspT / 2.4; wT = 1 - this.ss(0, 0.12, uI) + this.ss(0.85, 1, uI); }
    this.w = wT; const w = wT;
    const P = V[8].copy(V[7]); qa.copy(qik);
    if (w < 1) {
      const mag = V[0].set(-0.03, (u.magY || -0.02) - (u.magL || 0.1) * 0.55, -(u.magF || 0.1)), belt = V[1].set(-0.2, -0.5, -0.3);
      m.localToWorld(mag);
      if (uR >= 0) { // recarga: al cargador, lo saca y baja al cinturón, vuelve con otro, lo mete y regresa al agarre
        const e = this.ss.bind(this);
        const pull = V[2].set(0, -0.1, 0.01).applyQuaternion(m.quaternion).add(mag); // el cargador sale hacia abajo (se ve) antes de bajar al cinturón
        if (uR < 0.22) P.lerpVectors(V[7], mag, e(0.0, 0.22, uR)); else if (uR < 0.3) P.lerpVectors(mag, pull, e(0.22, 0.3, uR)); else if (uR < 0.42) P.lerpVectors(pull, belt, e(0.3, 0.42, uR));
        else if (uR < 0.6) P.lerpVectors(belt, V[2].set(0, -0.09, 0).applyQuaternion(m.quaternion).add(mag), e(0.42, 0.6, uR)); else if (uR < 0.7) P.lerpVectors(V[2].set(0, -0.09, 0).applyQuaternion(m.quaternion).add(mag), mag, e(0.6, 0.7, uR));
        else if (uR < 0.78) P.copy(mag).addScaledVector(this._Y, 0.012 * Math.sin((uR - 0.7) / 0.08 * Math.PI)); else P.lerpVectors(mag, V[7], e(0.78, 1, uR));
        qa.premultiply(this._q[2].setFromAxisAngle(V[3].set(1, 0, 0).applyQuaternion(m.quaternion), 0.55));
      } else if (uI >= 0) { const k = this.ss(0, 0.2, uI) * (1 - this.ss(0.8, 1, uI)); P.lerpVectors(V[7], V[1].set(-0.2, -0.33, -0.36), k); qa.premultiply(this._q[2].setFromAxisAngle(V[3].set(0, 0, 1), -0.6 * k)); }
      P.lerpVectors(P, V[7], w); qa.slerp(qik, w);
    }
    // dedos: los del arma con peso 1; sujetando el cargador (o relajada) con peso 0
    const fk = Math.round(w * 20) / 20; if (fk !== this._fk) { this._fk = fk; Hands.pose(L.h, Hands.mix(uI >= 0 ? Hands.P.relax : Hands.P.mag, L.fing, fk)); this.center(L); }
    L.h.root.quaternion.copy(qa); L.h.root.position.copy(P).sub(V[4].copy(L.c).applyQuaternion(qa));
    L.h.root.getWorldPosition(V[5]); V[6].copy(this.SH.L).add(sway); this.arm(L, V[6], V[5], this.POLE.L, dbg);
    if (this.debug) this.drawVM(vm, dbg); else if (this.dbgVM) this.dbgVM.visible = false;
  },
  ss(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },

  // ---------- depuración (F9): segmentos gruesos y bolas por encima de todo (las líneas de WebGL miden 1 px) ----------
  dbgPool(parent, key) {
    const D0 = this['_' + key] || (this['_' + key] = { segs: [], balls: [], n: 0, b: 0, root: new THREE.Group() }); if (D0.root.parent !== parent) parent.add(D0.root);
    if (!this._sg) { this._sg = new THREE.CylinderGeometry(1, 1, 1, 6); this._sg.translate(0, 0.5, 0); this._bg = new THREE.SphereGeometry(1, 8, 6); this._dm = {}; }
    D0.n = 0; D0.b = 0; D0.root.visible = true; return D0;
  },
  dmat(c) { return this._dm[c] || (this._dm[c] = new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: 0.95, toneMapped: false })); },
  seg(D0, a, b, r, c) {
    let m = D0.segs[D0.n]; if (!m) { m = D0.segs[D0.n] = new THREE.Mesh(this._sg, this.dmat(c)); m.renderOrder = 999; m.frustumCulled = false; D0.root.add(m); }
    D0.n++; m.material = this.dmat(c); m.visible = true; const d = this._v[3].subVectors(b, a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(this._Y, d.multiplyScalar(1 / (L || 1))); m.scale.set(r, L, r);
  },
  ball(D0, p, r, c) { let m = D0.balls[D0.b]; if (!m) { m = D0.balls[D0.b] = new THREE.Mesh(this._bg, this.dmat(c)); m.renderOrder = 999; m.frustumCulled = false; D0.root.add(m); } D0.b++; m.material = this.dmat(c); m.visible = true; m.position.copy(p); m.scale.setScalar(r); },
  sock(D0, o, len, r) { const p = o.getWorldPosition(new THREE.Vector3()), q = o.getWorldQuaternion(new THREE.Quaternion()); [[1, 0, 0, 0xff3b3b], [0, 1, 0, 0x39ff5a], [0, 0, 1, 0x3b8cff]].forEach(([x, y, z, c]) => this.seg(D0, p, p.clone().add(new THREE.Vector3(x, y, z).applyQuaternion(q).multiplyScalar(len)), r, c)); this.ball(D0, p, r * 2.2, 0xffffff); },
  dbgEnd(D0) { for (let i = D0.n; i < D0.segs.length; i++) D0.segs[i].visible = false; for (let i = D0.b; i < D0.balls.length; i++) D0.balls[i].visible = false; },
  drawVM(vm, pts) {
    const D0 = this.dbgPool(vm.root, 'dvm'); this.dbgVM = D0.root;
    for (let i = 0; i < pts.length; i += 2) this.seg(D0, pts[i], pts[i + 1], 0.0022, 0x39ff88);
    for (let i = 0; i < pts.length; i += 4) { this.ball(D0, pts[i + 1], 0.006, 0xffe14a); this.ball(D0, pts[i + 3], 0.006, 0xff7a2a); }
    this.sock(D0, vm.gR, 0.045, 0.0016); this.sock(D0, vm.gL, 0.045, 0.0016); this.dbgEnd(D0);
  },
  // tercera persona: cadenas de los brazos (hombro → codo → mano), socket del arma y grip_L de cada personaje visible
  drawWorld() {
    const on = this.debug && G.scene && G.state === 'playing'; if (!on) { if (this._dw) this._dw.root.visible = false; return; }
    const D0 = this.dbgPool(G.scene, 'dw'), v = () => new THREE.Vector3();
    for (const s of G.soldiers) {
      const r = s.mesh && s.mesh.userData.rig; if (!r || !r.opr || !s.alive || !s.mesh.visible || s.isPlayer) continue; const B = r.bones;
      for (const S of ['Left', 'Right']) { const a = B[S + 'Arm'].getWorldPosition(v()), b = B[S + 'ForeArm'].getWorldPosition(v()), c = B[S + 'Hand'].getWorldPosition(v()); this.seg(D0, a, b, 0.012, 0x39ff88); this.seg(D0, b, c, 0.012, 0x39ff88); this.ball(D0, b, 0.03, 0xffe14a); this.ball(D0, c, 0.03, 0xff7a2a); }
      if (r.gun && r.gun.visible) { this.sock(D0, r.holder, 0.14, 0.006); const gl = r.gun.getObjectByName('grip_L'); if (gl) this.sock(D0, gl, 0.14, 0.006); }
    }
    this.dbgEnd(D0);
  },
  toggle() { this.debug = !this.debug; if (typeof HUD !== 'undefined' && HUD.toast) HUD.toast(this.debug ? 'Depuración: sockets e IK visibles (F9)' : 'Depuración desactivada'); if (!this.debug) { this.drawWorld(); if (this.dbgVM) this.dbgVM.visible = false; } },
};
{
  const set0 = VM.set; VM.set = function () { const r = set0.apply(this, arguments); VMA.setup(this); return r; };
  const up0 = VM.update; VM.update = function (dt) { const r = up0.apply(this, arguments); this._spec = false; VMA.update(this, dt); VMA.drawWorld(); return r; };
  const sp0 = VM.specUpdate; VM.specUpdate = function (b, dt) { const r = sp0.apply(this, arguments); this._spec = true; VMA.update(this, dt); VMA.drawWorld(); return r; };
  addEventListener('keydown', e => { if (e.code === 'F9') { e.preventDefault(); VMA.toggle(); } });
}
