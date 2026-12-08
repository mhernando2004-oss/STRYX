/* ===== Armas estilizadas (cómic/cyberpunk): siluetas propias por arma, pintura de dos tonos y franjas de neón; cuchillo y núcleo ===== */
// nuevas armas para dar variedad: fusil de ráfaga y fusil semiautomático
D.weapons.saeta = { name: 'Saeta', cls: 'ar', dmg: 32, min: 28, head: 3.6, leg: 0.85, base: 0.18, move: 4, pen: 1.6, rpm: 900, burst: 3, burstCd: 0.32, range: 30, mag: 24, res: 72, reload: 2.1, hip: 2.6, ads: 0.2, rec: 0.012, recH: 0.005, adsT: 0.22, adsFov: 50, mob: 1, auto: 1, lvl: 1, sh: { len: 0.44, bar: 0.2, stock: 0.2, mag: 0.14, h: 0.085 } };
D.weapons.martillo = { name: 'Martillo', cls: 'mr', dmg: 48, min: 44, head: 3.2, leg: 0.85, base: 0.12, move: 4.6, pen: 1.8, rpm: 300, range: 40, mag: 15, res: 45, reload: 2.2, hip: 3, ads: 0.1, rec: 0.03, recH: 0.006, adsT: 0.24, adsFov: 45, mob: 0.97, auto: 0, lvl: 1, sh: { len: 0.48, bar: 0.3, stock: 0.22, mag: 0.12, h: 0.09 } };
D.tacPrice.saeta = 2100; D.tacPrice.martillo = 2400;
D.CLS.mr = 'Fusil de tirador';
for (const c of D.tacCats) if (c[0] === 'Fusiles') c[1] = ['saeta', 'tempestad', 'kestrel', 'bastion', 'martillo', 'lince'];
D.primaries.push('saeta', 'martillo'); D.botGuns.push('saeta', 'martillo');
const ARMS = {
  // pintura por defecto de cada arma: cuerpo, piezas secundarias, neón
  pal: {
    kestrel: ['#e8622c', '#23262e', '#36f2ff'], bastion: ['#6c7a4a', '#c9b48a', '#ffcf3d'], tempestad: ['#ece6d8', '#2d6a72', '#ff4fd8'], saeta: ['#2f4596', '#e6e9f0', '#ffe04a'],
    martillo: ['#8a2f2f', '#2a2224', '#ff8a3d'], vibora: ['#5a2d8a', '#17151d', '#7dff5a'], colibri: ['#f2f4f6', '#2ec4b6', '#ff4f6d'], trueno: ['#c23b2f', '#1d1b1f', '#ffd23a'],
    yunque: ['#f2c12e', '#222226', '#ff3b3b'], lince: ['#1f3a6b', '#dfe6f0', '#4dd7ff'], aguijon: ['#1b1d22', '#c8102e', '#ff3b3b'], goliat: ['#4a4f58', '#e08a2c', '#ffcf3d'],
    pnueve: ['#9aa3ad', '#22252b', '#d9f74a'], silbido: ['#ff4fae', '#1a1a22', '#4df0ff'], cobre: ['#b8733a', '#2a1c14', '#ffd27a'],
  },
  // forma de cada arma (todas distintas)
  spec: {
    kestrel: { k: 'rifle', L: 0.36, H: 0.085, top: 'angle', hg: 0.2, hgs: 'slot', bar: 0.16, muz: 'brake', stock: 'fixed', sl: 0.22, mag: 'curve', ml: 0.15, sight: 'reflex' },
    bastion: { k: 'rifle', L: 0.4, H: 0.095, top: 'step', hg: 0.22, hgs: 'slab', bar: 0.2, muz: 'flash', stock: 'skel', sl: 0.24, mag: 'straight', ml: 0.14, sight: 'iron', extra: 'side' },
    tempestad: { k: 'bull', L: 0.48, H: 0.1, top: 'round', hg: 0.12, hgs: 'vent', bar: 0.12, muz: 'can', mag: 'box', ml: 0.1, sight: 'holo' },
    saeta: { k: 'rifle', L: 0.38, H: 0.09, top: 'round', hg: 0.24, hgs: 'vent', bar: 0.14, muz: 'brake', stock: 'tube', sl: 0.22, mag: 'straight', ml: 0.13, sight: 'holo', extra: 'fins' },
    martillo: { k: 'rifle', L: 0.42, H: 0.1, top: 'step', hg: 0.26, hgs: 'slab', bar: 0.26, muz: 'brake', stock: 'fixed', sl: 0.25, mag: 'box', ml: 0.11, sight: 'reflex', extra: 'side' },
    vibora: { k: 'rifle', L: 0.26, H: 0.1, top: 'angle', hg: 0.1, hgs: 'slab', bar: 0.08, muz: 'can', stock: 'tube', sl: 0.18, mag: 'straight', ml: 0.17, sight: 'iron', extra: 'fins' },
    colibri: { k: 'rifle', L: 0.24, H: 0.11, top: 'round', hg: 0.08, hgs: 'vent', bar: 0.06, muz: 'flash', stock: 'none', mag: 'top', ml: 0.2, sight: 'reflex' },
    trueno: { k: 'rifle', L: 0.3, H: 0.085, top: 'angle', hg: 0, bar: 0.38, brl: 0.02, muz: 'none', stock: 'fixed', sl: 0.24, mag: 'tube', ml: 0.3, sight: 'iron', extra: 'pump' },
    yunque: { k: 'rifle', L: 0.36, H: 0.11, top: 'step', hg: 0.14, hgs: 'vent', bar: 0.18, brl: 0.024, muz: 'brake', stock: 'skel', sl: 0.2, mag: 'drum', ml: 0.1, sight: 'reflex' },
    lince: { k: 'rifle', L: 0.42, H: 0.085, top: 'round', hg: 0.24, hgs: 'slot', bar: 0.28, muz: 'flash', stock: 'fixed', sl: 0.25, mag: 'straight', ml: 0.1, sight: 'scope' },
    aguijon: { k: 'rifle', L: 0.46, H: 0.09, top: 'step', hg: 0.26, hgs: 'slab', bar: 0.42, brl: 0.016, muz: 'brake', stock: 'skel', sl: 0.27, mag: 'box', ml: 0.08, sight: 'bigscope', extra: 'bipod' },
    goliat: { k: 'rifle', L: 0.44, H: 0.12, top: 'step', hg: 0.24, hgs: 'vent', bar: 0.24, brl: 0.02, muz: 'flash', stock: 'fixed', sl: 0.24, mag: 'drum', ml: 0.15, sight: 'holo', extra: 'belt' },
    pnueve: { k: 'pistol', L: 0.2, H: 0.05, style: 'slab', sight: 'iron' },
    silbido: { k: 'pistol', L: 0.22, H: 0.055, style: 'auto', sight: 'reflex' },
    cobre: { k: 'revolver', L: 0.16, H: 0.05, bar: 0.16 },
  },
  geo: {}, mats: {},
  mat(hex, kind) {
    const k = hex + kind; if (this.mats[k]) return this.mats[k];
    return (this.mats[k] = kind === 'neon' ? new THREE.MeshBasicMaterial({ color: LC(hex).multiplyScalar(1.6), toneMapped: false }) : Ink.soft(Toon.mat({ color: LC(hex) })));
  },
  colors(wid, skin) {
    const base = this.pal[wid] || ['#7a828c', '#24272d', '#d9f74a'], c = skin && skin !== 'base' && D.camos[skin] ? D.camos[skin].c : null;
    return c ? [c[0], c[1], c[2]] : base;
  },
  // perfil lateral (adelante = +f) extruido con un pequeño bisel
  ext(pts, t, out, slot, bev) {
    const s = new THREE.Shape(); pts.forEach(([f, y], i) => i ? s.lineTo(f, y) : s.moveTo(f, y));
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: bev !== false, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 4 });
    g.rotateY(Math.PI / 2); g.translate(-t / 2, 0, 0); out[slot].push(g); return g;
  },
  box(w, h, d, x, y, z, out, slot, rx) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); out[slot].push(g); },
  cyl(r, len, f0, y, out, slot, seg, x) { const g = new THREE.CylinderGeometry(r, r, len, seg || 10); g.rotateX(Math.PI / 2); g.translate(x || 0, y, -(f0 + len / 2)); out[slot].push(g); },
  build(wid) {
    if (this.geo[wid]) return this.geo[wid]; const sp = this.spec[wid] || this.spec.kestrel, o = { a: [], b: [], d: [], n: [], m: [] }, ud = {};
    if (sp.k === 'pistol' || sp.k === 'revolver') this.pistol(sp, o, ud); else this.rifle(sp, o, ud);
    const U = THREE.BufferGeometryUtils, merged = {};
    for (const k in o) { if (!o[k].length) continue; const gs = o[k].map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; }); merged[k] = U.mergeBufferGeometries(gs); gs.forEach(g => g.dispose()); }
    return (this.geo[wid] = { merged, ud });
  },
  rifle(p, o, ud) {
    const H = p.H, T = 0.052, bull = p.k === 'bull', rear = bull ? -0.3 : -0.08, front = bull ? p.L - 0.3 : p.L - 0.08;
    // cajón de mecanismos: tres estilos de silueta
    const prof = p.top === 'angle' ? [[rear, 0], [front, 0], [front, H * 0.78], [front - 0.05, H], [rear + 0.04, H], [rear, H * 0.72]]
      : p.top === 'step' ? [[rear, 0], [front, 0], [front, H * 0.68], [front * 0.42, H * 0.68], [front * 0.36, H], [rear + 0.02, H], [rear, H * 0.85]]
      : [[rear, 0.012], [rear + 0.02, 0], [front - 0.02, 0], [front, 0.02], [front, H * 0.8], [front - 0.04, H], [rear + 0.05, H], [rear, H * 0.7]];
    this.ext(prof, T, o, 'a');
    // guardamanos
    if (p.hg > 0) {
      const hs = p.hgs, y0 = H * 0.08, y1 = H * 0.86;
      this.ext(hs === 'slab' ? [[front, y0], [front + p.hg, y0 + 0.01], [front + p.hg, y1 - 0.01], [front, y1]] : [[front, y0], [front + p.hg - 0.02, y0], [front + p.hg, y0 + 0.02], [front + p.hg, y1 - 0.015], [front + p.hg - 0.03, y1], [front, y1]], T * 0.92, o, 'b');
      const nv = hs === 'vent' ? 4 : hs === 'slot' ? 2 : 0; for (let i = 0; i < nv; i++) this.box(T * 0.96, 0.012, 0.028, 0, H * 0.48, -(front + 0.03 + i * (p.hg - 0.05) / Math.max(1, nv - 1)), o, 'd');
      this.box(0.004, 0.008, p.hg * 0.7, T / 2 + 0.004, H * 0.32, -(front + p.hg * 0.45), o, 'n'); this.box(0.004, 0.008, p.hg * 0.7, -T / 2 - 0.004, H * 0.32, -(front + p.hg * 0.45), o, 'n');
    }
    // cañón y bocacha
    const bf = front + p.hg, br = p.brl || 0.013, by = H * 0.55; this.cyl(br, p.bar + 0.04, bf - 0.04, by, o, 'm', 12);
    const mf = bf + p.bar;
    if (p.muz === 'brake') { this.box(br * 3.4, br * 3, 0.06, 0, by, -(mf + 0.03), o, 'd'); this.box(br * 3.6, 0.006, 0.012, 0, by, -(mf + 0.015), o, 'n'); }
    else if (p.muz === 'flash') this.cyl(br * 1.7, 0.05, mf, by, o, 'd', 6);
    else if (p.muz === 'can') this.cyl(br * 2.6, 0.12, mf - 0.02, by, o, 'b', 12);
    ud.muzzleZ = -(mf + (p.muz === 'can' ? 0.1 : p.muz === 'none' ? 0 : 0.05)) - 0.02; ud.muzzleY = by;
    // culata
    const sl = p.sl || 0;
    if (p.stock === 'fixed') this.ext([[rear, H * 0.85], [rear - sl, H * 0.62], [rear - sl, -0.06], [rear - sl + 0.04, -0.07], [rear - 0.02, H * 0.15]], T * 0.9, o, 'b');
    else if (p.stock === 'skel') { this.ext([[rear, H * 0.8], [rear - sl, H * 0.66], [rear - sl, -0.055], [rear - sl + 0.02, -0.055], [rear - sl + 0.02, H * 0.5], [rear, H * 0.55]], T * 0.7, o, 'd'); this.ext([[rear, H * 0.2], [rear - sl + 0.02, -0.04], [rear - sl + 0.02, -0.02], [rear, H * 0.32]], T * 0.7, o, 'd'); this.box(T * 0.75, 0.11 + H * 0.5, 0.022, 0, H * 0.3 - 0.02, -(rear - sl), o, 'b'); }
    else if (p.stock === 'tube') { this.cyl(0.014, sl, rear - sl, H * 0.6, o, 'm', 8); this.box(T * 0.8, 0.13, 0.03, 0, H * 0.35, -(rear - sl), o, 'b'); }
    if (bull) this.box(T * 0.9, 0.12, 0.03, 0, H * 0.42, -(rear - 0.015), o, 'b');
    ud.stockLen = bull ? 0.3 : sl;
    // empuñadura y gatillo
    this.ext([[0.012, 0.005], [-0.03, 0.005], [-0.058, -0.108], [-0.022, -0.115]], T * 0.82, o, 'd'); this.ext([[0.045, 0], [0.04, -0.03], [0.022, -0.035], [0.02, 0]], 0.006, o, 'm', false);
    this.box(T * 0.84, 0.006, 0.05, 0, -0.03, -0.0, o, 'd');
    // cargador
    const mz = bull ? -0.12 : Math.min(front - 0.06, 0.1), ml = p.ml;
    if (p.mag === 'curve') this.ext([[mz + 0.03, 0.002], [mz - 0.025, 0.002], [mz - 0.045, -ml], [mz + 0.01, -ml - 0.01]], T * 0.66, o, 'd');
    else if (p.mag === 'straight') this.ext([[mz + 0.025, 0.002], [mz - 0.025, 0.002], [mz - 0.03, -ml], [mz + 0.02, -ml]], T * 0.62, o, 'd');
    else if (p.mag === 'box') this.box(T * 0.7, ml, 0.07, 0, -ml / 2, -mz, o, 'd');
    else if (p.mag === 'drum') { const g = new THREE.CylinderGeometry(0.06, 0.06, T * 1.1, 16); g.rotateZ(Math.PI / 2); g.translate(0, -0.07, -mz); o.d.push(g); this.box(T * 1.12, 0.01, 0.05, 0, -0.07, -mz, o, 'n'); }
    else if (p.mag === 'top') this.box(T * 0.7, 0.04, ml, 0, H + 0.02, -(front - ml / 2 - 0.02), o, 'd');
    else if (p.mag === 'tube') this.cyl(0.016, ml, front - 0.02, H * 0.12, o, 'm', 10);
    if (p.mag !== 'top' && p.mag !== 'tube') this.box(0.004, ml * 0.5, 0.006, T * 0.36, -ml * 0.45, -mz - 0.012, o, 'n');
    // extras que hacen la silueta única
    if (p.extra === 'pump') this.ext([[front + 0.04, H * 0.02], [front + 0.2, H * 0.02], [front + 0.2, H * 0.36], [front + 0.04, H * 0.36]], T * 1.1, o, 'b');
    if (p.extra === 'fins') for (let i = 0; i < 3; i++) this.box(T + 0.016, 0.006, 0.02, 0, H * (0.25 + i * 0.2), -(front - 0.04 - i * 0.02), o, 'n');
    if (p.extra === 'side') { this.box(0.012, 0.024, 0.08, T / 2 + 0.008, H * 0.55, -(front * 0.5), o, 'd'); this.box(0.003, 0.01, 0.06, T / 2 + 0.015, H * 0.55, -(front * 0.5), o, 'n'); }
    if (p.extra === 'bipod') { this.box(0.012, 0.012, 0.18, -0.02, H * 0.05, -(bf - 0.1), o, 'm', 0.3); this.box(0.012, 0.012, 0.18, 0.02, H * 0.05, -(bf - 0.1), o, 'm', 0.3); }
    if (p.extra === 'belt') for (let i = 0; i < 5; i++) this.box(0.016, 0.02, 0.012, -T / 2 - 0.01, -0.02 - i * 0.012, -(mz - 0.05 + i * 0.014), o, 'n');
    // franja de neón a lo largo del cajón
    this.box(0.004, 0.01, (front - rear) * 0.62, T / 2 + 0.005, H * 0.5, -((front + rear) / 2), o, 'n'); this.box(0.004, 0.01, (front - rear) * 0.62, -T / 2 - 0.005, H * 0.5, -((front + rear) / 2), o, 'n');
    // miras
    const sy = this.sight(p.sight, H, front, rear, o); ud.sightY = sy;
    ud.leftZ = -(front + Math.max(0.06, p.hg * 0.6)); ud.leftY = p.extra === 'pump' ? H * 0.1 : -0.012; ud.gripY = -0.06;
  },
  sight(kind, H, front, rear, o) {
    const mid = -(front * 0.35 + rear * 0.2);
    if (kind === 'reflex') { this.box(0.044, 0.012, 0.06, 0, H + 0.006, mid, o, 'd'); this.ext([[-mid - 0.03, H + 0.012], [-mid + 0.02, H + 0.012], [-mid + 0.025, H + 0.05], [-mid - 0.03, H + 0.05]], 0.006, o, 'd'); this.box(0.03, 0.004, 0.004, 0, H + 0.05, mid, o, 'n'); return H + 0.034; }
    if (kind === 'holo') { this.box(0.05, 0.016, 0.07, 0, H + 0.008, mid, o, 'd'); this.box(0.006, 0.045, 0.06, -0.023, H + 0.035, mid, o, 'd'); this.box(0.006, 0.045, 0.06, 0.023, H + 0.035, mid, o, 'd'); this.box(0.052, 0.008, 0.06, 0, H + 0.06, mid, o, 'b'); return H + 0.036; }
    if (kind === 'scope' || kind === 'bigscope') { const r = kind === 'scope' ? 0.026 : 0.032, L = kind === 'scope' ? 0.2 : 0.26, y = H + r + 0.018; this.cyl(r, L, -mid - L / 2, y, o, 'd', 14); this.cyl(r * 1.25, 0.04, -mid + L / 2 - 0.04, y, o, 'b', 14); this.cyl(r * 1.15, 0.035, -mid - L / 2, y, o, 'b', 14); this.box(0.02, 0.02, 0.03, 0, H + 0.01, mid - 0.05, o, 'd'); this.box(0.02, 0.02, 0.03, 0, H + 0.01, mid + 0.05, o, 'd'); this.box(0.004, 0.008, L * 0.6, r + 0.004, y, mid, o, 'n'); return y; }
    this.box(0.006, 0.022, 0.01, -0.012, H + 0.011, -(rear + 0.03), o, 'd'); this.box(0.006, 0.022, 0.01, 0.012, H + 0.011, -(rear + 0.03), o, 'd'); this.box(0.005, 0.026, 0.008, 0, H + 0.013, -(front - 0.01), o, 'n'); return H + 0.02;
  },
  pistol(p, o, ud) {
    const H = p.H, T = 0.036, L = p.L;
    if (p.k === 'revolver') {
      this.ext([[-0.05, 0], [0.05, 0], [0.06, H * 0.9], [-0.03, H], [-0.06, H * 0.6]], T, o, 'a');
      const cyl = new THREE.CylinderGeometry(0.03, 0.03, 0.055, 8); cyl.rotateX(Math.PI / 2); cyl.translate(0, H * 0.5, -0.02); o.d.push(cyl);
      this.cyl(0.011, p.bar, 0.05, H * 0.72, o, 'm', 10); this.ext([[0.05, H * 0.45], [0.05 + p.bar, H * 0.5], [0.05 + p.bar, H * 0.88], [0.05, H * 0.95]], T * 0.7, o, 'b');
      this.box(0.004, 0.006, p.bar * 0.8, T * 0.36, H * 0.7, -(0.05 + p.bar * 0.5), o, 'n'); this.box(0.004, 0.006, p.bar * 0.8, -T * 0.36, H * 0.7, -(0.05 + p.bar * 0.5), o, 'n');
      this.ext([[-0.02, 0.005], [-0.055, 0.0], [-0.085, -0.1], [-0.045, -0.11]], T * 0.9, o, 'b'); this.box(0.006, 0.02, 0.008, 0, H + 0.008, -(0.04 + p.bar), o, 'n');
      ud.muzzleZ = -(0.05 + p.bar) - 0.02; ud.muzzleY = H * 0.72; ud.sightY = H + 0.018; ud.leftZ = -0.04; ud.leftY = -0.085; ud.gripY = -0.06; ud.stockLen = 0; return;
    }
    const auto = p.style === 'auto';
    // corredera y armazón
    this.ext([[-0.06, H * 0.45], [L - 0.06, H * 0.45], [L - 0.05, H], [-0.05, H], [-0.065, H * 0.8]], T, o, 'a');
    this.ext([[-0.05, 0], [L - 0.08, 0], [L - 0.07, H * 0.45], [-0.055, H * 0.45]], T * 0.9, o, 'b');
    for (let i = 0; i < 4; i++) this.box(T + 0.004, H * 0.4, 0.004, 0, H * 0.72, -(-0.045 + i * 0.008), o, 'd');
    this.box(0.004, 0.006, L * 0.55, T / 2 + 0.003, H * 0.6, -(L * 0.35 - 0.03), o, 'n'); this.box(0.004, 0.006, L * 0.55, -T / 2 - 0.003, H * 0.6, -(L * 0.35 - 0.03), o, 'n');
    this.ext([[-0.01, 0.003], [-0.045, 0.003], [-0.07, -0.1], [-0.035, -0.105]], T * 0.92, o, 'd');
    if (auto) { this.box(T * 0.7, 0.07, 0.03, 0, -0.13, 0.055, o, 'd'); this.box(T * 0.6, 0.02, 0.05, 0, H * 0.25, -(L - 0.04), o, 'd'); this.cyl(0.014, 0.05, L - 0.06, H * 0.75, o, 'b', 8); }
    this.cyl(0.008, 0.012, L - 0.065, H * 0.75, o, 'm', 8);
    const sy = p.sight === 'reflex' ? (this.box(0.03, 0.006, 0.03, 0, H + 0.003, -0.01, o, 'd'), this.ext([[0.0, H + 0.006], [0.03, H + 0.006], [0.03, H + 0.034], [0.0, H + 0.034]], 0.004, o, 'd'), this.box(0.02, 0.003, 0.003, 0, H + 0.034, -0.015, o, 'n'), H + 0.022) : (this.box(0.005, 0.012, 0.006, 0, H + 0.006, -(L - 0.08), o, 'n'), this.box(0.016, 0.012, 0.006, 0, H + 0.006, 0.04, o, 'd'), H + 0.012);
    ud.muzzleZ = -(L - 0.06 + (auto ? 0.05 : 0.012)) - 0.02; ud.muzzleY = H * 0.75; ud.sightY = sy; ud.leftZ = -0.04; ud.leftY = -0.085; ud.gripY = -0.06; ud.stockLen = 0;
  },
  make(wid, skin) {
    const b = this.build(wid), c = this.colors(wid, skin), cm = D.camos[skin] || {}, g = new THREE.Group();
    const mm = { a: this.mat(c[0], 't'), b: this.mat(c[1], 't'), d: this.mat('#24262d', 't'), m: this.mat('#5c626c', 't'), n: this.mat(cm.glow ? c[2] : c[2], 'neon') };
    for (const k in b.merged) { const m = new THREE.Mesh(b.merged[k], mm[k]); m.userData.shared = true; m.userData.sharedGeo = true; g.add(m); }
    g.userData = Object.assign({}, b.ud); return g;
  },
};
// cuchillo cyberpunk: hoja con filo de neón, guarda y mango
const Blade = {
  geo: null,
  make(skin) {
    const o = { a: [], b: [], d: [], n: [], m: [] };
    if (!this.geo) {
      ARMS.ext([[0, -0.008], [0.2, 0.0], [0.24, 0.022], [0.18, 0.03], [0, 0.026]], 0.008, o, 'a');
      ARMS.ext([[0.02, 0.0], [0.2, 0.004], [0.235, 0.02], [0.2, 0.008], [0.02, 0.006]], 0.0095, o, 'n', false);
      ARMS.box(0.03, 0.05, 0.014, 0, 0.01, 0.006, o, 'b');
      ARMS.ext([[-0.005, -0.006], [-0.11, -0.012], [-0.115, 0.03], [-0.005, 0.03]], 0.024, o, 'd');
      for (let i = 0; i < 3; i++) ARMS.box(0.026, 0.004, 0.006, 0, 0.012, 0.035 + i * 0.025, o, 'b');
      const U = THREE.BufferGeometryUtils; this.geo = {}; for (const k in o) if (o[k].length) this.geo[k] = U.mergeBufferGeometries(o[k].map(g => g.index ? g.toNonIndexed() : g));
    }
    const ks = D.knives.find(k => k.id === skin) || D.knives[0], cm = D.camos[ks.c] || D.camos.base, c = ks.c === 'base' ? ['#d6dde6', '#2b2f38', '#36f2ff'] : cm.c;
    const mm = { a: ARMS.mat(c[0], 't'), b: ARMS.mat(c[1], 't'), d: ARMS.mat('#1d1f25', 't'), n: ARMS.mat(c[2], 'neon') }, g = new THREE.Group();
    for (const k in this.geo) { const m = new THREE.Mesh(this.geo[k], mm[k]); m.userData.shared = m.userData.sharedGeo = true; g.add(m); }
    return g;
  },
};
// el núcleo (la bomba) para tenerlo en la mano o en el suelo
const CoreModel = {
  make() {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 6), ARMS.mat('#2a2d36', 't')), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.05, 6), ARMS.mat('#c06bff', 't'));
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.5, 2.4), toneMapped: false }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 12), ARMS.mat('#c06bff', 'neon')); ring.rotation.x = Math.PI / 2; ring.position.y = -0.04;
    body.position.y = 0.1; cap.position.y = 0.225; glow.position.y = 0.12; g.add(body, cap, glow, ring); g.userData.glow = glow; return g;
  },
};
// todas las armas pasan a ser las estilizadas
Models.weapon = function (wid, camoId) { return ARMS.make(wid, camoId); };
