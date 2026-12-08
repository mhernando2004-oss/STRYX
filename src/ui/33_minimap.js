/* ===== Minimapa y mapa grande (M) al estilo de las capturas: suelo gris claro con bordes blancos, puertas con franjas rojas,
   sitios en amarillo con su letra, etiquetas blancas con el nombre de cada zona y carteles amarillos de salida. El mapa grande
   se abre con un muelle (rebota un poco), se puede ampliar con la rueda y tiene inercia ===== */
Object.assign(HUD, {
  miniBake() {
    const m = Match.map, S = 8, W = m.CW * S, H = m.CH * S, cv = this.mcv = this.mcv || document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    const R = m.rows, isW = (i, j) => !R[j] || R[j][i] === undefined || '#kvh~'.includes(R[j][i]), dg = c => /\d/.test(c) ? +c : 0;
    // suelo (más claro cuanto más alto) y coberturas
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) {
      const ch = R[j][i]; if ('#kvh~'.includes(ch)) continue; const h = dg(ch);
      x.fillStyle = ch === 'l' || ch === 'c' ? '#8f959d' : `rgb(${186 + h * 7},${189 + h * 7},${194 + h * 6})`; x.fillRect(i * S, j * S, S, S);
    }
    // detalle fino: juntas del suelo cada 4 celdas (como baldosas en el plano)
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1;
    for (let j = 0; j < m.CH; j += 4) { x.beginPath(); for (let i = 0; i < m.CW; i++) if (!isW(i, j)) { x.moveTo(i * S, j * S + 0.5); x.lineTo(i * S + S, j * S + 0.5); } x.stroke(); }
    // zonas de plantado: amarillo translúcido
    for (const k of ['A', 'B']) for (const c of m.sites[k].cells) { const [i, j] = c.split(',').map(Number); x.fillStyle = 'rgba(232,211,63,.22)'; x.fillRect(i * S, j * S, S, S); }
    // bordes blancos de los muros
    x.fillStyle = '#f3f5f7'; const t = 1.8;
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) { if (isW(i, j)) continue; if (isW(i - 1, j)) x.fillRect(i * S, j * S, t, S); if (isW(i + 1, j)) x.fillRect(i * S + S - t, j * S, t, S); if (isW(i, j - 1)) x.fillRect(i * S, j * S, S, t); if (isW(i, j + 1)) x.fillRect(i * S, j * S + S - t, S, t); }
    // coberturas con contorno
    x.strokeStyle = 'rgba(40,44,50,.55)'; x.lineWidth = 1;
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) { const ch = R[j][i]; if (ch !== 'l' && ch !== 'c') continue; if (R[j][i - 1] !== ch) { x.beginPath(); x.moveTo(i * S + 0.5, j * S); x.lineTo(i * S + 0.5, j * S + S); x.stroke(); } if (R[j][i + 1] !== ch) { x.beginPath(); x.moveTo(i * S + S - 0.5, j * S); x.lineTo(i * S + S - 0.5, j * S + S); x.stroke(); } if (!R[j - 1] || R[j - 1][i] !== ch) { x.beginPath(); x.moveTo(i * S, j * S + 0.5); x.lineTo(i * S + S, j * S + 0.5); x.stroke(); } if (!R[j + 1] || R[j + 1][i] !== ch) { x.beginPath(); x.moveTo(i * S, j * S + S - 0.5); x.lineTo(i * S + S, j * S + S - 0.5); x.stroke(); } }
    // puertas y estrechamientos: franjas rojas y blancas
    const toC = (wx, wz) => [(wx + m.size[0] / 2) / m.cell * S, (wz + m.size[1] / 2) / m.cell * S];
    const hatch = (x0, y0, x1, y1) => { x.save(); x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip(); x.fillStyle = '#f2f2f2'; x.fillRect(x0, y0, x1 - x0, y1 - y0); x.strokeStyle = '#e2433b'; x.lineWidth = S * 0.55; for (let k = -(y1 - y0) - S; k < (x1 - x0) + (y1 - y0) + S; k += S * 1.1) { x.beginPath(); x.moveTo(x0 + k, y1 + 2); x.lineTo(x0 + k + (y1 - y0) + 4, y0 - 2); x.stroke(); } x.restore(); };
    for (const d of m.doors || []) {
      const [a0, b0] = toC(d.x0, d.z0), [a1, b1] = toC(d.x1, d.z1), w = a1 - a0, h = b1 - b0;
      // barra fina atravesando el paso (perpendicular a la dirección de paso)
      if (w >= h) hatch(a0, b0 + h / 2 - S * 0.45, a1, b0 + h / 2 + S * 0.45); else hatch(a0 + w / 2 - S * 0.45, b0, a0 + w / 2 + S * 0.45, b1);
    }
    // sitios: recuadro amarillo con la letra
    x.font = `900 ${S * 5.2}px Barlow Condensed,Arial`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const k of ['A', 'B']) { const c = m.sites[k].center, [px, pz] = toC(c[0], c[1]), s2 = S * 3.6; x.fillStyle = 'rgba(231,206,58,.92)'; x.fillRect(px - s2, pz - s2, s2 * 2, s2 * 2); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2; x.strokeRect(px - s2, pz - s2, s2 * 2, s2 * 2); x.fillStyle = '#fff'; x.fillText(k, px, pz + S * 0.3); }
    // marcadores amarillos de las salidas
    for (const r of [m.atkRect, m.defRect]) { if (!r) continue; const [a0, b0] = toC((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); x.fillStyle = '#f0c419'; x.fillRect(a0 - S * 0.7, b0 - S * 0.7, S * 1.4, S * 1.4); }
    // versión con etiquetas para el mapa grande
    const big = this.mcvBig = this.mcvBig || document.createElement('canvas'); big.width = W; big.height = H; const y = big.getContext('2d'); y.clearRect(0, 0, W, H); y.drawImage(cv, 0, 0);
    y.font = `700 ${Math.round(S * 1.25)}px Barlow,Arial`; y.textAlign = 'center'; y.textBaseline = 'middle';
    for (const z of m.callouts) {
      if (/^Base /.test(z.n) || /^Sitio /.test(z.n)) continue; const [px, pz] = toC((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2), t2 = z.n.toUpperCase(), tw = y.measureText(t2).width + S * 1.2, th = S * 1.9;
      y.fillStyle = 'rgba(255,255,255,.95)'; y.fillRect(px - tw / 2, pz - th / 2, tw, th); y.fillStyle = '#16191e'; y.fillText(t2, px, pz + 0.5);
    }
    // carteles de salida (fuera del plano si cabe)
    const tag = (txt, r, up) => { if (!r) return; const [cx0] = toC((r[0] + r[2]) / 2, 0), [, zz] = toC(0, up ? r[1] : r[3]); y.font = `900 ${Math.round(S * 2.1)}px Barlow Condensed,Arial`; const tw = y.measureText(txt).width + S * 3, th = S * 3, yy = up ? Math.max(th / 2 + 2, zz - th * 0.8) : Math.min(H - th / 2 - 2, zz + th * 0.8);
      y.fillStyle = '#f0c419'; y.beginPath(); y.moveTo(cx0 - tw / 2, yy - th / 2); y.lineTo(cx0 + tw / 2 - S, yy - th / 2); y.lineTo(cx0 + tw / 2, yy - th / 2 + S); y.lineTo(cx0 + tw / 2, yy + th / 2); y.lineTo(cx0 - tw / 2, yy + th / 2); y.closePath(); y.fill(); y.fillStyle = '#121418'; y.fillText(txt, cx0, yy + 1); };
    tag('INICIO DEFENSOR', m.defRect, true); tag('INICIO ATACANTE', m.atkRect, false);
  },
  tacMini() {
    const cvs = $('mini'); if (cvs.width !== 240) { cvs.width = cvs.height = 240; } const x = this.mctx, S = 240, m = Match.map, p = Pl;
    if (!this.mcv || this._mcvMap !== m.id) { this.miniBake(); this._mcvMap = m.id; }
    const focus = p.alive ? p : (Tac.spec || p), full = P.settings.miniZoom !== 1, R = full ? Math.max(m.size[0], m.size[1]) / 2 * 1.02 : 34, sc = S / (R * 2);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
    x.save(); x.fillStyle = 'rgba(14,17,22,.72)'; x.fillRect(0, 0, S, S);
    x.translate(S / 2, S / 2); x.scale(sc, sc); if (!full) x.translate(-focus.pos.x, -focus.pos.z);
    x.drawImage(this.mcv, -m.size[0] / 2, -m.size[1] / 2, m.size[0], m.size[1]);
    this.miniObjs(x, full ? 1.8 : 1);
    x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, S - 1, S - 1);
    if (this.bigMap || this.bigK > 0.01) this.drawBig();
  },
  // mapa grande con muelle de apertura, zoom con la rueda e inercia
  toggleBig() {
    this.bigMap = !this.bigMap; let e = $('tbig'); if (!e) { e = document.createElement('canvas'); e.id = 'tbig'; $('hud').appendChild(e);
      addEventListener('wheel', ev => { if (!HUD.bigMap) return; HUD.bigZv = (HUD.bigZv || 0) - Math.sign(ev.deltaY) * 0.9; }, { passive: true }); }
    if (this.bigMap) { e.classList.remove('hidden'); this.bigV = (this.bigV || 0) + 2.5; this.bigZ = this.bigZ || 1; }
    this.drawBig();
  },
  drawBig() {
    const e = $('tbig'), m = Match.map; if (!e || !this.mcvBig) return;
    const now = performance.now() / 1000, dt = Math.min(0.05, now - (this._bt || now)); this._bt = now;
    // muelle: k va hacia 1 (abierto) o 0 (cerrado) con rebote
    const tgt = this.bigMap ? 1 : 0; this.bigK = this.bigK || 0; this.bigV = this.bigV || 0; this.bigV += ((tgt - this.bigK) * 120 - this.bigV * 13) * dt; this.bigK += this.bigV * dt;
    if (!this.bigMap && this.bigK < 0.02) { this.bigK = 0; this.bigV = 0; e.classList.add('hidden'); return; }
    this.bigZ = this.bigZ || 1; this.bigZv = this.bigZv || 0; this.bigZ = clamp(this.bigZ + this.bigZv * dt, 1, 2.4); this.bigZv *= Math.exp(-6 * dt);
    const H = Math.min(innerHeight * 0.84, 860), W = Math.min(innerWidth * 0.9, H * m.size[0] / m.size[1] * 1.06); if (e.width !== Math.round(W) || e.height !== Math.round(H)) { e.width = Math.round(W); e.height = Math.round(H); }
    const x = e.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    e.style.opacity = clamp(this.bigK, 0, 1).toFixed(3); e.style.transform = `translate(-50%,-50%) scale(${(0.9 + 0.1 * this.bigK).toFixed(4)})`;
    x.fillStyle = 'rgba(10,13,18,.9)'; x.fillRect(0, 0, W, H);
    const fit = Math.min(W / m.size[0], H / m.size[1]) * 0.94 * this.bigZ, p = Pl, f = this.bigZ > 1.01 ? Math.min(1, (this.bigZ - 1) / 0.6) : 0;
    x.translate(W / 2, H / 2); x.scale(fit, fit); x.translate(-(p.pos.x || 0) * f, -(p.pos.z || 0) * f);
    x.drawImage(this.mcvBig, -m.size[0] / 2, -m.size[1] / 2, m.size[0], m.size[1]); this.miniObjs(x, 1.2);
    // pulso suave sobre los sitios
    const pu = 0.5 + 0.5 * Math.sin(now * 3); x.strokeStyle = `rgba(240,196,25,${0.25 + 0.35 * pu})`; x.lineWidth = 0.35; for (const k of ['A', 'B']) { const c = m.sites[k].center; x.beginPath(); x.arc(c[0], c[1], 6 + pu * 1.5, 0, 6.3); x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.font = '700 12px Barlow,Arial'; x.fillStyle = 'rgba(255,255,255,.55)'; x.textAlign = 'right'; x.fillText((m.name || '').toUpperCase() + ' · RUEDA: ZOOM · M: CERRAR', W - 12, H - 12);
  },
});
