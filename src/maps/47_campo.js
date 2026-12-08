/* ===== Campo de tiro (fase 6) · el mundo: armería con todas las armas colgadas en la pared, galería con dianas a
   10/20/30/50 m (fijas, móviles y emergentes), tablero del muro de retroceso, consolas, carteles, puestos de los bots
   y anillos del circuito de parkour. Carteles y pintura del suelo comparten un atlas; consolas, raíles y tableros van
   en una sola malla con color por vértice; las dianas son instancias. Así el campo entero suma pocas llamadas de dibujo. ===== */
const RG = {
  K: 'stryx_campo_v1', on: false,
  // opciones del campo (panel K) y récords: se guardan en localStorage
  opt: { botSpeed: 1, fire: false, infAmmo: false, nocd: true, hitbox: false, diff: 1 },
  rec: { prec: [null, null, null], refl: [null, null, null], pk: 0, atk: [0, 0, 0], def: [0, 0, 0] },
  DIFF: ['FÁCIL', 'MEDIO', 'DIFÍCIL'],
  load() { try { const s = JSON.parse(localStorage.getItem(this.K) || 'null'); if (s) { Object.assign(this.opt, s.opt || {}); for (const k in this.rec) if (s.rec && s.rec[k] !== undefined) this.rec[k] = s.rec[k]; } } catch (e) { } },
  save() { try { localStorage.setItem(this.K, JSON.stringify({ opt: this.opt, rec: this.rec })); } catch (e) { } },
  // celda del campo (100 × 76, 1,5 m) → mundo
  X: x => (x + 0.5) * 1.5 - 75, Z: z => (z + 0.5) * 1.5 - 57,
  ZC: 27.75,          // línea de fuego de la galería (centro del mostrador)
  // puntos de teletransporte (yaw 0 mira al norte, π al sur, π/2 al oeste, −π/2 al este)
  TP: [
    { id: 'armeria', n: 'Armería', k: '武器庫', x: 0, z: 46.6, yaw: Math.PI },
    { id: 'galeria', n: 'Galería', k: 'ギャラリー', x: 0, z: 30.4, yaw: 0 },
    { id: 'arena', n: 'Arena de bots', k: 'アリーナ', x: -18.2, z: 39.75, yaw: Math.PI / 2 },
    { id: 'retroceso', n: 'Muro de retroceso', k: 'リコイル', x: 33.75, z: 46, yaw: 0 },
    { id: 'sitio', n: 'Sitio A', k: 'サイト', x: 23.6, z: 30.2, yaw: 0 },
    { id: 'parkour', n: 'Parkour', k: 'パルクール', x: -64.5, z: -15.6, yaw: 0 },
  ],
  // puestos de la arena: el tipo decide cómo se comporta el bot
  ST: [
    { n: 'DE PIE', x: -29.25, z: 39.75 },
    { n: 'AGACHADO', x: -33.75, z: 32.25, crouch: 1 },
    { n: 'MOVIMIENTO', x: -36.75, z: 44.25, move: 2.4, sp: 2.6 },
    { n: 'ESCUDO', x: -42.75, z: 36.75, armor: 50 },
    { n: 'ESCUDO · MOV.', x: -48.75, z: 29.25, armor: 50, move: 2.6, sp: 2.8 },
    { n: 'CORRE', x: -38.25, z: 24.75, move: 3.4, sp: 5.2 },
  ],
  // circuito de parkour: salida, controles (rectángulo en celdas y altura del suelo) y meta
  PK: { start: [4, 25, 9, 29], finish: [28, 25, 35, 29], cps: [[4, 4, 9, 10, 2.0], [26, 5, 27, 7, 2.8], [29, 4, 35, 9, 3.6], [30, 20, 35, 21, 1.6]] },

  // ---------- utilidades de construcción ----------
  _c: {},
  mat(k, f) { return this._c['m' + k] || (this._c['m' + k] = f()); },
  cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  M(x, y, z, ry, rx, sx, sy, sz, rz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(sx || 1, sy || 1, sz || 1)); },
  // pieza de la malla de atrezo (caja, prisma o cilindro) con color por vértice
  part(geo, m4, hex) {
    const g = geo.clone(); g.applyMatrix4(m4); const n = g.attributes.position.count, c = new Float32Array(n * 3), col = LC(hex);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this._parts.push(g);
  },
  // cuadro con textura del atlas: centro, vector derecha y arriba (unitarios), tamaño y normal
  quad(Q, sl, cx, cy, cz, R, U, w, h) {
    const b = Q.p.length / 3, hw = w / 2, hh = h / 2, N = [R[1] * U[2] - R[2] * U[1], R[2] * U[0] - R[0] * U[2], R[0] * U[1] - R[1] * U[0]];
    for (const [a, c] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) { Q.p.push(cx + R[0] * a + U[0] * c, cy + R[1] * a + U[1] * c, cz + R[2] * a + U[2] * c); Q.n.push(N[0], N[1], N[2]); }
    Q.u.push(sl[0], sl[1], sl[0] + sl[2], sl[1], sl[0] + sl[2], sl[1] + sl[3], sl[0], sl[1] + sl[3]); Q.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  },
  // cartel en una pared: n = normal (hacia quien lo lee)
  wallQ(Q, key, cx, cy, cz, n, w, h) { const sl = this.atl.slots[key]; if (sl) this.quad(Q, sl, cx, cy, cz, [n[2], 0, -n[0]], [0, 1, 0], w, h); },
  // pintura en el suelo: up = hacia dónde apunta la parte de arriba del texto
  floorQ(Q, key, cx, cz, up, w, h, y) { const sl = this.atl.slots[key]; if (sl) this.quad(Q, sl, cx, y || 0.014, cz, [-up[1], 0, up[0]], [up[0], 0, up[1]], w, h); },
  geoQ(Q) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q.u, 2)); g.setIndex(Q.i); g.computeBoundingSphere(); return g; },
  fit(x, txt, font, size, maxW) { let s = size; x.font = font(s); while (s > 8 && x.measureText(txt).width > maxW) { s -= 2; x.font = font(s); } return s; },

  // ---------- atlas de carteles y pintura (se dibuja una vez) ----------
  atlas() {
    if (this._atl) return this._atl;
    const S = 2048, cv = this.cv(S, S), x = cv.getContext('2d'), slots = {}, DP = Ciudad.dp, JP = Ciudad.jp, BD = '"Rajdhani","Barlow",system-ui,Arial,sans-serif';
    const INK = '#140e1c', PAP = '#f4ead5', YEL = '#ffc927', PNK = '#ff4fa3', CYA = '#2fd6ff', RED = '#e8392b';
    let px = 0, py = 0, rh = 0;
    const put = (key, w, h, draw) => { if (px + w > S) { px = 0; py += rh + 6; rh = 0; } x.save(); x.translate(px, py); x.beginPath(); x.rect(0, 0, w, h); x.clip(); draw(w, h); x.restore(); slots[key] = [px / S, 1 - (py + h) / S, w / S, h / S]; px += w + 6; rh = Math.max(rh, h); };
    // cartel de zona: viñeta de tinta, franja amarilla inclinada, título grande y katakana
    const sign = (t, k, col) => (w, h) => {
      x.fillStyle = INK; x.fillRect(0, 0, w, h); x.fillStyle = col; x.beginPath(); x.moveTo(18, 10); x.lineTo(54, 10); x.lineTo(38, h - 10); x.lineTo(2, h - 10); x.fill();
      x.fillStyle = '#ff7a1f'; x.beginPath(); x.moveTo(60, 10); x.lineTo(72, 10); x.lineTo(56, h - 10); x.lineTo(44, h - 10); x.fill();
      const fs = this.fit(x, t, s => `400 ${s}px ${DP}`, h * 0.74, w - 210); x.fillStyle = PAP; x.textBaseline = 'middle'; x.fillText(t, 88, h * 0.55);
      const tw = x.measureText(t).width; x.font = `900 ${Math.round(h * 0.25)}px ${JP}`; x.fillStyle = PNK; x.fillText(k, Math.min(w - 120, 100 + tw), h * 0.6);
      x.strokeStyle = PAP; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); void fs;
    };
    for (const tp of this.TP) put('z:' + tp.id, 512, 128, sign(tp.n.toUpperCase(), tp.k, tp.id === 'sitio' ? '#ff4d24' : tp.id === 'arena' ? CYA : YEL));
    // cabeceras de la armería (una por categoría)
    D.tacCats.forEach(([n], i) => put('cat:' + i, 512, 96, (w, h) => { x.fillStyle = YEL; x.fillRect(0, 0, w, h); x.fillStyle = INK; x.fillRect(0, h - 14, w, 14); x.font = `400 ${h * 0.72}px ${DP}`; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(n.toUpperCase(), w / 2, h * 0.45); }));
    // placas con el nombre de cada arma
    for (const [, ids] of D.tacCats) for (const id of ids) put('gun:' + id, 384, 80, (w, h) => {
      const wd = D.weapons[id]; x.fillStyle = PAP; x.fillRect(0, 0, w, h); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = INK; this.fit(x, wd.name.toUpperCase(), s => `400 ${s}px ${DP}`, 52, w - 120); x.textBaseline = 'middle'; x.fillText(wd.name.toUpperCase(), 16, h * 0.55);
      x.fillStyle = RED; x.fillRect(w - 104, 12, 90, h - 24); x.fillStyle = PAP; x.font = `700 22px ${BD}`; x.textAlign = 'center'; x.fillText('GRATIS', w - 59, h * 0.54);
    });
    // distancias: pintura del suelo (amarillo con borde de tinta) y placa en la pared
    for (const d of [10, 20, 30, 40, 50]) {
      put('df:' + d, 256, 128, (w, h) => { x.font = `400 ${h * 0.86}px ${DP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = INK; x.strokeText(d + ' M', w / 2, h * 0.55); x.fillStyle = d === 50 ? '#ff7a1f' : YEL; x.fillText(d + ' M', w / 2, h * 0.55); });
      put('dw:' + d, 256, 128, (w, h) => { x.fillStyle = INK; x.fillRect(0, 0, w, h); x.fillStyle = YEL; x.fillRect(0, 0, 16, h); x.font = `400 ${h * 0.8}px ${DP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = PAP; x.fillText(d + ' M', w / 2 + 8, h * 0.56); });
    }
    // marcas del muro de retroceso: dos pies y la distancia
    for (const d of [5, 10, 15]) put('rm:' + d, 256, 256, (w, h) => {
      x.fillStyle = 'rgba(20,14,28,.82)'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.47, 0, 7); x.fill(); x.strokeStyle = YEL; x.lineWidth = 8; x.stroke();
      x.fillStyle = YEL; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + sx * 30, h * 0.36, 17, 34, sx * 0.12, 0, 7); x.fill(); x.beginPath(); x.ellipse(w / 2 + sx * 31, h * 0.2, 12, 10, 0, 0, 7); x.fill(); }
      x.font = `400 ${h * 0.34}px ${DP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = PAP; x.fillText(d + ' M', w / 2, h * 0.72);
    });
    // parkour: salida, meta y números de control
    for (const [k, t, c] of [['pk:salida', 'SALIDA', CYA], ['pk:meta', 'META', YEL]]) put(k, 512, 128, (w, h) => { x.font = `400 ${h * 0.9}px ${DP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = INK; x.strokeText(t, w / 2, h * 0.56); x.fillStyle = c; x.fillText(t, w / 2, h * 0.56); });
    for (let i = 1; i <= 4; i++) put('pk:' + i, 128, 128, (w, h) => { x.fillStyle = INK; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = CYA; x.lineWidth = 8; x.stroke(); x.font = `400 96px ${DP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = PAP; x.fillText(i, 64, 70); });
    // escudos de la armería
    for (const [k, t, v] of [['sh:light', 'ESCUDO LIGERO', '+25'], ['sh:heavy', 'ESCUDO PESADO', '+50']]) put(k, 384, 96, (w, h) => { x.fillStyle = INK; x.fillRect(0, 0, w, h); x.fillStyle = CYA; x.fillRect(0, h - 10, w, 10); x.font = `400 46px ${DP}`; x.textBaseline = 'middle'; x.fillStyle = PAP; x.fillText(t, 14, h * 0.48); x.fillStyle = CYA; x.textAlign = 'right'; x.fillText(v, w - 14, h * 0.48); });
    // franja de peligro del mostrador (amarillo y tinta en diagonal)
    put('haz', 1024, 24, (w, h) => { x.fillStyle = YEL; x.fillRect(0, 0, w, h); x.fillStyle = INK; for (let i = -2; i < 70; i++) { x.beginPath(); x.moveTo(i * 16, h); x.lineTo(i * 16 + 8, h); x.lineTo(i * 16 + 8 + h, 0); x.lineTo(i * 16 + h, 0); x.fill(); } });
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
    return (this._atl = { tex, slots, cv });
  },

  // ---------- pantallas de las consolas (atlas dinámico: 8 huecos de 512×256) ----------
  scr() {
    if (this._scr) return this._scr; const cv = this.cv(1024, 1024), tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    return (this._scr = { cv, x: cv.getContext('2d'), tex, slot: i => [(i % 2) * 0.5, 1 - (Math.floor(i / 2) + 1) * 0.25, 0.5, 0.25] });
  },
  screen(i, title, lines, hint, col) {
    const S = this.scr(), x = S.x, ox = (i % 2) * 512, oy = Math.floor(i / 2) * 256, DP = Ciudad.dp, BD = '"Rajdhani","Barlow",system-ui,Arial,sans-serif';
    x.save(); x.translate(ox, oy); x.clearRect(0, 0, 512, 256); x.fillStyle = '#140e1c'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = col || '#2fd6ff'; x.fillRect(0, 0, 512, 8); x.fillRect(0, 248, 512, 8);
    x.fillStyle = 'rgba(47,214,255,.07)'; for (let y = 10; y < 248; y += 6) x.fillRect(0, y, 512, 2);
    x.fillStyle = '#ffc927'; this.fit(x, title, s => `400 ${s}px ${DP}`, 64, 480); x.textBaseline = 'top'; x.fillText(title, 18, 18);
    x.fillStyle = '#f4ead5'; x.font = `600 27px ${BD}`; (lines || []).slice(0, 4).forEach((l, k) => x.fillText(l, 20, 92 + k * 34));
    if (hint) { x.fillStyle = '#ff4fa3'; x.font = `700 26px ${BD}`; x.textAlign = 'right'; x.fillText(hint, 494, 214); x.textAlign = 'left'; }
    x.restore(); S.tex.needsUpdate = true;
  },

  // ---------- diana: silueta de papel con zonas pintadas (cabeza, torso, piernas) ----------
  boardTex() {
    if (this._bt) return this._bt; const W = 256, H = 662, cv = this.cv(W, H), x = cv.getContext('2d'), k = W / 0.72, X = u => (u + 0.36) * k, Y = v => (1.93 - v) * k;
    const sil = () => { x.beginPath(); x.arc(X(0), Y(1.7), 0.15 * k, 0, 7); x.rect(X(-0.07), Y(1.6), 0.14 * k, 0.09 * k); x.moveTo(X(-0.27), Y(1.45)); x.arcTo(X(-0.27), Y(1.53), X(-0.19), Y(1.53), 0.08 * k); x.lineTo(X(0.19), Y(1.53)); x.arcTo(X(0.27), Y(1.53), X(0.27), Y(1.45), 0.08 * k); x.lineTo(X(0.27), Y(0.98)); x.lineTo(X(0.22), Y(0.98)); x.lineTo(X(0.22), Y(0.1)); x.lineTo(X(-0.22), Y(0.1)); x.lineTo(X(-0.22), Y(0.98)); x.lineTo(X(-0.27), Y(0.98)); x.closePath(); };
    x.lineJoin = 'round'; x.fillStyle = '#140e1c'; x.strokeStyle = '#140e1c'; x.lineWidth = 16; sil(); x.fill(); x.stroke();
    x.save(); sil(); x.clip(); x.fillStyle = '#f4ead5'; x.fillRect(0, 0, W, H);
    // piernas: rayado cian; torso: dianas rojas; cabeza: banda rosa y cruz
    x.fillStyle = 'rgba(47,214,255,.55)'; for (let i = -12; i < 20; i++) { x.beginPath(); x.moveTo(i * 28, Y(0.98)); x.lineTo(i * 28 + 14, Y(0.98)); x.lineTo(i * 28 + 14 + 120, H); x.lineTo(i * 28 + 120, H); x.fill(); }
    x.fillStyle = '#ffc927'; x.fillRect(0, Y(1.53), W, (1.53 - 0.98) * k);
    for (const [r, c] of [[0.2, '#e8392b'], [0.15, '#f4ead5'], [0.1, '#e8392b'], [0.05, '#f4ead5']]) { x.fillStyle = c; x.beginPath(); x.arc(X(0), Y(1.24), r * k, 0, 7); x.fill(); }
    x.fillStyle = '#ff4fa3'; x.fillRect(0, 0, W, Y(1.56)); x.fillStyle = '#f4ead5'; x.beginPath(); x.arc(X(0), Y(1.7), 0.085 * k, 0, 7); x.fill();
    x.strokeStyle = '#140e1c'; x.lineWidth = 4; x.beginPath(); x.moveTo(X(-0.15), Y(1.7)); x.lineTo(X(0.15), Y(1.7)); x.moveTo(X(0), Y(1.85)); x.lineTo(X(0), Y(1.55)); x.stroke();
    x.setLineDash([14, 10]); x.lineWidth = 5; x.beginPath(); x.moveTo(0, Y(0.98)); x.lineTo(W, Y(0.98)); x.moveTo(0, Y(1.53)); x.lineTo(W, Y(1.53)); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#140e1c'; x.font = `400 40px ${Ciudad.dp}`; x.textAlign = 'center'; x.fillText('STRYX', X(0), Y(0.42)); x.restore();
    x.lineWidth = 9; sil(); x.stroke();
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return (this._bt = t);
  },
  // zona de la diana en coordenadas locales (metros; v desde la bisagra): 2 cabeza, 1 torso, 0 piernas, −1 fuera
  zoneAt(u, v) {
    if (Math.hypot(u, v - 1.7) < 0.15) return 2;
    if (Math.abs(u) < 0.07 && v >= 1.52 && v <= 1.6) return 1;
    if (Math.abs(u) < 0.27 && v >= 0.98 && v <= 1.53) { const cu = Math.abs(u) - 0.19, cv = v - 1.45; return cu > 0 && cv > 0 && cu * cu + cv * cv > 0.0064 ? -1 : 1; }
    if (Math.abs(u) < 0.22 && v >= 0.1 && v < 0.98) return 0;
    return -1;
  },

  // ---------- construcción del campo (al entrar) ----------
  build() {
    const W = World.group; if (!W) return; if (this.group && this.group.parent) this.group.parent.remove(this.group);
    const G = this.group = new THREE.Group(); G.name = 'campo'; W.add(G);
    this.atl = this.atlas(); this._parts = []; const SQ = { p: [], n: [], u: [], i: [] }, FQ = { p: [], n: [], u: [], i: [] };
    this.picks = []; this.focus = null; this.guns = [];
    const BOX = this._c.box || (this._c.box = new THREE.BoxGeometry(1, 1, 1)), HEX = this._c.hex || (this._c.hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6)), CYL = this._c.cyl || (this._c.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 20));
    const M = this.M.bind(this), part = this.part.bind(this), INK = 0x241c30, YEL = 0xffc927;

    // ===== armería: seis tableros (uno por categoría) en la pared sur, con las armas colgadas =====
    const zf = 52.48, xs = [-12, -7.2, -2.4, 2.4, 7.2, 12];
    this.wallQ(SQ, 'z:armeria', 0, 4.45, zf - 0.03, [0, 0, -1], 5.6, 1.4);
    D.tacCats.forEach(([, ids], i) => {
      const xc = xs[i]; part(BOX, M(xc, 1.75, zf - 0.05, 0, 0, 4.2, 2.95, 0.1), 0x2a2333);
      part(BOX, M(xc, 3.27, zf - 0.08, 0, 0, 4.32, 0.1, 0.12), YEL); part(BOX, M(xc, 0.23, zf - 0.08, 0, 0, 4.32, 0.1, 0.12), YEL);
      for (let k = 0; k < 10; k++) for (let j = 0; j < 7; j++) part(BOX, M(xc - 1.9 + k * 0.42, 0.6 + j * 0.4, zf - 0.105, 0, 0, 0.05, 0.05, 0.012), 0x17121f);
      this.wallQ(SQ, 'cat:' + i, xc, 3.62, zf - 0.04, [0, 0, -1], 4.2, 0.62);
      const rows = ids.length === 3 ? [2.66, 1.86, 1.06] : [2.4, 1.36];
      ids.forEach((id, j) => {
        const y = rows[j], g = GUN.make(id, 'base', false); g.rotation.y = Math.PI / 2;
        const bb = new THREE.Box3().setFromObject(g), cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, len = bb.max.x - bb.min.x, s = Math.min(1.75, 2.05 / Math.max(0.2, len));
        g.scale.setScalar(s); g.position.set(xc - cx * s, y - cy * s, zf - 0.24); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); G.add(g);   // sin sombra: pegadas a la pared no se nota y ahorra ~100 llamadas en el mapa de sombras
        for (const sx of [-0.35, 0.35]) part(CYL, M(xc + sx * Math.max(0.6, len * s), y - 0.07, zf - 0.16, 0, Math.PI / 2, 0.035, 0.18, 0.035), 0x8a93a0);
        this.wallQ(SQ, 'gun:' + id, xc, y - 0.4, zf - 0.11, [0, 0, -1], 1.5, 0.31);
        const b = new THREE.Box3().setFromObject(g); b.expandByScalar(0.08);
        this.picks.push({ box: [b.min.x, b.min.y - 0.1, b.min.z, b.max.x, b.max.y + 0.06, zf], kind: 'gun', id, r: 3.6, hl: [xc, y - 0.05, zf - 0.1, Math.min(4, len * s + 0.4), 0.78] });
        this.guns.push(g);
      });
    });
    // escudos (pared oeste) y ajustes (pared este)
    part(BOX, M(-14.96, 1.65, 47.75, 0, 0, 0.1, 2.2, 4.8), 0x2a2333); part(BOX, M(-14.92, 2.8, 47.75, 0, 0, 0.12, 0.1, 4.9), 0x2fd6ff);
    for (const [k, z, c] of [['light', 46.55, 0x7fe8ff], ['heavy', 48.95, 0x2f8dff]]) {
      part(HEX, M(-14.8, 1.75, z, 0, 0, 0.62, 0.1, 0.62, Math.PI / 2), c); part(HEX, M(-14.74, 1.75, z, 0, 0, 0.36, 0.1, 0.36, Math.PI / 2), 0xf4ead5);
      if (k === 'heavy') part(HEX, M(-14.7, 1.75, z, 0, 0, 0.2, 0.1, 0.2, Math.PI / 2), c);
      this.wallQ(SQ, 'sh:' + k, -14.88, 1.05, z, [1, 0, 0], 1.7, 0.42);
      this.picks.push({ box: [-15, 1.3, z - 0.45, -14.3, 2.2, z + 0.45], kind: 'armor', id: k, r: 3.2, hl: null });
    }

    // ===== galería: líneas y números de distancia, raíles de las dianas móviles y cartel =====
    const ZC = this.ZC;
    for (const d of [10, 20, 30, 40, 50]) {
      const z = ZC - d; part(BOX, M(0, 0.006, z, 0, 0, 29.6, 0.012, 0.32), d === 50 ? 0xff7a1f : YEL);
      for (const sx of [-1, 1]) { this.floorQ(FQ, 'df:' + d, sx * 11.6, z + 1.5, [0, -1], 3.6, 1.8); if (d !== 40) this.wallQ(SQ, 'dw:' + d, sx * 14.97, 2.9, z, [-sx, 0, 0], 1.8, 0.9); }
      this.floorQ(FQ, 'df:' + d, 0, z + 1.5, [0, -1], 3.6, 1.8);
    }
    for (const d of [15, 25, 40]) { const z = ZC - d; part(BOX, M(0, 0.03, z, 0, 0, 25.4, 0.06, 0.18), 0x4a4f58); for (const sx of [-1, 1]) { part(BOX, M(sx * 12.9, 0.18, z, 0, 0, 0.32, 0.36, 0.36), YEL); part(BOX, M(sx * 12.9, 0.18, z, 0, 0, 0.34, 0.1, 0.38), INK); } }
    for (const sx of [-1, 1]) this.wallQ(SQ, 'haz', sx * 5.9, 0.9, 28.53, [0, 0, 1], 11.8, 0.28);
    this.wallQ(SQ, 'z:galeria', 0, 4.65, 27.75, [0, 0, 1], 5.4, 1.35);

    // ===== muro de retroceso: tablero cuadriculado en la cara norte y marcas a 5, 10 y 15 m =====
    const RC = this.RCB = { x: 33.75, y: 2.3, z: 36.0, w: 6, h: 4 };
    part(BOX, M(RC.x, RC.y, RC.z + 0.02, 0, 0, RC.w + 0.24, RC.h + 0.24, 0.04), INK);
    const rb = new THREE.Mesh(this._c.plane || (this._c.plane = new THREE.PlaneGeometry(1, 1)), this.mat('rec', () => new THREE.MeshBasicMaterial({ map: this.recTex(), toneMapped: true })));
    rb.scale.set(RC.w, RC.h, 1); rb.position.set(RC.x, RC.y, RC.z + 0.045); rb.userData.shared = true; G.add(rb); this.recDraw();
    this.wallQ(SQ, 'z:retroceso', RC.x, 4.95, RC.z + 0.03, [0, 0, 1], 4.8, 1.2);
    for (const d of [5, 10, 15]) { this.floorQ(FQ, 'rm:' + d, RC.x, RC.z + d, [0, -1], 1.5, 1.5); part(BOX, M(RC.x, 0.006, RC.z + d - 0.85, 0, 0, 3.2, 0.012, 0.08), YEL); }

    // ===== carteles sobre las puertas =====
    this.wallQ(SQ, 'z:arena', -14.97, 4.25, 39.75, [1, 0, 0], 4.4, 1.1);
    this.wallQ(SQ, 'z:sitio', 14.97, 4.25, 30.0, [-1, 0, 0], 3.6, 0.9);
    this.wallQ(SQ, 'z:retroceso', 14.97, 4.25, 45.0, [-1, 0, 0], 4.0, 1.0);
    this.wallQ(SQ, 'z:parkour', -46.5, 4.25, -5.97, [0, 0, 1], 4.4, 1.1);
    this.wallQ(SQ, 'z:armeria', -19.53, 4.25, 39.75, [-1, 0, 0], 4.4, 1.1);
    this.wallQ(SQ, 'z:armeria', 21.03, 4.25, 45.0, [1, 0, 0], 4.0, 1.0);
    this.wallQ(SQ, 'z:armeria', 21.03, 4.25, 30.0, [1, 0, 0], 2.8, 0.7);
    this.wallQ(SQ, 'z:arena', -46.5, 4.25, -10.53, [0, 0, -1], 4.4, 1.1);
    // dinteles sobre los pasos entre zonas (los huecos del mapa llegan hasta arriba): ahí cuelgan los carteles
    for (const [x0, z0, x1, z1] of [[-19.5, 36, -15, 43.5], [15, 42, 21, 48], [15, 28.5, 21, 31.5], [-49.5, -10.5, -43.5, -6]]) {
      part(BOX, M((x0 + x1) / 2, 5.05, (z0 + z1) / 2, 0, 0, x1 - x0, 2.9, z1 - z0), 0x5d636c); part(BOX, M((x0 + x1) / 2, 3.62, (z0 + z1) / 2, 0, 0, x1 - x0 + 0.06, 0.12, z1 - z0 + 0.06), YEL);
    }

    // ===== parkour: almohadillas de salida y meta, números de control y anillos =====
    const pkR = (r, c, y) => { const [x0, z0, x1, z1] = r, X0 = x0 * 1.5 - 75, X1 = (x1 + 1) * 1.5 - 75, Z0 = z0 * 1.5 - 57, Z1 = (z1 + 1) * 1.5 - 57; part(BOX, M((X0 + X1) / 2, (y || 0) + 0.005, (Z0 + Z1) / 2, 0, 0, X1 - X0 - 0.3, 0.01, Z1 - Z0 - 0.3), c); return [X0, Z0, X1, Z1]; };
    const sp = pkR(this.PK.start, 0x1b5a6e), fp = pkR(this.PK.finish, 0x6e5a1b);
    this.floorQ(FQ, 'pk:salida', (sp[0] + sp[2]) / 2, (sp[1] + sp[3]) / 2, [0, -1], 6.4, 1.6); this.floorQ(FQ, 'pk:meta', (fp[0] + fp[2]) / 2, (fp[1] + fp[3]) / 2, [0, -1], 6.4, 1.6);
    this.PK.cps.forEach((c, i) => { const X0 = c[0] * 1.5 - 75, X1 = (c[2] + 1) * 1.5 - 75, Z0 = c[1] * 1.5 - 57, Z1 = (c[3] + 1) * 1.5 - 57; this.floorQ(FQ, 'pk:' + (i + 1), (X0 + X1) / 2, (Z0 + Z1) / 2, [0, -1], 1.3, 1.3, c[4] + 0.014); });
    this.pkRings(G);

    // ===== puestos de la arena: círculo pintado en el suelo =====
    for (const s of this.ST) { part(CYL, M(s.x, 0.006, s.z, 0, 0, 1.7, 0.012, 1.7), YEL); part(CYL, M(s.x, 0.008, s.z, 0, 0, 1.4, 0.012, 1.4), 0x3a3346); }

    // ===== consolas (pedestal + pantalla) =====
    this.consoles(G, part, BOX, M);

    // ===== mallas unidas =====
    const U = THREE.BufferGeometryUtils, props = U.mergeBufferGeometries(this._parts); this._parts.forEach(g => g.dispose()); this._parts = null;
    const pm = new THREE.Mesh(props, this.mat('props', () => Toon.mat({ vertexColors: true }))); pm.castShadow = pm.receiveShadow = true; G.add(pm);
    const sm = new THREE.Mesh(this.geoQ(SQ), this.mat('signs', () => new THREE.MeshBasicMaterial({ map: this.atl.tex, transparent: true, alphaTest: 0.08 }))); G.add(sm);
    const fm = new THREE.Mesh(this.geoQ(FQ), this.mat('paint', () => Toon.mat({ map: this.atl.tex, transparent: true, alphaTest: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))); fm.receiveShadow = true; fm.renderOrder = 1; G.add(fm);
    // resalte del objeto señalado (marco amarillo detrás del arma)
    const hl = this.hl = new THREE.Mesh(this._c.plane, this.mat('hl', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.2), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })));
    hl.visible = false; hl.userData.shared = true; G.add(hl);
    this.buildTargets(G); this.labels(G); this.hbInit(G);
    this.unclutter();
  },
  // consolas: posición, normal de la pantalla y qué hacen (las acciones están en 48_campo_modos.js)
  CONS: [
    { id: 'refl', x: -10.4, z: 30.0, n: [0, 1], slot: 0 }, { id: 'dial:refl', x: -9.2, z: 30.0, n: [0, 1], dial: 1 },
    { id: 'prec', x: -21.6, z: 34.3, n: [1, 0], slot: 1 }, { id: 'dial:prec', x: -21.6, z: 33.1, n: [1, 0], dial: 1 },
    { id: 'rec', x: 28.4, z: 47.0, n: [0, 1], slot: 2 },
    { id: 'atk', x: 22.9, z: 25.8, n: [0, 1], slot: 3 }, { id: 'def', x: 25.5, z: 25.8, n: [0, 1], slot: 4 }, { id: 'dial:site', x: 27.0, z: 25.8, n: [0, 1], dial: 1 },
    { id: 'pk', x: -59.0, z: -13.0, n: [1, 0], slot: 5 },
    { id: 'set', x: 14.9, z: 50.3, n: [-1, 0], slot: 6, wall: 1 },
  ],
  consoles(G, part, BOX, M) {
    const S = this.scr(), Q = { p: [], n: [], u: [], i: [] }; let dialN = 0;
    for (const c of this.CONS) {
      const nx = c.n[0], nz = c.n[1], yaw = Math.atan2(nx, nz), R = [nz, 0, -nx];
      if (c.wall) {
        part(BOX, M(c.x - nx * 0.04, 1.75, c.z - nz * 0.04, yaw, 0, 1.9, 1.05, 0.08), 0x2a2333); part(BOX, M(c.x - nx * 0.02, 2.3, c.z - nz * 0.02, yaw, 0, 1.94, 0.06, 0.1), 0x2fd6ff);
        this.quad(Q, S.slot(c.slot), c.x + nx * 0.02, 1.75, c.z + nz * 0.02, R, [0, 1, 0], 1.7, 0.85);
        c.box = [Math.min(c.x, c.x - nx * 0.3) - Math.abs(nz) * 0.95, 1.2, Math.min(c.z, c.z - nz * 0.3) - Math.abs(nx) * 0.95, Math.max(c.x, c.x - nx * 0.3) + Math.abs(nz) * 0.95, 2.3, Math.max(c.z, c.z - nz * 0.3) + Math.abs(nx) * 0.95];
      } else if (c.dial) {
        // selector de dificultad: poste con una perilla y una etiqueta pequeña
        part(BOX, M(c.x, 0.55, c.z, yaw, 0, 0.26, 1.1, 0.26), 0x2a2333); part(BOX, M(c.x, 1.13, c.z, yaw, 0, 0.32, 0.06, 0.32), 0xff4fa3);
        part(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), M(c.x, 1.2, c.z, yaw, 0, 0.16, 0.08, 0.16), 0xf4ead5);
        const sub = dialN++, sl = S.slot(7), u = [sl[0] + (sub % 2) * sl[2] / 2, sl[1] + (1 - Math.floor(sub / 2)) * sl[3] / 2, sl[2] / 2, sl[3] / 2];
        const tilt = 0.55, U = [-nx * Math.sin(tilt), Math.cos(tilt), -nz * Math.sin(tilt)]; this.quad(Q, u, c.x + nx * 0.2, 0.82, c.z + nz * 0.2, R, [0, 1, 0], 0.5, 0.25); void U;
        c.sub = sub; c.box = [c.x - 0.3, 0.6, c.z - 0.3, c.x + 0.3, 1.35, c.z + 0.3];
      } else {
        // pedestal oscuro con franjas de color y una tapa inclinada hacia quien la mira; la pantalla va pegada a la tapa
        part(BOX, M(c.x, 0.5, c.z, yaw, 0, 0.62, 1.0, 0.44), 0x2a2333);
        part(BOX, M(c.x + nx * 0.225, 0.9, c.z + nz * 0.225, yaw, 0, 0.64, 0.07, 0.02), 0x2fd6ff); part(BOX, M(c.x + nx * 0.225, 0.12, c.z + nz * 0.225, yaw, 0, 0.64, 0.07, 0.02), 0xff4fa3);
        const tilt = 0.6, sn = Math.sin(tilt), cs = Math.cos(tilt), N = [nx * cs, sn, nz * cs], U = [-nx * sn, cs, -nz * sn], cy = 1.08;
        part(BOX, M(c.x, cy, c.z, yaw, Math.PI / 2 - tilt, 0.74, 0.06, 0.48), 0x17121f);
        this.quad(Q, S.slot(c.slot), c.x + N[0] * 0.035, cy + N[1] * 0.035, c.z + N[2] * 0.035, R, U, 0.68, 0.34);
        c.box = [c.x - 0.42, 0.2, c.z - 0.42, c.x + 0.42, 1.4, c.z + 0.42];
      }
      this.picks.push({ box: c.box, kind: 'console', id: c.id, r: 2.8, hl: null });
    }
    const m = new THREE.Mesh(this.geoQ(Q), this.mat('scr', () => new THREE.MeshBasicMaterial({ map: this.scr().tex, toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) }))); G.add(m);
  },
  // quita los adornos automáticos (neones, grafitis, máquinas, anuncios) que tapan tableros y carteles del campo
  EXC: [[-15.4, 50.8, 15.4, 53.4], [30.2, 34.6, 37.3, 37.4], [-15.8, 44.8, -13.9, 51.8], [13.9, 48.2, 15.8, 52.4], [-15.8, 36.5, -13.9, 43.2], [-21, 36.5, -19, 43.2], [13.9, 27.6, 15.8, 32.4], [13.9, 41.8, 15.8, 48.2], [20.5, 41.8, 22, 48.2], [-49.5, -7.2, -43.5, -5], [-15.6, 26.2, 15.6, 29.2]],
  unclutter() {
    const ex = this.EXC, inside = (x, z) => ex.some(e => x > e[0] && x < e[2] && z > e[1] && z < e[3]), m = new THREE.Matrix4(), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const o of World.group.children) {
      if (o === this.group) continue;
      if (o.isInstancedMesh) { let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (inside(p.x, p.z)) { o.setMatrixAt(i, zero); ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; }
      else if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry') { o.getWorldPosition(p); if (inside(p.x, p.z)) o.visible = false; }
    }
  },

  // ---------- dianas de la galería ----------
  buildTargets(G) {
    const ZC = this.ZC, T = this.targets = [];
    const add = (kind, x, d, o) => T.push(Object.assign({ kind, x, z: ZC - d, d, hp: 100, st: kind === 'pop' ? 'down' : 'up', fall: kind === 'pop' ? 1 : 0, t: 0, flash: 0, fc: 0, hold: false }, o || {}));
    [[10, [-10.5, -1.5, 7.5]], [20, [-6, 3, 12]], [30, [-12, -3, 6]], [50, [-9.5, 1.5, 10.5]]].forEach(([d, xs]) => xs.forEach(x => add('static', x, d)));
    [[15, 2.6], [25, 3.4], [40, 4.2]].forEach(([d, sp], i) => add('move', (i - 1) * 6, d, { x0: -11.6, x1: 11.6, sp, dir: i % 2 ? 1 : -1, pause: 0 }));
    [8, 10, 13, 16, 19, 22, 25, 28, 32, 36, 40, 44].forEach((d, i) => add('pop', [-11, 6, -3, 11, -8, 2, 9, -12, 4, -5, 12, -1][i], d));
    const bg = this._c.board || (this._c.board = new THREE.PlaneGeometry(0.72, 1.86).translate(0, 1.0, 0)), tex = this.boardTex();
    const bm = this.mat('board', () => Toon.mat({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    const B = this.bIM = new THREE.InstancedMesh(bg, bm, T.length); B.castShadow = true; B.frustumCulled = false;
    B.customDepthMaterial = this.mat('bdepth', () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }));
    const pg = this._c.bplate || (this._c.bplate = new THREE.BoxGeometry(0.58, 0.08, 0.34).translate(0, 0.04, 0));
    const P = this.pIM = new THREE.InstancedMesh(pg, this.mat('bplate', () => Toon.mat({ color: 0x3a3346 })), T.length); P.castShadow = P.receiveShadow = true; P.frustumCulled = false;
    const c = new THREE.Color(1, 1, 1); T.forEach((t, i) => { B.setColorAt(i, c); }); G.add(B, P); this.tgMatrices(true);
  },
  _q: new THREE.Quaternion(), _q2: new THREE.Quaternion(), _e: new THREE.Euler(), _v: new THREE.Vector3(), _s: new THREE.Vector3(1, 1, 1), _m: new THREE.Matrix4(), _col: new THREE.Color(),
  tgMatrices(all) {
    const B = this.bIM, P = this.pIM; if (!B) return; let cc = false;
    this.targets.forEach((t, i) => {
      const f = t.fall, e = f * f * (3 - 2 * f), ang = -e * Math.PI * 0.48; this._v.set(t.x, 0, t.z);
      this._q.setFromEuler(this._e.set(ang, 0, 0)); this._m.compose(this._v, this._q, this._s); B.setMatrixAt(i, this._m);
      this._q.set(0, 0, 0, 1); this._m.compose(this._v, this._q, this._s); P.setMatrixAt(i, this._m);
      if (t.flash > 0 || t._fl || all) { const k = Math.max(0, t.flash); if (t.fc === 2) this._col.setRGB(1 + k * 0.9, 1 + k * 0.6, 1 - k * 0.5); else this._col.setRGB(1 + k * 0.8, 1 - k * 0.45, 1 - k * 0.45); B.setColorAt(i, this._col); cc = true; t._fl = t.flash > 0; }
    });
    B.instanceMatrix.needsUpdate = true; P.instanceMatrix.needsUpdate = true; if (cc && B.instanceColor) B.instanceColor.needsUpdate = true;
  },
  tgUpdate(dt) {
    if (!this.targets) return; const sp = this.opt.botSpeed;
    for (const t of this.targets) {
      if (t.flash > 0) t.flash = Math.max(0, t.flash - dt * 6);
      if (t.kind === 'move' && !t.hold) {
        if (t.pause > 0) t.pause -= dt; else { t.x += t.dir * t.sp * sp * dt; if (t.x > t.x1) { t.x = t.x1; t.dir = -1; } else if (t.x < t.x0) { t.x = t.x0; t.dir = 1; } if (Math.random() < dt * 0.22) { t.pause = rnd(0.25, 0.6); if (Math.random() < 0.6) t.dir = -t.dir; } }
      }
      if (t.st === 'falling') { t.fall = Math.min(1, t.fall + dt / 0.2); if (t.fall >= 1) { t.st = 'down'; t.t = 0; } }
      else if (t.st === 'rising') { t.fall = Math.max(0, t.fall - dt / (t.kind === 'pop' ? 0.11 : 0.2)); if (t.fall <= 0) { t.st = 'up'; t.hp = 100; } }
      else if (t.st === 'down') { t.t += dt; if (t.kind !== 'pop' && !t.hold && t.t > 1.8) t.st = 'rising'; }
      else if (t.st === 'up' && t.kind === 'pop' && t.until && G.now > t.until) { t.until = 0; t.st = 'falling'; if (this.reflMiss) this.reflMiss(t); }
    }
    this.tgMatrices(false);
  },
  // baja (true) o vuelve a levantar las dianas fijas y móviles (el reto de reflejos las aparta)
  tgHold(on) { for (const t of this.targets || []) if (t.kind !== 'pop') { t.hold = on; if (on) { if (t.st !== 'down') t.st = 'falling'; } else if (t.st === 'down') t.st = 'rising'; } },
  // rayo contra las dianas en pie: devuelve { t, tg, zone } si acierta antes de tmax
  _ro: new THREE.Vector3(), _rd: new THREE.Vector3(), _qi: new THREE.Quaternion(),
  tgRay(o, d, tmax) {
    let best = null; if (!this.targets) return null;
    for (const t of this.targets) {
      if (t.fall > 0.55) continue; const dx = t.x - o.x, dz = t.z - o.z; if (dx * dx + dz * dz > 4e4) continue;
      const e = t.fall * t.fall * (3 - 2 * t.fall); this._qi.setFromEuler(this._e.set(-e * Math.PI * 0.48, 0, 0)).invert();
      this._ro.set(o.x - t.x, o.y, o.z - t.z).applyQuaternion(this._qi); this._rd.set(d.x, d.y, d.z).applyQuaternion(this._qi);
      if (Math.abs(this._rd.z) < 1e-6) continue; const tt = -this._ro.z / this._rd.z; if (tt <= 0 || tt >= tmax || (best && tt >= best.t)) continue;
      const zone = this.zoneAt(this._ro.x + this._rd.x * tt, this._ro.y + this._rd.y * tt); if (zone >= 0) best = { t: tt, tg: t, zone };
    }
    return best;
  },

  // ---------- tablero de retroceso (lienzo de 1200 × 800: 200 px por metro) ----------
  rc: { cur: [], prev: [], wid: null, dirty: false, last: -9 },
  recTex() { if (this._rt) return this._rt; const cv = this._rcv = this.cv(1200, 800), t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return (this._rt = t); },
  recBg() {
    if (this._rbg) return this._rbg; const cv = this._rbg = this.cv(1200, 800), x = cv.getContext('2d'), BD = '"Rajdhani","Barlow",system-ui,Arial,sans-serif';
    x.fillStyle = '#f4ead5'; x.fillRect(0, 0, 1200, 800);
    for (let i = 0; i <= 60; i++) { x.fillStyle = i % 5 ? 'rgba(20,14,28,.09)' : 'rgba(20,14,28,.22)'; x.fillRect(i * 20, 0, i % 5 ? 1 : 2, 800); }
    for (let j = 0; j <= 40; j++) { const y = 536 - j * 20; if (y < 0) break; x.fillStyle = j % 5 ? 'rgba(20,14,28,.09)' : 'rgba(20,14,28,.22)'; x.fillRect(0, y, 1200, j % 5 ? 1 : 2); }
    for (let j = 1; j <= 13; j++) { const y = 536 + j * 20; if (y > 800) break; x.fillStyle = j % 5 ? 'rgba(20,14,28,.09)' : 'rgba(20,14,28,.22)'; x.fillRect(0, y, 1200, j % 5 ? 1 : 2); }
    x.fillStyle = 'rgba(20,14,28,.55)'; x.font = `700 20px ${BD}`; for (let j = 1; j <= 5; j++) x.fillText('+' + (j * 50) + ' cm', 1112, 536 - j * 100 + 7);
    x.strokeStyle = '#e8392b'; x.lineWidth = 4; x.beginPath(); x.arc(600, 536, 20, 0, 7); x.moveTo(570, 536); x.lineTo(630, 536); x.moveTo(600, 506); x.lineTo(600, 566); x.stroke();
    x.fillStyle = '#140e1c'; x.fillRect(0, 0, 1200, 64); x.fillStyle = '#ffc927'; x.fillRect(0, 64, 1200, 6);
    x.font = `400 46px ${Ciudad.dp}`; x.fillStyle = '#f4ead5'; x.textBaseline = 'middle'; x.fillText('PATRÓN DE RETROCESO', 22, 35);
    x.font = `700 20px ${BD}`; x.fillStyle = '#ff4fa3'; x.fillText('apunta a la cruz roja y mantén el gatillo', 22, 776);
    return cv;
  },
  recShot(o, d, t) {
    const B = this.RCB; if (!B) return; const ex = o.x + d.x * t, ey = o.y + d.y * t, ez = o.z + d.z * t;
    if (Math.abs(ez - B.z) > 0.12 || ex < B.x - B.w / 2 || ex > B.x + B.w / 2 || ey < B.y - B.h / 2 || ey > B.y + B.h / 2) return;
    const R = this.rc, n = Pl.sprayN || 0, sl = Pl.slot && Pl.slot(), wid = sl && sl.wid;
    if (n === 0 || G.now - R.last > 0.6 || wid !== R.wid) { if (R.cur.length) R.prev = R.cur; R.cur = []; R.wid = wid; R.dist = Math.abs(Pl.pos.z - B.z); }
    R.cur.push([ex - B.x, ey, n]); R.last = G.now; R.dirty = true;
  },
  recClear() { const R = this.rc; R.cur = []; R.prev = []; R.wid = null; R.dirty = true; },
  recDraw() {
    const R = this.rc, cv = this._rcv || (this.recTex(), this._rcv), x = cv.getContext('2d'), BD = '"Rajdhani","Barlow",system-ui,Arial,sans-serif'; R.dirty = false;
    x.drawImage(this.recBg(), 0, 0); const P = (u, y) => [(u + 3) * 200, (4.3 - y) * 200];
    x.fillStyle = 'rgba(20,14,28,.18)'; for (const [u, y] of R.prev) { const [px, py] = P(u, y); x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); }
    if (R.cur.length) {
      x.strokeStyle = 'rgba(20,14,28,.55)'; x.lineWidth = 2; x.beginPath(); R.cur.forEach(([u, y], i) => { const [px, py] = P(u, y); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke();
      const col = n => n < 6 ? '#ffc927' : n < 14 ? '#ff7a1f' : n < 24 ? '#e8392b' : '#6a4bc4';
      R.cur.forEach(([u, y, n]) => { const [px, py] = P(u, y); x.fillStyle = '#140e1c'; x.beginPath(); x.arc(px, py, 12, 0, 7); x.fill(); x.fillStyle = col(n); x.beginPath(); x.arc(px, py, 8.5, 0, 7); x.fill(); });
      x.font = `700 22px ${BD}`; x.fillStyle = '#140e1c'; R.cur.forEach(([u, y, n]) => { if (n === 0 || (n + 1) % 5 === 0) { const [px, py] = P(u, y); x.fillText(n + 1, px + 14, py - 11); } });
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [u, y] of R.cur) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const f = R.cur[0], off = Math.hypot(f[0], f[1] - 1.62) * 100, w = D.weapons[R.wid];
      x.font = `700 24px ${BD}`; x.fillStyle = '#f4ead5'; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillText(`${w ? w.name.toUpperCase() : ''} · ${R.cur.length} impactos · dispersión ${Math.round((x1 - x0) * 100)} × ${Math.round((y1 - y0) * 100)} cm · 1.ª bala a ${off.toFixed(0)} cm · ${(R.dist || 10).toFixed(0)} m`, 1180, 35); x.textAlign = 'left';
    }
    this._rt.needsUpdate = true;
  },

  // ---------- anillos del parkour (instancias con color por estado) ----------
  pkRings(G) {
    const g = this._c.ring || (this._c.ring = new THREE.TorusGeometry(1.05, 0.07, 8, 40).rotateX(Math.PI / 2));
    const R = this.rIM = new THREE.InstancedMesh(g, this.mat('ring', () => new THREE.MeshBasicMaterial({ toneMapped: false })), 5); R.frustumCulled = false; this.rPos = [];
    const c = (x0, z0, x1, z1, y) => [((x0 + x1 + 1) / 2) * 1.5 - 75, y + 1.4, ((z0 + z1 + 1) / 2) * 1.5 - 57];
    this.PK.cps.forEach(p => this.rPos.push(c(p[0], p[1], p[2], p[3], p[4]))); const f = this.PK.finish; this.rPos.push(c(f[0], f[1], f[2], f[3], 0));
    G.add(R); this.pkPaint(0);
  },
  pkPaint(next) {
    const R = this.rIM; if (!R) return; const m = this._m, col = this._col;
    this.rPos.forEach((p, i) => { const s = i === next ? 1.15 + Math.sin(G.now * 6) * 0.06 : 1; m.compose(this._v.set(p[0], p[1], p[2]), this._q.set(0, 0, 0, 1), this._s.set(s, 1, s)); R.setMatrixAt(i, m); col.setRGB(...(i < next ? [0.3, 1.6, 0.6] : i === next ? [0.3, 1.5, 2.2] : [1.6, 1.1, 0.2])); R.setColorAt(i, col); });
    this._s.set(1, 1, 1); R.instanceMatrix.needsUpdate = true; if (R.instanceColor) R.instanceColor.needsUpdate = true;
  },

  // ---------- etiquetas de los bots de la arena (nombre del puesto, vida y escudo) ----------
  labels(G) {
    this.lab = []; for (let i = 0; i < 8; i++) {
      const cv = this.cv(256, 76), tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false })); sp.scale.set(1.25, 0.37, 1); sp.visible = false; sp.renderOrder = 3; G.add(sp);
      this.lab.push({ sp, cv, tex, key: '' });
    }
  },
  labDraw(L, name, hp, ar, col) {
    const x = L.cv.getContext('2d'), DP = Ciudad.dp; x.clearRect(0, 0, 256, 76);
    x.font = `400 30px ${DP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#140e1c'; x.strokeText(name, 128, 18); x.fillStyle = col || '#f4ead5'; x.fillText(name, 128, 18);
    x.fillStyle = '#140e1c'; x.fillRect(22, 38, 212, 30); x.fillStyle = '#3a3346'; x.fillRect(26, 42, 204, 12);
    x.fillStyle = hp > 50 ? '#7ddc5a' : hp > 25 ? '#ffc927' : '#e8392b'; x.fillRect(26, 42, 204 * Math.max(0, hp) / 100, 12);
    x.fillStyle = '#3a3346'; x.fillRect(26, 57, 204, 7); if (ar > 0) { x.fillStyle = '#2fd6ff'; x.fillRect(26, 57, 204 * Math.min(50, ar) / 50, 7); }
    L.tex.needsUpdate = true;
  },
  labUpdate() {
    if (!this.lab) return; let k = 0;
    for (const b of G.soldiers) {
      if (b.isPlayer || !b.alive || !b.mesh.visible || k >= this.lab.length) continue; const st = b.station, pr = b.prac; if (!st && !pr) continue;
      const d = Math.hypot(b.pos.x - Pl.pos.x, b.pos.z - Pl.pos.z); if (d > 48) continue;
      const L = this.lab[k++], name = st ? st.n : pr === 'atk' ? 'ATACANTE' : 'DEFENSOR', hp = Math.max(0, Math.round(b.hp)), ar = Math.round(b.armor || 0), key = name + hp + '|' + ar;
      if (L.key !== key) { L.key = key; this.labDraw(L, name, hp, ar, st && st.test ? '#ff4fa3' : pr ? '#ff7a1f' : null); }
      L.sp.visible = true; const s = clamp(d / 11, 0.85, 2.6); L.sp.position.set(b.pos.x, b.pos.y + (b.crouch ? 1.6 : 2.06) + 0.2 * s, b.pos.z); L.sp.scale.set(1.3 * s, 0.39 * s, 1);
    }
    for (; k < this.lab.length; k++) this.lab[k].sp.visible = false;
  },

  // ---------- hitboxes a la vista (cápsulas de los huesos: cabeza rosa, torso amarillo, piernas cian) ----------
  hbInit(G) {
    const mat = this.mat('hb', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthTest: false, depthWrite: false, toneMapped: false }));
    this.hbC = new THREE.InstancedMesh(this._c.hcyl || (this._c.hcyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true)), mat, 160);
    this.hbS = new THREE.InstancedMesh(this._c.hsph || (this._c.hsph = new THREE.SphereGeometry(1, 10, 6)), mat, 320);
    for (const m of [this.hbC, this.hbS]) { m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.renderOrder = 9; m.count = 0; m.visible = false; G.add(m); }   // el color va antes de count = 0 (si no, el búfer de color sale vacío)
  },
  hbUpdate() {
    const on = this.opt.hitbox, C = this.hbC, S = this.hbS; if (!C) return; C.visible = S.visible = on; if (!on) return;
    let nc = 0, ns = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), m = this._m, col = this._col;
    const ZC = [[0.2, 1.6, 2.2], [2.2, 1.6, 0.2], [2.2, 0.4, 1.2]];
    for (const s of G.soldiers) {
      if (s.isPlayer || !s.alive || !s.mesh.visible) continue; const rig = s.mesh.userData.rig; if (!rig || !rig.hb) continue; const o = rig.outer; o.updateMatrixWorld();
      if (Math.hypot(s.pos.x - Pl.pos.x, s.pos.z - Pl.pos.z) > 60) continue; const hb = rig.hb;
      for (let i = 0; i < hb.length && nc < 160 && ns < 318; i += 8) {
        a.set(hb[i + 1], hb[i + 2], hb[i + 3]).applyMatrix4(o.matrixWorld); b.set(hb[i + 4], hb[i + 5], hb[i + 6]).applyMatrix4(o.matrixWorld); const r = hb[i + 7], c = ZC[hb[i]] || ZC[1]; col.setRGB(c[0], c[1], c[2]);
        dir.subVectors(b, a); const L = dir.length(); mid.addVectors(a, b).multiplyScalar(0.5);
        if (L > 1e-4) { q.setFromUnitVectors(up, dir.multiplyScalar(1 / L)); m.compose(mid, q, sc.set(r, L, r)); C.setMatrixAt(nc, m); C.setColorAt(nc, col); nc++; }
        for (const p of [a, b]) { m.compose(p, q.set(0, 0, 0, 1), sc.set(r, r, r)); S.setMatrixAt(ns, m); S.setColorAt(ns, col); ns++; }
      }
    }
    C.count = nc; S.count = ns; C.instanceMatrix.needsUpdate = S.instanceMatrix.needsUpdate = true; if (C.instanceColor) C.instanceColor.needsUpdate = true; if (S.instanceColor) S.instanceColor.needsUpdate = true;
  },

  // ---------- lo que tienes delante para usar con F ----------
  pickUpdate() {
    this.focus = null; if (!Pl.alive || G.uiOpen || !this.picks) { if (this.hl) this.hl.visible = false; return; }
    const o = Pl.eye(), d = Pl.aimDir(); let best = null, bt = 1e9;
    for (const p of this.picks) { const b = p.box, t = rayBox(o.x, o.y, o.z, d.x, d.y, d.z, b[0], b[1], b[2], b[3], b[4], b[5]); if (t >= 0 && t < (p.r || 3) && t < bt) { bt = t; best = p; } }
    if (best && World.ray(o.x, o.y, o.z, d.x, d.y, d.z, bt) < bt - 0.06) best = null;
    this.focus = best; const hl = this.hl;
    if (hl) { if (best && best.hl) { const [x, y, z, w, h] = best.hl; hl.position.set(x, y, z); hl.scale.set(w, h, 1); hl.rotation.set(0, Math.PI, 0); hl.material.opacity = 0.32 + Math.sin(G.now * 7) * 0.1; hl.visible = true; } else hl.visible = false; }
  },
};
RG.load();
