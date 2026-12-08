/* ===== Brazos nuevos de primera persona (modelo de Blender: tools/brazos/brazos.py) =====
   Una malla con piel por brazo: manga, puño, brazalete con luz y guante con dedos articulados. La mano usa los mismos
   nombres de articulación que la mano WebXR de antes, así que las poses de agarre (Hands.P), la orientación por sockets
   (grip_R / grip_L) y el centro del puño siguen funcionando igual. Lo nuevo es el brazo: hombro, codo y antebrazo salen
   de un IK de dos huesos hacia la muñeca real de la mano en cada fotograma, y el antebrazo reparte el giro de la muñeca
   (hueso forearm2) para que no se retuerza. */
const Brazos = {
  ready: false, src: null, all: [], _pv: [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3()), _mi: new THREE.Matrix4(), _v: [0, 0, 0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3()), _q: [0, 0, 0, 0].map(() => new THREE.Quaternion()), _m: new THREE.Matrix4(), _m2: new THREE.Matrix4(),
  load() {
    if (this._p) return this._p; if (typeof BRAZOS_GLB === 'undefined' || !THREE.GLTFLoader) return (this._p = Promise.resolve());
    const bin = atob(BRAZOS_GLB), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return (this._p = new Promise(res => new THREE.GLTFLoader().parse(u8.buffer, '', g => { this.src = g.scene; this.ready = true; if (typeof VM !== 'undefined') VM.armKey = null; res(); }, e => { console.warn('brazos', e); res(); })));
  },
  // material: color por zonas (canal R del color de vértice): manga, puño, guante, acentos y luz del brazalete
  mat(o) {
    const cols = [o.sleeve, o.cuff, o.glove[0], o.band, o.light || o.band], key = cols.join('|'); this._mc = this._mc || {}; if (this._mc[key]) return this._mc[key];
    const m = Toon.mat({ color: 0xffffff, skinning: true }), C = cols.map(c => new THREE.Color(c).convertSRGBToLinear());
    m.onBeforeCompile = sh => {
      sh.uniforms.zc = { value: C };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 azone; varying float vZn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZn = azone.r * 4.0;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 zc[5]; varying float vZn;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c = zc[0]; if (vZn > 3.5) c = zc[4]; else if (vZn > 2.5) c = zc[3]; else if (vZn > 1.5) c = zc[2]; else if (vZn > 0.5) c = zc[1]; diffuseColor.rgb *= c; }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vZn > 3.5) totalEmissiveRadiance += zc[4] * 1.6;');
    };
    m.customProgramCacheKey = () => 'brazo'; Ink.soft(m); return (this._mc[key] = m);
  },
  colors() {
    const o = VMH.outfit(), ag = typeof D !== 'undefined' && D.agentById && P.tac ? D.agentById[P.tac.agent] : null;
    return { sleeve: o.sleeve, cuff: o.cuff, glove: o.glove, band: o.band || '#d9822b', light: ag ? '#' + new THREE.Color(ag.col).getHexString() : '#4ad8ff' };
  },
  make(side) {
    if (!this.ready) return null; const S = side === 'r' ? 'R' : 'L', V3 = () => new THREE.Vector3();
    const sc = THREE.SkeletonUtils.clone(this.src); sc.updateMatrixWorld(true); let mesh = null;
    sc.traverse(x => { if (x.isSkinnedMesh && x.name.indexOf('Brazo' + S) === 0) mesh = x; }); if (!mesh) return null;
    const bones = {}; mesh.skeleton.bones.forEach(b => { bones[b.name.replace(/_\d+$/, '')] = b; });
    const BW = {}; for (const k in bones) BW[k] = bones[k].matrixWorld.clone();
    const P0 = k => V3().setFromMatrixPosition(BW[k]), Q0 = k => new THREE.Quaternion().setFromRotationMatrix(BW[k]);
    const s0 = P0('upperarm'), e0 = P0('forearm'), m0 = P0('forearm2'), w0 = P0('wrist'), n0 = V3().crossVectors(V3().subVectors(e0, s0), V3().subVectors(w0, e0)).normalize();
    // cada hueso del brazo: su eje y la normal del plano del codo, en su propio marco local (para reconstruirlo en cualquier pose)
    const loc = (k, a) => { const qi = Q0(k).invert(); return { a: a.clone().normalize().applyQuaternion(qi), n: n0.clone().applyQuaternion(qi) }; };
    const nb = {
      up: Object.assign(loc('upperarm', V3().subVectors(e0, s0)), { b: bones.upperarm, L: s0.distanceTo(e0) }),
      fa: Object.assign(loc('forearm', V3().subVectors(w0, e0)), { b: bones.forearm, L: e0.distanceTo(w0) }),
      f2: Object.assign(loc('forearm2', V3().subVectors(w0, e0)), { b: bones.forearm2, L: e0.distanceTo(w0) }),
      mid: e0.distanceTo(m0) / e0.distanceTo(w0), rel: Q0('forearm2').invert().multiply(Q0('wrist')), mesh, wr: bones.wrist,
    };
    // mano: la muñeca se separa del antebrazo y cuelga de su propio grupo (marco canónico: dedos -Z, pulgar +Y, origen en la muñeca)
    const root = new THREE.Group(), arm = new THREE.Group(); root.add(arm); const wr = bones.wrist; arm.add(wr); wr.position.set(0, 0, 0); wr.quaternion.identity(); wr.scale.set(1, 1, 1);
    const hb = {}; for (const k in bones) if (!/^(upperarm|forearm2?)$/.test(k)) hb[k] = bones[k];
    const bind = {}; for (const k in hb) bind[k] = { p: hb[k].position.clone(), q: hb[k].quaternion.clone() };
    const V = k => bind[k].p.clone(), d = V('middle-finger-tip').sub(V('middle-finger-metacarpal')).normalize(), s = V('index-finger-metacarpal').sub(V('pinky-finger-metacarpal'));
    s.addScaledVector(d, -s.dot(d)).normalize(); const palm = side === 'r' ? V3().crossVectors(s, d) : V3().crossVectors(d, s);
    const mFrom = new THREE.Matrix4().makeBasis(V3().crossVectors(s, d.clone().negate()).normalize(), s, d.clone().negate());
    arm.quaternion.setFromRotationMatrix(mFrom).invert(); nb.s = s.clone();
    const h = { side, root, arm, sc: wr, mesh, bones: hb, bind, palm, d, s, wrist: V3(), len: V('middle-finger-tip').length(), curl: {}, nb: true };
    // grupo del brazo: malla y huesos del brazo (planos; el IK les da su transformación del mundo)
    const g = new THREE.Group(); g.add(root, mesh, nb.up.b, nb.fa.b, nb.f2.b); mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1);
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    const ge = mesh.geometry; if (ge.attributes.color && !ge.attributes.azone) ge.setAttribute('azone', ge.attributes.color);
    mesh.material = this.mat(this.colors()); ESTILO.hull(g, ESTILO.contorno.mano);
    // piezas antiguas (manga y puño cilíndricos): se conservan invisibles por compatibilidad con el código que las coloca
    if (!VMH.sleeveGeo) { const c = new THREE.CylinderGeometry(0.062, 0.05, 1, 8, 1, true); c.translate(0, 0.5, 0); VMH.sleeveGeo = c; }
    const dm = new THREE.MeshBasicMaterial(), sl = new THREE.Mesh(VMH.sleeveGeo, dm), cf = new THREE.Mesh(VMH.sleeveGeo, dm); sl.visible = cf.visible = false; g.add(sl, cf);
    const A = { h, g, sl, cf, nb, side: S }; this.all.push(A); if (this.all.length > 48) this.all = this.all.filter(x => x.g.parent); return A;
  },
  // coloca un hueso del brazo en el mundo: origen p, eje a y normal del plano del codo n; escala a lo largo del eje
  put(B, p, a, n, len) {
    const [x1, y1, z1, x2, y2, z2] = this._pv, q = this._q[0], m = this._m;
    // base local (eje, normal, binormal) -> base del mundo
    x1.copy(B.a); y1.copy(B.n).addScaledVector(x1, -y1.dot(x1)).normalize(); z1.crossVectors(x1, y1);
    x2.copy(a); y2.copy(n).addScaledVector(x2, -y2.dot(x2)).normalize(); z2.crossVectors(x2, y2);
    const ml = this._m2.makeBasis(x1, y1, z1); m.makeBasis(x2, y2, z2).multiply(ml.transpose()); q.setFromRotationMatrix(m);
    return q;
  },
  setWorld(b, pos, q, sY, parentInv) {
    b.matrix.compose(pos, q, this._sc.set(1, 1, 1)); b.matrix.premultiply(parentInv); b.matrix.decompose(b.position, b.quaternion, b.scale);
    // estirado solo a lo largo del eje del hueso (el eje local de los huesos de Blender es +Y)
    b.scale.set(1, sY, 1);
  },
  _sc: new THREE.Vector3(),
  sync(A) {
    const nb = A.nb, h = A.h, g = A.g; if (!nb || !VM.root) return; const V = this._v;
    VM.root.updateMatrixWorld(true); g.updateMatrixWorld(true); h.root.updateMatrixWorld(true);
    const W = V[6].setFromMatrixPosition(nb.wr.matrixWorld), side = A.side, Sh = (VMA.SH[side] || VMA.SH.R).clone(), pole = (VMA.POLE[side] || VMA.POLE.R).clone();
    if (VM.model) Sh.add(V[7].set(VM.model.position.x * 0.35, VM.model.position.y * 0.35, 0));
    VM.root.localToWorld(Sh); pole.transformDirection(VM.root.matrixWorld);
    const UA = nb.up.L, FA = nb.fa.L, d = V[0].subVectors(W, Sh); let L = d.length(); d.multiplyScalar(1 / (L || 1));
    if (L > UA + FA - 0.003) { Sh.copy(W).addScaledVector(d, -(UA + FA - 0.003)); L = UA + FA - 0.003; }
    if (L < Math.abs(UA - FA) + 0.02) L = Math.abs(UA - FA) + 0.02;
    const ca = clamp((UA * UA + L * L - FA * FA) / (2 * UA * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const pp = V[1].copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), E = V[2].copy(Sh).addScaledVector(d, UA * ca).addScaledVector(pp, UA * sa);
    const aU = V[3].subVectors(E, Sh).normalize(), aF = V[4].subVectors(W, E); const lf = aF.length(); aF.multiplyScalar(1 / (lf || 1));
    const n = V[5].crossVectors(aU, aF); if (n.lengthSq() < 1e-6) n.crossVectors(aU, pp); n.normalize();
    const inv = this._mi.copy(g.matrixWorld).invert();
    const qU = this.put(nb.up, Sh, aU, n).clone(); this.setWorld(nb.up.b, Sh, qU, E.distanceTo(Sh) / UA, inv);
    const qF = this.put(nb.fa, E, aF, n).clone();
    // giro del antebrazo: cuánto gira la mano alrededor del eje respecto a como estaría sin girar
    const qH = this._q[1].setFromRotationMatrix(nb.wr.matrixWorld), lh = V[7].copy(nb.s).applyQuaternion(qH), qF2 = this.put(nb.f2, E, aF, n).clone();
    const lb = new THREE.Vector3().copy(nb.s).applyQuaternion(this._q[2].copy(qF2).multiply(nb.rel));
    lh.addScaledVector(aF, -lh.dot(aF)); lb.addScaledVector(aF, -lb.dot(aF)); let tw = 0;
    if (lh.lengthSq() > 1e-6 && lb.lengthSq() > 1e-6) { lh.normalize(); lb.normalize(); tw = Math.atan2(aF.dot(new THREE.Vector3().crossVectors(lb, lh)), clamp(lb.dot(lh), -1, 1)); }
    const k = lf / FA, qT = this._q[3];
    this.setWorld(nb.fa.b, E, qT.setFromAxisAngle(aF, tw * 0.2).multiply(qF), k, inv);
    const pm = new THREE.Vector3().copy(E).addScaledVector(aF, lf * nb.mid);
    this.setWorld(nb.f2.b, pm, qT.setFromAxisAngle(aF, tw * 0.62).multiply(qF2), k, inv);
    A.ik = { S: Sh.clone(), E: E.clone(), W: W.clone(), tw };
  },
  visible(o) { for (let x = o; x; x = x.parent) { if (!x.visible) return false; if (x.isScene) return true; } return false; },
  syncAll() {
    for (const A of this.all) {
      if (!A.g.parent || !this.visible(A.g)) continue;
      if (A.up) A.up.visible = false; if (A.el) A.el.visible = false; A.sl.visible = A.cf.visible = false;
      try { this.sync(A); } catch (e) { if (!this._warned) { this._warned = true; console.warn('brazos', e); } }
    }
  },
};
Brazos.load();
// todos los brazos de primera persona (arma, cuchillo, núcleo) salen del modelo nuevo cuando está cargado
{ const a0 = VMH.arm; VMH.arm = function (side) { return (Brazos.ready && Brazos.make(side)) || a0.apply(this, arguments); }; }
// el IK del brazo se resuelve justo antes de dibujar la escena del arma (todo lo demás ya está colocado)
{ const r0 = Ink.render; Ink.render = function (r, scene, cam, vmScene, vmCam, showVM) { if (showVM && Brazos.all.length) Brazos.syncAll(); return r0.apply(this, arguments); }; }
// mano izquierda bajo el guardamanos: se coloca por la palma (no por el centro del puño), así la palma toca el
// guardamanos por debajo y los dedos lo rodean por el otro lado aunque cambie cuánto se cierran
Brazos.palmAnchor = function (h) {
  const r = h.root; r.updateMatrixWorld(true); const B = h.bones, w = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion();
  B['middle-finger-metacarpal'].getWorldPosition(w); B['index-finger-phalanx-proximal'].getWorldPosition(a); B['pinky-finger-phalanx-proximal'].getWorldPosition(b);
  const c = a.add(b).multiplyScalar(0.5).lerp(w, 0.3); B.wrist.getWorldQuaternion(q); const n = h.palm.clone().applyQuaternion(q).normalize();
  c.addScaledVector(n, 0.018); return c.applyMatrix4(new THREE.Matrix4().copy(r.matrixWorld).invert());
};
{ const c0 = VMA.center; VMA.center = function (A) {
    if (A && A.h && A.h.nb && typeof VM !== 'undefined' && A === VM.L && VM.model && VM.model.userData.gripLKind === 'under') { const r = A.h.root; r.position.set(0, 0, 0); r.quaternion.identity(); A.c = Brazos.palmAnchor(A.h).multiplyScalar(r.scale.x); return A.c; }
    return c0.apply(this, arguments);
  }; }
