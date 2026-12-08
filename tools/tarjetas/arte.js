// Ilustraciones de las tarjetas de jugador de STRYX, hechas con código (SVG 1200×1200). Son originales del juego.
// Se dibujan centradas: de cada una salen tres recortes (alta, ancha y cuadrada) según el "foco" del catálogo.
// node tools/tarjetas/generar.js  →  assets_src/tarjetas/*.webp + tarjetas.json
const S = 1200;
let semilla = 1; const azar = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
const sem = n => { semilla = n >>> 0 || 1; };
const r2 = v => Math.round(v * 10) / 10;
const grano = (id, k = 0.08) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${k} 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
const brillo = (id, d = 18) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const svg = (defs, cuerpo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}"><defs>${defs}${grano('gr')}</defs>${cuerpo}<rect width="${S}" height="${S}" filter="url(#gr)" opacity=".55"/></svg>`;

const ARTE = {
  // 1. Recluta: azul noche, líneas rojas en diagonal y el emblema de STRYX
  base() {
    sem(11); let l = '';
    for (let i = -8; i < 20; i++) l += `<path d="M${i * 90} ${S} L${i * 90 + 700} 0" stroke="#FF4655" stroke-width="${i % 4 === 0 ? 6 : 2}" opacity="${i % 4 === 0 ? 0.55 : 0.18}"/>`;
    return svg(`<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2731"/><stop offset="1" stop-color="#0B1118"/></linearGradient><radialGradient id="h" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#FF4655" stop-opacity=".35"/><stop offset="1" stop-color="#FF4655" stop-opacity="0"/></radialGradient>`,
      `<rect width="${S}" height="${S}" fill="url(#f)"/>${l}<rect width="${S}" height="${S}" fill="url(#h)"/>
      <g transform="translate(600 500) scale(9)" fill="#ECE8E1"><path d="M-13 -14h26l-6 8H-3l-3 4h17l-6 8-12 0-4 8h-9l5-9 4-5h-8l5-7z"/></g>
      <g transform="translate(600 500) scale(9)" fill="none" stroke="#FF4655" stroke-width=".5" opacity=".9"><path d="M-13 -14h26l-6 8H-3l-3 4h17l-6 8-12 0-4 8h-9l5-9 4-5h-8l5-7z" transform="translate(1.2 1.2)"/></g>`);
  },
  // 2. Neo-Kaigan: la ciudad al anochecer con un sol enorme y neones
  neokaigan() {
    sem(21); let ed = '', ve = '', ne = '';
    const capa = (y0, alto, col, n, ventanas) => { let x = -40, s = ''; while (x < S + 40) { const w = 50 + azar() * 110, h = alto * (0.45 + azar() * 0.7), y = y0 - h; s += `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(S - y)}" fill="${col}"/>`;
      if (azar() < 0.4) s += `<rect x="${r2(x + w * 0.45)}" y="${r2(y - 40)}" width="4" height="40" fill="${col}"/>`;
      if (ventanas) for (let yy = y + 18; yy < y0 + 300; yy += 26) for (let xx = x + 10; xx < x + w - 12; xx += 18) if (azar() < 0.32) ve += `<rect x="${r2(xx)}" y="${r2(yy)}" width="8" height="12" fill="${azar() < 0.8 ? '#FFD9A8' : '#3FD9C3'}" opacity="${r2(0.35 + azar() * 0.5)}"/>`;
      if (ventanas && azar() < 0.25) { const c = ['#FF4655', '#3FD9C3', '#FF6BD5'][(azar() * 3) | 0]; ne += `<rect x="${r2(x + 8)}" y="${r2(y + 30)}" width="${r2(w * 0.55)}" height="14" fill="${c}" filter="url(#g6)"/><rect x="${r2(x + 8)}" y="${r2(y + 30)}" width="${r2(w * 0.55)}" height="14" fill="${c}"/>`; }
      x += w + 6; } return s; };
    ed += capa(780, 300, '#3A2552', 0, false) + capa(890, 340, '#24193A', 0, false) + capa(1010, 380, '#140F24', 0, true);
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B1040"/><stop offset=".45" stop-color="#8A2B5E"/><stop offset=".75" stop-color="#FF6B4A"/><stop offset="1" stop-color="#FFB36B"/></linearGradient>
      <radialGradient id="s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1C9"/><stop offset=".6" stop-color="#FF8A5B"/><stop offset="1" stop-color="#FF4655"/></radialGradient>${brillo('g6', 6)}${brillo('g40', 40)}
      <linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F1923" stop-opacity="0"/><stop offset="1" stop-color="#0F1923"/></linearGradient>`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/><circle cx="600" cy="520" r="300" fill="#FF4655" opacity=".35" filter="url(#g40)"/><circle cx="600" cy="520" r="250" fill="url(#s)"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="300" y="${560 + i * 26}" width="600" height="${6 + i * 1.6}" fill="#8A2B5E" opacity=".85"/>`).join('')}
      ${ed}${ve}${ne}<rect y="900" width="${S}" height="300" fill="url(#n)"/>`);
  },
  // 3. Marea alta: olas en espiral (geometría propia) y sol rojo
  marea() {
    sem(31); let o = '';
    const ola = (cx, cy, r, col, sw) => { let p = `M${cx - r * 2.2} ${cy + r}`; p += ` C${cx - r * 1.4} ${cy + r * 0.2} ${cx - r * 0.9} ${cy - r * 1.1} ${cx} ${cy - r}`; p += ` C${cx + r * 0.9} ${cy - r * 0.9} ${cx + r * 1.1} ${cy + r * 0.1} ${cx + r * 0.3} ${cy + r * 0.3}`; p += ` C${cx - r * 0.2} ${cy + r * 0.45} ${cx - r * 0.4} ${cy - r * 0.15} ${cx} ${cy - r * 0.2}`;
      return `<path d="${p}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`; };
    for (let fila = 0; fila < 7; fila++) for (let i = -1; i < 7; i++) { const r = 70 + fila * 8, cx = i * 210 + (fila % 2) * 105 + 40, cy = 560 + fila * 95; o += `<path d="M${cx - r * 2.3} ${cy + r * 1.4} Q${cx - r} ${cy - r * 0.8} ${cx + r * 0.2} ${cy - r * 0.9} Q${cx + r * 1.3} ${cy - r * 0.6} ${cx + r * 0.6} ${cy + r * 0.2} L${cx + r * 2.2} ${cy + r * 1.4} Z" fill="${fila % 2 ? '#0E5A68' : '#0B4652'}"/>` + ola(cx, cy, r * 0.62, '#ECE8E1', 7) + ola(cx, cy, r * 0.62, '#3FD9C3', 2.5); }
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ECE8E1"/><stop offset=".55" stop-color="#C9D8D3"/><stop offset="1" stop-color="#0B4652"/></linearGradient>${brillo('g30', 30)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/><circle cx="600" cy="360" r="210" fill="#FF4655" opacity=".5" filter="url(#g30)"/><circle cx="600" cy="360" r="190" fill="#FF4655"/>
      ${Array.from({ length: 5 }, (_, i) => `<path d="M${120 + i * 40} ${250 + i * 34} H${1080 - i * 40}" stroke="#0F1923" stroke-width="2" opacity=".12"/>`).join('')}${o}`);
  },
  // 4. Cumbre: montañas por capas con aurora y estrellas
  cumbre() {
    sem(41); let st = '', mo = '';
    for (let i = 0; i < 140; i++) st += `<circle cx="${r2(azar() * S)}" cy="${r2(azar() * 600)}" r="${r2(0.8 + azar() * 2.2)}" fill="#ECE8E1" opacity="${r2(0.3 + azar() * 0.7)}"/>`;
    const cordillera = (y, alt, col, n) => { let p = `M0 ${S} L0 ${y}`; for (let i = 0; i <= n; i++) { const x = i * S / n, h = alt * (0.4 + azar() * 0.6) * (i % 2 ? 1 : 0.55); p += ` L${r2(x)} ${r2(y - h)}`; } return `<path d="${p} L${S} ${S} Z" fill="${col}"/>`; };
    mo += cordillera(760, 300, '#2A3A55', 9) + cordillera(860, 260, '#1C2A40', 11) + cordillera(960, 220, '#121D2D', 13) + cordillera(1060, 160, '#0F1923', 15);
    const pico = `<path d="M600 300 L760 620 L700 600 L650 640 L600 590 L540 650 L470 610 L440 620 Z" fill="#ECE8E1"/><path d="M600 300 L440 620 L380 760 L820 760 L760 620 Z" fill="#3A4F70"/><path d="M600 300 L440 620 L470 610 L540 650 L600 590 Z" fill="#C9D3E0"/>`;
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1020"/><stop offset=".6" stop-color="#16324A"/><stop offset="1" stop-color="#1F4A5A"/></linearGradient>
      <linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3FD9C3" stop-opacity="0"/><stop offset=".5" stop-color="#3FD9C3"/><stop offset="1" stop-color="#7A6BFF" stop-opacity="0"/></linearGradient>${brillo('g24', 24)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/>${st}
      <path d="M-50 380 C250 250 450 470 700 330 S1100 260 1260 360" stroke="url(#a)" stroke-width="120" fill="none" opacity=".55" filter="url(#g24)"/>
      <path d="M-50 450 C300 340 520 520 760 400 S1080 360 1260 430" stroke="url(#a)" stroke-width="60" fill="none" opacity=".45" filter="url(#g24)"/>${pico}${mo}`);
  },
  // 5. Núcleo: reactor brillante con anillos y arcos de energía
  nucleo() {
    sem(51); let arc = '', pt = '';
    for (let i = 0; i < 9; i++) { const a0 = azar() * 6.28, a1 = a0 + 0.6 + azar() * 1.2, r = 300 + azar() * 160, p = (a) => [600 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.9];
      const [x0, y0] = p(a0), [x1, y1] = p(a1), mx = 600 + Math.cos((a0 + a1) / 2) * (r + 60), my = 520 + Math.sin((a0 + a1) / 2) * (r + 60);
      arc += `<path d="M${r2(x0)} ${r2(y0)} Q${r2(mx)} ${r2(my)} ${r2(x1)} ${r2(y1)}" stroke="#FF4655" stroke-width="${r2(2 + azar() * 4)}" fill="none" opacity=".8" filter="url(#g4)"/>`; }
    for (let i = 0; i < 90; i++) { const a = azar() * 6.28, d = 230 + azar() * 380; pt += `<circle cx="${r2(600 + Math.cos(a) * d)}" cy="${r2(520 + Math.sin(a) * d)}" r="${r2(1 + azar() * 3)}" fill="${azar() < 0.5 ? '#FF8A8F' : '#ECE8E1'}" opacity="${r2(0.3 + azar() * 0.6)}"/>`; }
    return svg(`<radialGradient id="c" cx=".5" cy=".43" r=".6"><stop offset="0" stop-color="#3A0F18"/><stop offset=".55" stop-color="#160A12"/><stop offset="1" stop-color="#0B0A10"/></radialGradient>
      <radialGradient id="n" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".25" stop-color="#FFE3E5"/><stop offset=".6" stop-color="#FF4655"/><stop offset="1" stop-color="#8A0F20"/></radialGradient>${brillo('g4', 4)}${brillo('g60', 60)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/><circle cx="600" cy="520" r="320" fill="#FF4655" opacity=".45" filter="url(#g60)"/>
      ${[400, 330, 260].map((r, i) => `<ellipse cx="600" cy="520" rx="${r}" ry="${r * 0.32}" fill="none" stroke="#ECE8E1" stroke-width="${3 - i * 0.6}" opacity="${0.5 - i * 0.1}" transform="rotate(${-18 + i * 14} 600 520)"/>`).join('')}
      <circle cx="600" cy="520" r="150" fill="url(#n)"/><circle cx="600" cy="520" r="150" fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".7"/>${arc}${pt}
      ${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.28; return `<path d="M${r2(600 + Math.cos(a) * 175)} ${r2(520 + Math.sin(a) * 175)} L${r2(600 + Math.cos(a) * 215)} ${r2(520 + Math.sin(a) * 215)}" stroke="#ECE8E1" stroke-width="5" opacity=".75"/>`; }).join('')}`);
  },
  // 6. Ojo de lince: cabeza de lince de polígonos con ojos encendidos
  lince() {
    sem(61); const T = (pts, col, op = 1) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${col}" opacity="${op}"/>`;
    const C = [[600, 360], [420, 260], [780, 260], [360, 430], [840, 430], [600, 520], [470, 560], [730, 560], [600, 700], [520, 780], [680, 780], [600, 840], [380, 640], [820, 640]];
    const P = i => C[i], tris = [[1, 0, 3, '#C98A3A'], [2, 0, 4, '#B57730'], [0, 3, 5, '#E0A04A'], [0, 4, 5, '#D2953F'], [3, 5, 6, '#8F5A22'], [4, 5, 7, '#7E4E1D'], [3, 6, 12, '#6E431A'], [4, 7, 13, '#61391A'], [5, 6, 8, '#ECE8E1'], [5, 7, 8, '#D9D4CC'], [6, 8, 9, '#C9C2B8'], [7, 8, 10, '#B9B2A8'], [8, 9, 11, '#ECE8E1'], [8, 10, 11, '#D9D4CC'], [6, 12, 9, '#5B3716'], [7, 13, 10, '#4F2F13']];
    let cara = tris.map(([a, b, c, col]) => T([P(a), P(b), P(c)], col)).join('');
    cara += T([[420, 260], [380, 120], [480, 230]], '#8F5A22') + T([[780, 260], [820, 120], [720, 230]], '#7E4E1D') + T([[380, 120], [370, 70], [395, 125]], '#0F1923') + T([[820, 120], [830, 70], [805, 125]], '#0F1923');
    const ojo = (x, s) => `<path d="M${x - 58} 460 Q${x} ${420} ${x + 58} 460 Q${x} 490 ${x - 58} 460 Z" fill="#FFD23A" filter="url(#g8)"/><path d="M${x - 58} 460 Q${x} ${420} ${x + 58} 460 Q${x} 490 ${x - 58} 460 Z" fill="#FFE27A"/><ellipse cx="${x}" cy="458" rx="9" ry="24" fill="#0F1923"/>`;
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2F36"/><stop offset="1" stop-color="#0F1923"/></linearGradient>${brillo('g8', 10)}${brillo('g80', 80)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/>${Array.from({ length: 14 }, (_, i) => `<path d="M${i * 100 - 200} 0 L${i * 100 + 200} ${S}" stroke="#ECE8E1" stroke-width="1" opacity=".05"/>`).join('')}
      <circle cx="600" cy="500" r="330" fill="#FFB33A" opacity=".18" filter="url(#g80)"/>${cara}${ojo(505)}${ojo(695)}
      <path d="M560 760 L600 790 L640 760" stroke="#0F1923" stroke-width="8" fill="none"/>`);
  },
  // 7. Segundo aliento: alas y aureola de luz
  halo() {
    sem(71); let al = '';
    // alas: plumas como elipses en abanico a cada lado (tres filas, de las largas a las cortas)
    for (const lado of [-1, 1]) for (let f = 0; f < 3; f++) for (let i = 0; i < 11; i++) {
      const ang = (-8 - i * 8.5 + f * 4) * lado, L = 300 - f * 70 - i * 6, w = 34 - f * 6, cx = 600 + lado * (60 + f * 10), cy = 560 + f * 18;
      al += `<ellipse cx="${cx + lado * L / 2}" cy="${cy}" rx="${L / 2}" ry="${w}" transform="rotate(${ang} ${cx} ${cy})" fill="${f === 0 ? '#CFF3EE' : f === 1 ? '#E8FAF7' : '#FFFFFF'}" stroke="#3FD9C3" stroke-width="1.5" opacity="${0.75 + f * 0.08}"/>`;
    }
    return svg(`<radialGradient id="c" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#2F6E72"/><stop offset=".5" stop-color="#143843"/><stop offset="1" stop-color="#0B1820"/></radialGradient>${brillo('g20', 20)}${brillo('g70', 70)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/><circle cx="600" cy="480" r="380" fill="#3FD9C3" opacity=".25" filter="url(#g70)"/>
      ${Array.from({ length: 24 }, (_, i) => `<path d="M600 480 L${r2(600 + Math.cos(i / 24 * 6.28) * 900)} ${r2(480 + Math.sin(i / 24 * 6.28) * 900)}" stroke="#ECE8E1" stroke-width="${i % 2 ? 2 : 6}" opacity=".06"/>`).join('')}
      ${al}<ellipse cx="600" cy="360" rx="130" ry="34" fill="none" stroke="#FFF6C9" stroke-width="16" filter="url(#g20)"/><ellipse cx="600" cy="360" rx="130" ry="34" fill="none" stroke="#FFFFFF" stroke-width="7"/>
      <circle cx="600" cy="565" r="58" fill="#0F1923" stroke="#ECE8E1" stroke-width="6"/><path d="M600 528 L612 556 L642 556 L618 574 L627 604 L600 586 L573 604 L582 574 L558 556 L588 556 Z" fill="#3FD9C3"/>`);
  },
  // 8. Circuito: pistas de neón sobre placa oscura
  circuito() {
    sem(81); let p = '', d = '';
    for (let i = 0; i < 46; i++) { let x = Math.round(azar() * 12) * 100, y = Math.round(azar() * 12) * 100; let s = `M${x} ${y}`; for (let k = 0; k < 6; k++) { if (azar() < 0.5) x += (azar() < 0.5 ? -1 : 1) * 100; else y += (azar() < 0.5 ? -1 : 1) * 100; if (azar() < 0.3) { x += 50; y += 50; } s += ` L${x} ${y}`; }
      const c = azar() < 0.7 ? '#3FD9C3' : '#FF4655'; p += `<path d="${s}" stroke="${c}" stroke-width="4" fill="none" opacity=".85" filter="url(#g5)"/><path d="${s}" stroke="${c}" stroke-width="3" fill="none"/>`; d += `<circle cx="${x}" cy="${y}" r="9" fill="#0F1923" stroke="${c}" stroke-width="4"/>`; }
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0D2A26"/><stop offset="1" stop-color="#07120F"/></linearGradient>${brillo('g5', 7)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/>${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 100} 0V${S}M0 ${i * 100}H${S}" stroke="#3FD9C3" stroke-width="1" opacity=".07"/>`).join('')}${p}${d}
      <rect x="470" y="400" width="260" height="260" rx="8" fill="#0F1923" stroke="#3FD9C3" stroke-width="6"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${490 + i * 40}" y="380" width="14" height="20" fill="#3FD9C3"/><rect x="${490 + i * 40}" y="660" width="14" height="20" fill="#3FD9C3"/>`).join('')}
      <text x="600" y="555" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="64" fill="#3FD9C3">STX</text>`);
  },
  // 9. Ceniza: brasas que suben sobre carbón
  ceniza() {
    sem(91); let b = '';
    for (let i = 0; i < 170; i++) { const x = azar() * S, y = 300 + azar() * 900, r = 1.5 + azar() * 6, c = azar() < 0.6 ? '#FF8A3D' : azar() < 0.5 ? '#FFD27A' : '#FF4655'; b += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="${c}" opacity="${r2(0.35 + azar() * 0.6)}" filter="${r > 4 ? 'url(#g6)' : ''}"/>`; }
    for (let i = 0; i < 12; i++) { const x = 100 + azar() * 1000; b += `<path d="M${r2(x)} ${S} C${r2(x - 60)} 900 ${r2(x + 80)} 760 ${r2(x + 10 + azar() * 40)} ${r2(560 + azar() * 120)}" stroke="#FF6B3D" stroke-width="${r2(2 + azar() * 3)}" fill="none" opacity=".3" filter="url(#g6)"/>`; }
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121417"/><stop offset=".6" stop-color="#221A18"/><stop offset="1" stop-color="#5A1E10"/></linearGradient>${brillo('g6', 6)}${brillo('g90', 90)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/><ellipse cx="600" cy="1180" rx="700" ry="300" fill="#FF6B3D" opacity=".5" filter="url(#g90)"/>${b}
      <path d="M600 330 C540 420 640 470 600 560 C690 500 700 420 650 360 C660 420 630 440 600 330 Z" fill="#FF8A3D" filter="url(#g6)"/><path d="M600 380 C570 440 625 470 600 540 C650 500 655 450 630 410 C632 445 615 455 600 380 Z" fill="#FFD27A"/>`);
  },
  // 10. Tormenta: rayo sobre las grúas del puerto
  tormenta() {
    sem(101); let ll = '', gr = '';
    for (let i = 0; i < 60; i++) { const x = azar() * S; ll += `<path d="M${r2(x)} 0 l-40 ${S}" stroke="#9FB4FF" stroke-width="1.2" opacity=".14"/>`; }
    const grua = (x, h, s) => `<g transform="translate(${x} ${S - 210}) scale(${s})" fill="#0B0F1E"><rect x="-10" y="${-h}" width="20" height="${h}"/><rect x="-160" y="${-h - 20}" width="330" height="18"/><path d="M-160 ${-h - 2} L-100 ${-h + 60}" stroke="#0B0F1E" stroke-width="6"/><rect x="-150" y="${-h}" width="4" height="${h * 0.5}"/><rect x="-170" y="${-h * 0.5}" width="44" height="30"/></g>`;
    gr = grua(250, 380, 1) + grua(930, 330, 0.9) + grua(640, 260, 0.7);
    const rayo = 'M640 0 L560 260 L640 250 L520 560 L600 540 L470 860 L700 470 L610 490 L720 220 L640 230 L700 0 Z';
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B0E24"/><stop offset=".6" stop-color="#262A63"/><stop offset="1" stop-color="#3A2A6A"/></linearGradient>${brillo('g12', 14)}${brillo('g80', 80)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/>${ll}<circle cx="600" cy="420" r="380" fill="#8FA2FF" opacity=".28" filter="url(#g80)"/>
      <path d="${rayo}" fill="#C9D4FF" filter="url(#g12)"/><path d="${rayo}" fill="#FFFFFF"/>${gr}
      <rect y="${S - 210}" width="${S}" height="210" fill="#0B0F1E"/>${Array.from({ length: 10 }, (_, i) => `<path d="M0 ${S - 190 + i * 18} H${S}" stroke="#8FA2FF" stroke-width="2" opacity="${0.1 + (i % 3) * 0.05}"/>`).join('')}`);
  },
  // 11. Cobalto: escudo de hexágonos
  cobalto() {
    sem(111); let h = '';
    const hex = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 3 * i + Math.PI / 6; return [r2(cx + r * Math.cos(a)), r2(cy + r * Math.sin(a))]; }).map(p => p.join(',')).join(' ');
    for (let j = -1; j < 12; j++) for (let i = -1; i < 12; i++) { const cx = i * 104 + (j % 2) * 52, cy = j * 90, d = Math.hypot(cx - 600, cy - 520), k = Math.max(0, 1 - d / 620); h += `<polygon points="${hex(cx, cy, 56)}" fill="${azar() < 0.15 * k ? '#3FD9C3' : '#16408A'}" fill-opacity="${r2(0.15 + k * 0.5)}" stroke="#8FC4FF" stroke-width="2" stroke-opacity="${r2(0.15 + k * 0.6)}"/>`; }
    return svg(`<radialGradient id="c" cx=".5" cy=".44" r=".7"><stop offset="0" stop-color="#1E4FA8"/><stop offset=".6" stop-color="#0E2350"/><stop offset="1" stop-color="#070F24"/></radialGradient>${brillo('g50', 50)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/>${h}<path d="M600 300 L760 360 L740 600 Q700 720 600 780 Q500 720 460 600 L440 360 Z" fill="#8FC4FF" opacity=".3" filter="url(#g50)"/>
      <path d="M600 300 L760 360 L740 600 Q700 720 600 780 Q500 720 460 600 L440 360 Z" fill="#0F1923" stroke="#ECE8E1" stroke-width="10"/><path d="M600 360 L700 400 L688 590 Q660 680 600 720 Z" fill="#3FD9C3" opacity=".8"/>`);
  },
  // 12. Ascua: llama estilizada en rojo y negro
  ascua() {
    sem(121); let ll = '';
    for (let i = 0; i < 7; i++) { const s = 1 - i * 0.12, c = ['#FF4655', '#FF6B3D', '#FF8A3D', '#FFB36B', '#FFD27A', '#FFF1C9', '#FFFFFF'][i]; ll += `<path transform="translate(600 820) scale(${r2(s)}) translate(-600 -820)" d="M600 160 C700 330 860 420 820 620 C800 740 700 820 600 820 C500 820 400 740 380 620 C360 480 470 440 520 330 C540 420 590 440 600 380 C610 300 560 240 600 160 Z" fill="${c}"/>`; }
    return svg(`<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140A0C"/><stop offset="1" stop-color="#2A0C12"/></linearGradient>${brillo('g80', 80)}`,
      `<rect width="${S}" height="${S}" fill="url(#c)"/>${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 70 - 100} ${S} L${i * 70 + 300} 0" stroke="#FF4655" stroke-width="2" opacity=".08"/>`).join('')}
      <circle cx="600" cy="600" r="340" fill="#FF4655" opacity=".35" filter="url(#g80)"/>${ll}`);
  },
};
module.exports = { ARTE, S };
