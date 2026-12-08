/* ===== Manos en primera persona: modelo articulado de 25 articulaciones, guante pintado y poses de agarre ===== */
const Hands = {
  src: {}, ready: false,
  load() {
    if (this._p) return this._p; const L = new THREE.GLTFLoader();
    const one = (k) => new Promise(res => { const bin = atob(HAND_GLB[k]), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); L.parse(buf.buffer, '', g => { this.src[k] = g.scene; res(); }, () => res()); });
    return (this._p = Promise.all([one('l'), one('r')]).then(() => { this.ready = !!(this.src.l && this.src.r); }));
  },
  FING: ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'],
  // guante: dorso, dedos, nudillos y palma en colores distintos según la articulación que mueve cada vértice
  gloveGeo(mesh) {
    const g = mesh.geometry; if (g.userData.gl) return g; const J = g.attributes.skinIndex, W = g.attributes.skinWeight, n = J.count, col = new Float32Array(n * 3);
    const names = mesh.skeleton.bones.map(b => b.name), N = g.attributes.normal, P = g.attributes.position;
    const zone = nm => /tip|distal/.test(nm) ? 2 : /intermediate/.test(nm) ? 1 : /proximal/.test(nm) ? 1 : /thumb/.test(nm) ? 1 : 0;
    for (let i = 0; i < n; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = W.array[i * 4 + k]; if (w > bw) { bw = w; best = J.array[i * 4 + k]; } }
      const z = zone(names[best]); col[i * 3] = z; col[i * 3 + 1] = 0; col[i * 3 + 2] = 0;
    }
    g.setAttribute('gzone', new THREE.BufferAttribute(col, 3)); g.userData.gl = true; return g;
  },
  gloveMat(c) {
    const key = c.join('|'); this._mc = this._mc || {}; if (this._mc[key]) return this._mc[key];
    const m = Toon.mat({ color: 0xffffff, skinning: true }), cols = c.map(x => new THREE.Color(x).convertSRGBToLinear());
    m.onBeforeCompile = sh => {
      sh.uniforms.gc = { value: cols };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gzone; varying float vZ; varying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = gzone.x; vLp = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 gc[3]; varying float vZ; varying vec3 vLp;').replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 c = gc[0]; if (vZ > 1.5) c = gc[2]; else if (vZ > 0.5) c = gc[1];
          float seam = smoothstep(0.004, 0.0, abs(fract(vLp.y * 60.0) - 0.5) - 0.46) * 0.0; c *= 1.0 - seam;
          diffuseColor.rgb *= c; }`);
    };
    m.customProgramCacheKey = () => 'glove'; Ink.soft(m); return (this._mc[key] = m);
  },
  // crea una mano lista para posar. side: 'l' | 'r'. El marco canónico: dedos hacia -Z, pulgar hacia +Y (apretón de manos), origen en la muñeca
  make(side, gc) {
    const src = this.src[side]; if (!src) return null;
    const sc = THREE.SkeletonUtils.clone(src), root = new THREE.Group(), arm = new THREE.Group(); let mesh = null;
    sc.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
    const bones = {}; mesh.skeleton.bones.forEach(b => { bones[b.name] = b; });
    const bind = {}; for (const k in bones) bind[k] = { p: bones[k].position.clone(), q: bones[k].quaternion.clone() };
    const V = k => bind[k].p.clone(), d = V('middle-finger-tip').sub(V('middle-finger-metacarpal')).normalize(), s = V('index-finger-metacarpal').sub(V('pinky-finger-metacarpal'));
    s.addScaledVector(d, -s.dot(d)).normalize(); const palm = side === 'r' ? new THREE.Vector3().crossVectors(s, d) : new THREE.Vector3().crossVectors(d, s);
    // base del modelo -> base canónica
    const mFrom = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(s, d.clone().negate()).normalize(), s, d.clone().negate());
    const q = new THREE.Quaternion().setFromRotationMatrix(mFrom).invert(); const wrist = V('wrist');
    sc.position.copy(wrist).negate(); arm.add(sc); arm.quaternion.copy(q); root.add(arm);
    this.gloveGeo(mesh); mesh.material = this.gloveMat(gc || ['#2b2f35', '#3a3f47', '#1b1e22']); mesh.frustumCulled = false; mesh.castShadow = false;
    const h = { side, root, arm, sc, mesh, bones, bind, palm, d, s, wrist, curl: {} };
    // guante de cómic: dedos y palma más gruesos (escala de cada hueso en perpendicular a su eje)
    const chains = this.FING.map(f => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(x => f + '-' + x)).concat([['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']]);
    for (const ch of chains) for (let i = 0; i < ch.length - 1; i++) {
      const b = bones[ch[i]], v = bind[ch[i + 1]].p.clone().sub(bind[ch[i]].p).applyQuaternion(bind[ch[i]].q.clone().invert()), ax = Math.abs(v.x) > Math.abs(v.y) ? (Math.abs(v.x) > Math.abs(v.z) ? 'x' : 'z') : (Math.abs(v.y) > Math.abs(v.z) ? 'y' : 'z');
      const k = i === 0 ? 1.22 : 1.38; b.scale.set(ax === 'x' ? 1.04 : k, ax === 'y' ? 1.04 : k, ax === 'z' ? 1.04 : k);
    }
    bones.wrist.scale.setScalar(1.18);
    // longitud de la mano (para ajustar escala)
    h.len = V('middle-finger-tip').distanceTo(wrist);
    // puño del guante y manga
    return h;
  },
  _v: new THREE.Vector3(), _w: new THREE.Vector3(), _q: new THREE.Quaternion(), _q2: new THREE.Quaternion(),
  // pose: { f: [[a1,a2,a3] x4 dedos], t: [abducción, flex1, flex2], spread: n }  (radianes)
  pose(h, P) {
    const B = h.bones, bd = h.bind, palm = h.palm;
    for (const k in B) { B[k].position.copy(bd[k].p); B[k].quaternion.copy(bd[k].q); }
    const rot = (names, pivot, axis, ang) => { if (!ang) return; const q = this._q.setFromAxisAngle(axis, ang); for (const n of names) { const b = B[n]; b.position.sub(pivot).applyQuaternion(q).add(pivot); b.quaternion.premultiply(q); } };
    this.FING.forEach((f, i) => {
      const c = P.f[i] || [0, 0, 0], ch = ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(x => f + '-' + x);
      const dir = this._v.subVectors(B[ch[4]].position, B[ch[1]].position).normalize(), axis = new THREE.Vector3().crossVectors(dir, palm).normalize();
      if (P.spread) { const sp = (i - 1.2) * P.spread; rot(ch.slice(1), B[ch[1]].position.clone(), palm, sp * (h.side === 'r' ? 1 : -1)); }
      for (let j = 0; j < 3; j++) rot(ch.slice(j + 1), B[ch[j + 1]].position.clone(), axis, c[j]);
    });
    const t = P.t || [0, 0, 0], tc = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
    // el pulgar gira hacia la palma (oposición) y luego se flexiona
    // t[3]: abre el pulgar en el plano de la palma, alejándolo de los dedos (para apoyarlo a lo largo de un guardamanos)
    if (t[3]) rot(tc, B[tc[0]].position.clone(), palm, t[3] * (h.side === 'r' ? -1 : 1));
    const tdir = this._w.subVectors(B[tc[3]].position, B[tc[0]].position).normalize();
    rot(tc, B[tc[0]].position.clone(), h.d, t[0] * (h.side === 'r' ? -1 : 1));
    const tax = new THREE.Vector3().crossVectors(tdir, palm).normalize();
    rot(tc.slice(1), B[tc[1]].position.clone(), tax, t[1]); rot(tc.slice(2), B[tc[2]].position.clone(), tax, t[2]);
  },
  // poses base
  P: {
    grip: { f: [[1.25, 1.2, 0.7], [1.35, 1.25, 0.7], [1.4, 1.25, 0.7], [1.45, 1.2, 0.7]], t: [0.9, 0.5, 0.45], spread: -0.03 },
    trigger: { f: [[0.75, 0.75, 0.35], [1.35, 1.25, 0.7], [1.4, 1.25, 0.7], [1.45, 1.2, 0.7]], t: [0.9, 0.45, 0.4], spread: -0.03 },
    support: { f: [[0.55, 0.65, 0.35], [0.7, 0.75, 0.4], [0.8, 0.8, 0.4], [0.95, 0.85, 0.4]], t: [0.55, 0.25, 0.2], spread: 0.04 },
    relax: { f: [[0.25, 0.3, 0.15], [0.3, 0.35, 0.2], [0.35, 0.4, 0.2], [0.45, 0.45, 0.25]], t: [0.25, 0.1, 0.1], spread: 0.05 },
    open: { f: [[0.05, 0.05, 0.02], [0.05, 0.05, 0.02], [0.08, 0.06, 0.02], [0.1, 0.08, 0.04]], t: [0.05, 0, 0], spread: 0.1 },
    fist: { f: [[1.5, 1.5, 1.0], [1.5, 1.55, 1.0], [1.5, 1.55, 1.0], [1.5, 1.5, 1.0]], t: [1.1, 0.7, 0.7], spread: -0.05 },
  },
  mix(a, b, k) { const o = { f: [], t: [], spread: (a.spread || 0) * (1 - k) + (b.spread || 0) * k }; for (let i = 0; i < 4; i++) o.f.push([0, 1, 2].map(j => a.f[i][j] * (1 - k) + b.f[i][j] * k)); for (let j = 0; j < 4; j++) o.t.push((a.t[j] || 0) * (1 - k) + (b.t[j] || 0) * k); return o; },
};
