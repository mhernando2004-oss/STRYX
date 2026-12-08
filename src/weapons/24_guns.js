/* ===== Armas modeladas por piezas: receptor superior/inferior, raíl con dientes, guardamanos con ranuras, culata ajustable,
   empuñadura ergonómica, guardamonte, cargadores con nervios y miras detalladas. Librea pintada a mano (canvas) por arma y aspecto ===== */
const GUN = {
  geo: {}, tex: {},
  // forma 2D con curvas: [f, y] o ['q', cf, cy, f, y]
  shape(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => { if (p[0] === 'q') s.quadraticCurveTo(p[1], p[2], p[3], p[4]); else if (!i) s.moveTo(p[0], p[1]); else s.lineTo(p[0], p[1]); }); return s; },
  // perfil lateral extruido (adelante = +f -> -z), grosor total t, centrado en x
  E(o, slot, pts, t, x, bev) {
    bev = bev === undefined ? Math.min(0.004, t * 0.18) : bev; const g = new THREE.ExtrudeGeometry(this.shape(pts), { depth: Math.max(0.0005, t - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * 0.9, bevelSegments: this.lo ? 1 : 2, curveSegments: this.lo ? 2 : 6 });
    g.rotateY(Math.PI / 2); g.translate(-(t - bev * 2) / 2 + (x || 0), 0, 0); o[slot].push(g); return g;
  },
  // caja redondeada: ancho w (x), alto h, largo d (adelante), centro en (x, y, f)
  R(o, slot, w, h, d, x, y, f, bev) { const b = bev === undefined ? Math.min(0.003, w * 0.2, h * 0.2) : bev; return this.E(o, slot, [[f - d / 2, y - h / 2], [f + d / 2, y - h / 2], [f + d / 2, y + h / 2], [f - d / 2, y + h / 2]], w, x, b); },
  B(o, slot, w, h, d, x, y, f, rx) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x || 0, y, -f); o[slot].push(g); return g; },
  // cilindro a lo largo del arma desde f0 hasta f0+len
  C(o, slot, r, len, f0, y, seg, x, rf) { const g = new THREE.CylinderGeometry(rf || r, r, len, seg || 14); g.rotateX(-Math.PI / 2); g.translate(x || 0, y, -(f0 + len / 2)); o[slot].push(g); return g; },
  // tubo hueco (se ve a través al apuntar): pared exterior, interior y aros en los extremos
  tube(o, slot, ro, ri, len, f0, y) {
    const out = new THREE.CylinderGeometry(ro, ro, len, 18, 1, true); out.rotateX(-Math.PI / 2); out.translate(0, y, -(f0 + len / 2)); o[slot].push(out);
    const inn = new THREE.CylinderGeometry(ri, ri, len, 18, 1, true); inn.rotateX(-Math.PI / 2); inn.translate(0, y, -(f0 + len / 2)); const ix = inn.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } const nn = inn.attributes.normal.array; for (let i = 0; i < nn.length; i++) nn[i] = -nn[i]; o.d.push(inn);
    for (const [ff, sg] of [[f0, 1], [f0 + len, -1]]) { const r = new THREE.RingGeometry(ri, ro, 18); if (sg > 0) r.rotateY(Math.PI); r.translate(0, y, -ff); o[slot].push(r); }
  },
  rail(o, f0, f1, y, lo) { this.R(o, 'd', 0.021, 0.007, f1 - f0, 0, y + 0.0035, (f0 + f1) / 2, 0.0015); if (lo) return; for (let f = f0 + 0.006; f < f1 - 0.004; f += 0.0095) this.B(o, 'd', 0.023, 0.004, 0.0048, 0, y + 0.009, f); },
  grip(o, slot, f, y, k) { // empuñadura de pistola ergonómica con hendiduras para los dedos
    k = k || 1; this.E(o, slot, [[f + 0.012, y], [f - 0.03, y], ['q', f - 0.05, y - 0.03 * k, f - 0.062, y - 0.105 * k], [f - 0.058, y - 0.118 * k], [f - 0.022, y - 0.118 * k], ['q', f - 0.01, y - 0.1 * k, f - 0.016, y - 0.088 * k], ['q', f - 0.006, y - 0.075 * k, f - 0.014, y - 0.062 * k], ['q', f - 0.004, y - 0.045 * k, f - 0.01, y - 0.034 * k], ['q', f + 0.004, y - 0.02, f + 0.012, y]], 0.03, 0, 0.005);
    this.R(o, 'd', 0.031, 0.006, 0.042, 0, y - 0.114 * k, f - 0.04, 0.002);
  },
  guard(o, f, y, len) { // guardamonte y gatillo
    this.E(o, 'd', [[f - 0.004, y], [f + len, y], [f + len, y - 0.004], ['q', f + len - 0.004, y - 0.032, f + len - 0.024, y - 0.032], [f - 0.004, y - 0.032], [f - 0.004, y - 0.027], [f + len - 0.024, y - 0.027], ['q', f + len - 0.008, y - 0.027, f + len - 0.006, y - 0.004], [f - 0.004, y - 0.004]], 0.012, 0, 0.001);
    const c0 = this.cur; this.cur = 'trigger'; this.E(o, 'm', [[f + 0.018, y], [f + 0.024, y], ['q', f + 0.022, y - 0.016, f + 0.012, y - 0.022], ['q', f + 0.016, y - 0.012, f + 0.018, y]], 0.006, 0, 0.0008); this.cur = c0;
    this.pvT = [0, y - 0.002, -(f + 0.02)];
  },
  mag(o, kind, f, y, ml, w) {
    w = w || 0.03;
    if (kind === 'curve') { this.E(o, 'd', [[f + 0.03, y], [f - 0.028, y], ['q', f - 0.035, y - ml * 0.5, f - 0.058, y - ml], [f - 0.002, y - ml - 0.008], ['q', f + 0.022, y - ml * 0.5, f + 0.03, y]], w); this.R(o, 'b', w + 0.004, 0.012, 0.062, 0, y - ml - 0.008, f - 0.03, 0.002); for (let i = 1; i < 4; i++) this.B(o, 'b', w + 0.003, 0.003, 0.04, 0, y - ml * i / 4.2, f - 0.006 - ml * i / 4.2 * 0.38); }
    else if (kind === 'straight') { this.E(o, 'd', [[f + 0.026, y], [f - 0.026, y], [f - 0.032, y - ml], [f + 0.022, y - ml]], w); this.R(o, 'b', w + 0.004, 0.01, 0.058, 0, y - ml - 0.004, f - 0.005, 0.002); this.B(o, 'b', w + 0.003, ml * 0.5, 0.006, 0, y - ml * 0.5, f + 0.012); }
    else if (kind === 'box') { this.R(o, 'd', w + 0.006, ml, 0.07, 0, y - ml / 2, f, 0.003); this.B(o, 'b', w + 0.008, 0.006, 0.072, 0, y - ml + 0.004, f); }
    else if (kind === 'drum') { const g = new THREE.CylinderGeometry(0.062, 0.062, 0.05, 20); g.rotateZ(Math.PI / 2); g.translate(0, y - 0.07, -f); o.d.push(g); const r = new THREE.CylinderGeometry(0.045, 0.045, 0.056, 20); r.rotateZ(Math.PI / 2); r.translate(0, y - 0.07, -f); o.b.push(r); this.R(o, 'd', 0.03, 0.03, 0.05, 0, y - 0.01, f, 0.002); this.B(o, 'n', 0.058, 0.004, 0.03, 0, y - 0.07, f); }
  },
  sight(o, kind, f, H, lo) {
    { // elevador: la ventana de la mira queda por encima de todo lo que tenga delante (cargador superior, asa, cubierta...)
      const bot = { dot: 0.0275, holo: 0.028, scope: 0.022, bigscope: 0.022 }[kind] || 0.022; let top = -1;
      for (const k of ['a', 'b', 'd', 'm', 'n']) for (const g of o[k]) { if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (bb.min.z < -(f + 0.035) && bb.min.x < 0.016 && bb.max.x > -0.016) top = Math.max(top, bb.max.y); }
      const need = top + 0.003 - (H + bot); if (need > 0.0005) { this.R(o, 'd', 0.026, need + 0.006, 0.05, 0, H + need / 2 - 0.002, f, 0.002); H += need; }
    }
    if (kind === 'dot') { this.R(o, 'd', 0.03, 0.026, 0.05, 0, H + 0.013, f, 0.002); this.tube(o, 'd', 0.019, 0.0165, 0.055, f - 0.03, H + 0.044); this.C(o, 'g', 0.0165, 0.002, f + 0.02, H + 0.044, 16); { const rg = new THREE.RingGeometry(0.0165, 0.0195, 18); rg.translate(0, H + 0.044, -(f + 0.025)); o.n.push(rg); } { const d = new THREE.CircleGeometry(0.0021, 16); d.translate(0, H + 0.044, -(f + 0.016)); o.r.push(d); } return H + 0.044; }
    if (kind === 'holo') { this.R(o, 'd', 0.036, 0.028, 0.075, 0, H + 0.014, f, 0.002); this.R(o, 'd', 0.006, 0.042, 0.06, -0.02, H + 0.046, f, 0.0015); this.R(o, 'd', 0.006, 0.042, 0.06, 0.02, H + 0.046, f, 0.0015); this.R(o, 'b', 0.046, 0.008, 0.066, 0, H + 0.07, f, 0.002); this.B(o, 'g', 0.034, 0.028, 0.002, 0, H + 0.048, f + 0.025); { const d = new THREE.CircleGeometry(0.0017, 16); d.translate(0, H + 0.048, -(f + 0.022)); o.r.push(d); const t = new THREE.TorusGeometry(0.0075, 0.0008, 4, 32); t.translate(0, H + 0.048, -(f + 0.022)); o.r.push(t); } return H + 0.048; }
    if (kind === 'scope' || kind === 'bigscope') {
      const r = kind === 'scope' ? 0.02 : 0.025, L = kind === 'scope' ? 0.2 : 0.27, y = H + r + 0.022;
      this.C(o, 'd', r, L, f - L / 2, y, 18); this.C(o, 'd', r * 1.45, 0.05, f + L / 2 - 0.05, y, 18, 0, r * 1.5); this.C(o, 'd', r * 1.3, 0.04, f - L / 2 - 0.01, y, 18, 0, r * 1.15);
      this.C(o, 'b', r * 1.15, 0.035, f - 0.02, y, 16); this.C(o, 'g', r * 1.3, 0.003, f + L / 2 - 0.004, y, 18); this.C(o, 'n', r * 1.48, 0.006, f + L / 2 - 0.012, y, 18);
      if (!lo) { const t = new THREE.CylinderGeometry(0.008, 0.008, 0.02, 10); t.translate(0, y + r + 0.01, -(f - 0.02)); o.d.push(t); const s = new THREE.CylinderGeometry(0.008, 0.008, 0.02, 10); s.rotateZ(Math.PI / 2); s.translate(r + 0.01, y, -(f - 0.02)); o.d.push(s); }
      for (const ff of [f - L * 0.3, f + L * 0.25]) this.R(o, 'd', 0.026, r + 0.02, 0.018, 0, H + (r + 0.02) / 2, ff, 0.002);
      return y;
    }
    // miras de hierro plegables
    this.R(o, 'd', 0.026, 0.01, 0.016, 0, H + 0.005, f - 0.1, 0.002); for (const sx of [-1, 1]) this.B(o, 'd', 0.0064, 0.02, 0.012, sx * 0.0079, H + 0.018, f - 0.1);
    return H + 0.026;
  },
  muzzle(o, kind, f, y, r, lo) {
    if (kind === 'brake') { this.R(o, 'd', r * 3.2, r * 3, 0.06, 0, y, f + 0.03, 0.003); if (!lo) for (let i = 0; i < 3; i++) this.B(o, 'b', r * 3.3, r * 1.6, 0.006, 0, y, f + 0.012 + i * 0.016); return f + 0.06; }
    if (kind === 'comp') { this.C(o, 'd', r * 1.6, 0.055, f, y, 12); if (!lo) for (let i = 0; i < 3; i++) this.B(o, 'b', 0.006, r * 3.4, 0.008, 0, y + 0.004, f + 0.015 + i * 0.013); return f + 0.055; }
    if (kind === 'flash') { this.C(o, 'd', r * 1.6, 0.05, f, y, 8); this.C(o, 'b', r * 1.2, 0.012, f + 0.05, y, 8); return f + 0.062; }
    if (kind === 'can') { this.C(o, 'd', r * 2.4, 0.14, f - 0.02, y, 18); this.C(o, 'b', r * 2.5, 0.012, f + 0.03, y, 18); this.C(o, 'n', r * 2.45, 0.004, f + 0.06, y, 18); return f + 0.12; }
    return f;
  },
  // ---------------- fusiles, subfusiles, escopetas, francotiradores ----------------
  rifle(p, o, ud, lo) {
    const H = p.H, W = p.w || 0.046, r0 = p.bull ? -0.34 : -0.075, r1 = r0 + p.rl, up = p.up || 'flat';
    // receptor inferior con brocal del cargador
    const mf = p.bull ? r0 + 0.07 : 0.07;
    this.E(o, 'a', p.bull ? [[r0, 0.0], [r1, 0.0], [r1, H * 0.5], [r0, H * 0.5]] : [[r0 + 0.01, 0.002], [mf - 0.035, 0.0], [mf - 0.035, -0.018], [mf + 0.035, -0.02], [mf + 0.038, 0.0], [r1 - 0.02, 0.0], [r1, H * 0.45], [r0, H * 0.45], [r0, 0.02]], W * 0.94);
    // receptor superior
    const top = up === 'curve' ? [[r0, H * 0.42], [r1, H * 0.42], [r1, H * 0.78], ['q', r1 - 0.01, H, r1 - 0.06, H], [r0 + 0.05, H], ['q', r0, H, r0, H * 0.72]]
      : up === 'hump' ? [[r0, H * 0.42], [r1, H * 0.42], [r1, H * 0.86], [r1 - 0.03, H * 0.92], ['q', (r0 + r1) / 2, H * 1.08, r0 + 0.02, H * 0.9], [r0, H * 0.7]]
      : [[r0, H * 0.42], [r1, H * 0.42], [r1, H * 0.9], [r1 - 0.008, H * 0.95], [r0 + 0.006, H * 0.95], [r0, H * 0.88]];
    this.E(o, 'a', top, W);
    // puerta de eyección, palanca de carga, tope de cierre y pasador
    this.R(o, 'd', 0.004, H * 0.22, 0.07, W / 2 + 0.001, H * 0.66, (r0 + r1) / 2 + 0.02, 0.001);
    // cierre (se ve por la ventana y va atrás en cada disparo) y palanca de carga (se tira al final de la recarga)
    this.cur = 'bolt'; this.B(o, 'm', 0.003, 0.012, 0.05, W / 2 + 0.0035, H * 0.66, (r0 + r1) / 2 + 0.02); this.B(o, 'm', 0.003, 0.004, 0.06, W / 2 + 0.003, H * 0.55, (r0 + r1) / 2 + 0.02);
    this.cur = 'handle';
    if (p.extra === 'boltk') { // cerrojo manual: maneta con bola a la derecha (gira y va atrás tras cada disparo)
      const hz = r0 + 0.045; this.C(o, 'm', 0.006, 0.022, hz - 0.011, H * 0.72, 10, W / 2 + 0.002); const kb = new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8); kb.rotateZ(Math.PI / 2); kb.translate(W / 2 + 0.02, H * 0.72, -hz); o.m.push(kb); const ball = new THREE.SphereGeometry(0.011, 10, 8); ball.translate(W / 2 + 0.042, H * 0.68, -hz); o.d.push(ball);
      ud.pv.handle = [W / 2, H * 0.72, -hz]; ud.boltAction = true;
    } else if (!p.bull) { this.R(o, 'b', 0.03, 0.01, 0.03, 0, H * 0.95, r0 + 0.012, 0.002); this.R(o, 'b', 0.008, 0.012, 0.014, W / 2 + 0.004, H * 0.6, r0 + 0.025, 0.002); } else this.R(o, 'b', 0.008, 0.012, 0.02, W / 2 + 0.004, H * 0.75, r1 - 0.06, 0.002);
    this.cur = 'body'; ud.port = [W / 2 + 0.006, H * 0.66, -((r0 + r1) / 2 + 0.02)];
    if (!lo) for (const ff of [r0 + 0.03, mf + 0.04]) { const pin = new THREE.CylinderGeometry(0.004, 0.004, W + 0.004, 8); pin.rotateZ(Math.PI / 2); pin.translate(0, H * 0.22, -ff); o.m.push(pin); }
    // raíl superior
    if (up === 'flat') this.rail(o, r0 + 0.01, r1 - 0.005, H * 0.95, lo);
    // guardamanos
    const h0 = r1, h1 = r1 + p.hg, hy0 = H * 0.06, hy1 = H * 0.92, hs = p.hgs || 'mlok';
    if (p.hg > 0) {
      if (hs === 'slim') this.E(o, 'b', [[h0, hy0 + 0.006], [h1 - 0.01, hy0 + 0.006], ['q', h1, hy0 + 0.008, h1, hy0 + 0.02], [h1, hy1 - 0.012], [h1 - 0.015, hy1], [h0, hy1]], W * 0.88);
      else if (hs === 'shroud') { this.E(o, 'b', [[h0, hy0], [h1 - 0.03, hy0], ['q', h1, hy0, h1, hy0 + 0.03], [h1, hy1 - 0.02], [h1 - 0.02, hy1], [h0, hy1]], W * 1.06); if (!lo) for (let i = 0; i < 5; i++) this.R(o, 'd', W * 1.08, 0.012, 0.022, 0, H * 0.5, h0 + 0.03 + i * (p.hg - 0.07) / 4, 0.002); }
      else { this.E(o, 'b', [[h0, hy0], [h1 - 0.006, hy0], [h1, hy0 + 0.008], [h1, hy1 - 0.006], [h1 - 0.006, hy1], [h0, hy1]], W * 0.96);
        const n = Math.max(2, Math.floor(p.hg / 0.05)); if (!lo) for (let i = 0; i < n; i++) { const ff = h0 + 0.025 + i * (p.hg - 0.05) / Math.max(1, n - 1); for (const sx of [-1, 1]) this.R(o, 'd', 0.004, 0.009, 0.026, sx * (W * 0.48), H * 0.45, ff, 0.0015); this.R(o, 'd', 0.02, 0.004, 0.026, 0, hy0 - 0.001, ff, 0.0015); }
        if (hs === 'quad') { this.rail(o, h0, h1 - 0.01, hy1 - 0.002, lo); for (const sx of [-1, 1]) this.R(o, 'd', 0.006, 0.014, p.hg * 0.6, sx * W * 0.5, H * 0.45, h0 + p.hg * 0.45, 0.0015); } }
      if (up === 'flat' && hs !== 'quad') this.rail(o, h0, h1 - 0.01, hy1 - 0.002, lo);
      // franjas de neón laterales
      for (const sx of [-1, 1]) this.B(o, 'n', 0.003, 0.004, p.hg * 0.5, sx * (W * 0.5 + 0.002), H * 0.28, h0 + p.hg * 0.5);
    }
    // cañón, bloque de gases y bocacha
    const by = H * 0.52, br = p.brl || 0.011, bf = h1 - 0.02; this.C(o, 'm', br, p.bar + 0.03, bf, by, 14);
    if (p.bar > 0.06) this.R(o, 'd', 0.022, 0.026, 0.024, 0, by + 0.003, bf + 0.035, 0.002);
    const mend = this.muzzle(o, p.muz, bf + p.bar + 0.02, by, br, lo); ud.muzzleZ = -mend - 0.01; ud.muzzleY = by;
    // culata
    const sl = p.sl || 0, sy = H * 0.48;
    if (p.stock === 'ar' && !p.bull) { this.C(o, 'd', 0.016, sl, r0 - sl, sy, 14); this.E(o, 'b', [[r0 - sl * 0.55, sy + 0.028], [r0 - sl - 0.012, sy + 0.032], [r0 - sl - 0.016, sy - 0.1], ['q', r0 - sl - 0.012, sy - 0.11, r0 - sl + 0.012, sy - 0.11], ['q', r0 - sl * 0.55, sy - 0.06, r0 - sl * 0.45, sy - 0.02]], 0.04); this.R(o, 'd', 0.042, 0.136, 0.012, 0, sy - 0.04, r0 - sl - 0.012, 0.003); }
    else if (p.stock === 'fixed') { this.E(o, 'b', [[r0 + 0.004, H * 0.9], [r0 - sl, H * 0.72], [r0 - sl, -0.07], [r0 - sl + 0.03, -0.075], ['q', r0 - sl * 0.4, -0.03, r0 - 0.004, H * 0.12]], 0.04); this.R(o, 'd', 0.042, H * 0.72 + 0.075, 0.012, 0, (H * 0.72 - 0.075) / 2 + 0.0, r0 - sl - 0.004, 0.003); this.R(o, 'a', 0.044, 0.016, sl * 0.55, 0, H * 0.82, r0 - sl * 0.4, 0.004); }
    else if (p.stock === 'skel') { this.E(o, 'b', [[r0, H * 0.86], [r0 - sl, H * 0.7], [r0 - sl, -0.07], [r0 - sl + 0.022, -0.07], [r0 - sl + 0.022, H * 0.5], [r0, H * 0.58]], 0.03); this.E(o, 'b', [[r0, H * 0.2], [r0 - sl + 0.022, -0.05], [r0 - sl + 0.022, -0.028], [r0, H * 0.34]], 0.028); this.R(o, 'd', 0.034, H * 0.7 + 0.075, 0.012, 0, (H * 0.7 - 0.075) / 2, r0 - sl - 0.004, 0.003); }
    else if (p.stock === 'fold') { this.C(o, 'd', 0.007, sl, r0 - sl, sy + 0.012, 8, 0.012); this.C(o, 'd', 0.007, sl, r0 - sl, sy - 0.04, 8, 0.012); this.R(o, 'b', 0.03, 0.08, 0.014, 0.012, sy - 0.014, r0 - sl, 0.003); }
    else if (p.stock === 'chassis') { this.E(o, 'b', [[r0, H * 0.9], [r0 - sl, H * 0.86], [r0 - sl, -0.08], [r0 - sl + 0.03, -0.08], [r0 - sl * 0.5, -0.02], [r0 - sl * 0.3, -0.02], [r0, H * 0.1]], 0.042); this.R(o, 'a', 0.044, 0.024, sl * 0.5, 0, H + 0.006, r0 - sl * 0.55, 0.005); this.R(o, 'd', 0.046, H * 0.86 + 0.08, 0.014, 0, (H * 0.86 - 0.08) / 2, r0 - sl - 0.005, 0.003); }
    if (p.bull) { this.R(o, 'd', 0.05, 0.14, 0.016, 0, H * 0.32, r0 - 0.008, 0.004); this.E(o, 'a', [[r0, H * 0.9], [r0 + 0.12, H], [r0 + 0.12, H * 0.5], [r0, H * 0.5]], W * 1.02); }
    ud.stockLen = p.bull ? 0.32 : sl;
    // empuñadura, guardamonte, cargador
    const gf = p.bull ? 0.0 : 0.0; this.grip(o, 'd', gf, 0.0); this.guard(o, gf, 0.0, 0.058); ud.pv.trigger = this.pvT;
    if (p.bull) this.R(o, 'a', W * 0.9, 0.02, 0.16, 0, -0.005, 0.05, 0.004);
    const mag = p.mag || 'straight';
    if (mag === 'top') { this.R(o, 'd', 0.036, 0.034, p.ml, 0, H + 0.02, r1 - p.ml / 2 - 0.02, 0.004); this.B(o, 'n', 0.038, 0.004, p.ml * 0.6, 0, H + 0.03, r1 - p.ml / 2 - 0.02); }
    else if (mag === 'tube') { this.C(o, 'm', 0.017, p.ml, r1 - 0.04, H * 0.14, 14); }
    else { this.cur = 'mag'; this.mag(o, mag, p.bull ? r0 + 0.07 : mf, p.bull ? 0.0 : -0.018, p.ml, 0.028); this.cur = 'body'; ud.pv.mag = [0, p.bull ? 0.0 : -0.018, -(p.bull ? r0 + 0.07 : mf)]; }
    // dónde está el cargador (lo usa la mano izquierda al recargar)
    ud.magKind = mag; ud.magF = mag === 'top' ? r1 - p.ml / 2 - 0.02 : mag === 'tube' ? r1 - 0.1 : p.bull ? r0 + 0.07 : mf; ud.magY = mag === 'top' ? H + 0.04 : mag === 'tube' ? -0.01 : p.bull ? 0.0 : -0.018; ud.magL = mag === 'top' || mag === 'tube' ? 0.02 : p.ml;
    // extras
    if (p.extra === 'pump') { this.cur = 'pump'; this.E(o, 'b', [[r1 + 0.02, -0.01], [r1 + 0.2, -0.01], [r1 + 0.2, H * 0.38], [r1 + 0.02, H * 0.38]], 0.05, 0, 0.006); if (!lo) for (let i = 0; i < 6; i++) this.B(o, 'd', 0.052, 0.003, 0.004, 0, H * 0.1 + i * 0.008, r1 + 0.05 + i * 0.02); } this.cur = 'body';
    if (p.extra === 'bipod') { for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8); g.rotateX(-Math.PI / 2 + 0.35); g.translate(sx * 0.014, by - 0.06, -(bf - 0.06)); o.m.push(g); } this.R(o, 'd', 0.03, 0.016, 0.03, 0, by - 0.018, bf + 0.01, 0.002); }
    if (p.extra === 'carry') { this.E(o, 'b', [[r0 + 0.02, H * 0.95], [r0 + 0.04, H + 0.045], [r1 - 0.06, H + 0.045], [r1 - 0.04, H * 0.95], [r1 - 0.06, H * 0.95], [r1 - 0.07, H + 0.028], [r0 + 0.06, H + 0.028], [r0 + 0.05, H * 0.95]], 0.02); }
    if (p.extra === 'vfg') { this.E(o, 'd', [[h0 + 0.05, hy0], [h0 + 0.09, hy0], [h0 + 0.085, hy0 - 0.075], [h0 + 0.06, hy0 - 0.078]], 0.028, 0, 0.005); }
    if (p.extra === 'belt' && !lo) for (let i = 0; i < 6; i++) this.R(o, 'm', 0.014, 0.018, 0.01, -W / 2 - 0.008, -0.02 - i * 0.012, mf - 0.03 + i * 0.012, 0.002);
    if (p.extra === 'fins' && !lo) for (let i = 0; i < 3; i++) this.B(o, 'n', W + 0.012, 0.004, 0.016, 0, H * (0.3 + i * 0.18), r1 - 0.04 - i * 0.02);
    // franja de neón en el receptor y mira
    for (const sx of [-1, 1]) this.B(o, 'n', 0.003, 0.004, (r1 - r0) * 0.55, sx * (W / 2 + 0.002), H * 0.36, (r0 + r1) / 2 - 0.01);
    const sf = p.bull ? r0 + 0.2 : (r0 + r1) / 2 - 0.005; ud.sightY = this.sight(o, p.sight, sf, up === 'flat' ? H * 0.95 + 0.009 : H, lo); ud.sightKind = p.sight || 'iron'; ud.sightZ = p.sight === 'dot' || p.sight === 'holo' ? -(sf + 0.025) : p.sight === 'scope' || p.sight === 'bigscope' ? -sf : -(sf - 0.1);
    if (p.sight === 'iron') { const fp = p.hg > 0 ? h1 - 0.03 : r1 + 0.1; this.B(o, 'd', 0.0078, 0.034, 0.008, 0, ud.sightY - 0.016, fp); this.B(o, 'n', 0.0056, 0.0056, 0.003, 0, ud.sightY - 0.0004, fp - 0.0055); }
    // puntos de agarre para las manos
    const fz = p.extra === 'pump' ? r1 + 0.11 : p.extra === 'vfg' ? h0 + 0.07 : p.hg > 0 ? h0 + Math.min(0.12, p.hg * 0.5) : r1 - 0.03;
    ud.leftZ = -fz; ud.leftY = p.extra === 'vfg' ? hy0 - 0.04 : p.extra === 'pump' ? -0.012 : hy0 - 0.012; ud.foreKind = p.extra === 'vfg' ? 'vert' : 'under'; ud.foreW = p.extra === 'pump' ? 0.05 : W;
    ud.gripY = -0.055; ud.gripZ = 0.028;
  },
  // ---------------- pistolas ----------------
  pistol(p, o, ud, lo) {
    const H = p.H, T = 0.032, L = p.L, s0 = -0.065, s1 = s0 + L, auto = p.style === 'auto';
    // corredera con estrías y ventana de eyección (pieza móvil: va atrás en cada disparo)
    this.cur = 'slide';
    this.E(o, 'a', [[s0, H * 0.48], [s1, H * 0.48], [s1, H * 0.86], [s1 - 0.012, H], [s0 + 0.008, H], [s0, H * 0.88]], T);
    if (!lo) for (let i = 0; i < 6; i++) { this.B(o, 'd', T + 0.002, H * 0.36, 0.0025, 0, H * 0.72, s0 + 0.01 + i * 0.0065); this.B(o, 'd', T + 0.002, H * 0.3, 0.0025, 0, H * 0.74, s1 - 0.02 - i * 0.0065); }
    this.R(o, 'd', 0.003, H * 0.22, 0.04, T / 2 + 0.001, H * 0.8, s0 + L * 0.45, 0.001);
    this.cur = 'body'; ud.port = [T / 2 + 0.004, H * 0.8, -(s0 + L * 0.45)];
    // armazón con raíl y guardamonte
    this.E(o, 'b', [[s0 + 0.004, 0.0], [s1 - 0.02, 0.0], [s1 - 0.012, H * 0.12], [s1 - 0.012, H * 0.48], [s0 + 0.002, H * 0.48]], T * 0.92);
    if (!lo) for (let i = 0; i < 3; i++) this.B(o, 'd', T * 0.95, 0.003, 0.004, 0, H * 0.02, s1 - 0.03 - i * 0.008);
    this.guard(o, 0.0, 0.002, 0.05); ud.pv.trigger = this.pvT;
    // empuñadura con textura
    this.E(o, 'd', [[0.006, 0.002], [-0.034, 0.002], ['q', -0.05, -0.03, -0.068, -0.098], [-0.062, -0.108], [-0.028, -0.108], ['q', -0.02, -0.08, -0.008, -0.05], ['q', -0.002, -0.02, 0.006, 0.002]], T * 0.94, 0, 0.005);
    if (!lo) for (let i = 0; i < 5; i++) this.B(o, 'b', T * 0.96 + 0.002, 0.003, 0.03, 0, -0.03 - i * 0.014, -0.04 + i * 0.004);
    // cargador (dentro de la empuñadura; se ve al sacarlo)
    this.cur = 'mag'; this.R(o, 'b', T * 0.98, 0.008, 0.04, 0, -0.105, -0.043, 0.002); this.B(o, 'd', T * 0.78, 0.1, 0.026, 0, -0.055, -0.03, -0.3); this.B(o, 'm', T * 0.6, 0.006, 0.02, 0, -0.004, -0.016, -0.3); this.cur = 'body'; ud.pv.mag = [0, -0.004, 0.018];
    // cañón, miras y neón
    this.C(o, 'm', 0.0075, 0.016, s1 - 0.01, H * 0.73, 12); this.C(o, 'd', 0.0045, 0.004, s1 + 0.005, H * 0.73, 10);
    this.cur = 'slide';
    this.B(o, 'd', 0.0046, 0.0098, 0.006, 0, H + 0.0049, s1 - 0.016); this.B(o, 'n', 0.0036, 0.0036, 0.0026, 0, H + 0.0074, s1 - 0.0195); for (const sx of [-1, 1]) this.B(o, 'd', 0.0058, 0.0098, 0.006, sx * 0.0065, H + 0.0049, s0 + 0.012); this.B(o, 'd', 0.0188, 0.0026, 0.006, 0, H + 0.0013, s0 + 0.012);
    for (const sx of [-1, 1]) this.B(o, 'n', 0.002, 0.004, L * 0.5, sx * (T / 2 + 0.002), H * 0.6, s0 + L * 0.5);
    let sy = H + 0.0074;
    if (p.sight === 'reflex') { this.R(o, 'd', 0.026, 0.008, 0.032, 0, H + 0.004, s0 + 0.035, 0.002); for (const sx of [-1, 1]) this.B(o, 'd', 0.0035, 0.03, 0.008, sx * 0.0125, H + 0.022, s0 + 0.046); this.B(o, 'd', 0.0285, 0.0035, 0.024, 0, H + 0.0355, s0 + 0.038); this.B(o, 'g', 0.02, 0.018, 0.002, 0, H + 0.02, s0 + 0.048); { const d = new THREE.CircleGeometry(0.0016, 16); d.translate(0, H + 0.022, -(s0 + 0.046)); o.r.push(d); } sy = H + 0.022; }
    this.cur = 'body';
    if (auto) { this.R(o, 'd', 0.03, 0.03, 0.05, 0, H * 0.73, s1 + 0.025, 0.004); for (let i = 0; i < 3; i++) this.B(o, 'b', 0.032, 0.004, 0.006, 0, H * 0.73 + 0.012, s1 + 0.01 + i * 0.012); this.R(o, 'd', 0.026, 0.07, 0.03, 0, -0.14, -0.055, 0.003); this.B(o, 'n', 0.028, 0.004, 0.028, 0, -0.17, -0.055); this.E(o, 'b', [[s1 - 0.05, 0], [s1 - 0.025, 0], [s1 - 0.03, -0.06], [s1 - 0.045, -0.06]], 0.024, 0, 0.004); }
    ud.muzzleZ = -(s1 + (auto ? 0.05 : 0.01)) - 0.01; ud.muzzleY = H * 0.73; ud.sightY = sy; ud.leftZ = -0.0; ud.leftY = -0.07; ud.gripY = -0.05; ud.gripZ = 0.026; ud.stockLen = 0; ud.pistol = true;
  },
  revolver(p, o, ud, lo) {
    const H = p.H, T = 0.034;
    this.E(o, 'a', [[-0.05, 0.004], [0.06, 0.004], [0.065, H * 0.95], [0.04, H * 1.04], [-0.025, H * 1.04], [-0.058, H * 0.7]], T);
    this.cur = 'cyl'; const cy = new THREE.CylinderGeometry(0.031, 0.031, 0.058, 12); cy.rotateX(-Math.PI / 2); cy.translate(0, H * 0.5, -0.025); o.d.push(cy);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, g = new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6); g.rotateX(-Math.PI / 2); g.translate(Math.cos(a) * 0.031, H * 0.5 + Math.sin(a) * 0.031, -0.025); o.b.push(g); }
    this.cur = 'body'; ud.pv.cyl = [0, H * 0.5, -0.025];
    this.C(o, 'm', 0.011, p.bar, 0.06, H * 0.74, 14); this.E(o, 'a', [[0.06, H * 0.5], [0.06 + p.bar, H * 0.56], [0.06 + p.bar, H * 0.9], [0.06, H * 0.98]], T * 0.66);
    this.B(o, 'n', 0.002, 0.005, p.bar * 0.8, T * 0.34, H * 0.72, 0.06 + p.bar * 0.5); this.B(o, 'n', 0.002, 0.005, p.bar * 0.8, -T * 0.34, H * 0.72, 0.06 + p.bar * 0.5);
    this.R(o, 'd', 0.0045, 0.014, 0.008, 0, H * 1.04 + 0.006, 0.05 + p.bar, 0.001); this.B(o, 'n', 0.003, 0.003, 0.003, 0, H * 1.04 + 0.0105, 0.05 + p.bar - 0.0055); for (const sx of [-1, 1]) this.B(o, 'd', 0.0055, 0.016, 0.014, sx * 0.0056, H * 1.04 + 0.005, -0.05);
    this.guard(o, -0.01, 0.004, 0.05); ud.pv.trigger = this.pvT;
    this.E(o, 'b', [[-0.02, 0.006], [-0.056, 0.002], ['q', -0.07, -0.04, -0.094, -0.098], [-0.084, -0.108], [-0.046, -0.104], ['q', -0.034, -0.06, -0.02, 0.006]], T * 0.95, 0, 0.006);
    ud.muzzleZ = -(0.06 + p.bar) - 0.02; ud.muzzleY = H * 0.74; ud.sightY = H * 1.04 + 0.0105; ud.leftZ = 0.0; ud.leftY = -0.07; ud.gripY = -0.05; ud.gripZ = 0.05; ud.stockLen = 0; ud.pistol = true;
  },
  spec: {
    kestrel: { k: 'rifle', H: 0.074, rl: 0.25, up: 'flat', hg: 0.26, hgs: 'mlok', bar: 0.09, muz: 'brake', stock: 'ar', sl: 0.2, mag: 'curve', ml: 0.15, sight: 'dot' },
    bastion: { k: 'rifle', H: 0.08, rl: 0.27, up: 'hump', hg: 0.22, hgs: 'shroud', bar: 0.14, muz: 'comp', stock: 'fixed', sl: 0.24, mag: 'curve', ml: 0.16, sight: 'iron' },
    tempestad: { k: 'rifle', bull: true, H: 0.09, rl: 0.5, up: 'curve', hg: 0.14, hgs: 'slim', bar: 0.08, muz: 'can', mag: 'box', ml: 0.1, sight: 'holo' },
    saeta: { k: 'rifle', H: 0.074, rl: 0.24, up: 'flat', hg: 0.3, hgs: 'quad', bar: 0.08, muz: 'flash', stock: 'ar', sl: 0.21, mag: 'straight', ml: 0.13, sight: 'holo', extra: 'fins' },
    martillo: { k: 'rifle', H: 0.082, rl: 0.28, up: 'flat', hg: 0.3, hgs: 'mlok', bar: 0.16, muz: 'brake', stock: 'fixed', sl: 0.24, mag: 'box', ml: 0.1, sight: 'dot', extra: 'vfg' },
    vibora: { k: 'rifle', H: 0.08, rl: 0.2, up: 'curve', hg: 0.1, hgs: 'slim', bar: 0.04, muz: 'can', stock: 'fold', sl: 0.2, mag: 'straight', ml: 0.18, sight: 'dot' },
    colibri: { k: 'rifle', H: 0.1, rl: 0.24, up: 'curve', hg: 0.08, hgs: 'slim', bar: 0.04, muz: 'flash', stock: 'none', mag: 'top', ml: 0.2, sight: 'holo', extra: 'vfg' },
    trueno: { k: 'rifle', H: 0.072, rl: 0.24, up: 'flat', hg: 0, bar: 0.36, brl: 0.018, muz: 'none', stock: 'fixed', sl: 0.25, mag: 'tube', ml: 0.3, sight: 'iron', extra: 'pump' },
    yunque: { k: 'rifle', H: 0.09, rl: 0.26, up: 'hump', hg: 0.16, hgs: 'shroud', bar: 0.14, brl: 0.02, muz: 'brake', stock: 'skel', sl: 0.21, mag: 'drum', ml: 0.1, sight: 'dot' },
    lince: { k: 'rifle', H: 0.074, rl: 0.27, up: 'flat', hg: 0.32, hgs: 'mlok', bar: 0.2, muz: 'comp', stock: 'chassis', sl: 0.25, mag: 'straight', ml: 0.1, sight: 'scope' },
    aguijon: { k: 'rifle', H: 0.08, rl: 0.3, up: 'flat', hg: 0.34, hgs: 'quad', bar: 0.36, brl: 0.014, muz: 'brake', stock: 'chassis', sl: 0.28, mag: 'box', ml: 0.08, sight: 'bigscope', extra: 'bipod' },
    goliat: { k: 'rifle', H: 0.1, rl: 0.32, up: 'flat', hg: 0.26, hgs: 'shroud', bar: 0.2, brl: 0.018, muz: 'flash', stock: 'fixed', sl: 0.24, mag: 'drum', ml: 0.15, sight: 'holo', extra: 'carry' },
    pnueve: { k: 'pistol', L: 0.19, H: 0.042, style: 'slab', sight: 'iron' },
    silbido: { k: 'pistol', L: 0.2, H: 0.046, style: 'auto', sight: 'reflex' },
    cobre: { k: 'revolver', H: 0.05, bar: 0.15 },
  },
  build(wid, lo) {
    const key = wid + (lo ? '_lo' : ''); if (this.geo[key]) return this.geo[key];
    // el arma se construye por piezas (fase 4): cuerpo y piezas móviles (cargador, cierre/corredera, bomba, gatillo, tambor);
    // cada pieza se une por material para no multiplicar las llamadas de dibujo
    const sp = this.spec[wid] || this.spec.kestrel, PT = {}, ud = { pv: {} }; this.lo = !!lo; this.cur = 'body';
    const slot = n => PT[n] || (PT[n] = { a: [], b: [], d: [], m: [], n: [], g: [], r: [] }), o = {};
    for (const k of ['a', 'b', 'd', 'm', 'n', 'g', 'r']) Object.defineProperty(o, k, { get: () => slot(this.cur)[k] });
    if (sp.k === 'pistol') this.pistol(sp, o, ud, lo); else if (sp.k === 'revolver') this.revolver(sp, o, ud, lo); else this.rifle(sp, o, ud, lo);
    this.lo = false; this.cur = 'body'; const U = THREE.BufferGeometryUtils, all = {};
    for (const pn in PT) { const M = all[pn] = {}; for (const k in PT[pn]) { if (!PT[pn][k].length) continue; const gs = PT[pn][k].map(g => { let n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; }); M[k] = U.mergeBufferGeometries(gs); gs.forEach(g => g.dispose()); } }
    // proyección lateral para la librea (u a lo largo del arma, v en altura), común a todas las piezas
    let z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (const pn in all) for (const k in all[pn]) { const p = all[pn][k].attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); if (z < z0) z0 = z; if (z > z1) z1 = z; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    for (const pn in all) for (const k of ['a', 'b']) { const g = all[pn][k]; if (!g) continue; const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (z1 - p.getZ(i)) / (z1 - z0), (p.getY(i) - y0) / (y1 - y0)); uv.needsUpdate = true; }
    // cada pieza móvil se centra en su pivote (el grupo se coloca en el pivote y se anima desde ahí)
    const parts = {}; for (const pn in all) { if (pn === 'body') continue; const pv = ud.pv[pn] || [0, 0, 0]; for (const k in all[pn]) all[pn][k].translate(-pv[0], -pv[1], -pv[2]); parts[pn] = { merged: all[pn], pv }; }
    const merged = all.body || {}; for (const pn in all) for (const k in all[pn]) all[pn][k].computeBoundingSphere();
    return (this.geo[key] = { merged, parts, ud, len: z1 - z0 });
  },
  // librea pintada: base, bandas, galones, textos y desgaste; estilo según el aspecto
  livery(wid, skin, c) {
    const key = wid + '|' + skin; if (this.tex[key]) return this.tex[key]; const W = 512, Hh = 128, SS = GUN.texScale || 2, cv = document.createElement('canvas'); cv.width = W * SS; cv.height = Hh * SS; const x = cv.getContext('2d'); x.scale(SS, SS); // se dibuja en 512×128 y se guarda al doble (nítida de cerca)
    let sd = 7; for (const ch of key) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    x.fillStyle = c[0]; x.fillRect(0, 0, W, Hh);
    const st = { tigre: 'tiger', digital: 'pixel', selva: 'blot', arena: 'blot', artico: 'blot', magma: 'flow', vacio: 'flow', neon: 'grid', aurora: 'grad', cobalto: 'chev', carmesi: 'chev', oro: 'shine', fantasma: 'grid' }[skin] || (skin === 'base' ? ['band', 'chev', 'split'][(wid.length + wid.charCodeAt(0)) % 3] : 'band');
    if (st === 'band' || st === 'split') { x.fillStyle = c[1]; x.beginPath(); const a = Hh * (0.5 + R() * 0.15); x.moveTo(0, Hh); x.lineTo(0, a); x.lineTo(W * 0.42, a); x.lineTo(W * 0.48, a + 18); x.lineTo(W, a + 18); x.lineTo(W, Hh); x.fill(); if (st === 'split') { x.fillRect(W * 0.62, 0, W * 0.38, Hh); x.fillStyle = c[0]; x.beginPath(); x.moveTo(W * 0.62, 0); x.lineTo(W * 0.7, 0); x.lineTo(W * 0.62, Hh * 0.6); x.fill(); } }
    if (st === 'chev') { x.fillStyle = c[1]; for (let i = 0; i < 4; i++) { const px = W * 0.25 + i * 26; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 14, 0); x.lineTo(px + 34, Hh / 2); x.lineTo(px + 14, Hh); x.lineTo(px, Hh); x.lineTo(px + 20, Hh / 2); x.fill(); } }
    if (st === 'tiger') { x.fillStyle = c[1]; for (let i = 0; i < 22; i++) { const px = R() * W, w = 6 + R() * 10; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + (R() - 0.5) * 40, Hh * 0.5, px + (R() - 0.5) * 30, Hh * (0.5 + R() * 0.5)); x.lineTo(px + w, Hh * 0.4); x.lineTo(px + w * 0.6, 0); x.fill(); } }
    if (st === 'pixel') { for (let i = 0; i < 260; i++) { x.fillStyle = [c[1], c[2], c[0]][(R() * 3) | 0]; x.fillRect(((R() * W) / 8 | 0) * 8, ((R() * Hh) / 8 | 0) * 8, 8 * (1 + (R() * 3 | 0)), 8 * (1 + (R() * 2 | 0))); } }
    if (st === 'blot') { for (let i = 0; i < 40; i++) { x.fillStyle = [c[1], c[2]][i % 2]; x.beginPath(); const px = R() * W, py = R() * Hh, r = 10 + R() * 22; x.ellipse(px, py, r * 1.6, r, R() * 3, 0, 7); x.fill(); } }
    if (st === 'flow') { const g = x.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, c[0]); g.addColorStop(0.6, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, W, Hh); x.strokeStyle = c[2]; x.lineWidth = 2.5; for (let i = 0; i < 9; i++) { x.beginPath(); let px = R() * W, py = R() * Hh; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += 20 + R() * 30; py += (R() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); } }
    if (st === 'grid') { x.strokeStyle = c[1]; x.lineWidth = 2; for (let i = 0; i < W; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 40, Hh); x.stroke(); } x.fillStyle = c[2]; for (let i = 0; i < 14; i++) x.fillRect(R() * W, R() * Hh, 18 + R() * 30, 3); }
    if (st === 'grad') { const g = x.createLinearGradient(0, 0, W, 0); ['#ff5ab6', '#ffd85a', '#5affc8', '#5ab8ff', '#b05aff'].forEach((cc, i) => g.addColorStop(i / 4, cc)); x.fillStyle = g; x.fillRect(0, 0, W, Hh); }
    if (st === 'shine') { const g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, c[2]); g.addColorStop(0.45, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, W, Hh); x.strokeStyle = 'rgba(80,50,0,.5)'; x.lineWidth = 1.5; for (let i = 0; i < 30; i++) { x.beginPath(); const px = R() * W, py = R() * Hh; x.arc(px, py, 6 + R() * 8, 0, 4); x.stroke(); } }
    // franja de acento y galones
    x.fillStyle = c[2]; x.fillRect(W * 0.08, Hh * 0.42, W * 0.22, 4); x.fillRect(W * 0.72, Hh * 0.3, W * 0.12, 3);
    for (let i = 0; i < 3; i++) { x.beginPath(); const px = W * 0.56 + i * 10; x.moveTo(px, Hh * 0.2); x.lineTo(px + 6, Hh * 0.2); x.lineTo(px + 12, Hh * 0.3); x.lineTo(px + 6, Hh * 0.4); x.lineTo(px, Hh * 0.4); x.lineTo(px + 6, Hh * 0.3); x.fill(); }
    // texto y números estarcidos
    x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 5; i++) x.fillRect(W * 0.38 + i * 7, Hh * 0.26, 4, 10); x.fillRect(W * 0.82, Hh * 0.6, 26, 3);
    // líneas de panel y desgaste en los bordes
    x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const px = R() * W; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (R() - 0.5) * 10, Hh); x.stroke(); }
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.04 + R() * 0.08})`; x.fillRect(R() * W, R() < 0.5 ? R() * 8 : Hh - R() * 8, 1 + R() * 4, 1 + R() * 2); }
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${R() * 0.06})`; x.fillRect(R() * W, R() * Hh, 2, 2); }
    x.setTransform(1, 0, 0, 1, 0, 0); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; GUN.sharp(t); return (this.tex[key] = t);
  },
  // polímero: grano fino y líneas de molde a 1024×256 (antes 128×128 estirado a lo largo de toda el arma: se veía borroso)
  polymer() {
    if (this._pt) return this._pt; const W = 1024, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    let sd = 99; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${R() * 0.06})`; x.fillRect(R() * W, R() * H, 1 + (R() < 0.3), 1 + (R() < 0.3)); }
    for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(255,255,255,${R() * 0.05})`; x.fillRect(R() * W, R() * H, 1, 1); }
    x.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 6; i++) x.fillRect(0, 20 + i * 44, W, 1.5); for (let i = 0; i < 9; i++) x.fillRect(60 + i * 110 + R() * 20, 0, 1.5, H);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; this.sharp(t); return (this._pt = t);
  },
  // filtrado nítido: mipmaps trilineales y el máximo de anisotropía de la tarjeta (las caras del arma se ven muy de lado)
  sharp(t) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; const r = typeof Game !== 'undefined' && Game.renderer; t.anisotropy = r ? Math.min(16, r.capabilities.getMaxAnisotropy()) : 8; return t; },
  mats: {},
  make(wid, skin, lo) {
    const b = this.build(wid, lo), c = ARMS.colors(wid, skin), cm = D.camos[skin] || {}, key = wid + '|' + skin;
    let mm = this.mats[key];
    if (!mm) mm = this.mats[key] = {
      a: Ink.soft(Toon.mat({ map: this.livery(wid, skin, c), color: 0xffffff })), b: Ink.soft(Toon.mat({ map: this.polymer(), color: LC(c[1]) })),
      d: ARMS.mat('#23262c', 't'), m: ARMS.mat('#6b737d', 't'), n: ARMS.mat(c[2], 'neon'),
      g: new THREE.MeshBasicMaterial({ color: LC(cm.glow || '#7fe8ff'), transparent: true, opacity: 0.12, depthWrite: false }), r: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.15, 0.1), toneMapped: false }),
    };
    const g = new THREE.Group(); for (const k in b.merged) { const m = new THREE.Mesh(b.merged[k], mm[k]); m.userData.shared = true; m.userData.sharedGeo = true; m.userData.slot = k; g.add(m); }
    g.userData = Object.assign({}, b.ud); g.userData.parts = {};
    // piezas móviles: un grupo por pieza, colocado en su pivote (posición de reposo en userData.rest)
    for (const pn in b.parts || {}) { const P = b.parts[pn], pg = new THREE.Group(); pg.name = 'part_' + pn; pg.position.fromArray(P.pv); pg.userData.rest = pg.position.clone(); for (const k in P.merged) { const m = new THREE.Mesh(P.merged[k], mm[k]); m.userData.shared = true; m.userData.sharedGeo = true; m.userData.slot = k; pg.add(m); } g.add(pg); g.userData.parts[pn] = pg; }
    this.sockets(g); return g;
  },
  // sockets de agarre (empties): grip_R en la empuñadura (la mano derecha cuelga de aquí) y grip_L donde va la palma izquierda.
  // Su giro es el de la mano: Hands.orient(dorso, pulgar). Cada arma dice también la pose de dedos de cada mano.
  sockets(g) {
    const u = g.userData, pis = !!u.pistol, mk = (name, x, y, z, side, B, T) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); Hands.orient({ side }, new THREE.Vector3().fromArray(B), new THREE.Vector3().fromArray(T), o.quaternion); g.add(o); return o; };
    const gy = (u.gripY !== undefined ? u.gripY : -0.055) + 0.005, gz = u.gripZ !== undefined ? u.gripZ : 0.03;
    mk('grip_R', 0, gy, gz, 'r', [1, -0.08, 0.1], [0, 0.96, -0.28]); u.fingR = 'trigger';
    if (pis) { mk('grip_L', -0.022, gy - 0.02, gz + 0.005, 'l', [-0.85, -0.45, 0.2], [0.1, 0.9, -0.42]); u.fingL = 'grip'; u.gripLKind = 'wrap'; }
    else if (u.foreKind === 'vert') { mk('grip_L', 0, u.leftY, u.leftZ, 'l', [-1, -0.1, 0.1], [0, 0.97, -0.2]); u.fingL = 'grip'; u.gripLKind = 'vert'; }
    else { mk('grip_L', 0, u.leftY !== undefined ? u.leftY : -0.012, u.leftZ !== undefined ? u.leftZ : -0.35, 'l', [-0.15, -1, 0.05], [-0.25, 0.15, -1]); u.fingL = (u.foreW || 0.04) > 0.046 ? 'support' : 'supportTight'; u.gripLKind = 'under'; }
    if (u.magF === undefined) { u.magF = pis ? -gz + 0.01 : 0.12; u.magY = pis ? gy - 0.02 : -0.02; u.magL = pis ? 0.1 : 0.12; u.magKind = pis ? 'grip' : 'straight'; }
    u.sockets = true;
  },
};
Models.weapon = function (wid, camoId) { return GUN.make(wid, camoId || 'base'); };
// cuchillo táctico: hoja oscura con punta recortada y sierra en el lomo, mango con hendiduras y pomo; el mango va a lo largo de +Y
Blade.make = function (skin) {
  const ks = D.knives.find(k => k.id === skin) || D.knives[0], cm = D.camos[ks.c] || D.camos.base, base = ks.c === 'base';
  const c = base ? ['#c8843f', '#2a2d33', '#ff9a3c'] : cm.c, key = 'knife|' + skin;
  if (!GUN.geo.knife) {
    const o = { a: [], b: [], d: [], m: [], n: [], g: [] }, E = (s, pts, t, x, b) => GUN.E(o, s, pts, t, x, b);
    // hoja (f = lado del filo, y = a lo largo)
    E('m', [[-0.011, 0.0], [0.016, 0.0], [0.018, -0.07], ['q', 0.019, -0.135, 0.004, -0.172], [-0.004, -0.165], ['q', -0.002, -0.14, -0.012, -0.125], [-0.011, 0.0]], 0.0055, 0, 0.0015);
    E('b', [[0.012, -0.004], [0.0175, -0.004], [0.0185, -0.07], ['q', 0.0195, -0.133, 0.004, -0.171], [0.0025, -0.166], ['q', 0.0145, -0.13, 0.0125, -0.07]], 0.0062, 0, 0.0008);
    for (let i = 0; i < 7; i++) { const y = -0.012 - i * 0.0085; E('m', [[-0.011, y], [-0.0165, y - 0.004], [-0.011, y - 0.0085]], 0.0045, 0, 0.0005); }
    GUN.R(o, 'd', 0.0062, 0.07, 0.004, 0, -0.06, 0.002, 0.0008);
    GUN.B(o, 'n', 0.0066, 0.05, 0.0012, 0, -0.05, -0.006);
    // guarda
    E('d', [[-0.02, 0.0], [0.028, 0.0], [0.03, 0.009], [-0.022, 0.009]], 0.013, 0, 0.002);
    // mango con hendiduras
    E('a', [[-0.013, 0.009], [0.015, 0.009], ['q', 0.02, 0.025, 0.013, 0.035], ['q', 0.019, 0.047, 0.013, 0.058], ['q', 0.019, 0.07, 0.013, 0.081], ['q', 0.018, 0.095, 0.014, 0.108], [-0.014, 0.108], ['q', -0.016, 0.06, -0.013, 0.009]], 0.022, 0, 0.004);
    for (let i = 0; i < 6; i++) GUN.R(o, 'd', 0.0235, 0.004, 0.02, 0, 0.02 + i * 0.015, 0.0, 0.0012);
    // pomo con agujero para el cordón
    E('d', [[-0.015, 0.106], [0.016, 0.106], [0.014, 0.122], [0.004, 0.128], [-0.012, 0.124]], 0.024, 0, 0.003);
    GUN.B(o, 'n', 0.025, 0.003, 0.02, 0, 0.116, 0.0);
    const U = THREE.BufferGeometryUtils, merged = {}; for (const k in o) { if (!o[k].length) continue; merged[k] = U.mergeBufferGeometries(o[k].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; })); merged[k].computeBoundingSphere(); }
    GUN.geo.knife = merged;
  }
  let mm = GUN.mats[key];
  if (!mm) mm = GUN.mats[key] = { a: Ink.soft(Toon.mat({ map: GUN.polymer(), color: LC(c[0]) })), b: ARMS.mat('#d9dee4', 't'), d: ARMS.mat('#1d1f24', 't'), m: ARMS.mat(base ? '#3b4048' : c[1], 't'), n: ARMS.mat(c[2], 'neon') };
  const g = new THREE.Group(); for (const k in GUN.geo.knife) { const m = new THREE.Mesh(GUN.geo.knife[k], mm[k]); m.userData.shared = m.userData.sharedGeo = true; g.add(m); } return g;
};
