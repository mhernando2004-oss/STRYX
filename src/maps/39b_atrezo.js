/* ===== Fase 8: atrezo de cada mapa y ciudad de fondo =====
   Piezas procedurales low poly, todas fusionadas en las mallas de Mapas (una iluminada y una emisiva) y en un atlas de
   rótulos de neón. Nada de esto choca: los muros y coberturas de verdad salen del greybox, así que el decorado nunca
   engancha al jugador. Cada pieza que emite luz deja además su charco de luz en la textura horneada.
   · Linterna: puestos con toldo de rayas y género en el mostrador, guirnaldas de farolillos de pared a pared, quiosco,
     marquesina del templete, columna de anuncios en la fuente y arcos de entrada al mercado.
   · Dársena: grúas pórtico, grúa torre sobre el patio A, buque portacontenedores, pilas de contenedores alrededor,
     vías con traviesas, bogies en los vagones, bolardos y defensas en el muelle, barandillas del puente y la entreplanta.
   · Cúspide: helicóptero sobre la H, balizas del helipuerto, torre del núcleo con el logo de Zénit, antenas con baliza
     roja, climatizadores, depósitos, jardín con setos, árboles y pérgola, paneles solares y la barandilla del pretil.
   · Ciudad de fondo: edificios con ventanas (encendidas de noche), neones verticales, vallas de patrocinadores y, en la
     azotea, la ciudad entera a 120 m por debajo. */
const Atrezo = {
  T: Mapas,
  // ---------- rótulos de neón (atlas de 8 tableros) ----------
  boards() {
    if (this._bt) return this._bt; const W = 1024, H = 128, cv = Mapas.canvas(W, H * 8), x = cv.getContext('2d'), jp = Ciudad.jp, dp = Ciudad.dp;
    const B = [['MERCADO LINTERNA', '#ff4fa3', dp], ['ラーメン · TÉ · 焼き鳥', '#ffd23a', jp], ['LONJA', '#36b6ff', dp], ['ALMACÉN 7', '#ffb03a', dp], ['DÁRSENA 3', '#e8fbff', dp], ['ZÉNIT', '#ff4d3d', dp], ['夜市 · ABIERTO', '#4dffb5', jp], ['KÓBALT DEFENSA', '#35d0c0', dp]];
    B.forEach(([t, c, f], i) => {
      const y0 = i * H; x.fillStyle = '#140e1c'; x.fillRect(0, y0, W, H); x.strokeStyle = c; x.lineWidth = 6; x.strokeRect(8, y0 + 8, W - 16, H - 16);
      x.font = `${f === jp ? '900 ' : ''}${f === jp ? 78 : 104}px ${f}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.shadowColor = c; x.shadowBlur = 22; x.fillStyle = c; x.fillText(t, W / 2, y0 + H / 2 + 6); x.restore(); x.fillStyle = '#fff8fc'; x.globalAlpha = 0.85; x.fillText(t, W / 2, y0 + H / 2 + 6); x.globalAlpha = 1;
    });
    return (this._bt = Mapas.ctex(cv));
  },
  board(i) { return [0.002, 1 - (i + 1) / 8 + 0.002, 0.998, 1 - i / 8 - 0.002]; },
  // vallas de los patrocinadores (los carteles de cómic de Ciudad.ad en un solo atlas)
  ads() {
    if (this._ad) return this._ad; const cv = Mapas.canvas(1024, 768), x = cv.getContext('2d');
    D.agents.slice(0, 8).forEach((a, i) => { const t = Ciudad.ad(a); if (t && t.image) x.drawImage(t.image, (i % 2) * 512, (i >> 1) * 192, 512, 192); });
    return (this._ad = Mapas.ctex(cv));
  },
  ad(i) { const c = i % 2, r = (i >> 1) % 4; return [c / 2 + 0.002, 1 - (r + 1) / 4 + 0.003, (c + 1) / 2 - 0.002, 1 - r / 4 - 0.003]; },

  build(map, g, B, glow, SB) {
    const T = Mapas, extra = [], E = T.MB(), A = T.MB(), K = { E, A }; this.glow = glow; this.extra = extra; this.R = T.rng(map.id.length * 7919 + 3);
    if (map.theme === 'mercado') this.mercado(map, B, K, SB);
    if (map.theme === 'puerto') this.puerto(map, B, K, SB);
    if (map.theme === 'azotea') this.azotea(map, B, K, SB);
    if (map.skyline) this.skyline(map, g, B, K);
    // rótulos de neón y vallas: dos mallas emisivas con atlas
    const nm = new THREE.MeshBasicMaterial({ map: this.boards(), color: new THREE.Color(1.35, 1.35, 1.35), toneMapped: false, side: THREE.DoubleSide }), am = new THREE.MeshBasicMaterial({ map: this.ads(), color: new THREE.Color(map.night ? 1.25 : 1.05, map.night ? 1.25 : 1.05, map.night ? 1.25 : 1.05), toneMapped: false, side: THREE.DoubleSide });
    T._disp.push(nm, am); const m1 = T.mesh(E, nm), m2 = T.mesh(A, am); for (const m of [m1, m2]) if (m) { m.castShadow = false; m.receiveShadow = false; g.add(m); }
    return extra;
  },
  light(x, z, c, r, k) { this.extra.push([x, z, c, r, k || 0.8]); },
  lamp(x, y, z, r, c, pool) { this.glow.push([x, y, z, r, c]); if (pool) this.light(x, z, c, pool, 0.85); },
  // tablero de neón: quad emisivo con su marco
  sign(B, K, i, x, y, z, w, h, yaw) { const T = Mapas; T.quad(K.E, x, y, z, w, h, yaw, 0xffffff, this.board(i)); T.box(B, x - Math.sin(yaw) * 0.06, y, z - Math.cos(yaw) * 0.06, w + 0.2, h + 0.2, 0.08, 0x221a2a, yaw); },
  // cable con caída entre dos puntos (cajas finas)
  cable(B, x0, y0, z0, x1, y1, z1, sag, col) {
    const T = Mapas, n = 8; let px = x0, py = y0, pz = z0;
    for (let k = 1; k <= n; k++) { const u = k / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * sag, dx = x - px, dy = y - py, dz = z - pz, L = Math.hypot(dx, dy, dz);
      T.box(B, (x + px) / 2, (y + py) / 2, (z + pz) / 2, 0.035, 0.035, L, col || 0x241c2c, Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))); px = x; py = y; pz = z; }
  },
  // celdas: ¿hay muro alto en (i, j)?
  tall(map, i, j) { const c = map.rows[j] && map.rows[j][i]; return c === undefined || c === '#'; },
  // de un punto hacia una dirección (en celdas): primera pared alta a menos de maxD metros
  wallHit(map, x, z, dx, dz, maxD) { for (let d = 0.5; d < maxD; d += 0.5) { const qx = x + dx * d, qz = z + dz * d, i = Math.floor((qx + map.size[0] / 2) / map.cell), j = Math.floor((qz + map.size[1] / 2) / map.cell); if (i < 0 || j < 0 || i >= map.CW || j >= map.CH) return null; if (map.rows[j][i] === '#') return d; } return null; },

  // ======================= LINTERNA =======================
  mercado(map, B, K, SB) {
    const T = Mapas, R = this.R, C = map.cell, awn = [[0xc8452f, 0xf2e6cf], [0x2f7f8f, 0xf2e6cf], [0xe2a23a, 0x5a2a3c], [0x8a3a8a, 0xf2e6cf], [0x2f6fb0, 0xffd23a]];
    const LAN = [0xff5a3a, 0xff8a2a, 0xff4fa3, 0xffc927, 0xff6a3d];
    // puestos: cada mostrador bajo pegado a una fachada recibe toldo, postes, género y un farolillo
    let stalls = 0;
    for (const b of World.boxes) {
      if (b.kd !== 'low' || b.y0 > 0.05 || b.y1 - b.y0 > 1.3) continue; const w = b.x1 - b.x0, d = b.z1 - b.z0, alongX = w >= d, L = Math.max(w, d); if (L < 2.9) continue;
      const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2; let out = null;
      for (const s of [-1, 1]) { if ([-0.4, 0, 0.4].every(t => { const px = alongX ? cx + t * L : cx + s * (w / 2 + 0.75), pz = alongX ? czz + s * (d / 2 + 0.75) : czz + t * L, i = Math.floor((px + map.size[0] / 2) / C), j = Math.floor((pz + map.size[1] / 2) / C); return this.tall(map, i, j); })) out = alongX ? [0, -s] : [-s, 0]; }
      if (!out) continue; stalls++;
      const [ox, oz] = out, ry = Math.atan2(ox, oz), back = [cx - ox * (alongX ? d : w) / 2, czz - oz * (alongX ? d : w) / 2], dep = (alongX ? d : w) + 1.1, tilt = Math.atan(0.45 / dep);
      const [c1, c2] = awn[stalls % awn.length], n = Math.max(4, Math.round(L / 0.55));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5, ax = oz, az = -ox, sx = back[0] + ax * t * (L + 0.3) + ox * dep / 2, sz = back[1] + az * t * (L + 0.3) + oz * dep / 2; T.box(B, sx, 2.48, sz, (L + 0.3) / n + 0.01, 0.05, dep / Math.cos(tilt), k % 2 ? c1 : c2, ry, tilt); }
      // faldón del toldo y postes delanteros
      const fx = back[0] + ox * dep, fz = back[1] + oz * dep; T.box(B, fx, 2.12, fz, L + 0.3, 0.3, 0.05, c1, ry);
      for (const s of [-0.5, 0.5]) T.box(B, fx + oz * s * L, 1.12, fz - ox * s * L, 0.07, 2.2, 0.07, 0x3a2a22, ry);
      // género sobre el mostrador: cajas de fruta, cuencos y sacos de colores
      const fr = [0xff8a2a, 0xe8392b, 0x7cc24a, 0xffd23a, 0xf4ead5, 0x8a3a8a];
      for (let k = 0; k < Math.round(L / 0.7); k++) { const t = (k + 0.5) / Math.round(L / 0.7) - 0.5, gx = cx + oz * t * (L - 0.4), gz = czz - ox * t * (L - 0.4), c = fr[(R() * fr.length) | 0];
        if (R() < 0.5) { T.box(B, gx, 1.2, gz, 0.5, 0.2, 0.42, 0x8a5a3a, ry); for (let q = 0; q < 3; q++) T.sph(B, gx + (R() - 0.5) * 0.3, 1.35, gz + (R() - 0.5) * 0.26, 0.1, c, 6); }
        else T.cyl(B, gx, 1.22, gz, 0.2, 0.24, c, 8, 1.25); }
      // farolillo del puesto y su luz
      this.lamp(fx, 1.86, fz, 0.2, LAN[stalls % LAN.length], 3.6);
    }
    // guirnaldas de farolillos de pared a pared en calles y plazas (cada ~6 m)
    const strings = [], free = (x, z) => { const c = T.cellAt(map, x, z); return c !== undefined && !'#kvh~'.includes(c); };
    for (let j = 2; j < map.CH - 2; j += 3) for (let i = 2; i < map.CW - 2; i += 3) {
      const x = T.cw(map, i), z = T.cz(map, j); if (!free(x, z) || map.siteAt(x, z) && R() < 0.5) continue;
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        const a = this.wallHit(map, x, z, dx, dz, 16), b = this.wallHit(map, x, z, -dx, -dz, 16); if (a === null || b === null || a + b < 5 || a + b > 22) continue;
        const mx = x + dx * (a - b) / 2, mz = z + dz * (a - b) / 2; if (strings.some(s => Math.hypot(s[0] - mx, s[1] - mz) < 6.5)) continue;
        strings.push([mx, mz]); const y = 4.6 + R() * 0.8, x0 = x + dx * a - dx * 0.2, z0 = z + dz * a - dz * 0.2, x1 = x - dx * b + dx * 0.2, z1 = z - dz * b + dz * 0.2, sag = 0.4 + R() * 0.4;
        this.cable(B, x0, y, z0, x1, y + (R() - 0.5) * 0.4, z1, sag);
        const n = Math.max(3, Math.round((a + b) / 2.2)); for (let k = 1; k < n; k++) { const u = k / n, lx = x0 + (x1 - x0) * u, lz = z0 + (z1 - z0) * u, ly = y - Math.sin(u * Math.PI) * sag - 0.28; this.lamp(lx, ly, lz, 0.19, LAN[(k + strings.length) % LAN.length], 0); }
        this.light(mx, mz, LAN[strings.length % LAN.length], Math.min(9, (a + b) * 0.45), 0.7); break;
      }
      if (strings.length > 46) break;
    }
    // marquesina del templete: racimo de farolillos colgando (la gran luz de A)
    const tp = map.roofs.find(r => r.k === 'toldo'); if (tp) { const cx = (tp.r[0] + tp.r[2]) / 2, czz = (tp.r[1] + tp.r[3]) / 2; this.lamp(cx, tp.y - 0.9, czz, 0.42, 0xff7a3d, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; this.lamp(cx + Math.cos(a) * 1.6, tp.y - 0.6 - (k % 2) * 0.3, czz + Math.sin(a) * 1.6, 0.2, LAN[k % LAN.length], 0); T.box(B, cx + Math.cos(a) * 1.6, tp.y - 0.2, czz + Math.sin(a) * 1.6, 0.02, 0.5, 0.02, 0x241c2c); } }
    // columna de anuncios en la fuente (el pilar del centro) con un farol encima
    if (map.props.fountain) { const [fx, fz] = map.props.fountain; for (let k = 0; k < 4; k++) { const yaw = k * Math.PI / 2; T.quad(K.A, fx + Math.sin(yaw) * 0.77, 3.4, fz + Math.cos(yaw) * 0.77, 1.4, 0.53, yaw, 0xffffff, this.ad(k + 1)); } T.cyl(B, fx, 6.7, fz, 0.9, 0.3, 0x2a2230, 10); this.lamp(fx, 7.15, fz, 0.42, 0x9fe8ff, 0); this.light(fx, fz, 0x36b6ff, 8, 0.9); }
    // quiosco del medio: toldos a los cuatro lados, rótulo de neón encima y farolillos en las esquinas
    for (const b of World.boxes) {
      if (b.kd !== 'wall' || Math.abs(b.y1 - b.y0 - 3.9) > 0.05) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
      for (const [ox, oz, L] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) { const ry = Math.atan2(ox, oz), ex = cx + ox * ((ox ? w : d) / 2 + 0.55), ez = czz + oz * ((oz ? d : w) / 2 + 0.55); T.box(B, ex, 2.55, ez, L + 0.4, 0.06, 1.2, awn[(ox + 2 * oz + 4) % awn.length][0], ry, 0.28); }
      this.sign(B, K, 1, cx, 4.5, czz + d / 2 + 0.06, Math.min(5.6, w + 0.4), 0.72, 0); this.sign(B, K, 6, cx, 4.5, czz - d / 2 - 0.06, Math.min(5.6, w + 0.4), 0.72, Math.PI);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.lamp(cx + sx * (w / 2 + 0.3), 3.3, czz + sz * (d / 2 + 0.3), 0.22, LAN[(sx + sz + 2) % LAN.length], 3.5);
    }
    // arcos de entrada a la galería del mercado con su rótulo
    for (const [gx, gz] of map.props.gate || []) {
      const l = this.wallHit(map, gx, gz, -1, 0, 9), r = this.wallHit(map, gx, gz, 1, 0, 9); if (l === null || r === null) continue; const x0 = gx - l, x1 = gx + r, cx = (x0 + x1) / 2, w = x1 - x0;
      T.box(B, cx, 5.7, gz, w + 0.6, 0.5, 0.6, 0x7a2e2a); T.box(B, cx, 6.15, gz, w + 1.4, 0.28, 0.9, 0x5a2424); for (const s of [x0 + 0.22, x1 - 0.22]) T.box(B, s, 2.85, gz, 0.44, 5.7, 0.5, 0x7a2e2a);
      this.sign(B, K, 0, cx, 4.95, gz + 0.36, Math.min(w - 1, 8.5), 1.05, 0); this.sign(B, K, 0, cx, 4.95, gz - 0.36, Math.min(w - 1, 8.5), 1.05, Math.PI);
      for (const s of [-0.4, -0.15, 0.15, 0.4]) this.lamp(cx + s * w, 5.1, gz, 0.24, 0xff5a3a, 0); this.light(cx, gz, 0xff4fa3, 7, 0.9);
    }
    // lonja: rótulo en la fachada sur del sitio B
    const lj = map.roofs.find(r => r.k === 'lonja'); if (lj) this.sign(B, K, 2, (lj.r[0] + lj.r[2]) / 2, 7.4, lj.r[3] + 0.1, 7, 1.0, 0);
    Mapas.stat.stalls = stalls; Mapas.stat.strings = strings.length;
  },

  // ======================= DÁRSENA =======================
  puerto(map, B, K, SB) {
    const T = Mapas, R = this.R, W = map.size[0], Dp = map.size[1], C = map.cell, KC = [0xb5483a, 0x2f6f9f, 0x3f8f5f, 0xd08a2e, 0x4a6a8a, 0x9a3a2a, 0xe0d8c8];
    // grúas pórtico del muelle (este, sobre el mar) y grúa torre junto al patio A
    for (const [i, j] of map.props.cranes || []) {
      const x = T.cw(map, i), z = T.cz(map, j), red = 0xd8402e, wh = 0xf2efe8;
      if (x < 0) { // grúa torre: mástil de celosía, pluma hacia el patio y un contenedor colgando
        T.box(B, x, 18, z, 1.8, 36, 1.8, 0xe8b62a); for (let y = 2; y < 36; y += 3) T.box(B, x, y, z, 2.1, 0.18, 2.1, 0x8a6a1a);
        const yaw = Math.atan2(-(T.cw(map, 16) - x), -(T.cz(map, 21) - z)); T.box(B, x - Math.sin(yaw) * 15, 36.8, z - Math.cos(yaw) * 15, 1.3, 1.4, 44, 0xe8b62a, yaw); T.box(B, x + Math.sin(yaw) * 6, 36.8, z + Math.cos(yaw) * 6, 1.6, 2.6, 10, 0x9a7a2a, yaw);
        T.box(B, x, 38.6, z, 3.2, 2.2, 3.2, wh); const hx = x - Math.sin(yaw) * 28, hz = z - Math.cos(yaw) * 28; T.box(B, hx, 31, hz, 0.05, 11, 0.05, 0x222222); T.box(B, hx, 24.4, hz, 6, 2.5, 2.4, KC[2], yaw);
        this.lamp(x, 40, z, 0.35, 0xff3020, 0); continue;
      }
      for (const dz of [-7, 7]) for (const dx of [-4, 9]) T.box(B, x + dx, 9, z + dz, 1.4, 18, 1.4, red); T.box(B, x + 2.5, 18.5, z, 15, 1.6, 16, red); T.box(B, x + 2.5, 9, z - 7, 13, 0.9, 0.9, wh); T.box(B, x + 2.5, 9, z + 7, 13, 0.9, 0.9, wh);
      T.box(B, x + 24, 35, z, 62, 1.8, 3.2, red); for (const s of [-1, 1]) T.box(B, x - 1, 27, z + s * 6, 1.2, 18, 1.2, wh, 0, 0, s * 0.18);
      T.box(B, x - 4, 37.5, z, 10, 4, 7, wh); T.box(B, x + 16, 32.6, z, 2.6, 2.2, 2.6, 0x3a4a5a); this.lamp(x + 54, 36.2, z, 0.35, 0xff3020, 0);
    }
    // buque portacontenedores amarrado frente al muelle
    if (map.props.ship) {
      const sx = W / 2 + 24, sz = map.props.ship[1], L = 104, Bm = 22, hull = 0x2f3d4f, bot = 0x9a2a24;
      T.box(B, sx, 2.6, sz, Bm, 7, L, hull); T.box(B, sx, -1.6, sz, Bm - 1, 2.2, L - 4, bot); T.box(B, sx, 6.3, sz, Bm + 0.4, 0.5, L + 0.4, 0xf2efe8);
      for (let k = 0; k < 6; k++) { const t = 1 - k / 6; T.box(B, sx, 2.6 - k * 0.3, sz - L / 2 - 2 - k * 2.4, Bm * t, 7 - k * 0.6, 2.4, hull); }
      T.box(B, sx, 13, sz + L / 2 - 8, Bm - 4, 13, 10, 0xf2efe8); T.box(B, sx, 20.5, sz + L / 2 - 8, Bm + 2, 2, 6, 0xf2efe8); T.box(B, sx, 24, sz + L / 2 - 4, 3, 7, 3, 0xc8452f);
      for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) { const h = 1 + ((R() * 4) | 0); for (let k = 0; k < h; k++) T.box(B, sx - Bm / 2 + 2 + c * 3.2, 7.9 + k * 2.6, sz - L / 2 + 10 + r * 6.3, 2.9, 2.5, 6.1, KC[(R() * KC.length) | 0]); }
      this.lamp(sx, 22, sz + L / 2 - 8, 0.4, 0xfff0d0, 0);
    }
    // vías: dos carriles con traviesas a lo largo de la zona de grava
    const via = map.surf.find(s => s.s === 'grava'); if (via) for (const cx of [T.cw(map, 9) - C / 2, T.cw(map, 13) - C / 2]) {
      for (let z = via.r[1] + 0.3; z < via.r[3]; z += 0.65) T.box(B, cx, 0.03, z, 2.4, 0.06, 0.24, 0x6a4a32);
      for (const s of [-0.72, 0.72]) T.box(B, cx + s, 0.08, (via.r[1] + via.r[3]) / 2, 0.08, 0.1, via.r[3] - via.r[1] - 0.4, 0x8a929a);
    }
    // bogies de los vagones
    for (const b of World.boxes) { if (b.kd !== 'cont' || Math.abs(b.y1 - b.y0 - 3.9) > 0.05) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2, alongZ = b.z1 - b.z0 > b.x1 - b.x0, L = Math.max(b.x1 - b.x0, b.z1 - b.z0);
      for (const t of [-0.32, 0.32]) for (const s of [-1, 1]) for (const q of [-0.6, 0.6]) { const ax = alongZ ? cx + s * ((b.x1 - b.x0) / 2 + 0.02) : cx + (t * L) + q, az = alongZ ? czz + t * L + q : czz + s * ((b.z1 - b.z0) / 2 + 0.02); T.cyl(B, ax, 0.42, az, 0.4, 0.12, 0x2a2e34, 10, 1, alongZ ? 0 : Math.PI / 2, alongZ ? Math.PI / 2 : 0); } }
    // bordillo del muelle: franja amarilla, bolardos y defensas de neumático hacia el mar
    for (const b of World.boxes) { if (b.kd !== 'low' || b.x0 < W / 2 - 9) continue; const L = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2; T.box(B, cx, b.y1 + 0.02, (b.z0 + b.z1) / 2, b.x1 - b.x0 + 0.04, 0.05, L, 0xf2c230);
      for (let z = b.z0 + 2; z < b.z1; z += 6) { T.cyl(B, cx, b.y1 + 0.3, z, 0.28, 0.55, 0x2a2e34, 10); T.cyl(B, cx, b.y1 + 0.6, z, 0.4, 0.12, 0x2a2e34, 10); T.cyl(B, b.x1 + 0.25, 0.1, z + 3, 0.5, 0.45, 0x1c1c1c, 10, 1, 0, Math.PI / 2); } }
    // barandillas: puente del canal y borde de la entreplanta (con hueco para saltar)
    const rail = (x0, z0, x1, z1, y, gap) => { const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0), P = t => [x0 + (x1 - x0) * t / L, z0 + (z1 - z0) * t / L], segs = gap ? [[0, gap[0]], [gap[1], L]] : [[0, L]];
      for (const [a, b] of segs) { for (let t = a; t <= b + 0.01; t += 1.5) { const [px, pz] = P(t); T.box(B, px, y + 0.5, pz, 0.06, 1, 0.06, 0xf2c230); } const [ma, mb] = P((a + b) / 2); T.box(B, ma, y + 1.0, mb, 0.06, 0.06, b - a, 0xf2c230, yaw); } };
    rail(T.cw(map, 41) - C / 2, T.cz(map, 37) - C / 2, T.cw(map, 41) - C / 2, T.cz(map, 41) + C / 2, 0.8); rail(T.cw(map, 48) + C / 2, T.cz(map, 37) - C / 2, T.cw(map, 48) + C / 2, T.cz(map, 41) + C / 2, 0.8);
    rail(T.cw(map, 67) - C / 2, T.cz(map, 11) + C / 2, T.cw(map, 82) + C / 2, T.cz(map, 11) + C / 2, 1.6, [6, 11]);
    // rótulos del almacén y del muelle
    const nv = map.roofs.find(r => r.k === 'nave'); if (nv) { this.sign(B, K, 3, (nv.r[0] + nv.r[2]) / 2 + 4, 7.3, nv.r[3] + 0.1, 6, 0.9, 0); this.sign(B, K, 7, nv.r[0] - 0.1, 7.3, (nv.r[1] + nv.r[3]) / 2, 7, 0.9, -Math.PI / 2); }
    this.sign(B, K, 4, T.cw(map, 18), 4.6, T.cz(map, 70) + C / 2 - 0.1, 6, 0.9, Math.PI);
    // luces del muelle (farolas altas en el bordillo)
    for (let j = 30; j < 70; j += 10) { const x = T.cw(map, 85), z = T.cz(map, j); T.box(B, x, 4.5, z, 0.18, 7, 0.18, 0x4a525c); T.box(B, x - 0.8, 8, z, 1.8, 0.14, 0.3, 0x4a525c); this.lamp(x - 1.5, 7.85, z, 0.18, 0xfff0d0, 6); }
  },

  // ======================= CÚSPIDE =======================
  azotea(map, B, K, SB) {
    const T = Mapas, R = this.R, W = map.size[0], Dp = map.size[1], C = map.cell;
    // helipuerto: círculo con la H pintado y balizas verdes alrededor
    if (map.props.helipad) { const [hx, hz] = map.props.helipad; T.quad(SB, hx, 0.03, hz, 17, 17, 0, map.dusk ? 0xffe6c8 : 0xffffff, Mapas.tile(6), true); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = hx + Math.cos(a) * 9.6, z = hz + Math.sin(a) * 9.6; if (T.cellAt(map, x, z) === 'v') continue; T.cyl(B, x, 0.06, z, 0.16, 0.12, 0x2a2e34, 8); this.lamp(x, 0.16, z, 0.09, 0x7affb0, 0); } this.light(hx, hz, 0x6affb0, 11, 0.5); }
    // helicóptero (dentro de la caja de colisión 'v' de 7,5 × 3 m)
    // helicóptero: rellena su caja de colisión invisible (7,5 × 3 × 3,6 m): cabina, cola sobre un caballete, patines y rotor
    for (const b of World.boxes) {
      if (!b.nodraw || b.y1 < 3) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2, L = b.x1 - b.x0, d = b.z1 - b.z0, x0 = b.x0;
      const body = 0x2a3f66, trim = 0xf2efe8;
      T.box(B, x0 + 2.35, 1.6, czz, 4.3, 2.4, d * 0.88, body); T.box(B, x0 + 2.35, 2.95, czz, 3.2, 0.45, d * 0.62, body); T.box(B, x0 + 0.35, 1.75, czz, 0.7, 1.9, d * 0.74, 0x16202e);
      T.box(B, x0 + 2.0, 1.35, czz, 4.1, 0.18, d * 0.9, trim); T.box(B, x0 + 2.6, 2.0, czz + d * 0.445, 1.6, 1.1, 0.03, 0x16202e); T.box(B, x0 + 2.6, 2.0, czz - d * 0.445, 1.6, 1.1, 0.03, 0x16202e);
      T.box(B, x0 + 5.9, 2.25, czz, 3.2, 0.9, 1.0, body); T.box(B, x0 + 7.2, 3.1, czz, 0.6, 1.9, 0.14, 0xc8452f); T.box(B, x0 + 7.0, 2.3, czz, 0.5, 0.12, 2.2, trim);
      T.box(B, x0 + 5.9, 0.9, czz, 1.3, 1.8, 1.3, 0xf2c230); T.box(B, x0 + 5.9, 0.9, czz, 1.36, 0.25, 1.36, 0x2a2e34);
      for (const s of [-1, 1]) { T.box(B, x0 + 2.2, 0.1, czz + s * d * 0.4, 4.6, 0.1, 0.12, 0x4a525c); for (const q of [1.2, 3.2]) T.box(B, x0 + q, 0.3, czz + s * d * 0.36, 0.08, 0.45, 0.08, 0x4a525c); }
      T.cyl(B, x0 + 2.35, 3.35, czz, 0.2, 0.4, 0x4a525c, 8); for (let k = 0; k < 4; k++) T.box(B, x0 + 2.35, 3.58, czz, 10.5, 0.05, 0.3, 0x1c2228, k * Math.PI / 4 + 0.3);
      this.lamp(x0 + 7.4, 3.9, czz, 0.1, 0xff3020, 0);
    }
    for (const b of World.boxes) {
      if (b.kd !== 'wall' || b.nodraw || Math.abs(b.y1 - b.y0 - 3.9) > 0.05) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
      // casetas de máquinas y depósitos: rejillas, escalerilla y tubos
      for (const [ox, oz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const L = ox ? d : w, ex = cx + ox * (w / 2 + 0.02), ez = czz + oz * (d / 2 + 0.02); for (let y = 0.8; y < 3.4; y += 0.32) T.box(B, ex, y, ez, ox ? 0.04 : L * 0.7, 0.08, ox ? L * 0.7 : 0.04, 0x4a5262); }
      T.box(B, cx + w / 2 + 0.15, 2, czz, 0.06, 4, 0.5, 0x2a2e34); T.cyl(B, cx, 4.15, czz, Math.min(w, d) * 0.3, 0.5, 0x8a929a, 10);
    }
    // climatizadores (cajas grises de 1,6 m): rejilla del ventilador encima
    const nearB = (cx, czz) => [[0, 2], [0, -2], [2, 0], [-2, 0], [0, 0]].some(([a, b2]) => map.siteAt(cx + a, czz + b2) === 'B');
    for (const b of World.boxes) { if (b.kd !== 'wall' || Math.abs(b.y1 - b.y0 - 1.6) > 0.05) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2, r = Math.min(b.x1 - b.x0, b.z1 - b.z0) * 0.36; if (nearB(cx, czz)) continue;
      T.cyl(B, cx, b.y1 + 0.04, czz, r, 0.08, 0x1c2228, 14); for (let k = 0; k < 3; k++) T.box(B, cx, b.y1 + 0.1, czz, r * 1.8, 0.03, 0.18, 0x8a929a, k * Math.PI / 3); T.cyl(B, cx, b.y1 + 0.12, czz, r * 0.18, 0.06, 0x4a525c, 8); }
    // torre del núcleo: 20 m más de vidrio, corona de luz y el logo de Zénit
    if (map.props.tower) {
      const [tx, tz] = map.props.tower, core = World.boxes.find(b => b.kd === 'wall' && b.y1 > 6 && tx > b.x0 && tx < b.x1 && tz > b.z0 && tz < b.z1 && (b.x1 - b.x0) > 12);
      if (core) { const cx = (core.x0 + core.x1) / 2, czz = (core.z0 + core.z1) / 2, w = core.x1 - core.x0 - 1, d = core.z1 - core.z0 - 1;
        this.tower = { cx, cz: czz, w, d, y0: core.y1, y1: core.y1 + 20 };
        T.box(B, cx, core.y1 + 20.4, czz, w + 1.2, 0.8, d + 1.2, 0xe2dbe6); T.box(B, cx, core.y1 + 21.6, czz, w * 0.5, 1.6, d * 0.5, 0x6a6480);
        for (const s of [-1, 1]) { this.sign(B, K, 5, cx, core.y1 + 17, czz + s * (d / 2 + 0.12), w * 0.6, w * 0.6 / 8, s > 0 ? 0 : Math.PI); this.sign(B, K, 5, cx + s * (w / 2 + 0.12), core.y1 + 17, czz, d * 0.6, d * 0.6 / 8, s > 0 ? Math.PI / 2 : -Math.PI / 2); }
        for (let k = 0; k < 4; k++) this.lamp(cx + (k % 2 ? 1 : -1) * w / 2, core.y1 + 20.9, czz + (k < 2 ? 1 : -1) * d / 2, 0.3, 0xff3020, 0);
        this.light(cx, czz, 0xff4d3d, 18, 0.5); }
    }
    // antenas de celosía sobre los bloques de 3 m de la plaza norte, con baliza roja
    for (const b of World.boxes) { if (b.kd !== 'wall' || b.y1 < 6 || (b.x1 - b.x0) > 3.2 || (b.z1 - b.z0) > 3.2) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2, h = 13; if (nearB(cx, czz)) continue;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.box(B, cx + sx * 0.55, b.y1 + h / 2, czz + sz * 0.55, 0.1, h, 0.1, 0xc8ccd4, 0, sz * 0.04, -sx * 0.04);
      for (let y = 1.5; y < h; y += 1.6) T.box(B, cx, b.y1 + y, czz, 1.1 - y * 0.03, 0.06, 1.1 - y * 0.03, 0xc8ccd4, 0.785); T.box(B, cx, b.y1 + h * 0.6, czz + 0.5, 0.6, 1.4, 0.2, 0xf2efe8); this.lamp(cx, b.y1 + h + 0.2, czz, 0.2, 0xff3020, 0); }
    // jardín: copa de los setos, árboles en los maceteros y pérgola del pabellón
    const B2 = map.sites.B;
    for (const b of World.boxes) { if (b.kd !== 'low' || b.y0 > 0.05) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2; if (!B2.cells || map.siteAt(cx, czz) !== 'B' && map.siteAt(cx + 1, czz) !== 'B' && map.siteAt(cx, czz + 1) !== 'B') continue;
      const L = Math.max(b.x1 - b.x0, b.z1 - b.z0), ax = b.x1 - b.x0 >= b.z1 - b.z0; for (let t = -L / 2 + 0.45; t < L / 2; t += 0.7) T.sph(B, cx + (ax ? t : 0), b.y1 + 0.05, czz + (ax ? 0 : t), 0.52, R() < 0.5 ? 0x3f8a3c : 0x5aa046, 7, 0.7); }
    for (const b of World.boxes) { if (b.kd !== 'wall' || Math.abs(b.y1 - b.y0 - 1.6) > 0.05) continue; const cx = (b.x0 + b.x1) / 2, czz = (b.z0 + b.z1) / 2; if (map.siteAt(cx, czz + 2) !== 'B' && map.siteAt(cx, czz - 2) !== 'B' && map.siteAt(cx + 2, czz) !== 'B' && map.siteAt(cx - 2, czz) !== 'B') continue;
      T.cyl(B, cx, b.y1 + 1.2, czz, 0.16, 2.4, 0x6b4a32, 7); for (let k = 0; k < 4; k++) T.sph(B, cx + (R() - 0.5) * 1.2, b.y1 + 2.9 + R() * 0.8, czz + (R() - 0.5) * 1.2, 1.1 + R() * 0.4, [0x3f8a3c, 0x5aa046, 0x7cc24a][k % 3], 8, 0.8); }
    const pz = map.callouts.find(c => c.n === 'Pabellón'); if (pz) { for (let x = pz.x0 + 0.5; x < pz.x1; x += 1.6) T.box(B, x, 4.4, (pz.z0 + pz.z1) / 2, 0.18, 0.3, pz.z1 - pz.z0, 0x8a5a3a); for (let z = pz.z0 + 0.5; z < pz.z1; z += 2.2) T.box(B, (pz.x0 + pz.x1) / 2, 4.65, z, pz.x1 - pz.x0, 0.2, 0.16, 0x6b4a32); for (const [x, z] of [[pz.x0 + 0.3, pz.z0 + 0.3], [pz.x1 - 0.3, pz.z0 + 0.3], [pz.x0 + 0.3, pz.z1 - 0.3], [pz.x1 - 0.3, pz.z1 - 0.3]]) T.box(B, x, 2.2, z, 0.24, 4.4, 0.24, 0x6b4a32); this.lamp((pz.x0 + pz.x1) / 2, 4.1, (pz.z0 + pz.z1) / 2, 0.25, 0xffd49a, 0); }
    // paneles solares sobre los muros bajos de la azotea sur
    for (const b of World.boxes) { if (b.kd !== 'low' || b.y0 > 0.05) continue; const czz = (b.z0 + b.z1) / 2; if (czz < Dp / 2 - 34 || b.x1 - b.x0 < 6) continue; const cx = (b.x0 + b.x1) / 2, w = b.x1 - b.x0;
      for (let t = -w / 2 + 0.9; t < w / 2; t += 1.8) { T.box(B, cx + t, b.y1 + 0.32, czz, 1.7, 0.06, 1.6, 0x2f4f8f, 0, -0.42); T.box(B, cx + t, b.y1 + 0.3, czz, 1.74, 0.03, 1.64, 0xc8ccd4, 0, -0.42); } }
    // barandilla del pretil: postes cada 3 m y pasamanos (no se puede saltar: el pretil ya choca)
    const y = 1.1, ins = 1.5, x0 = -W / 2 + ins, x1 = W / 2 - ins, z0 = -Dp / 2 + ins, z1 = Dp / 2 - ins;
    for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); for (let t = 0; t <= L; t += 3) T.box(B, ax + (bx - ax) * t / L, y + 0.32, az + (bz - az) * t / L, 0.08, 0.64, 0.08, 0x3a3f4a); T.box(B, (ax + bx) / 2, y + 0.66, (az + bz) / 2, 0.08, 0.08, L, 0xc8ccd4, yaw); }
    // vallas de patrocinadores en el borde norte y sur, mirando a la azotea
    for (const [x, z, yaw, i] of [[-W / 4, -Dp / 2 + 0.7, 0, 0], [W / 4, -Dp / 2 + 0.7, 0, 3], [-W / 4 + 6, Dp / 2 - 0.7, Math.PI, 1], [W / 4 - 6, Dp / 2 - 0.7, Math.PI, 6]]) { T.quad(K.A, x, 6.4, z, 16, 6, yaw, 0xffffff, this.ad(i)); T.box(B, x, 6.4, z - Math.cos(yaw) * 0.12, 16.6, 6.6, 0.16, 0x2a2e34, yaw); for (const s of [-6, 6]) T.box(B, x + Math.cos(yaw) * s, 2.1, z - Math.cos(yaw) * 0.3, 0.3, 2.2, 0.3, 0x2a2e34, yaw); }
  },

  // ======================= CIUDAD DE FONDO =======================
  facade(night) {
    const k = night ? 'n' : 'd'; this._fc = this._fc || {}; if (this._fc[k]) return this._fc[k];
    const S = 512, cv = Mapas.canvas(S, S), x = cv.getContext('2d'), R = Mapas.rng(night ? 77 : 33), n = 8, cw = S / n, ch = (S - 64) / n;
    x.fillStyle = night ? '#2a2640' : '#d9d4cc'; x.fillRect(0, 0, S, S);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const px = i * cw + 7, py = j * ch + 10, w = cw - 14, h = ch - 22, r = R();
      x.fillStyle = night ? (r < 0.42 ? '#ffd27a' : r < 0.55 ? '#9fe8ff' : r < 0.6 ? '#ff9ad0' : '#141226') : (r < 0.5 ? '#5a7a96' : '#46627e'); x.fillRect(px, py, w, h);
      if (!night) { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(px, py + h); x.lineTo(px + w * 0.45, py); x.lineTo(px + w * 0.65, py); x.lineTo(px + w * 0.2, py + h); x.fill(); }
      else if (r < 0.6) { x.fillStyle = 'rgba(20,14,28,.35)'; x.fillRect(px, py + h * 0.55, w, h * 0.45); }
      x.fillStyle = night ? '#141226' : '#8a8680'; x.fillRect(px - 2, py + h, w + 4, 4);
    }
    x.fillStyle = night ? '#1e1a30' : '#bdb6ac'; x.fillRect(0, S - 64, S, 64);
    return (this._fc[k] = Mapas.ctex(cv, true));
  },
  skyline(map, g, B, K) {
    const T = Mapas, R = this.R, W = map.size[0], Dp = map.size[1], open = !!map.open, night = !!map.night, puerto = map.theme === 'puerto';
    const F = { p: [], n: [], c: [], u: [] }, tones = night ? [0x6a6488, 0x5a5478, 0x7a6e90, 0x4e4a6a] : map.dusk ? [0xd8c8c0, 0xc8b8b8, 0xe6d6cc, 0xb8b0b8] : [0xe6e0d6, 0xd2ccc2, 0xc0c8d0, 0xe0d6c6];
    // caja con ventanas: cada cara mapea 20 m × 25,6 m de la textura (8 × 8 ventanas); el techo usa la franja lisa de abajo
    const bld = (x, z, w, d, y0, h, col, bare) => {
      const u0 = R(), v0 = (R() * 8 | 0) / 8, c = LC(col);
      const faces = [[0, 0, 1, w], [0, 0, -1, w], [1, 0, 0, d], [-1, 0, 0, d]];
      for (const [nx, , nz, L] of faces) {
        const cxf = x + nx * w / 2, czf = z + nz * d / 2, tx = nz, tz = -nx, U = [[-L / 2, 0], [L / 2, 0], [L / 2, h], [-L / 2, 0], [L / 2, h], [-L / 2, h]];
        for (const [s, yy] of U) { F.p.push(cxf + tx * s, y0 + yy, czf + tz * s); F.n.push(nx, 0, nz); F.c.push(c.r, c.g, c.b); F.u.push(u0 + (s + L / 2) / 20, v0 + 0.125 + yy / 25.6 * 0.875); }
      }
      for (const [px, pz] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(([a, b2]) => [x + a * w / 2, z + b2 * d / 2])) { F.p.push(px, y0 + h, pz); F.n.push(0, 1, 0); F.c.push(c.r * 0.8, c.g * 0.8, c.b * 0.8); F.u.push(0.5, 0.05); }
      // remate y equipos en la azotea (iluminados aparte); la torre de la propia azotea va sin nada encima
      if (bare) return [x, z, w, d, y0 + h];
      T.box(B, x, y0 + h + 0.25, z, w + 0.5, 0.5, d + 0.5, night ? 0x2a2640 : 0x8a8680);
      if (R() < 0.55) T.box(B, x + (R() - 0.5) * w * 0.4, y0 + h + 1.4, z + (R() - 0.5) * d * 0.4, 2.5 + R() * 3, 2.2, 2.5 + R() * 3, night ? 0x3a3650 : 0xb8b4b0);
      if (R() < 0.3) { const ax = x + (R() - 0.5) * w * 0.6, az = z + (R() - 0.5) * d * 0.6; T.box(B, ax, y0 + h + 4, az, 0.25, 8, 0.25, 0x3a3f46); this.lamp(ax, y0 + h + 8.2, az, 0.3, 0xff3020, 0); }
      return [x, z, w, d, y0 + h];
    };
    const blds = [], rect = [-W / 2, -Dp / 2, W / 2, Dp / 2];
    // anillos: pegados al mapa (bajos), detrás (medios) y torres lejanas; en la azotea, todo nace 120 m más abajo
    const rows = open ? [[22, 70, -120, [60, 150], 0.9], [80, 150, -120, [70, 175], 0.75], [160, 260, -120, [90, 190], 0.5]] : [[3, 14, 0, [10, 24], 1], [16, 34, 0, [18, 40], 0.9], [40, 95, 0, [30, 78], 0.45]];
    for (let side = 0; side < 4; side++) for (const [d0, d1, base, [h0, h1], dens] of rows) {
      if (puerto && side === 3) continue; // al este está el mar
      const horiz = side < 2, sgn = side % 2 ? 1 : -1, half = horiz ? W / 2 : Dp / 2, other = horiz ? Dp / 2 : W / 2, span = half + d1;
      for (let t = -span; t < span;) {
        const bw = 9 + R() * 14, bd = 8 + R() * 10, off = other + d0 + bd / 2 + R() * (d1 - d0 - bd);
        if (R() < dens) { const x = horiz ? t + bw / 2 : sgn * off, z = horiz ? sgn * off : t + bw / 2; let h = h0 + R() * (h1 - h0); if (!open && R() < 0.12) h *= 1.6;
          if (puerto && d0 < 20) { // junto al puerto: pilas de contenedores en vez de edificios
            const n = 3 + ((R() * 3) | 0); for (let k = 0; k < n; k++) T.box(B, x, 1.3 + k * 2.6, z, Math.min(bw, 12.2), 2.5, 2.44 * 2, [0xb5483a, 0x2f6f9f, 0x3f8f5f, 0xd08a2e, 0x4a6a8a, 0xe0d8c8][(R() * 6) | 0], horiz ? 0 : Math.PI / 2);
          } else blds.push(bld(x, z, horiz ? bw : bd, horiz ? bd : bw, base, h, tones[(R() * tones.length) | 0])); }
        t += bw + 1.5 + R() * 4;
      }
    }
    // la propia torre de la azotea, por debajo del pretil, y el suelo de la ciudad muy abajo
    if (open) { bld(0, 0, W, Dp, -120, 119.9, tones[1], true); const gp = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ color: LC(map.sky) })); gp.rotation.x = -Math.PI / 2; gp.position.y = -121; T._disp.push(gp.geometry, gp.material); g.add(gp); }
    if (this.tower) { const t = this.tower; bld(t.cx, t.cz, t.w, t.d, t.y0, t.y1 - t.y0, 0xd8d4dc); this.tower = null; }
    // neones verticales y vallas de patrocinadores en las fachadas que miran al mapa
    const neon = [], NC = Ciudad.mats ? Ciudad.mats() : null, Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (const [x, z, w, d, top] of blds) {
      const dx = Math.abs(x) - W / 2, dz = Math.abs(z) - Dp / 2, faceX = dx > dz, nx = faceX ? -Math.sign(x) : 0, nz = faceX ? 0 : -Math.sign(z), fx = x + nx * (w / 2 + 0.05), fz = z + nz * (d / 2 + 0.05), yaw = Math.atan2(nx, nz);
      if ((night || map.dusk) && R() < (night ? 0.7 : 0.25) && top > (open ? -60 : 12)) { Q.setFromAxisAngle(Y, yaw); neon.push({ m: new THREE.Matrix4().compose(P3.set(fx + Math.cos(yaw) * (R() - 0.5) * 6, top - 9 - R() * 6, fz - Math.sin(yaw) * (R() - 0.5) * 6), Q, S3.set(2.2, 8.6, 1)), t: (R() * 8) | 0 }); }
      if (R() < (open ? 0.22 : 0.3) && top > (open ? -40 : 10)) { const ai = (R() * 8) | 0; T.quad(K.A, fx, top + 3.4, fz, 11, 4.1, yaw, 0xffffff, this.ad(ai)); T.box(B, fx - Math.sin(yaw) * 0.12, top + 3.4, fz - Math.cos(yaw) * 0.12, 11.5, 4.6, 0.16, 0x2a2e34, yaw); T.box(B, fx - Math.sin(yaw) * 0.6, top + 0.8, fz - Math.cos(yaw) * 0.6, 0.25, 1.6, 0.25, 0x2a2e34); }
    }
    if (neon.length && NC && Ciudad.geo.plane) { const im = Ciudad.inst(Ciudad.geo.plane, NC.neon, neon, 8, 1); if (im) { im.receiveShadow = false; im.userData.ciudad = true; g.add(im); } }
    const fm = night ? new THREE.MeshBasicMaterial({ map: this.facade(true), vertexColors: true, color: new THREE.Color(1.15, 1.15, 1.15) }) : Toon.mat({ map: this.facade(false), vertexColors: true });
    T._disp.push(fm); const m = T.mesh(F, fm, !night && !open); if (m) { m.receiveShadow = !open; g.add(m); }
    Mapas.stat.skyline = blds.length;
  },
};
