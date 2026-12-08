/* ===== Fase 8: minimapa ilustrado (mapas tácticos de Neo-Kaigan) =====
   Se dibuja una vez por mapa en un lienzo de 8 px por celda, con el mismo trazo de cómic que el juego:
   · Edificios como tejados con trama y sombra proyectada sobre la calle (da relieve sin perder lectura).
   · Suelo teñido por zona (A cálido, B frío, medio neutro) y superficies dibujadas: agua con olas, hierba, madera,
     chapa, grava y baldosa; las plataformas más claras y con sombra en el borde.
   · Coberturas con su forma: cajas con aspa, muros bajos, contenedores de colores con nervios, casetas y vehículos.
   · Techos (lonja, nave) con trama transparente, estrechamientos con franjas rojas y bases de cada equipo.
   · Zonas de plantado con banda de peligro y letra grande en un círculo.
   · En el mapa grande (M): nombres de zona, cartela con el nombre del mapa y rosa de los vientos. */
{
  const PAL = {
    mercado: { roof: '#2e2844', hatch: 'rgba(255,255,255,.06)', floor: '#a49cbd', A: '#f0a8c0', B: '#94cce4', M: '#bcb2d2', edge: '#f4f0ff', shade: 'rgba(10,6,24,.42)' },
    puerto: { roof: '#4c5664', hatch: 'rgba(255,255,255,.07)', floor: '#ddd5c4', A: '#f3b48e', B: '#acd0e4', M: '#ece0b4', edge: '#ffffff', shade: 'rgba(20,24,34,.34)' },
    azotea: { roof: '#5c566c', hatch: 'rgba(255,255,255,.07)', floor: '#dcd2d8', A: '#f4c6a2', B: '#acdccc', M: '#dcd4e4', edge: '#ffffff', shade: 'rgba(30,20,40,.32)' },
  };
  const SURF = { agua: '#3d8fc2', hierba: '#6fae55', madera: '#b48456', metal: '#a2acb8', grava: '#aaa49e', baldosa: null };
  const ink = '#140e1c', mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const old = HUD.miniBake;
  HUD.miniBake = function () {
    const m = Match.map; if (!m || !D.tacMapIds.includes(m.id)) return old.call(this);
    const P = PAL[m.theme] || PAL.puerto, S = 8, W = m.CW * S, H = m.CH * S, R = m.rows, C = m.cell;
    const cv = this.mcv = this.mcv || document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    const ch = (i, j) => (R[j] && R[j][i]) || '#', wall = (i, j) => { const c = ch(i, j); return c === '#'; }, solid = (i, j) => '#kvh~'.includes(ch(i, j));
    const wx = i => (i + 0.5) * C - m.size[0] / 2, wz = j => (j + 0.5) * C - m.size[1] / 2;
    const toC = (X, Z) => [(X + m.size[0] / 2) / C * S, (Z + m.size[1] / 2) / C * S];
    const surfAt = (i, j) => { const X = wx(i), Z = wz(j); let s = null; for (const q of m.surf || []) if (X >= q.r[0] && X <= q.r[2] && Z >= q.r[1] && Z <= q.r[3]) s = q.s; return s; };
    let sd = m.id.length * 97; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    // 1. tejados (todo el lienzo) con trama diagonal
    x.fillStyle = P.roof; x.fillRect(0, 0, W, H); x.strokeStyle = P.hatch; x.lineWidth = 1.5; for (let k = -H; k < W; k += 7) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); }
    // 2. suelo por celda: color de zona + superficie, plataformas más claras
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) {
      const c = ch(i, j); if (c === '#') continue; const X = wx(i), Z = wz(j), zn = typeof ESTILO !== 'undefined' ? ESTILO.zona(m, X, Z) : null, s = surfAt(i, j);
      let col = zn ? mix(P.floor, P[zn], 0.55) : P.floor; if (s && SURF[s]) col = mix(col, SURF[s], s === 'agua' ? 0.85 : 0.6);
      if (c === '~') col = m.night ? '#1d3a6a' : '#1f6f96'; const h = c >= '1' && c <= '9' ? +c : 0; if (h) col = mix(col, '#ffffff', 0.12 + h * 0.03);
      x.fillStyle = col; x.fillRect(i * S, j * S, S, S);
      // detalle de la superficie
      if (s === 'agua' || c === '~') { x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 1; if ((i + j * 3) % 4 === 0) { x.beginPath(); x.moveTo(i * S + 1, j * S + 4); x.quadraticCurveTo(i * S + 3, j * S + 2, i * S + 5, j * S + 4); x.stroke(); } }
      else if (s === 'hierba') { x.fillStyle = 'rgba(40,90,40,.5)'; if (rnd() < 0.5) x.fillRect(i * S + rnd() * 6, j * S + rnd() * 6, 1.5, 3); }
      else if (s === 'madera') { x.fillStyle = 'rgba(70,40,20,.35)'; x.fillRect(i * S, j * S + (j % 2 ? 3 : 6), S, 1); }
      else if (s === 'metal') { x.fillStyle = 'rgba(30,40,60,.18)'; if ((i + j) % 2 === 0) x.fillRect(i * S + 2, j * S + 2, 4, 4); }
      else if (s === 'grava') { x.fillStyle = 'rgba(40,30,30,.28)'; for (let k = 0; k < 3; k++) x.fillRect(i * S + rnd() * 7, j * S + rnd() * 7, 1, 1); }
    }
    // juntas de baldosa cada 4 celdas
    x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; for (let j = 0; j < m.CH; j += 4) { x.beginPath(); for (let i = 0; i < m.CW; i++) if (!solid(i, j)) { x.moveTo(i * S, j * S + 0.5); x.lineTo(i * S + S, j * S + 0.5); } x.stroke(); }
    // 3. sombra de los edificios sobre la calle (abajo a la derecha) y de las plataformas
    x.fillStyle = P.shade;
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) { if (solid(i, j) || ch(i, j) === '~') continue; if (wall(i - 1, j) || wall(i - 1, j - 1) && wall(i, j - 1)) x.fillRect(i * S, j * S, S * 0.45, S); if (wall(i, j - 1)) x.fillRect(i * S, j * S, S, S * 0.45);
      const h = +ch(i, j) || 0, hl = +ch(i - 1, j) || 0, hu = +ch(i, j - 1) || 0; if (hl > h) x.fillRect(i * S, j * S, S * 0.25, S); if (hu > h) x.fillRect(i * S, j * S, S, S * 0.25); }
    // 4. zonas de plantado: tinte amarillo
    for (const k of ['A', 'B']) for (const id of m.sites[k].cells) { const [i, j] = id.split(',').map(Number); x.fillStyle = 'rgba(244,206,58,.22)'; x.fillRect(i * S, j * S, S, S); }
    // 5. bordes de los edificios (filo claro + línea de tinta)
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) {
      if (!wall(i, j)) continue; const e = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [di, dj] of e) { if (wall(i + di, j + dj) || i + di < 0 || j + dj < 0 || i + di >= m.CW || j + dj >= m.CH) continue; x.fillStyle = ink; if (di) x.fillRect(i * S + (di > 0 ? S - 2 : 0), j * S, 2, S); else x.fillRect(i * S, j * S + (dj > 0 ? S - 2 : 0), S, 2);
        x.fillStyle = P.edge; if (di) x.fillRect(i * S + (di > 0 ? S - 3 : 2), j * S, 1, S); else x.fillRect(i * S, j * S + (dj > 0 ? S - 3 : 2), S, 1); }
    }
    // 6. coberturas con forma propia (se recorren las cajas del mundo para tener rectángulos enteros)
    const rectOf = b => { const [a0, b0] = toC(b.x0, b.z0), [a1, b1] = toC(b.x1, b.z1); return [a0, b0, a1 - a0, b1 - b0]; };
    for (const b of World.boxes) {
      if (b.walk || b.roof || b.kd === 'wall' && b.y1 > 6 || b.y1 < 0) continue; const [rx, ry, rw, rh] = rectOf(b); if (rw < 1 || rh < 1) continue;
      x.lineWidth = 1.5; x.strokeStyle = ink;
      if (b.kd === 'cont') { if (b.y0 > 0.1) continue; x.fillStyle = b._mm || (b._mm = ['#c0503e', '#3576a8', '#438f62', '#d68f33', '#56728f', '#a14232'][Math.abs(Math.round(b.x0 * 7 + b.z0 * 3)) % 6]); x.fillRect(rx, ry, rw, rh); x.strokeStyle = 'rgba(15,25,35,.35)'; x.lineWidth = 1; const along = rw > rh; for (let t = 3; t < (along ? rw : rh) - 1; t += 3) { x.beginPath(); if (along) { x.moveTo(rx + t, ry + 1); x.lineTo(rx + t, ry + rh - 1); } else { x.moveTo(rx + 1, ry + t); x.lineTo(rx + rw - 1, ry + t); } x.stroke(); } x.strokeStyle = ink; x.lineWidth = 1.5; x.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); continue; }
      if (b.nodraw && b.y1 > 3) { x.fillStyle = '#2a3f66'; x.fillRect(rx + rw * 0.05, ry + rh * 0.15, rw * 0.6, rh * 0.7); x.fillRect(rx + rw * 0.6, ry + rh * 0.4, rw * 0.38, rh * 0.2); x.strokeStyle = '#e8ecf4'; x.lineWidth = 1.2; const cx = rx + rw * 0.33, cy = ry + rh / 2, L = rh * 1.5; x.beginPath(); x.moveTo(cx - L, cy - L * 0.3); x.lineTo(cx + L, cy + L * 0.3); x.moveTo(cx - L * 0.3, cy + L); x.lineTo(cx + L * 0.3, cy - L); x.stroke(); continue; }
      if (b.nodraw) continue;
      if (b.kd === 'wall') { x.fillStyle = mix(P.roof, '#ffffff', 0.32); x.fillRect(rx, ry, rw, rh); x.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(rx + 2, ry + 2, rw - 4, 2); continue; }
      if (b.kd === 'wood' || b.prop) { x.fillStyle = '#b08458'; x.fillRect(rx, ry, rw, rh); x.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); x.strokeStyle = 'rgba(15,25,35,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(rx + 1, ry + 1); x.lineTo(rx + rw - 1, ry + rh - 1); x.moveTo(rx + rw - 1, ry + 1); x.lineTo(rx + 1, ry + rh - 1); x.stroke(); continue; }
      if (b.kd === 'low') { x.fillStyle = '#8f8a96'; x.fillRect(rx, ry, rw, rh); x.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); continue; }
    }
    // 7. techos: trama transparente y contorno discontinuo
    for (const r of m.roofs || []) { if (r.k === 'toldo') continue; const [a0, b0] = toC(r.r[0], r.r[1]), [a1, b1] = toC(r.r[2], r.r[3]); x.save(); x.beginPath(); x.rect(a0, b0, a1 - a0, b1 - b0); x.clip(); x.strokeStyle = 'rgba(15,25,35,.16)'; x.lineWidth = 2; for (let k = -(b1 - b0); k < a1 - a0; k += 9) { x.beginPath(); x.moveTo(a0 + k, b0); x.lineTo(a0 + k + (b1 - b0), b1); x.stroke(); } x.restore(); x.setLineDash([5, 4]); x.strokeStyle = 'rgba(15,25,35,.55)'; x.lineWidth = 1.5; x.strokeRect(a0 + 1, b0 + 1, a1 - a0 - 2, b1 - b0 - 2); x.setLineDash([]); }
    // 8. estrechamientos: franjas rojas y blancas
    const hatch = (x0, y0, x1, y1) => { x.save(); x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip(); x.fillStyle = '#f2f2f2'; x.fillRect(x0, y0, x1 - x0, y1 - y0); x.strokeStyle = '#e2433b'; x.lineWidth = S * 0.55; for (let k = -(y1 - y0) - S; k < (x1 - x0) + (y1 - y0) + S; k += S * 1.1) { x.beginPath(); x.moveTo(x0 + k, y1 + 2); x.lineTo(x0 + k + (y1 - y0) + 4, y0 - 2); x.stroke(); } x.restore(); };
    for (const d of m.doors || []) { const [a0, b0] = toC(d.x0, d.z0), [a1, b1] = toC(d.x1, d.z1), w = a1 - a0, h = b1 - b0; if (w >= h) hatch(a0, b0 + h / 2 - S * 0.4, a1, b0 + h / 2 + S * 0.4); else hatch(a0 + w / 2 - S * 0.4, b0, a0 + w / 2 + S * 0.4, b1); }
    // 9. bases: tinte del color de cada equipo
    for (const [r, c] of [[m.atkRect, 'rgba(255,90,70,.22)'], [m.defRect, 'rgba(70,170,255,.22)']]) { if (!r) continue; const [a0, b0] = toC(r[0], r[1]), [a1, b1] = toC(r[2], r[3]); x.fillStyle = c; x.fillRect(a0, b0, a1 - a0, b1 - b0); }
    // 10. sitios: banda de peligro en el borde y letra grande en un círculo
    for (const k of ['A', 'B']) {
      const s = m.sites[k]; for (const id of s.cells) { const [i, j] = id.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (s.cells.has((i + di) + ',' + (j + dj)) || solid(i + di, j + dj)) continue; x.fillStyle = (i + j) % 2 ? '#f2c230' : ink; if (di) x.fillRect(i * S + (di > 0 ? S - 2 : 0), j * S, 2, S); else x.fillRect(i * S, j * S + (dj > 0 ? S - 2 : 0), S, 2); } }
      const [px, pz] = toC(s.center[0], s.center[1]), r = S * 3.3; x.fillStyle = ink; x.beginPath(); x.arc(px, pz, r + 2.5, 0, 7); x.fill(); x.fillStyle = k === 'A' ? '#ff9a3a' : '#2fc0f0'; x.beginPath(); x.arc(px, pz, r, 0, 7); x.fill();
      x.font = `900 ${S * 4.6}px "Bebas Neue",Impact,Barlow Condensed,Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = ink; x.strokeText(k, px, pz + S * 0.35); x.fillStyle = '#ffffff'; x.fillText(k, px, pz + S * 0.35);
    }
    // marcadores de las salidas
    for (const r of [m.atkRect, m.defRect]) { if (!r) continue; const [a0, b0] = toC((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); x.fillStyle = '#f0c419'; x.fillRect(a0 - S * 0.7, b0 - S * 0.7, S * 1.4, S * 1.4); x.strokeStyle = ink; x.lineWidth = 1.5; x.strokeRect(a0 - S * 0.7, b0 - S * 0.7, S * 1.4, S * 1.4); }
    // ---------- mapa grande: etiquetas, cartela y rosa de los vientos ----------
    const big = this.mcvBig = this.mcvBig || document.createElement('canvas'), M2 = S * 7; big.width = W + M2 * 2; big.height = H + M2 * 2; const y = big.getContext('2d'); y.clearRect(0, 0, big.width, big.height);
    y.fillStyle = m.night ? '#14102a' : m.dusk ? '#2a2236' : '#1a2430'; y.fillRect(0, 0, big.width, big.height); y.drawImage(cv, M2, M2); y.strokeStyle = ink; y.lineWidth = 4; y.strokeRect(M2 - 2, M2 - 2, W + 4, H + 4); y.strokeStyle = '#f4ead5'; y.lineWidth = 1.5; y.strokeRect(M2 - 6, M2 - 6, W + 12, H + 12);
    y.font = `700 ${Math.round(S * 1.25)}px Barlow,Arial`; y.textAlign = 'center'; y.textBaseline = 'middle';
    for (const z of m.callouts) { if (/^Base /.test(z.n) || /^Sitio /.test(z.n)) continue; let [px, pz] = toC((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2);
      // si la etiqueta pisa el círculo de un sitio, se baja por debajo de él
      for (const k of ['A', 'B']) { const [sx, sz] = toC(m.sites[k].center[0], m.sites[k].center[1]); if (Math.abs(px - sx) < S * 9 && Math.abs(pz - sz) < S * 5) pz = sz + S * 5.2; }
      const t2 = z.n.toUpperCase(), tw = y.measureText(t2).width + S * 1.2, th = S * 1.9; y.fillStyle = ink; y.fillRect(M2 + px - tw / 2 + 1.5, M2 + pz - th / 2 + 1.5, tw, th); y.fillStyle = 'rgba(255,255,255,.96)'; y.fillRect(M2 + px - tw / 2, M2 + pz - th / 2, tw, th); y.fillStyle = '#16191e'; y.fillText(t2, M2 + px, M2 + pz + 0.5); }
    const tag = (txt, r, up) => { if (!r) return; const [cx0] = toC((r[0] + r[2]) / 2, 0), [, zz] = toC(0, up ? r[1] : r[3]); y.font = `900 ${Math.round(S * 2.1)}px Barlow Condensed,Arial`; const tw = y.measureText(txt).width + S * 3, th = S * 3, yy = M2 + (up ? Math.max(th / 2 + 2 - M2 * 0.6, zz - th * 0.8) : Math.min(H + M2 * 0.6 - th / 2, zz + th * 0.8));
      y.fillStyle = '#f0c419'; y.beginPath(); y.moveTo(M2 + cx0 - tw / 2, yy - th / 2); y.lineTo(M2 + cx0 + tw / 2 - S, yy - th / 2); y.lineTo(M2 + cx0 + tw / 2, yy - th / 2 + S); y.lineTo(M2 + cx0 + tw / 2, yy + th / 2); y.lineTo(M2 + cx0 - tw / 2, yy + th / 2); y.closePath(); y.fill(); y.strokeStyle = ink; y.lineWidth = 2; y.stroke(); y.fillStyle = '#121418'; y.fillText(txt, M2 + cx0, yy + 1); };
    tag('INICIO DEFENSOR', m.defRect, true); tag('INICIO ATACANTE', m.atkRect, false);
    // cartela con el nombre (arriba a la izquierda) y rosa de los vientos (arriba a la derecha)
    { const t = (m.name || '').toUpperCase(), sub = m.theme === 'mercado' ? 'MERCADO NOCTURNO' : m.theme === 'puerto' ? 'PUERTO DE CONTENEDORES' : 'AZOTEA CORPORATIVA'; y.font = `700 ${Math.round(S * 1.25)}px Barlow,Arial`; const sw = y.measureText(sub + ' · NEO-KAIGAN').width; y.font = `${Math.round(S * 4)}px "Bebas Neue",Impact,Arial`; y.textAlign = 'left'; const tw = Math.max(y.measureText(t).width, sw) + S * 3.4;
      y.fillStyle = ink; y.fillRect(M2 * 0.3 + 3, M2 * 0.25 + 3, tw, S * 6.2); y.fillStyle = '#f4ead5'; y.fillRect(M2 * 0.3, M2 * 0.25, tw, S * 6.2); y.fillStyle = m.night ? '#ff4fa3' : m.dusk ? '#ff7a3d' : '#2f8fc0'; y.fillRect(M2 * 0.3, M2 * 0.25, S * 0.9, S * 6.2);
      y.fillStyle = ink; y.fillText(t, M2 * 0.3 + S * 1.8, M2 * 0.25 + S * 2.6); y.font = `700 ${Math.round(S * 1.25)}px Barlow,Arial`; y.fillText(sub + ' · NEO-KAIGAN', M2 * 0.3 + S * 1.8, M2 * 0.25 + S * 5); }
    { const cx = big.width - M2 * 0.95, cy = M2 * 0.95, r = M2 * 0.6; y.save(); y.translate(cx, cy); y.fillStyle = ink; y.beginPath(); y.arc(0, 0, r * 0.62, 0, 7); y.fill(); y.strokeStyle = '#f4ead5'; y.lineWidth = 1.5; y.beginPath(); y.arc(0, 0, r * 0.55, 0, 7); y.stroke();
      for (let k = 0; k < 4; k++) { y.rotate(Math.PI / 2); y.fillStyle = k === 3 ? '#ff4d3d' : '#f4ead5'; y.beginPath(); y.moveTo(0, -r); y.lineTo(r * 0.16, 0); y.lineTo(-r * 0.16, 0); y.closePath(); y.fill(); y.strokeStyle = ink; y.lineWidth = 1.2; y.stroke(); }
      y.fillStyle = '#f4ead5'; y.font = `900 ${Math.round(S * 1.6)}px Barlow Condensed,Arial`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText('N', 0, -r - S * 1.1); y.restore(); }
    this._bigM = M2;
  };
  // el mapa grande dibuja el lienzo con su margen (cartela y rosa) manteniendo la escala del mundo
  const db = HUD.drawBig;
  HUD.drawBig = function () {
    const e = $('tbig'), m = Match.map; if (!e || !m || !D.tacMapIds.includes(m.id) || !this._bigM || !this.mcvBig) return db.call(this);
    const now = performance.now() / 1000, dt = Math.min(0.05, now - (this._bt || now)); this._bt = now;
    const tgt = this.bigMap ? 1 : 0; this.bigK = this.bigK || 0; this.bigV = this.bigV || 0; this.bigV += ((tgt - this.bigK) * 120 - this.bigV * 13) * dt; this.bigK += this.bigV * dt;
    if (!this.bigMap && this.bigK < 0.02) { this.bigK = 0; this.bigV = 0; e.classList.add('hidden'); return; }
    this.bigZ = this.bigZ || 1; this.bigZv = this.bigZv || 0; this.bigZ = clamp(this.bigZ + this.bigZv * dt, 1, 2.4); this.bigZv *= Math.exp(-6 * dt);
    const mg = this._bigM / 8 * m.cell, EW = m.size[0] + mg * 2, EH = m.size[1] + mg * 2;
    const H = Math.min(innerHeight * 0.88, 900), W = Math.min(innerWidth * 0.92, H * EW / EH); if (e.width !== Math.round(W) || e.height !== Math.round(H)) { e.width = Math.round(W); e.height = Math.round(H); }
    const x = e.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    e.style.opacity = clamp(this.bigK, 0, 1).toFixed(3); e.style.transform = `translate(-50%,-50%) scale(${(0.9 + 0.1 * this.bigK).toFixed(4)})`;
    const fit = Math.min(W / EW, H / EH) * this.bigZ, p = Pl, f = this.bigZ > 1.01 ? Math.min(1, (this.bigZ - 1) / 0.6) : 0;
    x.translate(W / 2, H / 2); x.scale(fit, fit); x.translate(-(p.pos.x || 0) * f, -(p.pos.z || 0) * f);
    x.drawImage(this.mcvBig, -EW / 2, -EH / 2, EW, EH); this.miniObjs(x, 1.2);
    const pu = 0.5 + 0.5 * Math.sin(now * 3); x.strokeStyle = `rgba(240,196,25,${0.25 + 0.35 * pu})`; x.lineWidth = 0.35; for (const k of ['A', 'B']) { const c = m.sites[k].center; x.beginPath(); x.arc(c[0], c[1], 6 + pu * 1.5, 0, 6.3); x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.font = '700 12px Barlow,Arial'; x.fillStyle = 'rgba(255,255,255,.6)'; x.textAlign = 'right'; x.fillText('RUEDA: ZOOM · M: CERRAR', W - 12, H - 10);
  };
}
