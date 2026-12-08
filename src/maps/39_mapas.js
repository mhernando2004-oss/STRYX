/* ===== Fase 8: mapas de Neo-Kaigan (Linterna, Dársena, Cúspide) =====
   Todo lo que va encima del greybox de 13_0tacmaps.js:
   · Temas nuevos (mercado de noche, puerto de día, azotea al atardecer), cielo nocturno pintado con luna y estrellas.
   · Techos con lucernarios (paran granadas y balas, no al jugador), agua animada (canal, mar, fuente) y charcos.
   · Superficies pintadas (metal, madera, hierba, grava, baldosa) que además deciden el sonido de los pasos.
   · Señalización: letras A/B enormes pintadas en el suelo y en las paredes de las entradas, flechas hacia los sitios
     a lo largo de las rutas reales y bandas de peligro en el borde de la zona de plantado.
   · Luz horneada: charcos de luz de colores (farolillos, neón, lámparas) en una textura que suma al sombreado cel.
   · Occlusion culling por zonas: el mapa se parte en sectores de 12 m y se precalcula qué sector ve a cuál (PVS);
     los personajes de sectores que no se ven desde la cámara no se dibujan.
   Todo se dibuja en pocas mallas fusionadas (una por material) para que el navegador vaya a 60 fps. */
const Mapas = {
  U: { lkL: { value: null }, lkLO: { value: new THREE.Vector4(-1, -1, 2, 2) }, lkK: { value: 0 }, wt: { value: 0 } },
  // ---------- geometría fusionada con color de vértice ----------
  MB() { return { p: [], n: [], c: [], u: [] }; },
  _unit: {},
  unit(k) {
    if (this._unit[k]) return this._unit[k]; let g;
    if (k === 'box') g = new THREE.BoxGeometry(1, 1, 1);
    else if (k.startsWith('cyl')) { const [, seg, top] = k.split(':'); g = new THREE.CylinderGeometry(+top, 1, 1, +seg); }
    else if (k.startsWith('sph')) g = new THREE.SphereGeometry(1, +k.split(':')[1], Math.max(4, (+k.split(':')[1] * 0.6) | 0));
    else if (k === 'quad') g = new THREE.PlaneGeometry(1, 1);
    g = g.index ? g.toNonIndexed() : g; return (this._unit[k] = { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv.array });
  },
  _m: new THREE.Matrix4(), _n3: new THREE.Matrix3(), _v: new THREE.Vector3(), _q: new THREE.Quaternion(), _e: new THREE.Euler(), _s: new THREE.Vector3(), _t: new THREE.Vector3(), _c: new THREE.Color(),
  push(B, U, m, col, uvf) {
    const n3 = this._n3.getNormalMatrix(m), v = this._v, c = typeof col === 'number' ? this._c.copy(LC(col)) : col;
    for (let i = 0, k = 0; i < U.p.length; i += 3, k += 2) {
      v.set(U.p[i], U.p[i + 1], U.p[i + 2]).applyMatrix4(m); B.p.push(v.x, v.y, v.z);
      v.set(U.n[i], U.n[i + 1], U.n[i + 2]).applyMatrix3(n3).normalize(); B.n.push(v.x, v.y, v.z); B.c.push(c.r, c.g, c.b);
      if (uvf) { const uv = uvf(U.u[k], U.u[k + 1]); B.u.push(uv[0], uv[1]); } else B.u.push(U.u[k], U.u[k + 1]);
    }
  },
  mtx(x, y, z, sx, sy, sz, ry, rx, rz) { this._e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); this._q.setFromEuler(this._e); return this._m.compose(this._t.set(x, y, z), this._q, this._s.set(sx, sy, sz)); },
  box(B, x, y, z, w, h, d, col, ry, rx, rz) { this.push(B, this.unit('box'), this.mtx(x, y, z, w, h, d, ry, rx, rz), col); },
  cyl(B, x, y, z, r, h, col, seg, top, rx, rz) { this.push(B, this.unit('cyl:' + (seg || 8) + ':' + (top === undefined ? 1 : top)), this.mtx(x, y, z, r, h, r, 0, rx, rz), col); },
  sph(B, x, y, z, r, col, seg, sy) { this.push(B, this.unit('sph:' + (seg || 8)), this.mtx(x, y, z, r, r * (sy || 1), r), col); },
  // quad en el suelo (normal hacia arriba) o en una pared; uv del atlas: [u0, v0, u1, v1]
  quad(B, x, y, z, w, h, yaw, col, uv, up) {
    const U = this.unit('quad'), m = up ? this.mtx(x, y, z, w, h, 1, yaw, -Math.PI / 2, 0) : this.mtx(x, y, z, w, h, 1, yaw, 0, 0);
    this.push(B, U, m, col, uv ? (a, b) => [uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b] : null);
  },
  mesh(B, mat, shadow) {
    if (!B.p.length) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); if (B.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = !!shadow; m.receiveShadow = true; m.userData.mapas = true; return m;
  },
  rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  ctex(cv, rep) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; },
  hex(n) { return '#' + new THREE.Color(n).getHexString(); },
  // materiales compartidos (se crean una vez)
  mats() {
    if (this.M) return this.M; const U = this.U;
    const lit = Look.patch(Toon.mat({ vertexColors: true })), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    return (this.M = { lit, glow, dbl: Look.patch(Toon.mat({ vertexColors: true, side: THREE.DoubleSide })) });
  },

  // ---------- cielo de noche: degradado índigo, estrellas con destello, luna con halo por escalones, nubes oscuras con el
  // borde iluminado por la ciudad y siluetas de rascacielos con ventanas encendidas ----------
  nightSky(map) {
    const S = 2048, H = 1024, cv = this.canvas(S, H), x = cv.getContext('2d'), C = n => new THREE.Color(n), mix = (a, b, t) => '#' + C(a).lerp(C(b), t).getHexString(), top = map.skyTop, hor = map.sky, R = this.rng(4242);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(top, 0x000000, 0.4)); g.addColorStop(0.22, this.hex(top)); g.addColorStop(0.4, mix(top, hor, 0.55)); g.addColorStop(0.495, this.hex(hor)); g.addColorStop(0.52, mix(hor, 0xff4fa3, 0.22)); g.addColorStop(1, mix(hor, 0x000000, 0.7));
    x.fillStyle = g; x.fillRect(0, 0, S, H);
    const wrap = f => { for (const o of [-S, 0, S]) { x.save(); x.translate(o, 0); f(); x.restore(); } };
    for (let k = 0; k < 1100; k++) { const sx = R() * S, sy = Math.pow(R(), 1.6) * H * 0.47, r = 0.5 + R() * R() * 2.2; x.fillStyle = `rgba(255,${235 + (R() * 20) | 0},${220 + (R() * 35) | 0},${0.35 + R() * 0.6})`; x.fillRect(sx, sy, r, r);
      if (r > 1.9 && R() < 0.5) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(sx - 5, sy + r / 2 - 0.5, 10 + r, 1); x.fillRect(sx + r / 2 - 0.5, sy - 5, 1, 10 + r); } }
    const dir = new THREE.Vector3().fromArray(map.sunDir).normalize(), u = ((Math.atan2(dir.z, -dir.x) / (Math.PI * 2)) % 1 + 1) % 1, v = Math.acos(dir.y) / Math.PI, mx = u * S, my = v * H;
    wrap(() => { for (const [r, a] of [[210, 0.05], [140, 0.08], [86, 0.12]]) { x.fillStyle = `rgba(200,210,255,${a})`; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill(); }
      x.fillStyle = '#f4f1ff'; x.beginPath(); x.arc(mx, my, 46, 0, 7); x.fill(); x.fillStyle = 'rgba(170,170,215,.45)'; for (const [dx, dy, r] of [[-14, -10, 11], [12, 6, 8], [-4, 18, 6], [16, -16, 5]]) { x.beginPath(); x.arc(mx + dx, my + dy, r, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(20,14,40,.18)'; x.beginPath(); x.arc(mx + 14, my - 4, 44, 0, 7); x.fill(); });
    // nubes: masas oscuras con el borde de abajo rosa (luz de la ciudad) y un filo claro arriba (luna)
    const dark = mix(top, hor, 0.35), rim = mix(hor, 0xff6ab0, 0.45), moonRim = mix(dark, 0xc8d0ff, 0.45);
    for (let k = 0; k < 18; k++) { const cx = R() * S, cy = H * (0.24 + R() * 0.2), w = 140 + R() * 300, n = 5 + (R() * 5 | 0), parts = [];
      for (let q = 0; q < n; q++) { const t = q / (n - 1) - 0.5; parts.push([cx + t * w, cy - Math.cos(t * Math.PI) * w * 0.12 * (0.6 + R() * 0.6), w * (0.09 + R() * 0.07) * (1.15 - Math.abs(t))]); }
      const blob = (dy, k2, col) => { x.fillStyle = col; x.beginPath(); for (const [px, py, r] of parts) { x.moveTo(px + r * k2, py + dy); x.arc(px, py + dy, r * k2, 0, 7); } x.rect(cx - w / 2, cy - 2 + dy, w, w * 0.06); x.fill(); };
      wrap(() => { blob(4, 1, rim); blob(-3, 0.98, moonRim); blob(0, 0.96, dark); }); }
    // rascacielos lejanos con ventanas y neones
    for (let layer = 0; layer < 3; layer++) { const base = H * 0.5 + 2, col = mix(hor, 0x0a0820, 0.45 + layer * 0.12), hmax = [70, 52, 34][layer]; let px = -40;
      while (px < S + 40) { const w = 14 + R() * 40, h = 12 + R() * hmax * (R() < 0.2 ? 2 : 1); x.fillStyle = col; x.fillRect(px, base - h, w, h + 4); if (R() < 0.25) x.fillRect(px + w * 0.45, base - h - 20, 2, 20);
        for (let wy = base - h + 4; wy < base - 2; wy += 5) for (let wx = px + 2; wx < px + w - 3; wx += 4) if (R() < 0.28 - layer * 0.05) { x.fillStyle = R() < 0.75 ? '#ffd27a' : '#9fe8ff'; x.globalAlpha = 0.5 + layer * 0.2; x.fillRect(wx, wy, 2, 2); x.globalAlpha = 1; }
        if (layer === 2 && R() < 0.35) { x.fillStyle = ['#ff4fa3', '#36b6ff', '#ffd23a', '#4dffb5'][(R() * 4) | 0]; x.fillRect(px + R() * w, base - h * (0.3 + R() * 0.5), 3, 10 + R() * 14); }
        if (R() < 0.2) { x.fillStyle = '#ff3020'; x.fillRect(px + w * 0.45, base - h - 22, 3, 3); } px += w + R() * 6; } }
    // resplandor de la ciudad sobre el horizonte
    const hg = x.createLinearGradient(0, H * 0.36, 0, H * 0.52); hg.addColorStop(0, 'rgba(255,79,163,0)'); hg.addColorStop(1, 'rgba(255,90,170,.22)'); x.fillStyle = hg; x.fillRect(0, H * 0.36, S, H * 0.16);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  },
  // ---------- celda → mundo ----------
  cw(map, i) { return (i + 0.5) * map.cell - map.size[0] / 2; }, cz(map, j) { return (j + 0.5) * map.cell - map.size[1] / 2; },
  cellAt(map, x, z) { const i = Math.floor((x + map.size[0] / 2) / map.cell), j = Math.floor((z + map.size[1] / 2) / map.cell); return map.rows[j] ? map.rows[j][i] : undefined; },
  floorH(c) { return c >= '1' && c <= '9' ? +c * 0.4 : 0; },

  // ---------- 1. techos con lucernarios ----------
  roofs(map, g, B) {
    for (const R of map.roofs || []) {
      const [x0, z0, x1, z1] = R.r, y = R.y, w = x1 - x0, d = z1 - z0, along = w >= d, len = along ? w : d, span = along ? d : w;
      if (R.k === 'toldo') {
        // marquesina de madera sobre el templete: losa, alero levantado y cuatro postes hasta la tarima
        const cx = (x0 + x1) / 2, czz = (z0 + z1) / 2, top = World.hAt(cx, czz);
        this.box(B, cx, y + 0.1, czz, w + 1.6, 0.22, d + 1.6, 0x5a3424); this.box(B, cx, y + 0.34, czz, w + 0.6, 0.26, d + 0.6, 0x7a2e2a);
        for (const s of [-1, 1]) { this.box(B, cx, y + 0.02, czz + s * (d / 2 + 0.75), w + 1.9, 0.16, 0.3, 0xc8452f, 0, s * 0.35); this.box(B, cx + s * (w / 2 + 0.75), y + 0.02, czz, 0.3, 0.16, d + 1.9, 0xc8452f, 0, 0, -s * 0.35); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(B, cx + sx * (w / 2 - 0.25), (top + y) / 2, czz + sz * (d / 2 - 0.25), 0.2, y - top, 0.2, 0x6b3a26);
        World.boxes.push({ x0: x0 - 0.8, x1: x1 + 0.8, y0: y - 0.1, y1: y + 0.5, z0: z0 - 0.8, z1: z1 + 0.8, roof: true, kd: 'roof' });
        continue;
      }
      // nave: tiras de chapa de 3 m con lucernario de 1,5 m entre medias, cerchas debajo y remate en el borde
      const roofC = R.k === 'lonja' ? 0x6e4a5e : 0x7d8996, beamC = R.k === 'lonja' ? 0x3a2a34 : 0x4a525c;
      let t = 0; const strips = [];
      while (t < len - 0.01) { const sw = Math.min(3, len - t); strips.push([t, t + sw]); t += sw + (t + sw + 1.5 < len - 1 ? 1.5 : 0); }
      for (const [a, b] of strips) {
        const m = (a + b) / 2, L = b - a, cx = along ? x0 + m : (x0 + x1) / 2, czz = along ? (z0 + z1) / 2 : z0 + m;
        this.box(B, cx, y + 0.15, czz, along ? L : span, 0.3, along ? span : L, roofC);
        World.boxes.push({ x0: cx - (along ? L : span) / 2, x1: cx + (along ? L : span) / 2, y0: y - 0.05, y1: y + 0.55, z0: czz - (along ? span : L) / 2, z1: czz + (along ? span : L) / 2, roof: true, kd: 'roof' });
      }
      // cerchas (cada 3 m en el sentido corto) y viga cumbrera
      for (let k = 1.5; k < len; k += 3) { const cx = along ? x0 + k : (x0 + x1) / 2, czz = along ? (z0 + z1) / 2 : z0 + k; this.box(B, cx, y - 0.25, czz, along ? 0.22 : span, 0.42, along ? span : 0.22, beamC); this.box(B, cx, y - 0.62, czz, along ? 0.12 : span * 0.7, 0.1, along ? span * 0.7 : 0.12, beamC); }
      this.box(B, (x0 + x1) / 2, y - 0.3, (z0 + z1) / 2, along ? len : 0.3, 0.3, along ? 0.3 : len, beamC);
      // lámparas colgadas en las luces que caen bajo el techo
      for (const L of map.lights || []) if (L.x > x0 && L.x < x1 && L.z > z0 && L.z < z1) {
        this.box(B, L.x, (y + 5.2) / 2, L.z, 0.03, y - 5.2, 0.03, 0x222222); this.cyl(B, L.x, 5.1, L.z, 0.42, 0.28, 0x2c3138, 10, 0.25);
        this._glow.push([L.x, 4.95, L.z, 0.3, L.c]);
      }
    }
  },

  // ---------- 2. agua: material de cel con bandas que se mueven ----------
  waterMat(night, deep, light) {
    const U = this.U; if (!this.noiseT) {
      const S = 128, cv = this.canvas(S, S), x = cv.getContext('2d'), R = this.rng(9), im = x.createImageData(S, S), g = [];
      for (let i = 0; i < 16 * 16; i++) g.push(R());
      const at = (i, j) => g[((j & 15) * 16) + (i & 15)], sm = t => t * t * (3 - 2 * t);
      for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const fx = xx / 8, fy = y / 8, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j); const n = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; const k = (y * S + xx) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = n * 255; im.data[k + 3] = 255; }
      x.putImageData(im, 0, 0); const t = this.noiseT = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    }
    return new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { cD: { value: LC(deep) }, cL: { value: LC(light) }, cH: { value: night ? LC(0xff6ac0) : new THREE.Color(1, 1, 1) }, nT: { value: this.noiseT } }]),
      vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform vec3 cD, cL, cH; uniform sampler2D nT; uniform float wt; varying vec3 vW;\n#include <fog_pars_fragment>\nvoid main(){
        float n = texture2D(nT, vW.xz * 0.07 + vec2(wt * 0.012, wt * 0.007)).r * 0.65 + texture2D(nT, vW.xz * 0.16 - vec2(wt * 0.017, -wt * 0.01)).r * 0.35;
        vec3 c = mix(cD, cL, step(0.5, n));
        float b = step(0.72, n) * (1.0 - step(0.75, n)); c = mix(c, cH, b * 0.7);
        float s = step(0.9, texture2D(nT, vW.xz * 0.3 + vec2(-wt * 0.03, wt * 0.021)).r); c = mix(c, cH, s * 0.55);
        gl_FragColor = vec4(c, 1.0);\n#include <encodings_fragment>\n#include <fog_fragment>\n}`,
      fog: true,
    });
  },
  water(map, g) {
    const night = !!map.night, W = map.size[0], Dp = map.size[1], deep = night ? 0x0d1a3a : 0x0b5a70, light = night ? 0x1d3266 : 0x1b8197;
    const mat = this.waterMat(night, deep, light); mat.uniforms.wt = this.U.wt; this._disp.push(mat);
    const B = this.MB(), U = this.unit('quad');
    // charcos grandes y canales (por celdas, saltando las celdas elevadas: el puente queda por encima)
    for (const s of map.surf || []) {
      if (s.s !== 'agua') continue; const n = Math.round((s.r[2] - s.r[0]) / map.cell) * Math.round((s.r[3] - s.r[1]) / map.cell); if (n < 10) continue;
      for (let z = s.r[1] + map.cell / 2; z < s.r[3]; z += map.cell) for (let x = s.r[0] + map.cell / 2; x < s.r[2]; x += map.cell) { const c = this.cellAt(map, x, z); if (c !== '.' && c !== 'A' && c !== 'B') continue; this.push(B, U, this.mtx(x, 0.06, z, map.cell, map.cell, 1, 0, -Math.PI / 2), 0xffffff); }
    }
    // mar al este de la dársena (celdas ~ y todo lo que queda más allá), fuente del mercado y estanques
    if (map.theme === 'puerto') this.push(B, U, this.mtx(W / 2 + 160 - 7.5, -0.6, 0, 320, 900, 1, 0, -Math.PI / 2), 0xffffff);
    if (map.props && map.props.fountain) { const [fx, fz] = map.props.fountain; this.push(B, U, this.mtx(fx, 0.62, fz, map.cell * 2.6, map.cell * 2.6, 1, 0, -Math.PI / 2), 0xffffff); }
    if (B.p.length) { const m = this.mesh(B, mat); m.receiveShadow = false; m.renderOrder = 1; g.add(m); }
  },

  // ---------- 3. superficies pintadas (cada una con su textura repetida) ----------
  surfTex(kind, night) {
    const k = kind + (night ? 'n' : ''); this._st = this._st || {}; if (this._st[k]) return this._st[k];
    const S = 256, cv = this.canvas(S, S), x = cv.getContext('2d'), R = this.rng(kind.length * 31), ink = '#140e1c';
    if (kind === 'metal') { // chapa de acero estriada con juntas y remaches (se lee bien de lejos)
      x.fillStyle = '#9ba4ad'; x.fillRect(0, 0, S, S); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const px = i * 16 + (j % 2) * 8, py = j * 16; x.save(); x.translate(px + 4, py + 8); x.rotate((i + j) % 2 ? 0.8 : -0.8); x.fillStyle = 'rgba(30,36,46,.32)'; x.fillRect(-5, -1.5, 10, 3); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-5, -2.5, 10, 1.2); x.restore(); }
      x.fillStyle = 'rgba(20,14,28,.55)'; x.fillRect(0, 0, S, 3); x.fillRect(0, 0, 3, S); x.fillStyle = '#5a636c'; for (const [px, py] of [[10, 10], [S - 10, 10], [10, S - 10], [S - 10, S - 10], [S / 2, 10], [10, S / 2]]) { x.beginPath(); x.arc(px, py, 3.5, 0, 7); x.fill(); }
    } else if (kind === 'madera') { // tablones con vetas y clavos
      for (let i = 0; i < 6; i++) { const y0 = i * S / 6; x.fillStyle = ['#9a6a42', '#8a5c38', '#a5744a'][i % 3]; x.fillRect(0, y0, S, S / 6); x.strokeStyle = 'rgba(60,34,20,.45)'; x.lineWidth = 2; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, y0 + 8 + k * 9 + R() * 3); x.bezierCurveTo(S * 0.3, y0 + 6 + k * 9 + R() * 6, S * 0.7, y0 + 10 + k * 9 - R() * 6, S, y0 + 8 + k * 9); x.stroke(); }
        x.fillStyle = ink; x.fillRect(0, y0, S, 3); const cut = (R() * S) | 0; x.fillRect(cut, y0, 3, S / 6); x.fillStyle = '#3a2a1e'; x.beginPath(); x.arc(cut + 10, y0 + 12, 2.5, 0, 7); x.arc(cut - 8, y0 + S / 6 - 12, 2.5, 0, 7); x.fill(); }
    } else if (kind === 'hierba') { // césped con matas de tres verdes
      x.fillStyle = '#5f9a45'; x.fillRect(0, 0, S, S); for (let k = 0; k < 420; k++) { const px = R() * S, py = R() * S, h = 6 + R() * 10; x.strokeStyle = R() < 0.5 ? '#3f7a35' : R() < 0.5 ? '#86c25a' : '#4f8a3c'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 5, py - h); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < 40; k++) { x.beginPath(); x.arc(R() * S, R() * S, 3 + R() * 5, 0, 7); x.fill(); }
    } else if (kind === 'grava') { // grava de azotea: piedrecillas con sombra
      x.fillStyle = '#8f8a86'; x.fillRect(0, 0, S, S); for (let k = 0; k < 900; k++) { const px = R() * S, py = R() * S, r = 1.5 + R() * 3.2; x.fillStyle = 'rgba(30,24,36,.35)'; x.beginPath(); x.arc(px + 1, py + 1.2, r, 0, 7); x.fill(); x.fillStyle = ['#b3aca4', '#a09890', '#c7c0b6', '#7d7670'][(R() * 4) | 0]; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    } else if (kind === 'baldosa') { // losetas grandes con juntas y alguna rota
      x.fillStyle = night ? '#6e6a86' : '#c9c2b4'; x.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = R() < 0.3 ? (night ? '#625e7a' : '#bdb6a8') : (night ? '#77728f' : '#d3ccbf'); x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); if (R() < 0.12) { x.strokeStyle = 'rgba(20,14,28,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(i * 64 + 10, j * 64 + 8); x.lineTo(i * 64 + 34, j * 64 + 30); x.lineTo(i * 64 + 50, j * 64 + 58); x.stroke(); } }
      x.fillStyle = 'rgba(20,14,28,.55)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 1, 0, 2, S); x.fillRect(0, i * 64 - 1, S, 2); }
    } else if (kind === 'charco') { // charco: mancha oscura con reflejos (de noche, rayas de neón)
      x.clearRect(0, 0, S, S); x.fillStyle = night ? 'rgba(14,18,44,.92)' : 'rgba(40,70,90,.55)'; x.beginPath();
      for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2, r = 92 + Math.sin(a * 3 + 1) * 18 + Math.sin(a * 5) * 10; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.82); } x.closePath(); x.fill();
      x.save(); x.clip(); const cols = night ? ['#ff4fa3', '#36b6ff', '#ffd23a'] : ['#e8fbff', '#bfeaf2'];
      for (let k = 0; k < (night ? 7 : 4); k++) { x.fillStyle = cols[k % cols.length]; x.globalAlpha = night ? 0.75 : 0.5; const px = 40 + R() * 170; x.fillRect(px, 30 + R() * 40, 6 + R() * 10, 120 + R() * 60); } x.restore(); x.globalAlpha = 1;
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; x.beginPath(); x.ellipse(128, 128, 70, 50, 0.3, 3.6, 4.6); x.stroke();
    }
    const t = this.ctex(cv, kind !== 'charco'); return (this._st[k] = t);
  },
  surfaces(map, g) {
    const night = !!map.night, groups = {};
    for (const s of map.surf || []) {
      const small = s.s === 'agua' && Math.round((s.r[2] - s.r[0]) / map.cell) * Math.round((s.r[3] - s.r[1]) / map.cell) < 10, kind = s.s === 'agua' ? (small ? 'charco' : null) : s.s;
      if (!kind) continue; const B = groups[kind] || (groups[kind] = this.MB()), U = this.unit('quad'), T = kind === 'madera' ? 3 : kind === 'baldosa' ? 6 : kind === 'grava' ? 4 : kind === 'hierba' ? 4 : 1.5;
      if (kind === 'charco') { const cx = (s.r[0] + s.r[2]) / 2, czz = (s.r[1] + s.r[3]) / 2; this.push(B, U, this.mtx(cx, 0.018, czz, s.r[2] - s.r[0] + 0.6, s.r[3] - s.r[1] + 0.6, 1, (cx * 7 + czz) % 3, -Math.PI / 2), 0xffffff); continue; }
      for (let z = s.r[1] + map.cell / 2; z < s.r[3]; z += map.cell) for (let x = s.r[0] + map.cell / 2; x < s.r[2]; x += map.cell) {
        const c = this.cellAt(map, x, z); if (c === undefined || '#kvlch~'.includes(c)) continue; const h = this.floorH(c); if (s.up === 1 && h < 0.2) continue; if (s.up === 0 && h > 0.2) continue;
        this.push(B, U, this.mtx(x, h + 0.016, z, map.cell, map.cell, 1, 0, -Math.PI / 2), 0xffffff, (a, b) => [(x + (a - 0.5) * map.cell) / T, -(z + (0.5 - b) * map.cell) / T]);
      }
    }
    for (const k in groups) {
      const tint = night ? (k === 'hierba' ? 0x6a8a7a : k === 'charco' ? 0xffffff : 0x9a94b4) : 0xffffff;
      const mat = Look.patch(Toon.mat({ map: this.surfTex(k, night), color: LC(tint), vertexColors: true, transparent: k === 'charco', depthWrite: k !== 'charco', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      this._disp.push(mat); const m = this.mesh(groups[k], mat); if (m) { m.renderOrder = k === 'charco' ? 2 : 0; g.add(m); }
    }
  },

  // ---------- 4. señalización: atlas de letras, flechas y bandas ----------
  signAtlas() {
    if (this._sa) return this._sa; const S = 256, cv = this.canvas(S * 4, S * 2), x = cv.getContext('2d'), ink = '#140e1c', dp = '"Bebas Neue",Impact,"Oswald","Arial Narrow",sans-serif';
    const letter = (ch, i) => { const ox = i * S; x.save(); x.translate(ox + S / 2, S / 2 + 10); x.font = `230px ${dp}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = ink; x.lineWidth = 26; x.strokeText(ch, 0, 0); x.fillStyle = '#ffffff'; x.fillText(ch, 0, 0); x.restore(); };
    letter('A', 0); letter('B', 1);
    // flecha gruesa con tinta
    { const ox = 2 * S; x.save(); x.translate(ox + S / 2, S / 2); x.beginPath(); x.moveTo(-96, -34); x.lineTo(20, -34); x.lineTo(20, -84); x.lineTo(110, 0); x.lineTo(20, 84); x.lineTo(20, 34); x.lineTo(-96, 34); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = ink; x.lineWidth = 22; x.stroke(); x.fillStyle = '#ffffff'; x.fill(); x.restore(); }
    // banda de peligro (amarillo y tinta en diagonal)
    { const ox = 3 * S; x.save(); x.beginPath(); x.rect(ox, 0, S, S); x.clip(); x.fillStyle = '#f2c230'; x.fillRect(ox, 0, S, S); x.fillStyle = ink; for (let k = -S; k < S * 2; k += 64) { x.beginPath(); x.moveTo(ox + k, 0); x.lineTo(ox + k + 32, 0); x.lineTo(ox + k + 32 - S, S); x.lineTo(ox + k - S, S); x.fill(); } x.restore(); }
    // círculo con letra (pared) y helipuerto
    const ring = (ch, i) => { const ox = (i % 4) * S, oy = (i >> 2) * S; x.save(); x.translate(ox + S / 2, oy + S / 2); x.beginPath(); x.arc(0, 0, 118, 0, 7); x.fillStyle = ink; x.fill(); x.beginPath(); x.arc(0, 0, 104, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.font = `200px ${dp}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ink; x.fillText(ch, 0, 10); x.restore(); };
    ring('A', 4); ring('B', 5); ring('H', 6);
    // letrero de dirección: rectángulo con esquina cortada (para "A ←" en paredes)
    { const ox = 3 * S, oy = S; x.fillStyle = ink; x.fillRect(ox + 8, oy + 60, S - 16, S - 120); x.fillStyle = '#ffffff'; x.fillRect(ox + 18, oy + 70, S - 36, S - 140); }
    return (this._sa = this.ctex(cv));
  },
  tile(i) { const c = 4, r = 2, u0 = (i % c) / c, v0 = 1 - (Math.floor(i / c) + 1) / r; return [u0 + 0.004, v0 + 0.004, u0 + 1 / c - 0.004, v0 + 1 / r - 0.004]; },
  signs(map, g, B) {
    const col = { A: map.night ? 0xffa23a : 0xff8a2a, B: map.night ? 0x3ad6ff : 0x1fb6e6 }, C = map.cell, placed = [];
    const yAt = (x, z) => World.hAt(x, z) + 0.022, free = (x, z) => { const c = this.cellAt(map, x, z); return c !== undefined && !'#kvlch~'.includes(c); };
    for (const k of ['A', 'B']) {
      const s = map.sites[k], [cx, czz] = s.center, e = s.entries[0], yaw = Math.atan2(cx - e[0], czz - e[1]);
      // letra enorme en el centro del sitio, legible desde la entrada principal
      this.quad(B, cx, yAt(cx, czz) + 0.004, czz, 5.2, 5.2, yaw + Math.PI, col[k], this.tile(k === 'A' ? 0 : 1), true);
      // banda de peligro en el borde de la zona de plantado
      for (const id of s.cells) {
        const [i, j] = id.split(',').map(Number), x = this.cw(map, i), z = this.cz(map, j);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (s.cells.has((i + di) + ',' + (j + dj))) continue; const c = map.rows[j + dj] && map.rows[j + dj][i + di]; if (!c || '#kvlch~'.includes(c)) continue;
          const ex = x + di * C * 0.42, ez = z + dj * C * 0.42; this.quad(B, ex, yAt(x, z) + 0.002, ez, di ? 0.24 : C, di ? C : 0.24, 0, 0xffffff, this.tile(3), true);
        }
      }
    }
    // flechas en el suelo a lo largo de las rutas reales hacia cada sitio (desde las bases y el medio)
    const starts = [[(map.atkRect[0] + map.atkRect[2]) / 2, (map.atkRect[1] + map.atkRect[3]) / 2], [(map.defRect[0] + map.defRect[2]) / 2, (map.defRect[1] + map.defRect[3]) / 2]].concat(map.mid);
    for (const k of ['A', 'B']) for (const st of starts) {
      const s = map.sites[k], path = World.path(st[0], st[1], s.center[0], s.center[1]); let px = st[0], pz = st[1], acc = 4, total = 0;
      const pts = [[px, pz]].concat(path); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      for (let i = 1; i < pts.length; i++) {
        const [qx, qz] = pts[i], dx = qx - px, dz = qz - pz, d = Math.hypot(dx, dz); if (d < 0.01) continue;
        for (let t = 0; t < d; t += 1) {
          acc += 1; total += 1; if (acc < 16 || L - total < 11) continue; const x = px + dx * t / d, z = pz + dz * t / d;
          if (!free(x, z) || map.siteAt(x, z) || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < (p[2] === k ? 9 : 3.2))) continue;
          const yaw = Math.atan2(dx, dz) - Math.PI / 2; acc = 0; placed.push([x, z, k]);
          this.quad(B, x, yAt(x, z), z, 2.2, 2.2, yaw, col[k], this.tile(2), true);
          // letra del sitio detrás de la flecha
          const bx = x - dx / d * 1.9, bz = z - dz / d * 1.9; if (free(bx, bz)) this.quad(B, bx, yAt(bx, bz), bz, 1.6, 1.6, Math.atan2(dx, dz) + Math.PI, col[k], this.tile(k === 'A' ? 0 : 1), true);
        }
        px = qx; pz = qz;
      }
    }
    // letra grande pintada en la pared junto a cada entrada (mirando hacia quien llega)
    const runs = Deco.runs || [], pt = Deco.pt;
    if (pt) for (const k of ['A', 'B']) for (const e of map.sites[k].entries) {
      let best = null, bd = 7; const s = map.sites[k];
      for (const r of runs) { if ((r.b1 - r.b0 + 1) * C < 3) continue; for (let b = r.b0; b <= r.b1; b++) { const [x, z] = pt(r, b), d = Math.hypot(x - e[0], z - e[1]); if (d >= bd || map.siteAt(x + r.di * 0.8, z + r.dj * 0.8)) continue; const toSite = (s.center[0] - x) * r.di + (s.center[1] - z) * r.dj; if (toSite > 2) continue; bd = d; best = { r, x, z }; } }
      if (!best) continue; const y0 = World.hAt(best.x + best.r.di * 0.8, best.z + best.r.dj * 0.8);
      this.quad(B, best.x + best.r.di * 0.03, y0 + 2.6, best.z + best.r.dj * 0.03, 2.4, 2.4, best.r.yaw, col[k], this.tile(k === 'A' ? 4 : 5));
      // flecha a la altura de los ojos que apunta hacia el sitio
      const ax = best.r.alongI ? 1 : 0, az = best.r.alongI ? 0 : 1, sgn = Math.sign((s.center[0] - best.x) * ax + (s.center[1] - best.z) * az) || 1, rightX = Math.cos(best.r.yaw), rightZ = -Math.sin(best.r.yaw), flip = Math.sign(ax * rightX + az * rightZ) * sgn;
      this.quad(B, best.x + best.r.di * 0.035 + ax * sgn * 1.9, y0 + 1.45, best.z + best.r.dj * 0.035 + az * sgn * 1.9, 1.7, 1.2, best.r.yaw + (flip < 0 ? Math.PI : 0), col[k], this.tile(2));
    }
    this.stat.arrows = placed.length;
  },
  signMesh(B, g) { const mat = Look.patch(Toon.mat({ map: this.signAtlas(), vertexColors: true, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); this._disp.push(mat); const m = this.mesh(B, mat); if (m) g.add(m); },

  // ---------- 5. luz horneada: charcos de luz por escalones (estilo cel) ----------
  bakeLight(map, extra) {
    const W = map.size[0], Dp = map.size[1], M = 10, S = 2, aw = W + M * 2, ah = Dp + M * 2, cv = this.canvas(Math.ceil(aw * S), Math.ceil(ah * S)), x = cv.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'lighter'; x.filter = 'blur(1.2px)';
    const all = (map.lights || []).map(L => [L.x, L.z, L.c, L.r * 0.7, 1]).concat(extra);
    for (const [lx, lz, c, r, k] of all) {
      const C = new THREE.Color(c), px = (lx + aw / 2) * S, pz = (lz + ah / 2) * S;
      for (const [f, a] of [[1, 0.13], [0.66, 0.2], [0.36, 0.26]]) { x.fillStyle = `rgba(${(C.r * 255) | 0},${(C.g * 255) | 0},${(C.b * 255) | 0},${a * k})`; x.beginPath(); x.arc(px, pz, r * S * f, 0, 7); x.fill(); }
    }
    x.filter = 'none'; const t = new THREE.CanvasTexture(cv); t.flipY = false; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.encoding = THREE.LinearEncoding;
    if (this.lT) this.lT.dispose(); this.lT = t; this.U.lkL.value = t; this.U.lkLO.value.set(-aw / 2, -ah / 2, aw, ah);
    this.U.lkK.value = map.night ? 1.8 : map.dusk ? 0.6 : map.tac ? 0.3 : 0; this.stat.lights = all.length;
  },

  // ---------- 6. occlusion culling por zonas (PVS precalculado entre sectores de 8×8 celdas) ----------
  pvs(map) {
    const t0 = performance.now(), S = 8, CW = map.CW, CH = map.CH, nx = Math.ceil(CW / S), nz = Math.ceil(CH / S), N = nx * nz, R = map.rows;
    // solo tapan los muros y las pilas de contenedores (más altos que cualquier ojo, incluso saltando desde una plataforma)
    const tall = new Uint8Array(CW * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) tall[j * CW + i] = R[j][i] === '#' || R[j][i] === 'k' ? 1 : 0;
    const blk = (i, j) => i < 0 || j < 0 || i >= CW || j >= CH || tall[j * CW + i] === 1;
    // desde 16 puntos de cada sector se lanzan rayos hacia todo el borde del mapa (recorriendo cada celda que cruzan) y se
    // marcan los sectores que tocan antes de chocar con un muro: es un campo de visión completo, no una muestra de parejas
    const vis = new Uint8Array(N * N), edge = []; for (let i = 0; i < CW; i += 2) edge.push([i + 0.5, 0.5], [i + 0.5, CH - 0.5]); for (let j = 0; j < CH; j += 2) edge.push([0.5, j + 0.5], [CW - 0.5, j + 0.5]);
    const secOf = (i, j) => ((j / S) | 0) * nx + ((i / S) | 0);
    const cast = (a, x0, z0, x1, z1) => {
      let i = Math.floor(x0), j = Math.floor(z0); const dx = x1 - x0, dz = z1 - z0, si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tdx = dx ? Math.abs(1 / dx) : 1e9, tdz = dz ? Math.abs(1 / dz) : 1e9;
      let tx = dx ? ((dx > 0 ? i + 1 - x0 : x0 - i) * tdx) : 1e9, tz = dz ? ((dz > 0 ? j + 1 - z0 : z0 - j) * tdz) : 1e9;
      for (let k = 0; k < 400; k++) { if (blk(i, j)) return; vis[a * N + secOf(i, j)] = 1; if (tx < tz) { tx += tdx; i += si; } else { tz += tdz; j += sj; } if (tx > 1 && tz > 1) { if (!blk(i, j)) vis[a * N + secOf(i, j)] = 1; return; } }
    };
    for (let a = 0; a < N; a++) { const sx = (a % nx) * S, sz = ((a / nx) | 0) * S; vis[a * N + a] = 1;
      for (let fz = 0.5; fz < S; fz += 2) for (let fx = 0.5; fx < S; fx += 2) { const i = sx + Math.floor(fx), j = sz + Math.floor(fz); if (i >= CW || j >= CH || blk(i, j)) continue; for (const [ex, ez] of edge) cast(a, i + 0.5, j + 0.5, ex, ez); } }
    // la visibilidad es simétrica
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) if (vis[a * N + b] || vis[b * N + a]) vis[a * N + b] = vis[b * N + a] = 1;
    // margen de un sector a los dos lados: la cámara puede estar en el borde de su sector (lo que ve el vecino también
    // cuenta) y el personaje puede asomar a la esquina del suyo, proyectar sombra o saltar
    const src = new Uint8Array(N * N);
    for (let a = 0; a < N; a++) { const ax = a % nx, az = (a / nx) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const qx = ax + dx, qz = az + dz; if (qx < 0 || qz < 0 || qx >= nx || qz >= nz) continue; const q = qz * nx + qx; for (let b = 0; b < N; b++) if (vis[q * N + b]) src[a * N + b] = 1; } }
    const dil = new Uint8Array(N * N);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { if (!src[a * N + b]) continue; const bx = b % nx, bz = (b / nx) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const qx = bx + dx, qz = bz + dz; if (qx < 0 || qz < 0 || qx >= nx || qz >= nz) continue; dil[a * N + qz * nx + qx] = 1; } }
    let on = 0; for (let i = 0; i < N * N; i++) on += dil[i];
    this.P = { S, nx, nz, N, vis: dil, size: S * map.cell, ox: -map.size[0] / 2, oz: -map.size[1] / 2 };
    this.stat.pvs = { sectors: N, visible: +(on / (N * N)).toFixed(2), ms: Math.round(performance.now() - t0) };
  },
  sec(x, z) { const P = this.P; if (!P) return -1; const i = Math.floor((x - P.ox) / P.size), j = Math.floor((z - P.oz) / P.size); return i < 0 || j < 0 || i >= P.nx || j >= P.nz ? -1 : j * P.nx + i; },
  cull(cam) {
    const P = this.P; if (!P || !World.map || !World.map.tac) return; const cs = this.sec(cam.position.x, cam.position.z); let hid = 0;
    for (const s of G.soldiers) {
      if (s.isPlayer) continue; const r = s.mesh && s.mesh.userData.rig; if (!r || !r.inner) continue;
      const ss = this.sec(s.pos.x, s.pos.z), show = cs < 0 || ss < 0 || P.vis[cs * P.N + ss] === 1 || (s.revealT > 0 && s.revealBy === Pl.team);
      if (r.inner.visible !== show) r.inner.visible = show; if (!show && s.alive) hid++;
    }
    this.hidden = hid;
  },

  // ---------- 7. superficie bajo los pies (para los pasos) ----------
  surfAt(x, z, y) {
    const m = World.map; if (!m || !m.surf) return 'conc'; const raised = (y || 0) > 0.25;
    for (let i = m.surf.length - 1; i >= 0; i--) { const s = m.surf[i]; if (x < s.r[0] || x > s.r[2] || z < s.r[1] || z > s.r[3]) continue; if (s.up === 1 && !raised) continue; if (s.up === 0 && raised) continue; return s.s; }
    return raised ? (m.platSurf || 'metal') : (m.groundSurf || 'conc');
  },

  // ---------- construcción ----------
  build(map, g) {
    this.impactos(); this.stat = {}; this._glow = []; this._disp = this._disp || []; for (const d of this._disp) d.dispose && d.dispose(); this._disp = [];
    const M = this.mats(), B = this.MB(), t0 = performance.now();
    const step = (n, f) => { try { f(); } catch (e) { console.warn('mapas:' + n, e); } };
    step('techos', () => this.roofs(map, g, B));
    step('agua', () => this.water(map, g));
    step('superficies', () => this.surfaces(map, g));
    const SB = this.MB(); if (D.tacMapIds.includes(map.id)) step('señales', () => this.signs(map, g, SB));
    let extra = [];
    if (typeof Atrezo !== 'undefined') step('atrezo', () => { extra = Atrezo.build(map, g, B, this._glow, SB) || []; });
    step('rótulos', () => this.signMesh(SB, g));
    const lit = this.mesh(B, M.lit, true); if (lit) g.add(lit);
    if (this._glow.length) { const E = this.MB(); for (const [x, y, z, r, c] of this._glow) { const k = new THREE.Color(c).convertSRGBToLinear().multiplyScalar(2.2); this.sph(E, x, y, z, r, k, 8); } const gm = this.mesh(E, M.glow); if (gm) { gm.castShadow = false; g.add(gm); } }
    // luces automáticas: farolillos y bombillas de la decoración, neones de la ciudad y lo que añade el atrezo
    const auto = [], P = new THREE.Vector3(), Mx = new THREE.Matrix4();
    g.traverse(o => {
      if (!o.isInstancedMesh) return; const isBulb = Deco.mats && o.material === Deco.mats.bulb, isLan = Ciudad.M && o.material === Ciudad.M.lantern, isNeon = Ciudad.M && o.material === Ciudad.M.neon;
      if (!isBulb && !isLan && !isNeon) return; const NC = [0xff4fa3, 0x36b6ff, 0xff4fa3, 0xffc927, 0x36b6ff, 0x4dffb5, 0xff7a1f, 0x36b6ff], at = o.geometry.attributes.aTile;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, Mx); P.setFromMatrixPosition(Mx); const c = isBulb ? 0xffc070 : isLan ? 0xff5a3a : NC[Math.round((at ? at.getX(i) : 0) * 8) % 8]; auto.push([P.x, P.z, c, isNeon ? 3.4 : isLan ? 2.4 : 3.0, isNeon ? 0.55 : 0.5]); }
    });
    for (const [x, y, z, r, c] of this._glow) if (y < 9 && r >= 0.3) auto.push([x, z, c, r * 10, 0.7]);
    step('luz', () => this.bakeLight(map, auto.concat(extra)));
    step('pvs', () => this.pvs(map));
    ESTILO.amb.x = map.amb || 1;
    this.stat.ms = Math.round(performance.now() - t0); this.stat.tris = 0; g.traverse(o => { if (o.userData.mapas && o.geometry) this.stat.tris += o.geometry.attributes.position.count / 3; });
  },
};

// ---------- temas de los mapas nuevos: texturas pintadas, tintes y paleta del decorado ----------
Object.assign(World.THEMES, {
  mercado: { wall: 'plaster', trim: 'plaster', low: 'brick', plat: 'tile', ground: 'tile', tw: 0x7d6c96, tw2: 0x6d6088, tt: 0x3a2f4a, tl: 0x86707e, tp: 0x9a7456, gt: 0x6c6888, neon: 0xff4fa3 },
  puerto: { wall: 'panel', trim: 'plaster', low: 'brick', plat: 'metal', ground: 'asphalt', tw: 0xe6dcc8, tw2: 0xd8ccb4, tt: 0x2f6394, tl: 0xc9a47e, tp: 0xb8c0c8, gt: 0xb4ac9e, neon: 0xffa040 },
  azotea: { wall: 'panel', trim: 'stripe', low: 'panel', plat: 'tile', ground: 'tile', tw: 0xece4dc, tw2: 0xdcd4cc, tt: 0x4a4a62, tl: 0xbcb6b4, tp: 0xc8c4c0, gt: 0xbab2b8, neon: 0xff4d3d },
});
Object.assign(Look.SKIN, {
  mercado: { wall: ['enlucido', 0.55], trim: ['madera', 1], low: ['ladrillo', 1], plat: ['madera', 0.8], ground: ['baldosa', 0.42], cont: ['metal', 1] },
  puerto: { wall: ['hormigon', 0.5], trim: ['metal', 1], low: ['hormigon', 1], plat: ['metal', 0.8], ground: ['asfalto', 0.6], cont: ['metal', 1] },
  azotea: { wall: ['hormigon', 0.45], trim: ['metal', 1], low: ['ladrillo', 1], plat: ['baldosa', 0.8], ground: ['baldosa', 0.36], cont: ['metal', 1] },
});
Deco.PAL = Object.assign(Deco.PAL || {}, {
  mercado: { shut: ['#8a3a5a', '#2f6f8f', '#5a4a7a', '#b5543a'], awn: ['#c8452f', '#e2a23a', '#2f7f8f', '#8a3a8a'], door: '#4a2e3e' },
  puerto: { shut: ['#2f6394', '#e9e4da', '#c84a3a', '#3f8f9a'], awn: ['#2f6394', '#e9e4da', '#d9a33a'], door: '#3a4652' },
  azotea: { shut: ['#55606b', '#8a96a3', '#3f86d6'], awn: ['#4a4a62', '#c0582e'], door: '#3a3f4a' },
});
// la luz horneada entra en el mismo parche que la oclusión del escenario (suma como luz emitida: no la tapan las sombras)
{ const p0 = Look.patch.bind(Look); Look.patch = function (m) {
    p0(m); const ob = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      ob.call(this, sh, r); Object.assign(sh.uniforms, { lkL: Mapas.U.lkL, lkLO: Mapas.U.lkLO, lkK: Mapas.U.lkK });
      sh.fragmentShader = sh.fragmentShader.replace('uniform sampler2D lkA, lkH;', 'uniform sampler2D lkA, lkH, lkL; uniform vec4 lkLO; uniform float lkK;')
        .replace('  celAOv = mix(', '  if (lkK > 0.0) { vec3 lkC = texture2D(lkL, (vLkP.xz - lkLO.xy) / lkLO.zw).rgb; float lkM = max(lkC.r, max(lkC.g, lkC.b)); lkC *= (1.35 * lkM / (0.35 + lkM)) / max(lkM, 0.001); float lkF = (1.0 - smoothstep(4.0, 8.5, vLkP.y)) * mix(0.7, 1.0, up); totalEmissiveRadiance += diffuseColor.rgb * lkC * lkK * lkF; }\n  celAOv = mix(');
    };
    m.customProgramCacheKey = () => 'lkcel2'; return m;
  }; }
// cielo nocturno para los mapas de noche
{ const s0 = Look.sky.bind(Look); Look.sky = function (map) { return map && map.night ? Mapas.nightSky(map) : s0(map); }; }
// mapas de la fase 8: después del decorado de siempre (muros, Deco y Ciudad) se monta todo lo de arriba
{ const wb = World.build.bind(World); World.build = function (map, scene) { const r = wb(map, scene); if (map.tac) { try { Mapas.build(map, this.group); } catch (e) { console.warn('mapas', e); } } else { ESTILO.amb.x = 1; Mapas.U.lkK.value = 0; Mapas.P = null; } return r; }; }
// el menú y la casa usan la luz normal
{ const ms = Menu.show.bind(Menu); Menu.show = function (...a) { ESTILO.amb.x = 1; return ms(...a); }; }
// culling por zonas y agua animada en cada fotograma
{ const gr = Game.render.bind(Game); Game.render = function (dt) { Mapas.U.wt.value = G.now || 0; if (this.cam) Mapas.cull(this.cam); return gr(dt); }; }
World.surfAt = (x, z, y) => Mapas.surfAt(x, z, y);

// ---------- pasos según la superficie ----------
Object.assign(Snd, {
  foot(s, k, pan) {
    if (!this.ctx) return; k = k || 1;
    switch (s) {
      case 'metal': this.noise(0.07, 2600, 1400, 0.09 * k, pan, 'bandpass'); this.tone(1240, 1180, 0.09, 0.025 * k, 'square', pan); this.tone(2480, 2400, 0.05, 0.015 * k, 'triangle', pan); break;
      case 'madera': this.noise(0.07, 900, 240, 0.12 * k, pan); this.tone(190, 105, 0.08, 0.09 * k, 'sine', pan); break;
      case 'agua': this.noise(0.2, 1300, 380, 0.16 * k, pan, 'bandpass'); this.noise(0.12, 3400, 1600, 0.05 * k, pan, 'highpass'); break;
      case 'grava': this.noise(0.08, 2400, 1200, 0.1 * k, pan, 'bandpass'); this.noise(0.06, 1800, 900, 0.07 * k, pan, 'bandpass'); break;
      case 'hierba': this.noise(0.08, 3200, 2000, 0.045 * k, pan, 'highpass'); this.noise(0.06, 500, 160, 0.04 * k, pan); break;
      case 'baldosa': this.noise(0.05, 1900, 900, 0.08 * k, pan, 'bandpass'); this.noise(0.06, 440, 130, 0.07 * k, pan); break;
      default: this.noise(0.07, 420, 120, 0.1 * k, pan);
    }
  },
  step() { this.foot(Pl && Pl.pos ? Mapas.surfAt(Pl.pos.x, Pl.pos.z, Pl.pos.y) : 'conc', 1, 0); },
  stepAt(d, pan, b) { const a = 1 / (1 + d * d / 40); if (a < 0.03) return; this.foot(b && b.pos ? Mapas.surfAt(b.pos.x, b.pos.z, b.pos.y) : 'conc', 2.6 * a, pan * 0.9); },
});

// impactos en el suelo según la superficie: el agua salpica, la rejilla saca chispas y la madera astillas
// (se instala en la primera partida: armas/45 redefine FX.impact al cargar, después de este archivo)
Mapas.impactos = function () { if (FX._mapas) return; FX._mapas = true; const fi = FX.impact; FX.impact = function (x, y, z, n, prop) {
    if (World.hitK < 0 && n && n[1] > 0.8 && World.map && World.map.surf) {
      const s = Mapas.surfAt(x, z, y);
      if (s === 'agua') { for (let i = 0; i < 7; i++) this.part('glass', x, y + 0.03, z, rnd(-1.6, 1.6), rnd(2.2, 4.5), rnd(-1.6, 1.6), 0.35 + Math.random() * 0.25, 0.3, 0.05, 0.3); this.puff(x, y + 0.05, z, 0.12, 0.6, 0.3, 0.6, 0xdff4ff, 0.25); if (Math.random() < 0.6) Snd.noise(0.14, 1500, 400, 0.06, 0, 'bandpass'); return; }
      if (s === 'metal' || s === 'madera') { const fake = { surf: s === 'metal' ? 'metal' : 'wood' }, k = World.boxes.length; World.boxes.push(fake); World.hitK = k; try { return fi.call(this, x, y, z, n, prop); } finally { World.boxes.pop(); World.hitK = -1; } }
    }
    return fi.call(this, x, y, z, n, prop);
  }; };
