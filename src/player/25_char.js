/* ===== Personaje táctico: camiseta con mangas de dos colores, pantalón de combate, chaleco portaplacas con bolsillos,
   cinturón con funda en el muslo, rodilleras, pelo rapado y cascos de comunicación. Colores por atuendo (D.ops) ===== */
Object.assign(D.ops.recluta, { shirt: '#3d4a57', sl: '#3d4a57', sr: '#3d4a57', pants: '#4b5046', vest: '#2e333a', pouch: '#3b424b', acc: 0xd9f74a, glove: '#26292e', boots: '#1d1e22', skin: '#b98a6a', hair: '#2a1f17', knee: '#24272c' });
Object.assign(D.ops.sombra, { shirt: '#1f2530', sl: '#1f2530', sr: '#1f2530', pants: '#1a1d24', vest: '#11141a', pouch: '#1c2129', acc: 0x3fa7ff, glove: '#121418', boots: '#0f1013', skin: '#8d6248', hair: '#0e0c0b', knee: '#111318' });
Object.assign(D.ops.brasa, { shirt: '#b83a2b', sl: '#2a2a2e', sr: '#b83a2b', pants: '#2b2b2f', vest: '#3a2a22', pouch: '#4a362b', acc: 0xff5a1f, glove: '#1d1d20', boots: '#18181b', skin: '#c89272', hair: '#3a1d10', knee: '#1d1d20' });
Object.assign(D.ops.vigia, { shirt: '#c22e57', sl: '#2b3440', sr: '#c99a7a', pants: '#59606a', vest: '#c9b48a', pouch: '#a89268', acc: 0x9cff3a, glove: '#3a3d33', boots: '#24221e', skin: '#c99a7a', hair: '#1b1410', knee: '#2b2f35' });
Object.assign(D.ops.nomada, { shirt: '#e3c690', sl: '#e3c690', sr: '#4f7f3a', pants: '#5f93c9', vest: '#8a7550', pouch: '#a08a5e', acc: 0xff8a2a, glove: '#4b3a26', boots: '#2b241c', skin: '#8a5d40', hair: '#120d0a', knee: '#3a3226' });
Object.assign(D.ops.aureo, { shirt: '#ecebe4', sl: '#ecebe4', sr: '#ecebe4', pants: '#d7d3c6', vest: '#8a6a1c', pouch: '#a7842c', acc: 0xffc93a, glove: '#2b2620', boots: '#2b2620', skin: '#d6a688', hair: '#d9c08a', knee: '#8a6a1c' });
// colores de primera persona (manos y mangas) según el atuendo
const VMG = { recluta: '#c99b45', sombra: '#3d4654', brasa: '#c8582e', vigia: '#d9a441', nomada: '#b98c4c', aureo: '#e6d6a4' };
D.outfits = {}; for (const id in D.ops) { const o = D.ops[id], gc = VMG[id] || '#d9a441'; D.outfits[id] = { vm: { glove: [gc, shade(gc, -0.08), shade(gc, -0.18)], sleeve: o.sr === o.skin ? o.shirt : o.sr, cuff: shade(gc, -0.35), band: '#' + new THREE.Color(o.acc).getHexString(), pad: '#77706a' } }; }
function shade(hex, k) { const c = new THREE.Color(hex); if (k > 0) c.lerp(new THREE.Color(1, 1, 1), k); else c.multiplyScalar(1 + k); return '#' + c.getHexString(); }

Object.assign(Rig, {
  // paleta a partir de un atuendo: o es D.ops[id]; rim = color de contorno enemigo
  palFor(opId, rim) { const o = D.ops[opId] || D.ops.recluta; return { op: opId, shirt: o.shirt, sl: o.sl, sr: o.sr, pants: o.pants, vest: o.vest, pouch: o.pouch, acc: o.acc, glove: o.glove, boots: o.boots, skin: o.skin, hair: o.hair, knee: o.knee, rim }; },
  mats(pal) {
    if (!pal.shirt) pal = Object.assign(this.palFor('recluta'), { shirt: '#' + new THREE.Color(pal.uni || 0x445566).getHexString(), sl: '#' + new THREE.Color(pal.uni || 0x445566).getHexString(), sr: '#' + new THREE.Color(pal.uni || 0x445566).getHexString(), vest: '#' + new THREE.Color(pal.vest || 0x222831).getHexString(), pants: '#' + new THREE.Color(pal.pants || 0x2a2c26).getHexString(), skin: pal.skin ? '#' + new THREE.Color(pal.skin).getHexString() : '#b98a6a', acc: pal.acc, rim: pal.rim, zombie: !pal.vest });
    const key = [pal.op, pal.shirt, pal.vest, pal.pants, pal.skin, pal.rim || ''].join('_'); if (this.matCache[key]) return this.matCache[key];
    const rim = pal.rim ? new THREE.Color(pal.rim) : null;
    const rimIn = sh => { if (!rim) return; sh.uniforms.rimCol = { value: rim }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimCol;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += rimCol * (smoothstep(0.42, 0.9, fr) * 2.6); }'); };
    const body = Toon.mat({ color: 0xffffff, skinning: true });
    const cols = [pal.shirt, pal.hair || '#2a1f17', pal.glove || '#1d1f23', pal.pants, pal.boots || '#18191c', pal.skin, pal.sl || pal.shirt, pal.sr || pal.shirt].map(c => LC(c));
    body.onBeforeCompile = sh => {
      sh.uniforms.pcol = { value: cols };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float pid; varying float vPid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPid = pid;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 pcol[8]; varying float vPid;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float p = vPid + 0.5; vec3 c = pcol[5]; if (p < 1.0) c = pcol[0]; else if (p < 2.0) c = pcol[1]; else if (p < 3.0) c = pcol[2]; else if (p < 4.0) c = pcol[3]; else if (p < 5.0) c = pcol[4]; else if (p < 6.0) c = pcol[5]; else if (p < 7.0) c = pcol[6]; else c = pcol[7]; diffuseColor.rgb *= c; }');
      rimIn(sh);
    };
    body.customProgramCacheKey = () => rim ? 'stryxbody8_rim' : 'stryxbody8';
    const gear = Toon.mat({ vertexColors: true }); gear.onBeforeCompile = rimIn; gear.customProgramCacheKey = () => rim ? 'gear_rim' : 'gear';
    Ink.soft(body); Ink.soft(gear);
    return (this.matCache[key] = { body, gear, pal, vest: gear, helm: gear, acc: new THREE.MeshBasicMaterial({ color: LC(pal.acc || 0xffffff).multiplyScalar(2), toneMapped: false }) });
  },
  // equipo del personaje como piezas con color por vértice (una malla por hueso)
  gearCache: {},
  gearFor(pal) {
    const key = [pal.op, pal.vest, pal.pouch, pal.hair, pal.knee].join('|'); if (this.gearCache[key]) return this.gearCache[key];
    const U = THREE.BufferGeometryUtils, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const P = {}, add = (part, geo, col, x, y, z, rx, ry, rz, sx, sy, sz) => {
      let g = geo.index ? geo.toNonIndexed() : geo.clone(); E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(M);
      if (g.attributes.uv) g.deleteAttribute('uv'); const c = LC(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (P[part] = P[part] || []).push(g);
    };
    const rb = (w, h, d, b) => { b = b === undefined ? Math.min(w, h, d) * 0.22 : b; const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2; s.moveTo(x0 + b, y0); s.lineTo(x0 + w - b, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + b); s.lineTo(x0 + w, y0 + h - b); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - b, y0 + h); s.lineTo(x0 + b, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - b); s.lineTo(x0, y0 + b); s.quadraticCurveTo(x0, y0, x0 + b, y0); const bv = Math.min(0.008, d * 0.25); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - bv * 2), bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 1, curveSegments: 2 }); g.translate(0, 0, -(d - bv * 2) / 2); return g; };
    const cyl = (r, h, s) => new THREE.CylinderGeometry(r, r, h, s || 12), V = pal.vest, Pc = pal.pouch, D2 = shade(V, -0.35), A = '#' + new THREE.Color(pal.acc || 0xffffff).getHexString(), MT = '#5d636b';
    // chaleco portaplacas
    add('chest', rb(0.33, 0.3, 0.06), V, 0, 1.31, 0.19); add('chest', rb(0.29, 0.28, 0.035), shade(V, -0.2), 0, 1.33, -0.16);
    for (const sx of [-1, 1]) { add('chest', rb(0.05, 0.16, 0.36), D2, sx * 0.185, 1.235, 0.01); add('chest', rb(0.07, 0.03, 0.38), V, sx * 0.11, 1.5, 0.01); add('chest', rb(0.02, 0.1, 0.012), A, sx * 0.145, 1.32, 0.224); }
    for (const px of [-0.095, 0, 0.095]) { add('chest', rb(0.085, 0.12, 0.045), Pc, px, 1.215, 0.24); add('chest', rb(0.09, 0.034, 0.05), D2, px, 1.285, 0.24); add('chest', rb(0.02, 0.01, 0.01), MT, px, 1.275, 0.268); }
    add('chest', rb(0.2, 0.05, 0.034), Pc, 0, 1.405, 0.225); add('chest', rb(0.06, 0.036, 0.01), A, 0.05, 1.408, 0.245);
    add('chest', rb(0.05, 0.1, 0.035), Pc, 0.1, 1.36, -0.19); add('chest', cyl(0.004, 0.14, 6), '#111', 0.11, 1.47, -0.2);
    add('chest', rb(0.2, 0.012, 0.012), A, 0, 1.44, -0.2);
    // cinturón con hebilla y bolsillos
    add('belt', rb(0.34, 0.05, 0.03), D2, 0, 0.99, 0.15); add('belt', rb(0.34, 0.05, 0.03), D2, 0, 0.99, -0.13);
    for (const sx of [-1, 1]) { add('belt', rb(0.03, 0.05, 0.28), D2, sx * 0.185, 0.99, 0.01); add('belt', rb(0.06, 0.08, 0.04), Pc, sx * 0.11, 0.97, -0.15); }
    add('belt', rb(0.055, 0.04, 0.014), MT, 0, 0.99, 0.168);
    // funda en el muslo derecho y bolsillo en el izquierdo
    add('thighR', rb(0.03, 0.17, 0.1), D2, -0.168, 0.8, 0.02); add('thighR', rb(0.032, 0.06, 0.045), '#1b1c20', -0.17, 0.9, 0.0); add('thighR', rb(0.12, 0.02, 0.13), D2, -0.12, 0.83, 0.02);
    add('thighL', rb(0.035, 0.1, 0.08), Pc, 0.17, 0.78, 0.02); add('thighL', rb(0.12, 0.018, 0.13), D2, 0.12, 0.8, 0.02);
    // rodilleras
    for (const sx of [-1, 1]) add(sx > 0 ? 'kneeL' : 'kneeR', rb(0.105, 0.12, 0.05, 0.03), pal.knee, sx * 0.123, 0.515, 0.085, -0.08);
    // pelo rapado, cascos de comunicación y micro
    
    
    for (const sx of [-1, 1]) { const cup = cyl(0.036, 0.03, 14); add('head', cup, '#24272c', sx * 0.098, 1.66, 0.0, 0, 0, Math.PI / 2); add('head', cyl(0.022, 0.033, 12), A, sx * 0.1, 1.66, 0.0, 0, 0, Math.PI / 2); }
    add('head', cyl(0.004, 0.08, 6), '#1c1e22', -0.09, 1.62, 0.05, 0.9, 0, 0); add('head', new THREE.SphereGeometry(0.009, 8, 6), '#1c1e22', -0.06, 1.6, 0.085);
    const out = {}; for (const k in P) { out[k] = U.mergeBufferGeometries(P[k]); out[k].computeBoundingSphere(); P[k].forEach(g => g.dispose()); }
    return (this.gearCache[key] = out);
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
    const anim = ['pelvis', 'spine_02', 'spine_03', 'spine_05', 'neck_01', 'upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'thigh_l', 'calf_l', 'thigh_r', 'calf_r'].map(n => bones[n]).filter(Boolean);
    const rest = new Map(); for (const b of anim) rest.set(b, b.quaternion.clone());
    outer.updateMatrixWorld(true);
    const len = (a, b) => bones[a].getWorldPosition(_A).distanceTo(bones[b].getWorldPosition(_B)) / inner.scale.x;
    const r = { outer, inner, model, bones, rest, M, lod, zombie: !!opt.zombie, gun: null, holder: new THREE.Group(), anim: 0,
      la: [len('upperarm_l', 'lowerarm_l'), len('lowerarm_l', 'hand_l')], ll: [len('thigh_l', 'calf_l'), len('calf_l', 'foot_l')] };
    const attach = (bone, mesh) => { model.add(mesh); model.updateMatrixWorld(true); bone.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(model.matrixWorld); mesh.applyMatrix4(inv); model.remove(mesh); bone.add(mesh); mesh.castShadow = true; return mesh; };
    r.small = [];
    if (!opt.zombie && M.pal && !M.pal.zombie) {
      const g = this.gearFor(M.pal), mk = (k, bone, small) => { if (!g[k]) return; const m = attach(bones[bone], new THREE.Mesh(g[k], M.gear)); if (small) r.small.push(m); };
      mk('chest', 'spine_04'); mk('belt', 'pelvis'); mk('head', 'head'); mk('thighR', 'thigh_r', 1); mk('thighL', 'thigh_l', 1); mk('kneeL', 'calf_l', 1); mk('kneeR', 'calf_r', 1);
    }
    if (!opt.zombie) { r.holder.position.set(-0.07, 1.33, 0.2); r.holder.rotation.y = Math.PI; inner.add(r.holder); }
    return r;
  },
});
// los bots y el jugador llevan atuendos; el equipo enemigo lleva contorno
Tac.palette = function (aid, team) {
  const ids = Object.keys(D.ops); let op = ids[(Math.random() * ids.length) | 0]; this._lastPick = D.agentById[aid] ? aid : (D.agents[(Math.random() * D.agents.length) | 0] || {}).id;
  return Rig.palFor(op, team !== 0 ? D.outlines[P.tac.outline] || '#ff3b3b' : null);
};
