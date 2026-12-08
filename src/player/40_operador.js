/* ===== Operador (fase 1): personaje propio estilizado, techwear con armadura, generado en código =====
   Una sola malla con esqueleto (nombres Mixamo: mixamorigHips, mixamorigSpine…), así que es 1 llamada de dibujo por
   personaje (+1 del contorno). Cada vértice guarda qué pieza es (chaqueta, pantalón, armadura, guantes, botas, casco,
   visor, tiras, neón, logo) y el color sale de la paleta del patrocinador; el visor lleva el color del equipo.
   Las piezas de armadura están pegadas a la superficie del cuerpo y pesan sobre su hueso: no flotan ni se separan.
   Socket hand_R_weapon en la mano derecha: el arma cuelga de ahí (con su punto de empuñadura grip_R en el socket).
   Dos niveles de detalle (el lejano sin bolsillos ni tiras). Proporciones estilizadas: hombros anchos, cintura
   estrecha y piernas largas. Mirando hacia +Z en su espacio; izquierda del personaje = +X. */
const OPR = {
  ARM: 40 * Math.PI / 180, UA: 0.285, FA: 0.255,
  PID: { jacket: 0, pants: 1, armor: 2, armor2: 3, gloves: 4, boots: 5, skin: 6, helmet: 7, visor: 8, strap: 9, neon: 10, logo: 11 },
  // ---------- esqueleto ----------
  def() {
    if (this.L) return this.L; const c = Math.cos(this.ARM), s = Math.sin(this.ARM), L = [], add = (n, p, x, y, z) => L.push({ n: 'mixamorig' + n, p: p ? 'mixamorig' + p : null, v: new THREE.Vector3(x, y, z) });
    add('Hips', null, 0, 0.98, 0); add('Spine', 'Hips', 0, 1.085, -0.005); add('Spine1', 'Spine', 0, 1.21, -0.012); add('Spine2', 'Spine1', 0, 1.335, -0.012);
    add('Neck', 'Spine2', 0, 1.515, -0.006); add('Head', 'Neck', 0, 1.596, 0.006); add('HeadTop_End', 'Head', 0, 1.81, 0.006);
    for (const [S, k] of [['Left', 1], ['Right', -1]]) {
      const ax = 0.198, ay = 1.448, ex = ax + this.UA * c, ey = ay - this.UA * s, wx = ex + this.FA * c, wy = ey - this.FA * s;
      add(S + 'Shoulder', 'Spine2', k * 0.06, 1.462, -0.012); add(S + 'Arm', S + 'Shoulder', k * ax, ay, -0.01); add(S + 'ForeArm', S + 'Arm', k * ex, ey, -0.01);
      add(S + 'Hand', S + 'ForeArm', k * wx, wy, -0.01); add(S + 'HandIndex1', S + 'Hand', k * (wx + 0.085 * c), wy - 0.085 * s, -0.01);
      add(S + 'UpLeg', 'Hips', k * 0.096, 0.935, 0); add(S + 'Leg', S + 'UpLeg', k * 0.102, 0.515, 0.008); add(S + 'Foot', S + 'Leg', k * 0.104, 0.095, -0.012);
      add(S + 'ToeBase', S + 'Foot', k * 0.104, 0.028, 0.105); add(S + 'Toe_End', S + 'ToeBase', k * 0.104, 0.028, 0.19);
    }
    this.L = L; this.I = {}; L.forEach((b, i) => { this.I[b.n.slice(9)] = i; }); this.mirB = L.map(b => { const nm = b.n.slice(9), m = nm.startsWith('Left') ? 'Right' + nm.slice(4) : nm.startsWith('Right') ? 'Left' + nm.slice(5) : nm; return this.I[m]; });
    return L;
  },
  P(n) { return this.def()[this.I[n]].v; },
  // pesos a lo largo de una cadena de articulaciones: el hueso j manda en su tramo y se funde con los vecinos cerca de las juntas
  chainW(s, J) {
    let j = 0; while (j < J.length - 2 && s >= J[j + 1][1]) j++; const a = J[j], b = J[j + 1], t = clamp((s - a[1]) / Math.max(1e-4, b[1] - a[1]), -1, 2);
    const sm = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0), 0, 1); return u * u * (3 - 2 * u); };
    if (t < 0) return [[a[0], 1]]; if (t > 1) return [[b[0], 1]];
    const up = sm(0.62, 1.0, t) * 0.5, dn = j > 0 ? (1 - sm(0.0, 0.38, t)) * 0.5 : 0, out = [[a[0], 1 - up - dn], [b[0], up]]; if (dn > 0) out.push([J[j - 1][0], dn]); return out;
  },
  // ---------- piezas (cada una es una BufferGeometry con pesos y número de pieza) ----------
  finish(g, pid, wfn, smooth) {
    g.deleteAttribute('uv'); if (smooth !== false && THREE.BufferGeometryUtils.mergeVertices) g = THREE.BufferGeometryUtils.mergeVertices(g, 1e-5); g.computeVertexNormals();
    const P = g.attributes.position, n = P.count, si = new Float32Array(n * 4), sw = new Float32Array(n * 4), pa = new Float32Array(n).fill(pid);
    for (let i = 0; i < n; i++) { const w = typeof wfn === 'function' ? wfn(P.getX(i), P.getY(i), P.getZ(i), i) : wfn; let tot = 0; for (let k = 0; k < 4 && k < w.length; k++) tot += w[k][1]; for (let k = 0; k < 4; k++) { const e = w[k]; si[i * 4 + k] = e ? e[0] : 0; sw[i * 4 + k] = e && tot > 0 ? e[1] / tot : 0; } }
    g.setAttribute('bi', new THREE.BufferAttribute(si, 4)); g.setAttribute('bw', new THREE.BufferAttribute(sw, 4)); g.setAttribute('pid', new THREE.BufferAttribute(pa, 1)); return g;
  },
  // superelipsoide (caja redondeada si e < 1) con giro y posición; "half" recorta (solo la mitad de arriba)
  sbox(sx, sy, sz, e, seg) {
    const g = new THREE.SphereGeometry(1, seg || 14, Math.max(6, (seg || 14) * 0.6 | 0)), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const f = v => Math.sign(v) * Math.pow(Math.abs(v), e); P.setXYZ(i, f(P.getX(i)) * sx / 2, f(P.getY(i)) * sy / 2, f(P.getZ(i)) * sz / 2); } return g;
  },
  // casquete de elipsoide entre dos ángulos polares (0 = arriba) y, opcional, solo un arco horizontal (delante)
  cap(rx, ry, rz, th0, th1, ph0, ph1, ws, hs) {
    const g = new THREE.SphereGeometry(1, ws || 18, hs || 8, ph0 === undefined ? 0 : ph0, ph1 === undefined ? Math.PI * 2 : ph1 - ph0, th0, th1 - th0), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * rx, P.getY(i) * ry, P.getZ(i) * rz); return g;
  },
  place(g, x, y, z, rx, ry, rz) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); return g; },
  // tubo por una cadena de puntos: secciones elípticas, costura compartida (sin cortes) y tapas opcionales
  tube(path, segs, capA, capB) {
    const n = path.length, pos = [], idx = [], T = new THREE.Vector3(), A = new THREE.Vector3(), Bv = new THREE.Vector3(), ref = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) {
      const p = path[i]; T.subVectors(path[Math.min(n - 1, i + 1)].p, path[Math.max(0, i - 1)].p).normalize(); const r = p.ref || ref;
      A.crossVectors(T, r); if (A.lengthSq() < 1e-6) A.set(1, 0, 0); A.normalize(); Bv.crossVectors(A, T).normalize();
      for (let k = 0; k < segs; k++) { const a = k / segs * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = p.e || 1, fx = Math.sign(ca) * Math.pow(Math.abs(ca), e), fz = Math.sign(sa) * Math.pow(Math.abs(sa), e);
        pos.push(p.p.x + A.x * fx * p.ra + Bv.x * fz * p.rb, p.p.y + A.y * fx * p.ra + Bv.y * fz * p.rb, p.p.z + A.z * fx * p.ra + Bv.z * fz * p.rb); }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < segs; k++) { const a = i * segs + k, b = i * segs + (k + 1) % segs, c = a + segs, d = b + segs; idx.push(a, c, b, b, c, d); }
    const S = [];
    if (capA) { const c0 = pos.length / 3; pos.push(path[0].p.x + (capA.x || 0), path[0].p.y + (capA.y || 0), path[0].p.z + (capA.z || 0)); for (let k = 0; k < segs; k++) idx.push(c0, k, (k + 1) % segs); S.push(c0); }
    if (capB) { const c1 = pos.length / 3, o = (n - 1) * segs; pos.push(path[n - 1].p.x + (capB.x || 0), path[n - 1].p.y + (capB.y || 0), path[n - 1].p.z + (capB.z || 0)); for (let k = 0; k < segs; k++) idx.push(c1, o + (k + 1) % segs, o + k); S.push(c1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.userData.ring = segs; g.userData.n = n; return g;
  },
  // ---------- montaje del cuerpo (LOD 0 detallado, LOD 1 sencillo) ----------
  build(lod) {
    const key = 'g' + lod; if (this[key]) return this[key]; const L = this.def(), I = this.I, PD = this.PID, parts = [], hi = lod === 0;
    const add = (g, pid, w, opt) => parts.push({ g: this.finish(g, pid, w, opt && opt.smooth), mir: opt && opt.mir, both: opt && opt.both, uv: opt && opt.uv });
    const c = Math.cos(this.ARM), s = Math.sin(this.ARM), V3 = (x, y, z) => new THREE.Vector3(x, y, z), SEG = hi ? 16 : 8, LS = hi ? 12 : 7;
    // --- torso (caderas, cintura, pecho y cuello) ---
    const TR = [[0.83, 0.095, 0.075, 0, 0.9], [0.875, 0.15, 0.104, 0, 0.85], [0.945, 0.172, 0.118, -0.004, 0.8], [1.02, 0.162, 0.112, 0, 0.8], [1.09, 0.149, 0.107, 0.002, 0.82], [1.17, 0.158, 0.114, 0.006, 0.8],
      [1.26, 0.18, 0.126, 0.012, 0.78], [1.35, 0.195, 0.13, 0.012, 0.76], [1.425, 0.198, 0.118, 0, 0.78], [1.475, 0.17, 0.1, -0.008, 0.85], [1.508, 0.09, 0.076, -0.004, 1], [1.55, 0.06, 0.06, 0.006, 1], [1.62, 0.056, 0.056, 0.012, 1]];
    const tj = [[I.Hips, 0.98], [I.Spine, 1.085], [I.Spine1, 1.21], [I.Spine2, 1.335], [I.Neck, 1.515], [I.Head, 1.6]];
    const torso = this.tube(TR.map(([y, ra, rb, zc, e]) => ({ p: V3(0, y, zc), ra, rb, e, ref: V3(0, 0, 1) })).map(p => Object.assign(p, { ref: V3(0, 0, -1) })), SEG, { y: -0.02 }, null);
    add(torso, PD.jacket, (x, y) => this.chainW(y, tj));
    // --- brazo izquierdo (el derecho es su espejo): manga de la chaqueta desde dentro del hombro hasta la muñeca ---
    const sh = this.P('LeftArm'), ad = V3(c, -s, 0), Lw = this.UA + this.FA;
    const AR = [[-0.05, 0.06, 1], [0, 0.066, 1], [0.06, 0.062, 1], [0.15, 0.056, 0.96], [0.24, 0.05, 0.96], [this.UA, 0.047, 0.96], [this.UA + 0.05, 0.05, 0.95], [this.UA + 0.15, 0.044, 0.94], [Lw - 0.01, 0.037, 0.95], [Lw + 0.005, 0.036, 0.95]];
    const aj = [[I.LeftShoulder, -0.14], [I.LeftArm, 0], [I.LeftForeArm, this.UA], [I.LeftHand, Lw]];
    const arm = this.tube(AR.map(([t, r, f]) => ({ p: sh.clone().addScaledVector(ad, t), ra: r, rb: r * f, ref: V3(0, 0, 1) })), LS, { x: -c * 0.03, y: s * 0.03 }, null);
    add(arm, PD.jacket, (x, y, z) => this.chainW(V3(x, y, z).sub(sh).dot(ad), aj), { both: true });
    // --- pierna izquierda: pantalón desde dentro de la cadera hasta dentro de la bota ---
    const hp = this.P('LeftUpLeg'), kn = this.P('LeftLeg'), an = this.P('LeftFoot'), th = kn.clone().sub(hp).length(), cl = an.clone().sub(kn).length();
    const legP = t => t <= th ? hp.clone().lerp(kn, t / th) : kn.clone().lerp(an, (t - th) / cl);
    const LR = [[-0.07, 0.1, 0.1, 0], [0, 0.098, 0.102, 0], [0.1, 0.091, 0.095, 0], [0.24, 0.08, 0.084, 0], [0.36, 0.068, 0.07, 0], [th, 0.064, 0.066, 0.004], [th + 0.07, 0.067, 0.07, -0.008], [th + 0.17, 0.064, 0.066, -0.012], [th + 0.3, 0.054, 0.055, -0.006], [th + cl - 0.05, 0.05, 0.05, 0], [th + cl + 0.02, 0.05, 0.05, 0]];
    const lj = [[I.Hips, -0.1], [I.LeftUpLeg, 0], [I.LeftLeg, th], [I.LeftFoot, th + cl]];
    const leg = this.tube(LR.map(([t, ra, rb, dz]) => ({ p: legP(t).add(V3(0, 0, dz)), ra, rb, ref: V3(0, 0, 1) })), hi ? 14 : 8, null, null);
    add(leg, PD.pants, (x, y, z) => { const t = y >= hp.y ? -(y - hp.y) : y > kn.y ? (hp.y - y) / (hp.y - kn.y) * th : th + (kn.y - y) / (kn.y - an.y) * cl; return this.chainW(t, lj); }, { both: true });
    // --- botas: pie redondeado, caña, suela y puntera ---
    const ft = this.P('LeftFoot'), toe = this.P('LeftToeBase');
    const bootW = (x, y, z) => z > toe.z - 0.01 ? [[I.LeftToeBase, 0.7], [I.LeftFoot, 0.3]] : [[I.LeftFoot, 1]];
    add(this.place(this.sbox(0.118, 0.105, 0.275, 0.38, hi ? 16 : 8), ft.x, 0.058, 0.052), PD.boots, bootW, { both: true });
    add(this.place(this.tube([{ p: V3(ft.x, 0.05, -0.008), ra: 0.06, rb: 0.064 }, { p: V3(ft.x, 0.2, -0.006), ra: 0.058, rb: 0.062 }, { p: V3(ft.x, 0.215, -0.006), ra: 0.06, rb: 0.064 }], hi ? 12 : 7, null, { y: 0.0 }), 0, 0, 0), PD.boots, (x, y) => y > 0.15 ? [[I.LeftLeg, 0.6], [I.LeftFoot, 0.4]] : [[I.LeftFoot, 1]], { both: true });
    add(this.place(this.sbox(0.124, 0.03, 0.285, 0.3, hi ? 14 : 8), ft.x, 0.012, 0.05), PD.strap, bootW, { both: true });
    if (hi) add(this.place(this.sbox(0.1, 0.05, 0.06, 0.5, 10), ft.x, 0.07, 0.165), PD.armor2, [[I.LeftToeBase, 1]], { both: true });
    // --- rodillera ---
    add(this.place(this.sbox(0.1, 0.115, 0.05, 0.42, hi ? 12 : 8), kn.x, kn.y - 0.02, kn.z + 0.066, -0.05, 0, 0), PD.armor, [[I.LeftLeg, 1]], { both: true });
    // --- manos: puño de guante cerrado alrededor del eje del arma (se monta en la derecha y el espejo da la izquierda) ---
    { const wr = this.P('RightHand'), d = V3(-c, -s, 0), n = V3(s, -c, 0), Ys = V3(0, 0, 1), Zs = d.clone().negate(), Xs = new THREE.Vector3().crossVectors(Ys, Zs).normalize();
      // marco del socket: X = dorso de la mano, Y = "arriba" del arma, Z = hacia atrás (el cañón va por -Z, como en los modelos de arma)
      const So = wr.clone().addScaledVector(d, 0.066).addScaledVector(n, 0.012), M = new THREE.Matrix4().makeBasis(Xs, Ys, Zs).setPosition(So);
      const hw = [[I.RightHand, 1]], fist = (g) => { g.applyMatrix4(M); return g; };
      add(fist(this.place(this.sbox(0.058, 0.092, 0.098, 0.42, hi ? 12 : 8), 0.012, 0.0, 0.006)), PD.gloves, hw, { both: true });
      add(fist(this.place(this.sbox(0.066, 0.086, 0.042, 0.5, hi ? 12 : 8), -0.006, -0.008, -0.036)), PD.gloves, hw, { both: true });
      add(fist(this.place(this.sbox(0.026, 0.026, 0.062, 0.55, hi ? 10 : 6), -0.03, 0.034, -0.008, 0.2, 0, 0)), PD.gloves, hw, { both: true });
      add(fist(this.place(this.sbox(0.052, 0.074, 0.06, 0.5, hi ? 10 : 6), 0.012, 0.0, 0.042)), PD.gloves, hw, { both: true });
      const cuff = this.tube([{ p: wr.clone().addScaledVector(d, -0.03), ra: 0.043, rb: 0.041 }, { p: wr.clone().addScaledVector(d, 0.02), ra: 0.042, rb: 0.04 }], hi ? 12 : 7, null, null);
      add(cuff, PD.armor2, (x, y, z) => V3(x, y, z).sub(wr).dot(d) < -0.01 ? [[I.RightForeArm, 0.6], [I.RightHand, 0.4]] : [[I.RightHand, 1]], { both: true });
      // offset del socket respecto a la muñeca, en ejes del modelo en reposo (los huesos no tienen giro de reposo)
      this.sock = { pos: So.clone().sub(wr), X: Xs.clone(), Y: Ys.clone(), Z: Zs.clone(), d: d.clone(), n: n.clone() };
    }
    // --- hombreras y codera ---
    { const sp = sh.clone().addScaledVector(ad, 0.035).add(V3(0, 0.035, 0)), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(s, c, 0)), m = new THREE.Matrix4().compose(sp, q, V3(1, 1, 1));
      const pad = this.cap(0.082, 0.06, 0.082, 0, Math.PI * 0.42, 0, Math.PI * 2, hi ? 14 : 8, hi ? 5 : 3); pad.applyMatrix4(m); add(pad, PD.armor, [[I.LeftArm, 1]], { both: true });
      if (hi) { const el = sh.clone().addScaledVector(ad, this.UA - 0.005), g = this.sbox(0.07, 0.06, 0.04, 0.5, 8); g.applyMatrix4(new THREE.Matrix4().compose(el.add(V3(0, 0, -0.042)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -this.ARM)), V3(1, 1, 1))); add(g, PD.armor2, [[I.LeftForeArm, 1]], { both: true }); } }
    // --- cabeza: cara cubierta (casco, visor y máscara) ---
    const hd = this.P('Head'), hw = [[I.Head, 1]];
    add(this.place(this.sbox(0.162, 0.2, 0.178, 0.96, hi ? 18 : 10), 0, hd.y + 0.068, hd.z + 0.006), PD.skin, hw);
    add(this.place(this.cap(0.118, 0.11, 0.128, 0, Math.PI * 0.6, 0, Math.PI * 2, hi ? 20 : 10, hi ? 8 : 4), 0, hd.y + 0.088, hd.z - 0.004), PD.helmet, hw);
    add(this.place(this.cap(0.124, 0.11, 0.135, Math.PI * 0.43, Math.PI * 0.55, Math.PI * 0.14, Math.PI * 0.86, hi ? 16 : 8, 3), 0, hd.y + 0.083, hd.z - 0.002), PD.visor, hw, { smooth: false });
    add(this.place(this.cap(0.104, 0.085, 0.122, Math.PI * 0.55, Math.PI * 0.9, Math.PI * 0.06, Math.PI * 0.94, hi ? 16 : 8, hi ? 5 : 3), 0, hd.y + 0.07, hd.z + 0.006), PD.armor, hw, { smooth: false });
    add(this.place(this.sbox(0.034, 0.07, 0.07, 0.5, hi ? 10 : 6), 0.112, hd.y + 0.072, hd.z - 0.004), PD.armor2, hw, { both: true });
    // protector de nuca (el casco tapa la parte de atrás de la cabeza)
    add(this.place(this.cap(0.116, 0.11, 0.126, Math.PI * 0.58, Math.PI * 0.8, Math.PI * 1.08, Math.PI * 1.92, hi ? 12 : 6, 2), 0, hd.y + 0.088, hd.z - 0.004), PD.helmet, hw, { smooth: false });
    if (hi) { add(this.place(this.sbox(0.034, 0.034, 0.03, 0.6, 8), 0.062, hd.y + 0.03, hd.z + 0.1), PD.strap, hw, { both: true }); add(this.place(this.sbox(0.05, 0.022, 0.05, 0.5, 8), 0, hd.y + 0.19, hd.z + 0.06), PD.neon, hw); }
    // --- portaplacas: placa delantera y trasera, tiras de hombro y laterales, bolsillos, neón y logo ---
    const s2 = [[I.Spine2, 1]], s1 = [[I.Spine1, 1]], s12 = (x, y) => y > 1.27 ? s2 : y > 1.2 ? [[I.Spine2, 0.5], [I.Spine1, 0.5]] : s1;
    add(this.place(this.sbox(0.31, 0.27, 0.06, 0.32, hi ? 16 : 8), 0, 1.3, 0.128, -0.06, 0, 0), PD.armor, s12);
    add(this.place(this.sbox(0.31, 0.29, 0.055, 0.32, hi ? 16 : 8), 0, 1.31, -0.13, 0.04, 0, 0), PD.armor, s12);
    add(this.place(this.sbox(0.052, 0.03, 0.26, 0.4, hi ? 10 : 6), 0.112, 1.462, -0.006), PD.strap, s2, { both: true });
    add(this.place(this.sbox(0.03, 0.085, 0.24, 0.45, hi ? 10 : 6), 0.178, 1.25, 0.0), PD.strap, s12, { both: true });
    if (hi) {
      for (const x of [-0.085, 0, 0.085]) add(this.place(this.sbox(0.072, 0.09, 0.05, 0.45, 10), x, 1.205, 0.168), PD.armor2, s1);
      add(this.place(this.sbox(0.24, 0.014, 0.014, 0.6, 8), 0, 1.4, 0.163, -0.06, 0, 0), PD.neon, s2);
      add(this.place(this.sbox(0.2, 0.16, 0.07, 0.4, 12), 0, 1.3, -0.185, 0.04, 0, 0), PD.armor2, s12);
      add(this.place(this.sbox(0.012, 0.16, 0.012, 0.7, 6), -0.07, 1.46, -0.19, -0.12, 0, 0), PD.strap, s2);
      add(this.place(this.sbox(0.02, 0.02, 0.02, 0.7, 6), -0.07, 1.54, -0.2), PD.neon, s2);
      // logo del patrocinador en el pecho (lado izquierdo) y en la hombrera
      const lg = new THREE.PlaneGeometry(0.085, 0.085); this.place(lg, 0.074, 1.358, 0.162, -0.06, 0, 0); add(lg, PD.logo, s2, { smooth: false, uv: true });
    }
    // --- cinturón con hebilla y bolsillos, faldón trasero (techwear) y cuello alto ---
    add(this.tube([{ p: V3(0, 0.945, -0.004), ra: 0.181, rb: 0.127, e: 0.8 }, { p: V3(0, 0.99, -0.002), ra: 0.176, rb: 0.123, e: 0.8 }], SEG, null, null), PD.strap, [[I.Hips, 1]]);
    if (hi) { add(this.place(this.sbox(0.06, 0.044, 0.02, 0.5, 8), 0, 0.968, 0.124), PD.neon, [[I.Hips, 1]]); add(this.place(this.sbox(0.06, 0.08, 0.075, 0.5, 10), 0.17, 0.93, 0.03), PD.armor2, [[I.Hips, 1]], { both: true }); }
    add(this.place(this.sbox(0.3, 0.2, 0.026, 0.55, hi ? 12 : 6), 0, 0.83, -0.122, 0.12, 0, 0), PD.jacket, [[I.Hips, 1]]);
    add(this.tube([{ p: V3(0, 1.47, -0.01), ra: 0.1, rb: 0.088 }, { p: V3(0, 1.56, 0.0), ra: 0.078, rb: 0.074 }], SEG, null, null), PD.armor2, (x, y) => y > 1.515 ? [[I.Neck, 0.7], [I.Spine2, 0.3]] : s2);
    // funda en el muslo derecho
    if (hi) { const rh = this.P('RightUpLeg'); add(this.place(this.sbox(0.05, 0.14, 0.1, 0.45, 10), rh.x - 0.098, 0.76, 0.005, 0, 0, 0.06), PD.armor2, [[I.RightUpLeg, 1]]); }
    // --- unión en una geometría, con el espejo de las piezas izquierdas ---
    const out = { p: [], n: [], pid: [], bi: [], bw: [], uv: [], ix: [] };
    const push = (g, mir, uv) => {
      const P = g.attributes.position, N = g.attributes.normal, BI = g.attributes.bi, BW = g.attributes.bw, PI = g.attributes.pid, base = out.p.length / 3, k = mir ? -1 : 1;
      for (let i = 0; i < P.count; i++) {
        out.p.push(P.getX(i) * k, P.getY(i), P.getZ(i)); out.n.push(N.getX(i) * k, N.getY(i), N.getZ(i)); out.pid.push(PI.getX(i));
        for (let j = 0; j < 4; j++) { const b = BI.array[i * 4 + j]; out.bi.push(mir ? this.mirB[b] : b); out.bw.push(BW.array[i * 4 + j]); }
        if (uv) { const u = (P.getX(i) * k - (mir ? -0.074 : 0.074)) / 0.085 + 0.5, v = (P.getY(i) - 1.358) / 0.085 + 0.5; out.uv.push(mir ? 1 - u : u, v); } else out.uv.push(0, 0);
      }
      const I0 = g.index; for (let i = 0; i < I0.count; i += 3) { const a = base + I0.getX(i), b = base + I0.getX(i + 1), cc = base + I0.getX(i + 2); if (mir) out.ix.push(a, cc, b); else out.ix.push(a, b, cc); }
    };
    for (const q of parts) { if (!q.g.index) q.g.setIndex([...Array(q.g.attributes.position.count).keys()]); push(q.g, false, q.uv); if (q.both) push(q.g, true, false); }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3));
    G.setAttribute('pid', new THREE.Float32BufferAttribute(out.pid, 1)); G.setAttribute('luv', new THREE.Float32BufferAttribute(out.uv, 2));
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.bi, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.bw, 4));
    G.setIndex(out.ix); G.computeBoundingSphere(); G.userData.shared = true; G.userData.tris = out.ix.length / 3;
    return (this[key] = G);
  },
  // ---------- logos de los patrocinadores (atlas 4×2 dibujado desde sus SVG) ----------
  logoTex() {
    if (this._lt) return this._lt; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    D.agents.forEach((a, i) => {
      const ox = (i % 4) * 128, oy = (i >> 2) * 128, col = '#' + new THREE.Color(a.col).getHexString();
      x.fillStyle = '#140e1c'; x.beginPath(); x.arc(ox + 64, oy + 64, 60, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(ox + 64, oy + 64, 52, 0, 7); x.fill();
      const svg = spLogo(a).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" style="color:#ffffff" '), img = new Image();
      img.onload = () => { x.drawImage(img, ox + 24, oy + 24, 80, 80); t.needsUpdate = true; }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    return (this._lt = t);
  },
  // ---------- paleta: patrocinador + outfit + equipo ----------
  outfits: [
    { n: 'Estándar', jacket: 0.14, pants: '#394050', gloves: '#2a2b31', boots: '#22232a', helm: 'arm' },
    { n: 'Blanco', jacket: '#e8e4da', pants: '#c9c4b8', gloves: '#3a3c44', boots: '#2a2c33', helm: 'light' },
    { n: 'Sigilo', jacket: '#1d1f26', pants: '#1a1c22', gloves: '#16171b', boots: '#121317', helm: 'dark' },
  ],
  pal(aid, team, outfit, rim) {
    const a = D.agentById[aid] || D.agents[0], o = this.outfits[outfit || 0] || this.outfits[0], C = h => '#' + new THREE.Color(h).getHexString(), mix = (h1, h2, k) => C(new THREE.Color(h1).lerp(new THREE.Color(h2), k));
    const vis = team === 1 ? ESTILO.pal.equipo.enemigo : ESTILO.pal.equipo.aliado;
    return { aid: a.id, outfit: outfit || 0, team: team || 0, rim: rim === undefined ? null : rim,
      cols: [typeof o.jacket === 'number' ? mix('#262a34', a.col, o.jacket) : o.jacket, o.pants, C(a.col), mix(a.col2, '#141418', 0.25), o.gloves, o.boots, '#c99a7a',
        o.helm === 'arm' ? mix(a.col, '#1d1f26', 0.55) : o.helm === 'light' ? '#efece4' : '#202229', C(vis), '#17151c', C(a.col), '#ffffff'],
      tile: Math.max(0, D.agents.indexOf(a)) };
  },
  mats: {},
  mat(pal, hidden) {
    const key = pal.cols.join() + '|' + pal.tile + '|' + (pal.rim || '') + (hidden ? '|h' : ''); if (this.mats[key]) return this.mats[key];
    const m = Toon.mat({ color: 0xffffff, skinning: true }), cols = pal.cols.map(h => new THREE.Color(h).convertSRGBToLinear()), lt = this.logoTex(), tile = new THREE.Vector2((pal.tile % 4) / 4, 1 - ((pal.tile >> 2) + 1) / 2);
    m.onBeforeCompile = sh => {
      sh.uniforms.opc = { value: cols }; sh.uniforms.opLogo = { value: lt }; sh.uniforms.opTile = { value: tile };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float pid; attribute vec2 luv; varying float vPid; varying vec2 vLuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPid = pid; vLuv = luv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 opc[12]; uniform sampler2D opLogo; uniform vec2 opTile; varying float vPid; varying vec2 vLuv;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          int ip = int( vPid + 0.5 ); vec3 oc = opc[0];
          for ( int k = 1; k < 12; k++ ) if ( k == ip ) oc = opc[k];
          if ( ip == 11 ) { vec4 lg = texture2D( opLogo, opTile + clamp( vLuv, 0.0, 1.0 ) * vec2( 0.25, 0.5 ) ); lg.rgb = pow( lg.rgb, vec3( 2.2 ) ); if ( lg.a < 0.5 ) discard; oc = lg.rgb; }
          diffuseColor.rgb *= oc;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif ( ip == 8 ) totalEmissiveRadiance += oc * 1.6; else if ( ip == 10 ) totalEmissiveRadiance += oc * 1.1;');
    };
    m.customProgramCacheKey = () => 'operador2';
    if (pal.rim) ESTILO.rim(m, pal.rim);
    if (hidden) { m.colorWrite = false; m.depthWrite = false; }
    return (this.mats[key] = m);
  },
  skeleton() {
    const L = this.def(), bones = L.map(b => { const o = new THREE.Bone(); o.name = b.n; return o; });
    L.forEach((b, i) => { if (b.p) { const pi = L.findIndex(q => q.n === b.p); bones[pi].add(bones[i]); bones[i].position.copy(b.v).sub(L[pi].v); } else bones[i].position.copy(b.v); });
    return { root: bones[0], bones };
  },
};
