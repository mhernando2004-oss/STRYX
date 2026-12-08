/* ===== Megaciudad de Neo-Kaigan (guía de estilo, apartado 1) =====
   Neones verticales con katakana y kanji (rosa en la zona A, azul en la B), anuncios de los patrocinadores como carteles
   de cómic, máquinas expendedoras empotradas, grafitis, cables con farolillos por encima de las calles y hiedra.
   Todo va por encima de la cabeza o pegado a la pared, para no estorbar la lectura del combate. Instancias con atlas de
   texturas (pocas llamadas de dibujo); los atlas se dibujan una vez y se reutilizan en todos los mapas. */
const Ciudad = {
  tx: {}, geo: {},
  jp: '"Noto Sans JP","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo","MS Gothic",sans-serif',
  dp: '"Bebas Neue",Impact,"Oswald","Arial Narrow",sans-serif',
  ink: '#140e1c', paper: '#f4ead5',
  rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  tex(cv, srgb) { const t = new THREE.CanvasTexture(cv); if (srgb !== false) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; },
  // ---------- atlas ----------
  // neones verticales: 8 rótulos de 128×512 (katakana y kanji; el nombre de la ciudad, "Kaigan", es "costa")
  neon() {
    if (this.tx.neon) return this.tx.neon; const cv = this.canvas(1024, 512), x = cv.getContext('2d');
    const W = ['ラーメン', '海岸', 'ネオン', 'ホテル', 'デンキ', 'クスリ', 'ゼニト', 'マレア'], C = ['#ff4fa3', '#36b6ff', '#ff4fa3', '#ffc927', '#36b6ff', '#4dffb5', '#ff7a1f', '#36b6ff'];
    W.forEach((w, i) => {
      const x0 = i * 128, c = C[i]; x.fillStyle = this.ink; x.fillRect(x0 + 6, 6, 116, 500);
      x.save(); x.shadowColor = c; x.shadowBlur = 16; x.strokeStyle = c; x.lineWidth = 7; x.strokeRect(x0 + 14, 14, 100, 484); x.restore();
      x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.strokeRect(x0 + 14, 14, 100, 484);
      const n = w.length, fs = Math.min(96, 440 / n); x.font = `900 ${fs}px ${this.jp}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let k = 0; k < n; k++) { const y = 256 + (k - (n - 1) / 2) * fs * 1.02; x.save(); x.shadowColor = c; x.shadowBlur = 20; x.fillStyle = c; x.fillText(w[k], x0 + 64, y); x.restore(); x.fillStyle = '#fff6fb'; x.fillText(w[k], x0 + 64, y); }
    });
    return (this.tx.neon = this.tex(cv));
  },
  // grafitis: 8 firmas de 256×256 (letras gruesas con contorno de tinta y chorretones)
  graf() {
    if (this.tx.graf) return this.tx.graf; const cv = this.canvas(1024, 512), x = cv.getContext('2d'), R = this.rng(21);
    const T = [['NK2100', '#ff4fa3'], ['KAIGAN', '#2fd6ff'], ['ネオ!', '#ffc927'], ['¡ZAS!', '#ff7a1f'], ['STRYX', '#4dffb5'], ['GG', '#ff4fa3'], ['海', '#2fd6ff'], ['PAZ', '#ffc927']];
    T.forEach(([w, c], i) => {
      const cx = (i % 4) * 256 + 128, cy = (i >> 2) * 256 + 128; x.save(); x.translate(cx, cy); x.rotate((R() - 0.5) * 0.35);
      const jp = /[^\x00-\x7f¡]/.test(w), fs = jp ? 120 : Math.min(130, 300 / Math.max(2, w.length) * 1.45); x.font = jp ? `900 ${fs}px ${this.jp}` : `${fs}px ${this.dp}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineJoin = 'round'; x.strokeStyle = this.ink; x.lineWidth = 16; x.strokeText(w, 0, 0); x.fillStyle = c; x.fillText(w, 0, 0);
      x.fillStyle = 'rgba(255,255,255,.55)'; x.save(); x.beginPath(); x.rect(-128, -fs * 0.5, 256, fs * 0.22); x.clip(); x.fillText(w, 0, 0); x.restore();
      for (let k = 0; k < 5; k++) { const dx = (R() - 0.5) * fs * w.length * 0.4, h = 14 + R() * 34; x.fillStyle = c; x.fillRect(dx - 3, fs * 0.28, 6, h); x.beginPath(); x.arc(dx, fs * 0.28 + h, 4.5, 0, 7); x.fill(); }
      x.fillStyle = this.ink; for (let k = 0; k < 18; k++) { x.globalAlpha = 0.5; x.beginPath(); x.arc((R() - 0.5) * 220, (R() - 0.5) * 200, 1.5 + R() * 2.5, 0, 7); x.fill(); } x.globalAlpha = 1; x.restore();
    });
    return (this.tx.graf = this.tex(cv));
  },
  // hiedra: 4 manchas de hojas en tres verdes con tinta
  ivy() {
    if (this.tx.ivy) return this.tx.ivy; const cv = this.canvas(512, 512), x = cv.getContext('2d'), R = this.rng(5);
    for (let i = 0; i < 4; i++) {
      const ox = (i % 2) * 256, oy = (i >> 1) * 256, pts = []; for (let k = 0; k < 26; k++) { const a = R() * 6.28, r = R() * 92; pts.push([ox + 128 + Math.cos(a) * r, oy + 96 + Math.sin(a) * r * 0.75 + (k % 4 === 0 ? R() * 60 : 0), 16 + R() * 18]); }
      for (let k = 0; k < 5; k++) { const sx = ox + 70 + R() * 116; x.strokeStyle = this.ink; x.lineWidth = 6; x.beginPath(); x.moveTo(sx, oy + 120); x.quadraticCurveTo(sx + (R() - 0.5) * 30, oy + 180, sx + (R() - 0.5) * 20, oy + 230 + R() * 20); x.stroke(); x.strokeStyle = '#3f8a3a'; x.lineWidth = 3; x.stroke(); }
      for (const [px, py, r] of pts) { x.fillStyle = this.ink; x.beginPath(); x.ellipse(px, py, r + 3, r * 0.8 + 3, 0.6, 0, 7); x.fill(); }
      for (const [px, py, r] of pts) { x.fillStyle = R() < 0.35 ? '#2f6f3a' : R() < 0.6 ? '#4f9a3f' : '#7cc24a'; x.beginPath(); x.ellipse(px, py, r, r * 0.8, 0.6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(px - r * 0.3, py - r * 0.3, r * 0.3, r * 0.18, 0.6, 0, 7); x.fill(); }
    }
    return (this.tx.ivy = this.tex(cv));
  },
  // frontal de máquina expendedora (2 modelos de 256×512)
  vend() {
    if (this.tx.vend) return this.tx.vend; const cv = this.canvas(512, 512), x = cv.getContext('2d'), R = this.rng(77);
    [['ジュース', '#e8392b'], ['コーヒー', '#2f6fd8']].forEach(([w, c], i) => {
      const ox = i * 256; x.fillStyle = this.paper; x.fillRect(ox, 0, 256, 512); x.fillStyle = c; x.fillRect(ox, 0, 256, 92);
      x.fillStyle = '#fff'; x.font = `900 40px ${this.jp}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w, ox + 128, 48);
      x.fillStyle = '#cfe9f2'; x.fillRect(ox + 16, 104, 224, 250); const cols = ['#ff4fa3', '#ffc927', '#2fd6ff', '#4dffb5', '#ff7a1f', '#e8392b', '#ffffff'];
      for (let r = 0; r < 3; r++) { x.fillStyle = '#8fb6c4'; x.fillRect(ox + 16, 104 + r * 83 + 74, 224, 9); for (let k = 0; k < 5; k++) { const cx = ox + 32 + k * 44, cy = 104 + r * 83 + 8, cc = cols[(R() * cols.length) | 0]; x.fillStyle = this.ink; x.fillRect(cx - 2, cy - 2, 34, 68); x.fillStyle = cc; x.fillRect(cx, cy, 30, 64); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(cx + 4, cy + 6, 6, 50); x.fillStyle = '#ffffff'; x.fillRect(cx, cy + 26, 30, 12); } }
      for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#4dffb5' : '#ffc927'; x.fillRect(ox + 22 + k * 36, 368, 26, 14); }
      x.fillStyle = '#3a3346'; x.fillRect(ox + 40, 420, 176, 56); x.fillStyle = this.ink; x.fillRect(ox + 52, 432, 152, 32); x.fillStyle = '#9fa6b2'; x.fillRect(ox + 212, 372, 18, 40);
      x.strokeStyle = this.ink; x.lineWidth = 10; x.strokeRect(ox + 5, 5, 246, 502); x.lineWidth = 6; x.strokeRect(ox + 16, 104, 224, 250);
    });
    return (this.tx.vend = this.tex(cv));
  },
  // anuncio de patrocinador como cartel de cómic: bloque de color, nombre grande, katakana y eslogan
  ad(a) {
    const k = 'ad' + a.id; if (this.tx[k]) return this.tx[k]; const cv = this.canvas(512, 192), x = cv.getContext('2d'), c = '#' + new THREE.Color(a.col).getHexString(), K = (typeof Revista !== 'undefined' && Revista.SK[a.id]) || '';
    x.fillStyle = c; x.fillRect(0, 0, 512, 192); x.fillStyle = 'rgba(20,14,28,.18)'; for (let yy = 6; yy < 192; yy += 12) for (let xx = (yy / 12 % 2) * 6; xx < 512; xx += 12) { x.beginPath(); x.arc(xx, yy, 2.2, 0, 7); x.fill(); }
    x.fillStyle = this.ink; x.beginPath(); x.moveTo(330, 0); x.lineTo(512, 0); x.lineTo(512, 192); x.lineTo(280, 192); x.fill();
    x.font = `120px ${this.dp}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = this.ink; x.lineWidth = 12; x.strokeText(a.short, 24, 92); x.fillStyle = this.paper; x.fillText(a.short, 24, 92);
    x.font = `900 34px ${this.jp}`; x.textAlign = 'right'; x.fillStyle = '#ffc927'; x.fillText(K, 492, 60); x.font = `30px ${this.dp}`; x.fillStyle = this.paper; x.fillText(a.slogan, 492, 132);
    x.strokeStyle = this.ink; x.lineWidth = 12; x.strokeRect(6, 6, 500, 180);
    return (this.tx[k] = this.tex(cv));
  },
  // material con atlas: cada instancia elige su casilla (atributo aTile)
  atlasMat(base, cols, rows) {
    const m = base; m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aTile;').replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_UV\nvUv = vUv * vec2(${(1 / cols).toFixed(5)}, ${(1 / rows).toFixed(5)}) + aTile;\n#endif`);
    };
    m.customProgramCacheKey = () => 'atlas' + cols + 'x' + rows + (m.isMeshToonMaterial ? 't' : 'b'); return m;
  },
  inst(geo, mat, items, cols, rows) {
    if (!items.length) return null; const g = geo.clone(); g.userData.inst = true; const n = items.length, at = new Float32Array(n * 2), im = new THREE.InstancedMesh(g, mat, n);
    items.forEach((o, i) => { im.setMatrixAt(i, o.m); const t = o.t % (cols * rows); at[i * 2] = (t % cols) / cols; at[i * 2 + 1] = (rows - 1 - Math.floor(t / cols)) / rows; });
    g.setAttribute('aTile', new THREE.InstancedBufferAttribute(at, 2)); im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; return im;
  },
  mats() {
    if (this.M) return this.M;
    return (this.M = {
      neon: this.atlasMat(new THREE.MeshBasicMaterial({ map: this.neon(), color: new THREE.Color(1.45, 1.45, 1.45), toneMapped: false, side: THREE.DoubleSide }), 8, 1),
      graf: this.atlasMat(Toon.mat({ map: this.graf(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 4, 2),
      ivy: this.atlasMat(Toon.mat({ map: this.ivy(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }), 2, 2),
      vend: this.atlasMat(new THREE.MeshBasicMaterial({ map: this.vend(), color: new THREE.Color(1.08, 1.08, 1.08), toneMapped: false }), 2, 1),
      body: Toon.mat({ color: 0xffffff }), cable: Toon.mat({ color: LC(0x2a2233) }), lantern: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 0.2, 0.12), toneMapped: false }),
    });
  },
  // altura del muro en un punto (para colgar cables y rótulos sin que floten)
  topAt(x, z) { let h = 0; for (const b of World.boxes) if (x > b.x0 - 0.15 && x < b.x1 + 0.15 && z > b.z0 - 0.15 && z < b.z1 + 0.15 && b.y1 > h) h = b.y1; return h; },

  build(map, group) {
    const runs = Deco.runs, pt = Deco.pt; if (!runs || !map.tac) return; const t0 = performance.now(), R = this.rng(map.id.length * 977 + 13), C = map.cell, M = this.mats();
    const Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const mtx = (x, y, z, yaw, sx, sy, sz) => { Q.setFromAxisAngle(Y, yaw); return new THREE.Matrix4().compose(Pp.set(x, y, z), Q, S.set(sx, sy, sz || 1)); };
    const keep = []; for (const k of ['A', 'B']) { const s = map.sites[k]; keep.push(s.center); for (const e of s.entries || []) keep.push(e); }
    const far = (x, z, d) => keep.every(p => Math.hypot(p[0] - x, p[1] - z) > d);
    const zoneCol = (x, z) => { const zn = typeof ESTILO !== 'undefined' ? ESTILO.zona(map, x, z) : null; return zn === 'A' ? [0, 2, 3, 6] : zn === 'B' ? [1, 4, 5, 7] : [0, 1, 2, 3, 4, 5, 6, 7]; };
    const L = { neon: [], graf: [], ivy: [], vend: [], body: [], lantern: [] }, cables = [], K = Object.assign({ neon: 0.55, graf: 0.5, ivy: 0.4, vend: 7, cable: 0.6, lan: 0.45 }, map.ciudad);
    const longRuns = runs.filter(r => (r.b1 - r.b0 + 1) * C >= 5);
    for (const r of longRuns) {
      const n = r.b1 - r.b0 + 1, len = n * C, nx = r.di, nz = r.dj, ax = r.alongI ? 1 : 0, az = r.alongI ? 0 : 1, y0 = r.base;
      const at = s => { const b = r.b0 + Math.min(n - 1, Math.floor(s / C)), [px, pz] = pt(r, b), off = (s % C) - C / 2; return [px + ax * off, pz + az * off]; };
      // neón vertical que sale de la pared (por encima de la cabeza)
      if (R() < K.neon) { const s = len * (0.2 + R() * 0.6), [x, z] = at(s), top = this.topAt(x - nx * 0.3, z - nz * 0.3); if (top - y0 > 5.5) { const tl = zoneCol(x, z), t = tl[(R() * tl.length) | 0]; L.neon.push({ m: mtx(x + nx * 0.62, y0 + 4.3 + R() * 0.8, z + nz * 0.62, r.yaw + Math.PI / 2, 0.62, 2.45), t }); } }
      // grafiti a la altura de la vista, lejos de los carteles de sitio
      if (R() < K.graf) { const s = len * (0.15 + R() * 0.7), [x, z] = at(s); if (far(x, z, 6)) L.graf.push({ m: mtx(x + nx * 0.025, y0 + 1.25 + R() * 0.5, z + nz * 0.025, r.yaw, 1.7 + R() * 0.6, 1.7 + R() * 0.6), t: (R() * 8) | 0 }); }
      // hiedra colgando desde arriba
      if (R() < K.ivy) { const s = len * R(), [x, z] = at(s), top = this.topAt(x - nx * 0.3, z - nz * 0.3); if (top - y0 > 3) { const k = 1.6 + R() * 1.2; L.ivy.push({ m: mtx(x + nx * 0.035, top - k * 0.42, z + nz * 0.035, r.yaw, k * 1.15, k), t: (R() * 4) | 0 }); } }
      // máquina expendedora empotrada (sobresale menos de 20 cm)
      if (len >= 9 && L.vend.length < K.vend && R() < 0.35) { const s = len * (0.25 + R() * 0.5), [x, z] = at(s); if (far(x, z, 9)) { const c = LC(['#e8392b', '#2f6fd8', '#ffc927', '#f4ead5'][(R() * 4) | 0]); L.body.push({ m: mtx(x + nx * 0.03, y0 + 0.95, z + nz * 0.03, r.yaw, 1, 1, 1), c }); L.vend.push({ m: mtx(x + nx * 0.185, y0 + 1.06, z + nz * 0.185, r.yaw, 0.82, 1.62), t: (R() * 2) | 0 }); } }
      // cable hacia la pared de enfrente (entre 4 y 16 m), con farolillos rojos de vez en cuando
      if (R() < K.cable) {
        const s = len * (0.1 + R() * 0.8), [x, z] = at(s); let d = 0, hit = null;
        for (d = 1; d < 17; d += 0.5) { const qx = x + nx * d, qz = z + nz * d, i = Math.floor((qx + map.size[0] / 2) / C), j = Math.floor((qz + map.size[1] / 2) / C); if (i < 0 || j < 0 || i >= map.CW || j >= map.CH) break; if ('#kv'.includes(map.rows[j][i])) { hit = [x + nx * (d - 0.25), z + nz * (d - 0.25)]; break; } }
        if (hit && d > 4) { const h1 = this.topAt(x - nx * 0.3, z - nz * 0.3), h2 = this.topAt(hit[0] + nx * 0.3, hit[1] + nz * 0.3), h = Math.min(h1, h2) - 0.35 - R() * 1.2; if (h - y0 > 4.4) { cables.push([x, h, z, hit[0], h + (R() - 0.5) * 0.6, hit[1], 0.35 + R() * 0.5]); if (R() < K.lan) for (let k = 1; k <= 3; k++) { const u = k / 4; L.lantern.push({ m: mtx(lerp(x, hit[0], u), h - Math.sin(u * Math.PI) * 0.5 - 0.32, lerp(z, hit[1], u), 0, 1, 1, 1) }); } } }
      }
    }
    if (!this.geo.plane) { this.geo.plane = new THREE.PlaneGeometry(1, 1); this.geo.body = new THREE.BoxGeometry(0.95, 1.9, 0.3); this.geo.lantern = THREE.BufferGeometryUtils.mergeBufferGeometries([new THREE.CylinderGeometry(0.16, 0.16, 0.34, 10).toNonIndexed(), new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10).translate(0, 0.19, 0).toNonIndexed(), new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10).translate(0, -0.19, 0).toNonIndexed(), new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4).translate(0, 0.35, 0).toNonIndexed()]); }
    const add = o => { if (o) { o.userData.ciudad = true; group.add(o); } };
    add(this.inst(this.geo.plane, M.neon, L.neon, 8, 1)); add(this.inst(this.geo.plane, M.graf, L.graf, 4, 2)); add(this.inst(this.geo.plane, M.ivy, L.ivy, 2, 2)); add(this.inst(this.geo.plane, M.vend, L.vend, 2, 1));
    if (L.body.length) { const g = this.geo.body.clone(); g.userData.inst = true; const im = new THREE.InstancedMesh(g, M.body, L.body.length); L.body.forEach((o, i) => { im.setMatrixAt(i, o.m); im.setColorAt(i, o.c); }); im.instanceMatrix.needsUpdate = true; im.castShadow = im.receiveShadow = true; add(im); }
    if (L.lantern.length) { const g = this.geo.lantern.clone(); g.userData.inst = true; const im = new THREE.InstancedMesh(g, M.lantern, L.lantern.length); L.lantern.forEach((o, i) => im.setMatrixAt(i, o.m)); im.instanceMatrix.needsUpdate = true; add(im); }
    if (cables.length) { const gs = cables.map(([x1, y1, z1, x2, y2, z2, sag]) => { const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(new THREE.Vector3(lerp(x1, x2, u), lerp(y1, y2, u) - Math.sin(u * Math.PI) * sag, lerp(z1, z2, u))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.024, 4).toNonIndexed(); });
      const g = THREE.BufferGeometryUtils.mergeBufferGeometries(gs); gs.forEach(q => q.dispose()); const m = new THREE.Mesh(g, M.cable); m.castShadow = true; add(m); }
    // anuncios de los patrocinadores (los que ya ponía la decoración) con el estilo de cartel de cómic
    group.children.forEach(o => { if (o.isMesh && o.material && o.material.map && o.material.map.__ad) { const a = D.agents.find(q => q.short === o.material.map.__ad); if (a) { o.material.dispose(); o.material = new THREE.MeshBasicMaterial({ map: this.ad(a), color: new THREE.Color(1.1, 1.1, 1.1), toneMapped: false }); } } });
    this.stat = { neon: L.neon.length, graf: L.graf.length, ivy: L.ivy.length, vend: L.vend.length, cables: cables.length, lanterns: L.lantern.length, ms: Math.round(performance.now() - t0) };
  },
};
// los anuncios de la decoración se marcan para cambiarlos por carteles de cómic
{ const at0 = Deco.adTex.bind(Deco); Deco.adTex = function (txt, col) { const t = at0(txt, col); t.__ad = txt; return t; }; }
{ const db = Deco.build.bind(Deco); Deco.build = function (map, group) { const r = db(map, group); try { Ciudad.build(map, group); } catch (e) { console.warn('ciudad', e); } return r; }; }
// la fuente japonesa tiene que estar lista antes de dibujar los rótulos
try { if (document.fonts && document.fonts.load) { document.fonts.load('900 64px "Noto Sans JP"', 'ラーメン海岸'); document.fonts.load('64px "Bebas Neue"', 'ZENIT'); } } catch (e) { }
