/* ===== Assets 3D: carga, armas reales, soldados animados por IK y decorado de mapas ===== */
// Configuración de cada arma con modelo real. Fracciones medidas sobre el modelo:
// gz = empuñadura desde atrás, gy = origen (base del cajón) desde abajo, sy = línea de mira, lz = mano izquierda desde atrás.
D.wm = {
  kestrel: { m: 'sm_rifle', rot: [0, Math.PI, 0], L: 0.86, gz: 0.33, gy: 0.6, sy: 0.93, lz: 0.72 },
  tempestad: { m: 'sm_rifle', rot: [0, Math.PI, 0], L: 0.8, gz: 0.33, gy: 0.6, sy: 0.93, lz: 0.72 },
  bastion: { m: 'rifle_001', rot: [0, Math.PI / 2, 0], L: 0.9, gz: 0.34, gy: 0.64, sy: 0.93, lz: 0.7 },
  trueno: { m: 'shotgun_001', rot: [0, Math.PI / 2, 0], L: 0.98, gz: 0.25, gy: 0.6, sy: 0.97, lz: 0.66 },
  yunque: { m: 'shotgun_001', rot: [0, Math.PI / 2, 0], L: 0.9, gz: 0.25, gy: 0.6, sy: 0.97, lz: 0.66 },
  lince: { m: 'sniper_rifle_001', rot: [0, Math.PI / 2, 0], L: 1.0, gz: 0.34, gy: 0.4, sy: 0.8, lz: 0.62 },
  aguijon: { m: 'sniper_rifle_001', rot: [0, Math.PI / 2, 0], L: 1.15, gz: 0.34, gy: 0.4, sy: 0.8, lz: 0.62 },
  cobre: { m: 'pistol_001', rot: [0, Math.PI / 2, 0], L: 0.3, gz: 0.18, gy: 0.7, sy: 0.99, lz: 0.15, pistol: 1 },
};
const Assets = {
  ready: false, prog: 0, props: {}, wtpl: {}, soldier: null, icons: {}, _v: new THREE.Vector3(),
  load(onProg) {
    if (!THREE.GLTFLoader) return Promise.resolve();
    const files = [['props', 'assets/props.b64.js', 6.4], ['weapons', 'assets/weapons.b64.js', 0.23], ['soldier', 'assets/soldier.b64.js', 0.52], ['lod', 'assets/soldier_lod.b64.js', 0.3]];
    const loader = new THREE.GLTFLoader(); if (typeof MeshoptDecoder !== 'undefined') loader.setMeshoptDecoder(MeshoptDecoder);
    const total = files.reduce((a, f) => a + f[2], 0), done = {};
    const upd = () => { let s = 0; for (const f of files) s += (done[f[0]] || 0) * f[2]; this.prog = s / total; if (onProg) onProg(this.prog); };
    // cada modelo viaja como base64 dentro de un .js (el alojamiento no sirve .glb); se descarga con progreso y se decodifica aquí
    const get = async (k, url, mb) => {
      const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
      const total = +r.headers.get('content-length') || mb * 1048576, rd = r.body && r.body.getReader ? r.body.getReader() : null; let txt;
      if (rd) { const parts = []; let got = 0; for (;;) { const { done: dn, value } = await rd.read(); if (dn) break; parts.push(value); got += value.length; done[k] = Math.min(0.97, got / total); upd(); } const all = new Uint8Array(got); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } txt = new TextDecoder().decode(all); }
      else txt = await r.text();
      const bin = atob(txt.trim()), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return new Promise((res, rej) => loader.parse(u8.buffer, '', res, rej));
    };
    return Promise.all(files.map(([k, url, mb]) => get(k, url, mb).then(g => { done[k] = 1; upd(); this['_' + k] = g; }).catch(err => console.warn('No se pudo cargar', url, err))))
      .then(() => { try { this.setup(); } catch (e) { console.error(e); this.ready = false; } });
  },
  setup() {
    if (!this._props || !this._weapons || !this._soldier) return;
    const box = new THREE.Box3();
    this._props.scene.updateMatrixWorld(true);
    this._props.scene.traverse(o => {
      if (!o.name || !/^prop:?/.test(o.name) || this.props[o.name.replace(/^prop:?/, '')]) return;
      const key = o.name.replace(/^prop:?/, ''), w = new THREE.Group(), c = o.clone(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1); w.add(c); w.updateMatrixWorld(true);
      box.setFromObject(w); const sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3()); c.position.set(-ctr.x, -box.min.y, -ctr.z);
      c.traverse(m => { if (m.isMesh) { m.castShadow = sz.y > 0.3; m.receiveShadow = true; const mt = m.material; mt.envMapIntensity = 0.55; if (mt.alphaTest > 0 || /bush/.test(key)) { mt.side = THREE.DoubleSide; mt.alphaTest = 0.5; m.castShadow = false; } } });
      this.props[key] = { tpl: w, size: sz };
    });
    this._weapons.scene.updateMatrixWorld(true);
    this._weapons.scene.traverse(o => { const nm = o.name ? o.name.replace(/^w:?/, '') : ''; if (o.name && /^w:?(rifle|shotgun|sniper|pistol|knife|sight|axe|baseball|sm_rifle)/.test(o.name) && !this.wtpl[nm]) { const g = new THREE.Group(); const c = o.clone(); c.applyMatrix4(o.parent && o.parent.isObject3D && o.parent.name === 'RootNode' ? o.parent.matrixWorld : new THREE.Matrix4()); g.add(c); this.wtpl[nm] = g; } });
    this.soldier = buildSoldierTemplate(this._soldier.scene, this._lod ? this._lod.scene : null); this.soldier.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    this.ready = Object.keys(this.props).length > 10 && !!this.wtpl.rifle_001 && !!this.wtpl.sm_rifle;
  },
  prop(key, x, z, o) {
    const p = this.props[key]; if (!p) return null; o = o || {};
    const m = p.tpl.clone(), r = o.rot || 0;
    if (o.fit) { const q = Math.abs(Math.sin(r)) > 0.7, fw = q ? o.fit[2] : o.fit[0], fd = q ? o.fit[0] : o.fit[2]; m.scale.set(fw / p.size.x, o.fit[1] / p.size.y, fd / p.size.z); }
    else if (o.s) m.scale.setScalar(o.s);
    m.position.set(x, o.y || 0, z); m.rotation.y = r; return m;
  },
  size(key) { return this.props[key] ? this.props[key].size : null; },
};

/* ---------- Camuflaje proyectado (triplanar) para armas con textura propia ---------- */
const CamoFX = {
  cache: {}, texCache: {},
  tex(id) {
    if (this.texCache[id]) return this.texCache[id];
    const m = Models.camoMat(id), t = m.map; return (this.texCache[id] = t);
  },
  mat(base, camoId, scale) {
    if (!camoId || camoId === 'base') return base;
    const k = base.uuid + camoId + scale.toFixed(2); if (this.cache[k]) return this.cache[k];
    const c = D.camos[camoId], m = base.clone(), tex = this.tex(camoId);
    m.userData.camo = { value: tex }; m.userData.cs = { value: scale };
    m.onBeforeCompile = sh => {
      sh.uniforms.camoMap = m.userData.camo; sh.uniforms.camoScale = m.userData.cs;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; uniform sampler2D camoMap; uniform float camoScale;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 p = vOP * camoScale; vec3 w = abs(normalize(vON)); w = pow(w, vec3(4.0)); w /= (w.x + w.y + w.z);
            vec3 cm = texture2D(camoMap, p.zy).rgb * w.x + texture2D(camoMap, p.xz).rgb * w.y + texture2D(camoMap, p.xy).rgb * w.z;
            cm = pow(cm, vec3(2.2)); float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            diffuseColor.rgb = cm * (0.55 + l * 1.1); }`);
    };
    m.customProgramCacheKey = () => 'camo' + camoId;
    m.roughness = c.shiny ? 0.2 : 0.5; m.metalness = c.shiny ? 1 : 0.35;
    if (c.glow) { m.emissive = LC(c.glow); m.emissiveIntensity = 1.4; }
    if (c.anim) { m.emissive = new THREE.Color(0, 0, 0); Models.anim.push(m); }
    return (this.cache[k] = m);
  },
};

/* ---------- Modelo de arma real ---------- */
const _wbase = {};
function wbase(m, wid) {
  const k = m.uuid + wid; if (_wbase[k]) return _wbase[k]; const b = m.clone(); b.envMapIntensity = 0.9;
  if (wid === 'kestrel' || wid === 'tempestad') { const t = wid === 'tempestad'; b.color.setRGB(t ? 0.16 : 0.03, t ? 0.13 : 0.032, t ? 0.09 : 0.036); b.roughness = 0.48; b.metalness = 0.5; }
  return (_wbase[k] = b);
}
function buildRealWeapon(wid, camoId) {
  const cfg = D.wm[wid], tpl = cfg && Assets.wtpl[cfg.m]; if (!tpl) return null;
  const g = new THREE.Group(), inner = tpl.clone(); inner.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
  const holder = new THREE.Group(); holder.add(inner); holder.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(holder), sz = b.getSize(new THREE.Vector3()), k = cfg.L / sz.z; holder.scale.setScalar(k); holder.updateMatrixWorld(true);
  b.setFromObject(holder); const zmin = b.min.z, zmax = b.max.z, ymin = b.min.y, H = b.max.y - b.min.y, len = zmax - zmin;
  const oz = zmax - cfg.gz * len, oy = ymin + cfg.gy * H; holder.position.set(-((b.min.x + b.max.x) / 2), -oy, -oz);
  const scale = 3.2 / cfg.L / k;
  inner.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = CamoFX.mat(wbase(o.material, wid), camoId, scale); } });
  g.add(holder);
  g.userData = { sightY: ymin + cfg.sy * H - oy, muzzleZ: zmin - oz - 0.02, muzzleY: ymin + 0.82 * H - oy, leftZ: zmax - cfg.lz * len - oz, leftY: cfg.pistol ? -0.085 : -0.03, gripY: cfg.pistol ? -0.06 : -0.06, stockLen: zmax - oz, real: 1 };
  return g;
}

/* ---------- Soldado animado por código (IK de brazos y piernas) ---------- */
const _G = new THREE.Vector3(), _A = new THREE.Vector3(), _B = new THREE.Vector3(), _T = new THREE.Vector3(), _P = new THREE.Vector3(), _E = new THREE.Vector3(), _q = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
const _R = new THREE.Vector3(), _F = new THREE.Vector3(), _K = new THREE.Vector3(), _TR = new THREE.Vector3(), _TL = new THREE.Vector3(), _PL = new THREE.Vector3();
// une las 8 mallas con esqueleto del soldado en una sola (1 llamada de dibujo y 1 esqueleto), guardando qué pieza es cada vértice
const PID = { Jacket1: 0, Hair3: 1, Brows_Leashes: 1, 'Body_Arkit:Eye': 4, Gloves1: 2, Jeans1: 3, Shoes1: 4, Head: 5, Body2: 5, Arms: 5 };
function mergeSkinned(scene, ref) {
  const parts = []; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isSkinnedMesh && !/Backpack/.test(o.material.name)) parts.push(o); });
  if (!parts.length) return null; ref = ref || parts[0]; const B0 = ref.skeleton.boneInverses, inv = new THREE.Matrix4(), Q = new THREE.Matrix4();
  const geos = parts.map(o => {
    const src = o.geometry, n = src.attributes.position.count, g = new THREE.BufferGeometry();
    // los atributos comprimidos son enteros normalizados: en r128 getX() devuelve el valor crudo, así que se desnormaliza a mano
    const nf = a => !a.normalized ? 1 : a.array instanceof Int16Array ? 1 / 32767 : a.array instanceof Uint16Array ? 1 / 65535 : a.array instanceof Int8Array ? 1 / 127 : a.array instanceof Uint8Array ? 1 / 255 : 1;
    const f3 = a => { const out = new Float32Array(n * 3), k = nf(a), s = a.itemSize, A = a.array, st = a.isInterleavedBufferAttribute ? a.data.stride : s, of = a.isInterleavedBufferAttribute ? a.offset : 0, AR = a.isInterleavedBufferAttribute ? a.data.array : A; for (let i = 0; i < n; i++) { const j = i * st + of; out[i * 3] = Math.max(-1e9, AR[j] * k); out[i * 3 + 1] = AR[j + 1] * k; out[i * 3 + 2] = AR[j + 2] * k; } return new THREE.BufferAttribute(out, 3); };
    const f4 = (a, T) => { const out = new T(n * 4), k = T === Float32Array ? nf(a) : 1, st = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, of = a.isInterleavedBufferAttribute ? a.offset : 0, AR = a.isInterleavedBufferAttribute ? a.data.array : a.array; for (let i = 0; i < n; i++) { const j = i * st + of; out[i * 4] = AR[j] * k; out[i * 4 + 1] = AR[j + 1] * k; out[i * 4 + 2] = AR[j + 2] * k; out[i * 4 + 3] = AR[j + 3] * k; } return new THREE.BufferAttribute(out, 4); };
    g.setAttribute('position', f3(src.attributes.position)); g.setAttribute('normal', f3(src.attributes.normal));
    g.setAttribute('skinIndex', f4(src.attributes.skinIndex, Uint16Array)); g.setAttribute('skinWeight', f4(src.attributes.skinWeight, Float32Array));
    const pidA = new Float32Array(n).fill(PID[o.material.name] !== undefined ? PID[o.material.name] : 5);
    // la chaqueta pasa a ser camiseta táctica: mangas de distinto color según el hueso que mueve cada vértice
    if (/Jacket/.test(o.material.name)) { const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, names = o.skeleton.bones.map(b => b.name); for (let i = 0; i < n; i++) { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > bw) { bw = sw[i * 4 + k]; bk = si[i * 4 + k]; } const nm = names[bk] || ''; if (/(upperarm|lowerarm|hand)/.test(nm)) { if (/_l$/.test(nm)) pidA[i] = 6; else if (/_r$/.test(nm)) pidA[i] = 7; } } }
    g.setAttribute('pid', new THREE.BufferAttribute(pidA, 1));
    g.setIndex(src.index ? Array.from(src.index.array) : null);
    // lleva la geometría al espacio de enlace de la malla de referencia (por si la compresión cuantizó cada pieza distinto)
    const Bi = o.skeleton.boneInverses; Q.copy(B0[0]).invert().multiply(Bi[0]); if (!isIdentity(Q)) g.applyMatrix4(Q);
    return g;
  });
  const merged = THREE.BufferGeometryUtils.mergeBufferGeometries(geos, false); merged.computeBoundingSphere();
  return { geo: merged, ref, parts };
}
function isIdentity(m) { const e = m.elements, I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (let i = 0; i < 16; i++) if (Math.abs(e[i] - I[i]) > 1e-5) return false; return true; }
function buildSoldierTemplate(main, lod) {
  const a = mergeSkinned(main); if (!a) return main;
  const b = lod ? mergeSkinned(lod, a.ref) : null, ref = a.ref, parent = ref.parent;
  const mk = (geo, name) => { const m = new THREE.SkinnedMesh(geo, ref.material); m.name = name; m.position.copy(ref.position); m.quaternion.copy(ref.quaternion); m.scale.copy(ref.scale); parent.add(m); m.bind(ref.skeleton, ref.bindMatrix); m.castShadow = true; m.frustumCulled = false; return m; };
  mk(a.geo, 'body0'); if (b) mk(b.geo, 'body1');
  for (const p of a.parts) p.parent.remove(p);
  { const rm = []; main.traverse(o => { if (o.isSkinnedMesh && o.name !== 'body0' && o.name !== 'body1') rm.push(o); }); rm.forEach(o => o.parent.remove(o)); }
  return main;
}
const Rig = {
  matCache: {}, geo: null,
  mats(pal) {
    const key = [pal.uni, pal.vest, pal.pants, pal.skin, pal.acc, pal.rim || ''].join('_'); if (this.matCache[key]) return this.matCache[key];
    const rim = pal.rim ? new THREE.Color(pal.rim) : null;
    const S = (c, r) => Toon.mat({ color: LC(c) });
    // un solo material para todo el cuerpo: el color de cada pieza sale de un uniforme según el atributo pid
    const body = Toon.mat({ color: 0xffffff, skinning: true });
    const cols = [pal.uni, pal.vest, 0x141414, pal.pants || 0x2a2c26, 0x161616, pal.skin || 0xb88a6c].map(c => LC(c));
    body.onBeforeCompile = sh => {
      sh.uniforms.pcol = { value: cols };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float pid; varying float vPid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPid = pid;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 pcol[6]; varying float vPid;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float p = vPid + 0.5; vec3 c = pcol[5]; if (p < 1.0) c = pcol[0]; else if (p < 2.0) c = pcol[1]; else if (p < 3.0) c = pcol[2]; else if (p < 4.0) c = pcol[3]; else if (p < 5.0) c = pcol[4]; diffuseColor.rgb *= c; }');
      // contorno de enemigo: borde luminoso según el ángulo de visión (barato y visible a cualquier distancia)
      if (rim) { sh.uniforms.rimCol = { value: rim }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimCol;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += rimCol * (smoothstep(0.42, 0.9, fr) * 2.6); }'); }
    };
    body.customProgramCacheKey = () => rim ? 'stryxbody_rim' : 'stryxbody';
    return (this.matCache[key] = { body, vest: S(pal.vest, 0.7), helm: S(pal.helm || pal.vest, 0.55), acc: new THREE.MeshBasicMaterial({ color: LC(pal.acc).multiplyScalar(2), toneMapped: false }) });
  },
  // geometrías del equipo unidas en una pieza cada una (casco, chaleco)
  gear() {
    if (this.geo) return this.geo; const U = THREE.BufferGeometryUtils, M = new THREE.Matrix4();
    const at = (g, x, y, z, sx, sy, sz) => { g = g.toNonIndexed ? g.clone() : g; M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(M); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; };
    const helm = U.mergeBufferGeometries([at(new THREE.SphereGeometry(0.135, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), 0, 0, 0, 1.05, 0.95, 1.15), at(new THREE.CylinderGeometry(0.15, 0.155, 0.03, 16), 0, 0.005, 0, 1, 1, 1.12), at(new THREE.BoxGeometry(0.06, 0.04, 0.04), 0, 0.07, 0.14)]);
    const vest = U.mergeBufferGeometries([at(new THREE.BoxGeometry(0.4, 0.34, 0.3), 0, 0, 0)].concat([-0.12, 0, 0.12].map(x => at(new THREE.BoxGeometry(0.1, 0.12, 0.06), x, -0.08, 0.17))));
    return (this.geo = { helm, vest, band: new THREE.BoxGeometry(0.2, 0.025, 0.02), arm: new THREE.BoxGeometry(0.09, 0.05, 0.09) });
  },
  make(pal, opt) {
    opt = opt || {};
    const outer = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = Math.PI; inner.scale.setScalar(opt.scale || 0.93); outer.add(inner);
    const model = THREE.SkeletonUtils.clone(Assets.soldier); inner.add(model);
    const M = this.mats(pal), lod = [];
    model.traverse(o => { if (o.isSkinnedMesh) { o.material = M.body; o.castShadow = true; o.frustumCulled = false; lod[o.name === 'body1' ? 1 : 0] = o; } });
    if (lod[1]) lod[1].visible = false;
    const bones = {};
    for (const n of ['pelvis', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r']) bones[n] = model.getObjectByName(n);
    // solo se restauran los huesos que se animan (antes eran los 160)
    const anim = ['pelvis', 'spine_02', 'spine_03', 'spine_05', 'neck_01', 'upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'thigh_l', 'calf_l', 'thigh_r', 'calf_r'].map(n => bones[n]).filter(Boolean);
    const rest = new Map(); for (const b of anim) rest.set(b, b.quaternion.clone());
    outer.updateMatrixWorld(true);
    const len = (a, b) => bones[a].getWorldPosition(_A).distanceTo(bones[b].getWorldPosition(_B)) / inner.scale.x;
    const r = { outer, inner, model, bones, rest, M, lod, zombie: !!opt.zombie, gun: null, holder: new THREE.Group(), anim: 0,
      la: [len('upperarm_l', 'lowerarm_l'), len('lowerarm_l', 'hand_l')], ll: [len('thigh_l', 'calf_l'), len('calf_l', 'foot_l')] };
    const attach = (bone, mesh, pos, rot, shadow) => { mesh.position.copy(pos); if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]); model.add(mesh); model.updateMatrixWorld(true); bone.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(model.matrixWorld); mesh.applyMatrix4(inv); model.remove(mesh); bone.add(mesh); mesh.castShadow = shadow !== false; };
    if (!opt.zombie) {
      const g = this.gear();
      attach(bones.head, new THREE.Mesh(g.helm, M.helm), new THREE.Vector3(0, 1.74, 0));
      r.small = []; const bd = new THREE.Mesh(g.band, M.acc); r.small.push(bd); attach(bones.head, bd, new THREE.Vector3(0, 1.79, 0.155), null, false);
      attach(bones.spine_04, new THREE.Mesh(g.vest, M.vest), new THREE.Vector3(0, 1.28, 0.03));
      const am = new THREE.Mesh(g.arm, M.acc); r.small.push(am); attach(bones.upperarm_l, am, new THREE.Vector3(0.25, 1.36, -0.02), [0, 0, -0.6], false);
      r.holder.position.set(-0.07, 1.33, 0.2); r.holder.rotation.y = Math.PI; inner.add(r.holder);
    }
    return r;
  },
  setGun(r, wid) {
    if (r.gun) r.holder.remove(r.gun);
    r.gun = GUN.make(wid, 'base', true); r.gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.holder.add(r.gun);
  },
  // nivel de detalle según la distancia a la cámara
  // a distancia: cuerpo simplificado y sin piezas pequeñas (menos llamadas de dibujo)
  setLod(r, d) { if (!r.lod[1]) return; const far = d > 17; if (r.lod[0].visible === far) { r.lod[0].visible = !far; r.lod[1].visible = far; if (r.small) for (const m of r.small) m.visible = !far; const bl = r.outer.children.find(o => o.userData.blob); if (bl) bl.visible = !far; } },
  dispose(r) { r.model.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) { o.skeleton.boneTexture.dispose(); o.skeleton.boneTexture = null; } }); },
  aim(bone, child, target) {
    bone.getWorldPosition(_A); child.getWorldPosition(_B); _d1.subVectors(_B, _A).normalize(); _d2.subVectors(target, _A).normalize();
    _q.setFromUnitVectors(_d1, _d2); bone.getWorldQuaternion(_wq); bone.parent.getWorldQuaternion(_pq);
    _wq.premultiply(_q); bone.quaternion.copy(_pq.invert().multiply(_wq)); bone.updateMatrixWorld(true);
  },
  bend(bone, axis, ang) { _q.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(_wq); bone.parent.getWorldQuaternion(_pq); _wq.premultiply(_q); bone.quaternion.copy(_pq.invert().multiply(_wq)); bone.updateMatrixWorld(true); },
  ik(r, up, lo, end, L, target, pole) {
    const s = r.inner.scale.x, a = L[0] * s, b = L[1] * s; up.getWorldPosition(_A);
    _T.subVectors(target, _A); let d = _T.length(); const dir = _T.normalize(); d = clamp(d, 0.05, (a + b) * 0.999);
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    _P.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    _E.copy(_A).addScaledVector(dir, a * cosA).addScaledVector(_P, a * sinA);
    _G.copy(_A).addScaledVector(dir, d); this.aim(up, lo, _E); this.aim(lo, end, _G);
  },
  pose(r, st) {
    const B = r.bones, inner = r.inner; for (const [b, q] of r.rest) b.quaternion.copy(q);
    const mv = Math.min(1, (st.speed || 0) / 5), ph = st.anim || 0, crouch = st.crouch ? 1 : 0;
    r.model.position.y = -(Math.abs(Math.cos(ph)) * 0.035 * mv + crouch * 0.25);
    r.outer.updateMatrixWorld(true);
    _R.set(1, 0, 0).transformDirection(inner.matrixWorld); _F.set(0, 0, 1).transformDirection(inner.matrixWorld);
    if (r.zombie) { this.bend(B.spine_02, _R, 0.28 + Math.sin(G.now * 1.7 + ph) * 0.04); this.bend(B.neck_01, _R, -0.2); }
    else { this.bend(B.spine_03, _R, 0.06 + mv * 0.08 + crouch * 0.12); if (st.pitch) this.bend(B.spine_05, _R, -st.pitch * 0.5); }
    for (const sd of [-1, 1]) {
      const L = sd > 0 ? '_l' : '_r', p = ph + (sd > 0 ? 0 : Math.PI), sw = Math.sin(p), lift = Math.max(0, Math.cos(p));
      const stride = (r.zombie ? 0.2 : 0.3) * mv; _K.set(sd * 0.13, 0.085 + lift * 0.14 * mv + crouch * 0.02, sw * stride + crouch * (sd > 0 ? 0.25 : -0.12));
      inner.localToWorld(_K); this.ik(r, B['thigh' + L], B['calf' + L], B['foot' + L], r.ll, _K, _F);
    }
    if (r.zombie) {
      for (const sd of [-1, 1]) { const L = sd > 0 ? '_l' : '_r'; _K.set(sd * 0.2, 1.38 + Math.sin(G.now * 2.3 + sd) * 0.05 - (st.attack || 0) * 0.15, 0.62 + (st.attack || 0) * 0.15); inner.localToWorld(_K); _PL.set(sd * 0.3, -1, 0).transformDirection(inner.matrixWorld); this.ik(r, B['upperarm' + L], B['lowerarm' + L], B['hand' + L], r.la, _K, _PL); }
    } else if (r.gun) {
      r.holder.rotation.x = -(st.pitch || 0); r.holder.position.y = 1.33 - crouch * 0.24; r.holder.updateMatrixWorld(true);
      const u = r.gun.userData; _TR.set(0, u.gripY || -0.06, 0.02); _TL.set(0, u.leftY || -0.03, (u.leftZ || -0.35) * 0.72);
      r.holder.localToWorld(_TR); r.holder.localToWorld(_TL);
      _PL.set(-0.7, -1, -0.3).transformDirection(inner.matrixWorld); this.ik(r, B.upperarm_r, B.lowerarm_r, B.hand_r, r.la, _TR, _PL);
      _PL.set(0.7, -1, -0.2).transformDirection(inner.matrixWorld); this.ik(r, B.upperarm_l, B.lowerarm_l, B.hand_l, r.la, _TL, _PL);
    }
  },
};

/* ---------- Decorado de mapas con objetos escaneados ---------- */
const Dress = {
  plan(map) {
    const out = { hide: new Set(), objs: [], add: [] };
    if (!Assets.ready) return out;
    let seed = 0; for (const ch of map.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, pick = a => a[(R() * a.length) | 0];
    const A = (k, x, z, o) => { const m = Assets.prop(k, x, z, o); if (m) out.objs.push(m); return m; };
    const id = map.dress || (map.theme === 'estacion' ? 'refineria' : (map.theme || map.id)), BAR = ['barrel_a', 'barrel_b', 'barrel_c', 'barrel_d', 'barrel_e', 'barrel_f'], DRUM = ['drum_a', 'drum_b', 'drum_c'], WB = ['wbarrel_a', 'wbarrel_b', 'wbarrel_c', 'wbarrel_d'];
    const grid = (cx, cz, w, d, h, keys, cell) => { if (map.tac) cell *= 2; const nx = Math.max(1, Math.round(w / cell)), nz = Math.max(1, Math.round(d / cell)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const k = pick(keys), sz = Assets.size(k); if (!sz) continue; const s = clamp(Math.min(h / sz.y, (w / nx) * 0.98 / Math.max(sz.x, sz.z), (d / nz) * 0.98 / Math.max(sz.x, sz.z)), 0.6, 1.6); A(k, cx - w / 2 + (i + 0.5) * w / nx + rnd(-0.03, 0.03), cz - d / 2 + (j + 0.5) * d / nz, { s, rot: R() * 6.28 }); } };
    map.boxes.forEach((b, i) => {
      const [cx, cz, w, d, h, col] = b, lo = Math.min(w, d), long = Math.max(w, d) / lo > 1.6, rotL = w < d ? Math.PI / 2 : 0;
      if (id !== 'zoco' && id !== 'azotea' && col === C_.CR) {
        out.hide.add(i); const v = R();
        if (id === 'refineria' && v < 0.35) grid(cx, cz, w, d, h, ['rubble_bag'], 1.2);
        else if (v < 0.5 && lo >= 1.4) grid(cx, cz, w, d, h, id === 'refineria' ? BAR.concat(DRUM) : BAR, 0.85);
        else if (v < 0.75 || lo < 1.4) A(pick(['tarp_a', 'tarp_b', 'tarp_c']), cx, cz, { fit: [w, h, d], rot: R() < 0.5 ? 0 : Math.PI });
        else { A('pallet_a', cx, cz, { fit: [w, 0.16, d] }); A(pick(['box_a', 'tarp_c']), cx, cz, { fit: [w * 0.92, h - 0.16, d * 0.92], y: 0.16 }); }
      } else if (id === 'zoco' && (col === C_.WD || col === C_.CR)) {
        out.hide.add(i); const v = R();
        if (long) { const n = Math.max(1, Math.round(Math.max(w, d) / 1.1)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5; A(pick(['sacks_a', 'sacks_b']), cx + (w >= d ? t * w : 0), cz + (w < d ? t * d : 0), { fit: [Math.max(w, d) / n * 0.98, h, lo], rot: rotL + (R() < 0.5 ? 0 : Math.PI) }); } }
        else if (v < 0.5) { A(pick(['crate_w_a', 'crate_w_b']), cx, cz, { fit: [w, h / 2, d], rot: R() < 0.5 ? 0 : Math.PI }); A(pick(['crate_w_a', 'crate_w_b']), cx, cz, { fit: [w * 0.94, h / 2, d * 0.94], y: h / 2, rot: R() < 0.5 ? 0 : Math.PI }); }
        else grid(cx, cz, w, d, h, WB, 0.75);
      } else if (id === 'zoco' && (col === C_.CA || col === C_.CB)) {
        out.hide.add(i); const n = Math.max(1, Math.round(Math.max(w, d) / 1.2));
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5, x = cx + (w >= d ? t * w : 0), z = cz + (w < d ? t * d : 0); A(pick(['sacks_a', 'sacks_b', 'cart']), x, z, { fit: [Math.max(w, d) / n * 0.97, h, lo], rot: rotL }); }
      }
    });
    // espacios libres para decorar (lejos de puntos de aparición, zonas y rutas clave)
    const W = map.size[0], Dp = map.size[1], keyPts = [].concat(map.spawns[0], map.spawns[1], map.ffa, map.zones, map.hot, map.tac ? [].concat(map.sites.A.entries, map.sites.B.entries, map.sites.A.stage, map.sites.B.stage, map.mid, map.orbs) : []);
    const solid = (x, z, m) => { for (const b of map.boxes) if (Math.abs(x - b[0]) < b[2] / 2 + m && Math.abs(z - b[1]) < b[3] / 2 + m) return true; return Math.abs(x) > W / 2 - m || Math.abs(z) > Dp / 2 - m; };
    const far = (x, z, r) => keyPts.every(p => Math.hypot(p[0] - x, p[1] - z) > r);
    const used = [], freeSpot = (x, z, r) => used.every(u => Math.hypot(u[0] - x, u[1] - z) > r + u[2]);
    // objetos planos sin colisión
    const flat = { astillero: ['card_flat', 'card_flat', 'debris_b'], zoco: ['rug_a', 'rug_b', 'rug_a'], refineria: ['debris_a', 'debris_b', 'debris_c', 'card_flat'], azotea: ['card_flat', 'debris_b'] }[id] || [];
    for (let k = 0, tries = 0; k < 12 && tries < 300; tries++) {
      const x = rnd(-W / 2 + 2, W / 2 - 2), z = rnd(-Dp / 2 + 2, Dp / 2 - 2); if (solid(x, z, 0.8) || !freeSpot(x, z, 1.2)) continue;
      const key = pick(flat), sz = Assets.size(key); if (!sz) continue; const s = /debris/.test(key) ? rnd(0.9, 1.4) : rnd(1.1, 1.8);
      const m = A(key, x, z, { s, rot: R() * 6.28 }); if (m && sz.y * s > 0.25) m.scale.y = 0.25 / sz.y; used.push([x, z, 1]); k++;
    }
    // objetos junto a las paredes, con colisión
    const side = { astillero: ['jerry', 'gas', 'drum_a', 'drum_b', 'drum_c', 'box_b', 'box_c', 'box_d', 'crate_p_a', 'crate_p_b', 'crate_p_c', 'reel', 'trolley', 'barrel_a', 'barrel_d', 'locker'], zoco: ['pot_a', 'pot_b', 'pot_c', 'sack_a', 'sack_b', 'sack_c', 'basket', 'wbarrel_b', 'wbarrel_c', 'trunk', 'bucket', 'crate_w_b', 'bench'], refineria: ['block_a', 'block_b', 'jerry', 'gas', 'drum_a', 'drum_c', 'barrel_e', 'barrel_f', 'rubble_bag', 'reel', 'box_d', 'crate_p_c'], azotea: ['box_b', 'box_c', 'box_d', 'crate_p_a', 'crate_p_b', 'reel', 'trolley', 'locker', 'jerry', 'gas', 'bucket', 'bench'] }[id] || [];
    for (let k = 0, tries = 0; k < (map.tac ? 16 : 24) && tries < 900; tries++) {
      const x = Math.round(rnd(-W / 2 + 1, W / 2 - 1)) + 0.5, z = Math.round(rnd(-Dp / 2 + 1, Dp / 2 - 1)) + 0.5;
      if (solid(x, z, 0.75) || !solid(x, z, 1.35) || !far(x, z, 3.2) || !freeSpot(x, z, 1.3)) continue;
      const key = pick(side), sz = Assets.size(key); if (!sz) continue;
      const s = sz.y > 1.3 ? 1.6 / sz.y : 1, rot = (R() * 4 | 0) * Math.PI / 2, q = rot % Math.PI !== 0, fw = (q ? sz.z : sz.x) * s, fd = (q ? sz.x : sz.z) * s;
      if (fw > 1.6 || fd > 1.6) continue;
      A(key, x, z, { s, rot }); used.push([x, z, Math.max(fw, fd) / 2]);
      if (sz.y * s > 0.35) out.add.push([x, z, fw * 0.9, fd * 0.9, sz.y * s]); k++;
    }
    // exterior: rocas y arbustos más allá de los muros
    if (id !== 'astillero' && !map.tac) for (let k = 0; k < 18; k++) {
      const a = R() * 6.28, rx = W / 2 + 6 + R() * 26, rz = Dp / 2 + 6 + R() * 26, x = Math.cos(a) * rx, z = Math.sin(a) * rz;
      if (Math.abs(x) < W / 2 + 4 && Math.abs(z) < Dp / 2 + 4) continue; A(pick(['rock_a', 'rock_b', 'rock_c', 'rock_d', 'rock_e']), x, z, { s: 3 + R() * 5, rot: R() * 6.28 });
    }
    if (id !== 'astillero' && !map.tac) for (let k = 0; k < 10; k++) { const x = rnd(-W / 2 + 1.5, W / 2 - 1.5), z = (R() < 0.5 ? -1 : 1) * (Dp / 2 - 0.8); if (!far(x, z, 2.5)) continue; A(pick(['bush_a', 'bush_b']), x, z, { s: rnd(0.9, 1.4), rot: R() * 6.28 }); }
    if (id === 'astillero' && !map.openE) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const z = -12 + k * 12 + rnd(-1, 1), x = sx * (W / 2 + 0.05 - 0.45); if (!far(x, z, 3)) continue; const sz = Assets.size('rack'); if (!sz) break; const s = 2.6 / sz.y; A('rack', x, z, { s, rot: Math.PI / 2 }); out.add.push([x, z, sz.z * s, sz.x * s, 2.6]); }
    return out;
  },
};

/* ---------- Instancias: cada tipo de objeto repetido se dibuja en una sola llamada ---------- */
const Instancer = {
  tcache: new Map(),
  // los objetos escaneados se pasan al mismo sombreado por bandas que el escenario para unificar el estilo
  toon(m) {
    return Toon.from(m); let t = this.tcache.get(m); if (t) return t;
    t = new THREE.MeshToonMaterial({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale ? m.normalScale.clone().multiplyScalar(0.5) : undefined, color: m.color, gradientMap: World.toonGrad, transparent: m.transparent, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors });
    this.tcache.set(m, t); return t;
  },
  build(objs) {
    const buckets = new Map(), out = [];
    for (const o of objs) { o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const k = m.geometry.uuid + '|' + m.material.uuid; let b = buckets.get(k); if (!b) buckets.set(k, b = { geo: m.geometry, mat: m.material, cast: false, list: [] }); b.cast = b.cast || m.castShadow; b.list.push(m.matrixWorld.clone()); }); }
    for (const b of buckets.values()) {
      // geometría propia que comparte los atributos: así su esfera envolvente cubre todas las copias y el recorte por cámara funciona
      const g2 = new THREE.BufferGeometry(); g2.setIndex(b.geo.index); for (const k in b.geo.attributes) g2.setAttribute(k, b.geo.attributes[k]); if (!b.geo.boundingSphere) b.geo.computeBoundingSphere();
      const pts = [], r0 = b.geo.boundingSphere.radius, c0 = b.geo.boundingSphere.center; let sc = 1; for (const mx of b.list) { pts.push(c0.clone().applyMatrix4(mx)); sc = Math.max(sc, mx.getMaxScaleOnAxis()); }
      g2.boundingSphere = new THREE.Sphere().setFromPoints(pts); g2.boundingSphere.radius += r0 * sc; g2.userData.inst = 1;
      const im = new THREE.InstancedMesh(g2, Instancer.toon(b.mat), b.list.length); b.list.forEach((mx, i) => im.setMatrixAt(i, mx));
      im.instanceMatrix.needsUpdate = true; im.castShadow = b.cast; im.receiveShadow = true; im.frustumCulled = true; im.userData.shared = true; out.push(im);
    }
    return out;
  },
};

/* ---------- Iconos de armas (siluetas) ---------- */
const Icons = {
  make(renderer) {
    try {
      const W = 240, H = 90, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
      const sc = new THREE.Scene(), white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
      const prevTarget = renderer.getRenderTarget(), rt = new THREE.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), img = cx.createImageData(W, H);
      for (const wid in D.weapons) {
        const g = Models.weapon(wid, 'base', []); g.traverse(o => { if (o.isMesh) o.material = white; }); g.rotation.y = -Math.PI / 2; sc.add(g); g.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.max(s.x / 2 / (W / H), s.y / 2) * 1.08;
        cam.left = c.x - k * W / H; cam.right = c.x + k * W / H; cam.top = c.y + k; cam.bottom = c.y - k; cam.position.set(0, 0, 5); cam.updateProjectionMatrix();
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s0 = ((H - 1 - y) * W + x) * 4, d0 = (y * W + x) * 4, a = px[s0 + 3]; img.data[d0] = img.data[d0 + 1] = img.data[d0 + 2] = 255; img.data[d0 + 3] = a; }
        cx.clearRect(0, 0, W, H); cx.putImageData(img, 0, 0); this[wid] = cv.toDataURL('image/png'); sc.remove(g);
      }
      renderer.setRenderTarget(prevTarget); renderer.setClearColor(0x000000, 1); rt.dispose();
    } catch (e) { console.warn('iconos', e); }
  },
  img(wid, cls) { return this[wid] ? `<img class="wi ${cls || ''}" src="${this[wid]}" alt="">` : ''; },
};
