/* ===== Personaje remodelado (referencia: operador táctico con casco, máscara naranja, portaplacas lleno de bolsillos,
   hombreras, coderas, rodilleras, correas en los muslos, funda de pistola y botas de desierto). Todo original y por piezas ===== */
Object.assign(D.ops.recluta, { shirt: '#2a5f9e', sl: '#2a5f9e', sr: '#2a5f9e', pants: '#56667c', vest: '#867b53', pouch: '#5e5b41', acc: 0xff8a2a, glove: '#2c2e33', boots: '#b29467', knee: '#a48b5f', mask: '#ec9a2c', helm: '#2d3239', bala: '#2a2c31', strap: '#8f835c' });
Object.assign(D.ops.sombra, { shirt: '#262c36', sl: '#262c36', sr: '#262c36', pants: '#1d2027', vest: '#171a20', pouch: '#232831', acc: 0x3fa7ff, glove: '#121418', boots: '#17181c', knee: '#1b1e24', mask: '#3d4656', helm: '#16191e', bala: '#121418', strap: '#2b3038' });
Object.assign(D.ops.brasa, { mask: '#d8452a', helm: '#26262a', bala: '#1d1d20', strap: '#4a362b', boots: '#2a2420', knee: '#3a2a22' });
Object.assign(D.ops.vigia, { mask: '#e9e4d8', helm: '#3a3f47', bala: '#2b3440', strap: '#a89268', boots: '#8f7a5a', knee: '#c9b48a' });
Object.assign(D.ops.nomada, { mask: '#6f9a3e', helm: '#4a4234', bala: '#3a3226', strap: '#a08a5e', boots: '#8a7350' });
Object.assign(D.ops.aureo, { mask: '#d9b24a', helm: '#e8e6de', bala: '#2b2620', strap: '#a7842c', boots: '#c9b38a', knee: '#a7842c' });
// guantes en primera persona como el personaje: dorso y dedos oscuros, yemas de color
Object.assign(VMG, { recluta: '#33373e', sombra: '#1c2027', brasa: '#2a2a2e', vigia: '#3a3d33', nomada: '#4b3a26', aureo: '#2b2620' });
for (const id in D.ops) { const o = D.ops[id], gc = VMG[id] || '#33373e', tip = o.mask || '#d65a2c'; D.outfits[id] = { vm: { glove: [gc, shade(gc, 0.12), tip], sleeve: o.sr === o.skin ? o.shirt : o.sr, cuff: shade(gc, -0.3), band: '#' + new THREE.Color(o.acc).getHexString(), pad: shade(o.vest || '#77706a', -0.1) } }; }
{
  const pf = Rig.palFor; Rig.palFor = function (opId, rim) { const p = pf.call(this, opId, rim), o = D.ops[opId] || D.ops.recluta; return Object.assign(p, { mask: o.mask, helm: o.helm, bala: o.bala, strap: o.strap }); };
}
// cuerpo: el color de cada parte se elige en el vértice (sin franjas raras entre camiseta y manga); con casco y máscara el pelo
// se recoge dentro de la cabeza y la piel de la cara pasa a ser el pasamontañas
Rig.matCache = {};
Rig.mats = function (pal) {
  if (!pal.shirt) pal = Object.assign(this.palFor('recluta'), { shirt: '#' + new THREE.Color(pal.uni || 0x445566).getHexString(), sl: '#' + new THREE.Color(pal.uni || 0x445566).getHexString(), sr: '#' + new THREE.Color(pal.uni || 0x445566).getHexString(), vest: '#' + new THREE.Color(pal.vest || 0x222831).getHexString(), pants: '#' + new THREE.Color(pal.pants || 0x2a2c26).getHexString(), skin: pal.skin ? '#' + new THREE.Color(pal.skin).getHexString() : '#b98a6a', acc: pal.acc, rim: pal.rim, zombie: !pal.vest, mask: null });
  const helm = !!pal.mask && !pal.zombie; if (helm) pal = Object.assign({}, pal, { skin: pal.bala || pal.skin, hair: pal.bala || pal.hair });
  const key = [pal.op, pal.shirt, pal.vest, pal.pants, pal.skin, pal.rim || '', helm ? 'h' : ''].join('_'); if (this.matCache[key]) return this.matCache[key];
  const rim = pal.rim ? new THREE.Color(pal.rim) : null;
  const rimIn = null;
  const body = Toon.mat({ color: 0xffffff, skinning: true });
  const cols = [pal.shirt, pal.hair || '#2a1f17', pal.glove || '#1d1f23', pal.pants, pal.boots || '#18191c', pal.skin, pal.sl || pal.shirt, pal.sr || pal.shirt].map(c => LC(c));
  body.onBeforeCompile = sh => {
    sh.uniforms.pcol = { value: cols };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float pid; uniform vec3 pcol[8]; varying vec3 vPC;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float p = pid + 0.5; vec3 c = pcol[5]; if (p < 1.0) c = pcol[0]; else if (p < 2.0) c = pcol[1]; else if (p < 3.0) c = pcol[2]; else if (p < 4.0) c = pcol[3]; else if (p < 5.0) c = pcol[4]; else if (p < 6.0) c = pcol[5]; else if (p < 7.0) c = pcol[6]; else c = pcol[7]; vPC = c;' + (helm ? ' if (abs(pid - 1.0) < 0.1) transformed = vec3(0.0, 0.0, 0.0);' : '') + ' }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPC;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vPC;');
  };
  body.customProgramCacheKey = () => 'stryxbody9' + (rim ? '_rim' : '') + (helm ? '_h' : '');
  const gear = Toon.mat({ vertexColors: true }); gear.customProgramCacheKey = () => 'gear';
  if (pal.rim) { ESTILO.rim(body, pal.rim); ESTILO.rim(gear, pal.rim, ESTILO.toon.rimEquipo); }
  Ink.soft(body); Ink.soft(gear);
  return (this.matCache[key] = { body, gear, pal, vest: gear, helm: gear, acc: new THREE.MeshBasicMaterial({ color: LC(pal.acc || 0xffffff).multiplyScalar(2), toneMapped: false }) });
};
Rig.gearCache = {};
Rig.gearFor = function (pal) {
  const key = [pal.op, pal.vest, pal.pouch, pal.mask, pal.helm, pal.knee, pal.strap].join('|'); if (this.gearCache[key]) return this.gearCache[key];
  const U = THREE.BufferGeometryUtils, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const P = {}, add = (part, geo, col, x, y, z, rx, ry, rz, sx, sy, sz) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(M);
    if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv2) g.deleteAttribute('uv2'); const c = LC(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (P[part] = P[part] || []).push(g);
  };
  const rb = (w, h, d, b) => { b = b === undefined ? Math.min(w, h, d) * 0.25 : b; const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2; s.moveTo(x0 + b, y0); s.lineTo(x0 + w - b, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + b); s.lineTo(x0 + w, y0 + h - b); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - b, y0 + h); s.lineTo(x0 + b, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - b); s.lineTo(x0, y0 + b); s.quadraticCurveTo(x0, y0, x0 + b, y0); const bv = Math.min(0.01, d * 0.3); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - bv * 2), bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -d / 2 + bv); return g; };
  const cyl = (r, h, s, r2) => new THREE.CylinderGeometry(r, r2 === undefined ? r : r2, h, s || 14), sph = (r, ws, hs) => new THREE.SphereGeometry(r, ws || 14, hs || 10);
  const V = pal.vest || '#867b53', Pc = pal.pouch || '#5e5b41', D2 = shade(V, -0.3), ST = pal.strap || shade(V, 0.06), A = '#' + new THREE.Color(pal.acc || 0xffffff).getHexString(), MT = '#4e545c', BK = '#1a1c20', KN = pal.knee || '#a48b5f', HL = pal.helm || '#2d3239', MK = pal.mask || '#ec9a2c';
  // ---- portaplacas: placa delantera gruesa, faldón, fajín envolvente, hombreras acolchadas y muchos bolsillos ----
  add('chest', rb(0.34, 0.3, 0.06), V, 0, 1.315, 0.17); add('chest', rb(0.31, 0.29, 0.045), shade(V, -0.12), 0, 1.33, -0.155);
  add('chest', rb(0.25, 0.085, 0.04), shade(V, -0.06), 0, 1.125, 0.185, -0.12); // faldón bajo la placa
  for (const sx of [-1, 1]) {
    add('chest', rb(0.05, 0.17, 0.33), D2, sx * 0.18, 1.24, 0.008); // fajín
    add('chest', rb(0.075, 0.025, 0.34), V, sx * 0.105, 1.5, 0.008); // hombreras del chaleco
    add('chest', rb(0.06, 0.1, 0.045), Pc, sx * 0.19, 1.22, 0.1, 0, sx * 0.5); // bolsillos laterales
  }
  for (const px of [-0.1, 0, 0.1]) { add('chest', rb(0.088, 0.12, 0.045), Pc, px, 1.225, 0.215); add('chest', rb(0.092, 0.035, 0.05), shade(Pc, -0.15), px, 1.292, 0.217); add('chest', rb(0.024, 0.01, 0.01), MT, px, 1.282, 0.244); }
  add('chest', rb(0.21, 0.055, 0.035), Pc, 0, 1.4, 0.21); add('chest', rb(0.08, 0.035, 0.01), A, -0.055, 1.405, 0.23); add('chest', rb(0.03, 0.03, 0.01), BK, 0.065, 1.405, 0.229);
  add('chest', rb(0.04, 0.09, 0.035), Pc, 0.09, 1.465, 0.17); add('chest', cyl(0.004, 0.11, 6), BK, 0.105, 1.56, 0.165); // radio y antena
  add('chest', rb(0.17, 0.15, 0.045), Pc, 0, 1.32, -0.195); add('chest', rb(0.1, 0.09, 0.04), shade(Pc, -0.1), 0, 1.17, -0.18); // mochila de hidratación y bolsa
  // ---- cinturón con bolsillos, botiquín y funda ----
  add('belt', rb(0.36, 0.055, 0.035), D2, 0, 0.99, 0.155); add('belt', rb(0.36, 0.055, 0.035), D2, 0, 0.99, -0.135);
  for (const sx of [-1, 1]) { add('belt', rb(0.035, 0.055, 0.3), D2, sx * 0.19, 0.99, 0.01); add('belt', rb(0.07, 0.09, 0.05), Pc, sx * 0.12, 0.965, -0.16); }
  add('belt', rb(0.06, 0.045, 0.016), MT, 0, 0.99, 0.176); add('belt', rb(0.07, 0.08, 0.05), '#a5402f', 0.13, 0.965, 0.15);
  // ---- casco con orejeras grandes, raíles laterales y soporte frontal ----
  { const h = new THREE.SphereGeometry(0.13, 26, 14, 0, Math.PI * 2, 0, 1.25); add('head', h, HL, 0, 1.7, 0.0, 0, 0, 0, 1.02, 0.98, 1.12);
    add('head', new THREE.TorusGeometry(0.127, 0.008, 6, 30, Math.PI * 1.25), shade(HL, -0.2), 0, 1.74, 0.0, Math.PI / 2, 0, Math.PI * 1.125, 1, 1.12, 1);
    for (const sx of [-1, 1]) { add('head', rb(0.012, 0.03, 0.13), shade(HL, 0.15), sx * 0.13, 1.747, 0.006); add('head', cyl(0.046, 0.036, 16), BK, sx * 0.12, 1.69, 0.004, 0, 0, Math.PI / 2); add('head', cyl(0.034, 0.038, 14), A, sx * 0.124, 1.69, 0.004, 0, 0, Math.PI / 2); add('head', rb(0.012, 0.1, 0.012), BK, sx * 0.105, 1.755, 0.004, 0, 0, sx * 0.3); }
    add('head', rb(0.06, 0.035, 0.03), shade(HL, -0.15), 0, 1.79, 0.127, -0.35); add('head', rb(0.03, 0.03, 0.02), MT, 0, 1.815, 0.14, -0.35);
    add('head', rb(0.05, 0.025, 0.05), shade(HL, 0.1), 0, 1.825, -0.055, 0.2); add('head', cyl(0.006, 0.05, 6), '#c43b2f', 0.02, 1.835, -0.075); // luz trasera
  }
  // ---- máscara naranja de una pieza con rendijas para los ojos y respiraderos ----
  { const m = new THREE.SphereGeometry(0.106, 22, 16, Math.PI / 2 - 1.1, 2.2, 0.5, 1.95); add('head', m, MK, 0, 1.672, 0.038, 0, 0, 0, 1.0, 1.22, 1.02);
    for (const sx of [-1, 1]) { add('head', rb(0.044, 0.018, 0.02, 0.008), BK, sx * 0.035, 1.712, 0.138, 0, sx * 0.25, sx * -0.12); add('head', rb(0.012, 0.05, 0.01), shade(MK, -0.25), sx * 0.066, 1.652, 0.118, 0, sx * 0.7); }
    add('head', rb(0.016, 0.06, 0.012), shade(MK, 0.12), 0, 1.745, 0.135, -0.18); for (const [vx, vy] of [[-0.02, 1.635], [0.02, 1.635], [0, 1.62], [-0.03, 1.612], [0.03, 1.612]]) add('head', sph(0.006, 8, 6), BK, vx, vy, 0.137);
    add('head', cyl(0.06, 0.07, 16, 0.066), pal.bala || BK, 0, 1.565, 0.005);
  }
  // ---- hombreras y coderas con protector de antebrazo ----
  for (const sx of [-1, 1]) {
    const k = sx > 0 ? 'L' : 'R';
    add('uarm' + k, rb(0.1, 0.12, 0.085, 0.03), shade(V, 0.04), sx * 0.225, 1.4, -0.02, 0, 0, sx * 0.62);
    add('uarm' + k, rb(0.09, 0.02, 0.09), D2, sx * 0.25, 1.355, -0.02, 0, 0, sx * 0.62);
    add('larm' + k, rb(0.08, 0.09, 0.06, 0.025), '#3a3f46', sx * 0.352, 1.2, -0.045, -0.25, 0, sx * 0.62);
    add('larm' + k, rb(0.075, 0.14, 0.04, 0.02), '#454a52', sx * 0.415, 1.12, 0.07, -0.85, 0, sx * 0.62);
  }
  // ---- piernas: rodilleras grandes, correas, funda en el muslo derecho y bolsillo en el izquierdo ----
  for (const sx of [-1, 1]) { const k = sx > 0 ? 'kneeL' : 'kneeR'; add(k, rb(0.115, 0.135, 0.06, 0.035), KN, sx * 0.123, 0.515, 0.088, -0.08); add(k, rb(0.03, 0.08, 0.012), shade(KN, -0.25), sx * 0.123, 0.515, 0.12, -0.08); add(k, new THREE.TorusGeometry(0.066, 0.009, 6, 18), ST, sx * 0.123, 0.47, 0.03, Math.PI / 2); }
  add('thighR', rb(0.04, 0.19, 0.11), BK, -0.172, 0.79, 0.02); add('thighR', rb(0.034, 0.06, 0.05), '#2a2d32', -0.175, 0.9, 0.0); add('thighR', new THREE.TorusGeometry(0.082, 0.01, 6, 18), ST, -0.1, 0.74, 0.02, Math.PI / 2); add('thighR', new THREE.TorusGeometry(0.086, 0.01, 6, 18), ST, -0.1, 0.84, 0.02, Math.PI / 2);
  add('thighL', rb(0.045, 0.12, 0.09), Pc, 0.172, 0.77, 0.02); add('thighL', new THREE.TorusGeometry(0.082, 0.01, 6, 18), ST, 0.1, 0.76, 0.02, Math.PI / 2);
  const out = {}; for (const k in P) { out[k] = U.mergeBufferGeometries(P[k]); out[k].computeBoundingSphere(); P[k].forEach(g => g.dispose()); }
  return (this.gearCache[key] = out);
};
// coloca las piezas nuevas en sus huesos (hombreras, codos) además de las de siempre
{
  const mk0 = Rig.make; Rig.make = function (pal, opt) {
    const r = mk0.call(this, pal, opt); opt = opt || {};
    if (!opt.zombie && r.M.pal && !r.M.pal.zombie) {
      const g = this.gearFor(r.M.pal), model = r.model, bones = r.bones;
      const attach = (bone, mesh) => { model.add(mesh); model.updateMatrixWorld(true); bone.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(model.matrixWorld); mesh.applyMatrix4(inv); model.remove(mesh); bone.add(mesh); mesh.castShadow = true; return mesh; };
      for (const [k, b] of [['uarmL', 'upperarm_l'], ['uarmR', 'upperarm_r'], ['larmL', 'lowerarm_l'], ['larmR', 'lowerarm_r']]) if (g[k] && bones[b]) r.small.push(attach(bones[b], new THREE.Mesh(g[k], r.M.gear)));
      // legibilidad: los enemigos llevan el contorno del color elegido (rojo, amarillo o morado) y algo más grueso; el resto, tinta fina
      const foe = r.M.pal && r.M.pal.team === 1 && r.M.pal.rim && !opt.hidden; ESTILO.hull(model, foe ? ESTILO.contorno.enemigo : ESTILO.contorno.personaje, o => o === r.lod[0] || o.geometry === g.chest || o.geometry === g.head || o.geometry === g.belt, foe ? r.M.pal.rim : undefined);
    }
    return r;
  };
}

// equipos: aliados con borde cian, enemigos con el color de contorno elegido (rojo/naranja por defecto)
Tac.palette = function (aid, team) {
  const ids = Object.keys(D.ops); let op = ids[(Math.random() * ids.length) | 0]; this._lastPick = D.agentById[aid] ? aid : (D.agents[(Math.random() * D.agents.length) | 0] || {}).id;
  return Rig.palFor(op, team !== 0 ? (D.outlines[P.tac.outline] || '#' + new THREE.Color(ESTILO.pal.equipo.enemigo).getHexString()) : '#' + new THREE.Color(ESTILO.pal.equipo.aliado).getHexString());
};
