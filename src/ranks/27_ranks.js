/* ===== Rango competitivo (fase 7): UN SOLO sistema. 8 rangos × 3 divisiones + Quásar (el rango top, sin divisiones).
   Los nombres salen del lore de Neo-Kaigan: de la chatarra del puerto a la luz más intensa del cielo de la ciudad. Las insignias van
   de metal apagado (óxido, remaches) a cromo, oro, neón, cristal, energía viva y holograma; las tres de arriba se mueven.
   RR por partida: victoria o derrota (más si la diferencia de rondas es grande) y un ajuste pequeño por rendimiento
   (puesto en tu equipo por ACS, ACS, bajas/muertes, plantados, desactivados y primeras bajas). 5 partidas de
   clasificación. El no competitivo no toca el rango. Sustituye a los dos sistemas anteriores (rango individual y de
   equipo): sus datos guardados se convierten o se borran al cargar. ===== */
D.ranks = [
  { id: 'chatarra', n: 'Chatarra', k: 'スクラップ', m: 'Óxido del puerto', c: '#8a6a52', hi: '#b8957a', lo: '#4a3426' },
  { id: 'remache', n: 'Remache', k: 'リベット', m: 'Hierro remachado', c: '#76828d', hi: '#b3bdc6', lo: '#38414a' },
  { id: 'cromo', n: 'Cromo', k: 'クローム', m: 'Cromo pulido', c: '#c3ced8', hi: '#ffffff', lo: '#5f6d7a' },
  { id: 'lingote', n: 'Lingote', k: 'インゴット', m: 'Oro de lingote', c: '#f0ae2e', hi: '#ffeaa0', lo: '#93620c' },
  { id: 'neon', n: 'Neón', k: 'ネオン', m: 'Tubo de neón', c: '#2fd6ff', hi: '#d2f8ff', lo: '#0b4d63' },
  { id: 'jade', n: 'Jade', k: 'ヒスイ', m: 'Cristal de jade', c: '#1fbf86', hi: '#b2f7dc', lo: '#0a5a3f' },
  { id: 'plasma', n: 'Plasma', k: 'プラズマ', m: 'Energía viva', c: '#a34bff', hi: '#ead4ff', lo: '#43148a' },
  { id: 'prisma', n: 'Prisma', k: 'プリズム', m: 'Holograma', c: '#ff4fa3', hi: '#ffffff', lo: '#4a2380' },
  { id: 'quasar', n: 'Quásar', k: 'クエーサー', m: 'El brillo más intenso de Neo-Kaigan · los 100 mejores', c: '#8fe9ff', hi: '#ffffff', lo: '#5a2bd9' },
];
D.RANK_TOP = 8; D.RANK_PLACE = 5;
D.rankName = r => !r ? 'Sin rango' : r.tier >= D.RANK_TOP ? D.ranks[D.RANK_TOP].n : D.ranks[Math.max(0, r.tier)].n + ' ' + (r.div + 1);
D.rankDiff = tier => { const v = [0, 0, 1, 1, 1, 2, 2, 3, 3][tier]; return v === undefined ? 1 : v; };   // dificultad de los bots en competitivo

const Rank = {
  // ---------- reglas ----------
  placed() { return P.tac.placed >= D.RANK_PLACE; },
  label(r) { r = r || P.tac.rank; return !this.placed() && r === P.tac.rank ? 'Sin clasificar' : D.rankName(r); },
  score(r) { return r ? r.tier * 300 + (r.tier >= D.RANK_TOP ? 0 : r.div * 100) + r.rr : -1; },
  // suma o resta RR con cambios de división y de rango (en Quásar el RR no tiene tope; si baja de 0 vuelves a Prisma 3)
  apply(delta) {
    const r = P.tac.rank, before = { tier: r.tier, div: r.div, rr: r.rr }, TOP = D.RANK_TOP;
    if (r.tier >= TOP) { r.tier = TOP; r.div = 0; r.rr += delta; if (r.rr < 0) { r.tier = TOP - 1; r.div = 2; r.rr = 80; } }
    else {
      r.rr += delta;
      while (r.rr >= 100 && r.tier < TOP) { r.rr -= 100; r.div++; if (r.div > 2) { r.div = 0; r.tier++; } if (r.tier >= TOP) { r.div = 0; break; } }
      while (r.rr < 0) { if (r.tier === 0 && r.div === 0) { r.rr = 0; break; } r.rr += 100; r.div--; if (r.div < 0) { r.div = 2; r.tier--; } }
    }
    if (this.score(r) > this.score(P.tac.peak)) P.tac.peak = { tier: r.tier, div: r.div, rr: r.rr };
    return { before, after: { tier: r.tier, div: r.div, rr: r.rr } };
  },
  // RR de una partida: resultado (y diferencia de rondas) + ajuste por rendimiento, que nunca cambia el signo
  calc(m) {
    const win = m.res === 'win', diff = Math.abs(m.my - m.th);
    const base = win ? Math.round(16 + Math.min(6, diff * 0.6)) : -Math.round(15 + Math.min(5, diff * 0.5));
    const perf = clamp(Math.round((3 - m.place) * 1.5 + clamp((m.acs - 200) / 40, -3, 4) + clamp((m.k - m.d) * 0.3, -3, 3) + (m.plants + m.defs) * 0.6 + m.fk * 0.4), -7, 7);
    const d = win ? clamp(base + perf, 8, 32) : clamp(base + perf, -30, -5);
    return { d, base, perf: d - base, why: `${m.place}.º de tu equipo · ACS ${m.acs} · ${m.k}/${m.d}${m.plants ? ' · ' + m.plants + ' plantado' + (m.plants > 1 ? 's' : '') : ''}${m.defs ? ' · ' + m.defs + ' desactivado' + (m.defs > 1 ? 's' : '') : ''}` };
  },
  // fin de una partida competitiva (Tac.finish): clasificación o RR
  matchEnd(m) {
    const t = P.tac, c = this.calc(m);
    if (!this.placed()) {
      t.placed++; if (m.res === 'win') t.placeW++; t.placePerf = (t.placePerf || 0) + c.perf; t.placeRes = (t.placeRes || []).concat(m.res === 'win' ? 'W' : 'L').slice(-D.RANK_PLACE);
      if (t.placed < D.RANK_PLACE) return { placement: t.placed, res: m.res, pips: t.placeRes.slice(), why: c.why };
      const avg = t.placePerf / D.RANK_PLACE, sc = t.placeW * 0.7 + avg * 0.2 + (P.settings.diff - 1) * 0.6;   // 3 victorias y buen juego ≈ Lingote; 5 y muy bueno ≈ Jade
      t.rank = { tier: clamp(Math.round(sc), 0, 5), div: clamp(Math.round(avg / 3 + 1), 0, 2), rr: 30 };
      if (this.score(t.rank) > this.score(t.peak)) t.peak = Object.assign({}, t.rank);
      return { placed: true, rank: Object.assign({}, t.rank), pips: t.placeRes.slice(), why: c.why };
    }
    const ch = this.apply(c.d); return { d: c.d, base: c.base, perf: c.perf, why: c.why, res: m.res, before: ch.before, after: ch.after };
  },
  // abandonar una competitiva: −30 RR (en clasificación cuenta como derrota) y 5 min de sanción
  abandon() {
    const t = P.tac; t.abandons++; t.penaltyUntil = Date.now() + 5 * 60 * 1000;
    if (!this.placed()) { this.matchEnd({ res: 'loss', my: 0, th: 13, place: 5, acs: 0, k: 0, d: 0, plants: 0, defs: 0, fk: 0 }); return null; }
    return this.apply(-30);
  },
  // tabla de Quásar (100 mejores): nombres inventados con RR estable por temporada
  board() {
    if (this._b && this._bs === P.tac.season) return this._b; let s = 99 + P.tac.season * 7; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const pre = ['Kai', 'Nox', 'Vel', 'Ryu', 'Sol', 'Zed', 'Mika', 'Ira', 'Taro', 'Lux', 'Juno', 'Rex', 'Ivo', 'Ona', 'Aki', 'Bru', 'Cyd', 'Dax'], suf = ['', 'x', '_pro', 'zz', '99', 'TV', '_gg', 'ito', 'ex', '7', 'ön', 'ay'];
    const o = []; for (let i = 0; i < 100; i++) o.push({ n: pre[(R() * pre.length) | 0] + suf[(R() * suf.length) | 0] + (R() < 0.3 ? ((R() * 90) | 0) : ''), rr: 0 });
    o.forEach((e, i) => { e.rr = Math.round(900 - i * 8.2 - R() * 4); }); this._bs = P.tac.season; return (this._b = o);
  },

  // ---------- insignia (SVG): silueta y material según el rango; las tres de arriba, animadas ----------
  _n: 0,
  icon(r, size, o) {
    size = size || 40; o = o || {}; const I = '#140e1c', id = 'rk' + (++this._n) + '_', anim = !o.still;
    const t = r ? clamp(r.tier, 0, D.RANK_TOP) : -1, div = r ? clamp(r.div, 0, 2) : 0, R = t >= 0 ? D.ranks[t] : null;
    const svg = (body, defs) => `<svg class="rki rk7 t${t}" width="${size}" height="${size}" viewBox="0 0 64 64"><defs>${defs || ''}</defs>${body}</svg>`;
    const SH = 'M32 7 51 13.5V30c0 12.5-8.2 20.5-19 26C21.2 50.5 13 42.5 13 30V13.5z';
    if (t < 0) return svg(`<path d="${SH}" fill="#3a3346" stroke="${I}" stroke-width="3" stroke-linejoin="round"/><path d="M32 12 46 17v13c0 9.5-6 16-14 20.5" fill="none" stroke="#5d5470" stroke-width="2"/><text x="32" y="38" text-anchor="middle" font-family="Impact,'Bebas Neue',sans-serif" font-size="20" fill="#b9aecb">?</text>`);
    if (t === D.RANK_TOP) return this.top(size, id, anim);
    const c = R.c, hi = R.hi, lo = R.lo, mir = s => `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`, both = s => s + mir(s);
    let defs = '', fill = c, extra = '', back = '', front = '';
    // material
    if (t === 0) { extra = `<circle cx="24" cy="24" r="4.5" fill="${lo}" opacity=".7"/><circle cx="40" cy="36" r="6" fill="${lo}" opacity=".6"/><circle cx="27" cy="43" r="3" fill="${lo}" opacity=".7"/><path d="M19 20l9 5M36 18l6 9M22 34l7 3" stroke="${hi}" stroke-width="1.2" opacity=".55"/>`; }
    else if (t === 1) { extra = [[20, 17], [44, 17], [17, 30], [47, 30], [25, 45], [39, 45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${hi}" stroke="${I}" stroke-width="1.2"/>`).join('') + `<path d="M32 11 47 16.3V30c0 10-6.4 16.7-15 21.4" fill="none" stroke="${lo}" stroke-width="2"/>`; }
    else if (t === 2) { defs = `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".34" stop-color="${c}"/><stop offset=".48" stop-color="${lo}"/><stop offset=".52" stop-color="${hi}"/><stop offset=".78" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`; fill = `url(#${id}g)`; }
    else if (t === 3) { defs = `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`; fill = `url(#${id}g)`; extra = `<path d="M44 14l1.4 3.6 3.6 1.4-3.6 1.4L44 24l-1.4-3.6-3.6-1.4 3.6-1.4z" fill="#fff"/>`; }
    else if (t === 4) { defs = `<filter id="${id}f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2"/></filter>`; fill = '#1b1030'; front = `<path d="${SH}" fill="none" stroke="${c}" stroke-width="4" filter="url(#${id}f)" opacity=".95"${anim ? '><animate attributeName="opacity" values=".95;.55;.95;.9;.95" dur="2.4s" repeatCount="indefinite"/></path>' : '/>'}<path d="M32 12.5 46.5 17.5V30c0 10-6.5 16.6-14.5 21.2C24 46.6 17.5 40 17.5 30V17.5z" fill="none" stroke="${hi}" stroke-width="1.6"/>`; }
    else if (t === 5) { fill = c; extra = `<path d="M32 7 13 13.5V30L32 31z" fill="${hi}" opacity=".55"/><path d="M32 31 51 30c0 12.5-8.2 20.5-19 26z" fill="${lo}" opacity=".75"/><path d="M32 31 13 30c0 12.5 8.2 20.5 19 26z" fill="${c}" opacity=".9"/><path d="M32 7v24M13 30h38" stroke="${I}" stroke-width="1" opacity=".35"/>`; }
    else if (t === 6) { defs = `<radialGradient id="${id}g" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="${hi}"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`; fill = `url(#${id}g)`;
      extra = `<circle cx="32" cy="31" r="7" fill="${hi}" opacity=".9">${anim ? '<animate attributeName="r" values="6;9;6" dur="1.5s" repeatCount="indefinite"/><animate attributeName="opacity" values=".95;.5;.95" dur="1.5s" repeatCount="indefinite"/>' : ''}</circle><path d="M32 13l-3 9 5 3-4 8M44 22l-6 4 3 4-5 6M20 24l6 3-2 5 5 5" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round" opacity=".8"/>`; }
    else if (t === 7) { defs = `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1" spreadMethod="reflect"><stop offset="0" stop-color="#ff4fa3"/><stop offset=".25" stop-color="#FF4655"/><stop offset=".5" stop-color="#7ddc5a"/><stop offset=".75" stop-color="#2fd6ff"/><stop offset="1" stop-color="#a34bff"/>${anim ? '<animateTransform attributeName="gradientTransform" type="translate" values="0 0;1 1;0 0" dur="4s" repeatCount="indefinite"/>' : ''}</linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><path d="${SH}"/></clipPath>`;
      fill = `url(#${id}g)`; extra = `<g clip-path="url(#${id}c)"><rect x="-30" y="0" width="16" height="64" fill="url(#${id}s)" transform="skewX(-20)">${anim ? '<animate attributeName="x" values="-30;80;80" keyTimes="0;.6;1" dur="2.6s" repeatCount="indefinite"/>' : ''}</rect></g>`; }
    // silueta: escudo; aletas desde Cromo; alas desde Neón; corona desde Plasma
    if (t >= 2 && t <= 3) back = both(`<path d="M13 15 6.5 12.5 8.5 23 13 25z" fill="${lo}" stroke="${I}" stroke-width="2.4" stroke-linejoin="round"/>`);
    if (t >= 4) back = both(`<path d="M13 16 2 11l3 9-3 3 6 3-2 4 7 1z" fill="${t === 4 ? '#1b1030' : lo}" stroke="${t === 4 ? c : I}" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 19 5.5 17M12 24 6 24.5" stroke="${t === 4 ? c : hi}" stroke-width="1.3" opacity=".8"/>`);
    if (t >= 6) back += `<path d="M21 10 22.5 2l5 5 4.5-6 4.5 6 5-5 1.5 8z" fill="${hi}" stroke="${I}" stroke-width="2.2" stroke-linejoin="round"/>`;
    const shine = t >= 2 && t !== 4 ? `<path d="M32 7 51 13.5V19L15 37C13.7 34.8 13 32.5 13 30V13.5z" fill="#fff" opacity="${t === 5 ? 0.12 : 0.2}"/>` : '';
    const chev = [0, 1, 2].slice(0, div + 1).map(i => `<path d="M22 ${48 - i * 5.5}l10-5 10 5" fill="none" stroke="${I}" stroke-width="4" stroke-linejoin="round"/><path d="M22 ${48 - i * 5.5}l10-5 10 5" fill="none" stroke="${t === 4 ? c : '#fff'}" stroke-width="1.6" stroke-linejoin="round"/>`).join('');
    return svg(`${back}<path d="${SH}" fill="${fill}" stroke="${I}" stroke-width="3.2" stroke-linejoin="round"/>${extra}${shine}${front}<path d="${SH}" fill="none" stroke="${I}" stroke-width="3.2" stroke-linejoin="round"/>${chev}`, defs);
  },
  // Quásar: núcleo blanco ardiente con disco de acreción violeta que gira, chorros de luz cian que laten y estrellas
  top(size, id, anim) {
    const I = '#140e1c', stars = [[14, 18, 1.1], [50, 14, 0.9], [47, 49, 1.2], [17, 47, 0.8], [11, 33, 0.7], [54, 32, 0.9], [26, 10, 0.7], [39, 55, 0.7]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85">${anim ? `<animate attributeName="opacity" values=".9;.25;.9" dur="${1.6 + i * 0.37}s" repeatCount="indefinite"/>` : ''}</circle>`).join('');
    return `<svg class="rki rk7 t8" width="${size}" height="${size}" viewBox="0 0 64 64"><defs>
      <radialGradient id="${id}c" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#fff3c4"/><stop offset=".62" stop-color="#ffb84d"/><stop offset="1" stop-color="#ff7a3d" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3b1c86"/><stop offset=".7" stop-color="#160c33"/><stop offset="1" stop-color="#0a0718"/></radialGradient>
      <linearGradient id="${id}j" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7af0ff" stop-opacity="0"/><stop offset=".5" stop-color="#e8fdff"/><stop offset="1" stop-color="#7af0ff" stop-opacity="0"/></linearGradient></defs>
      <circle cx="32" cy="32" r="29" fill="url(#${id}b)"/>${stars}
      <g transform="rotate(-24 32 32)"><rect x="30.2" y="1" width="3.6" height="62" rx="1.8" fill="url(#${id}j)" opacity=".95">${anim ? '<animate attributeName="opacity" values=".95;.45;.95" dur="1.3s" repeatCount="indefinite"/>' : ''}</rect>
        <ellipse cx="32" cy="32" rx="24" ry="7.2" fill="none" stroke="#a34bff" stroke-width="4.2" opacity=".95"/>
        <ellipse cx="32" cy="32" rx="24" ry="7.2" fill="none" stroke="#7af0ff" stroke-width="1.6" stroke-dasharray="7 5">${anim ? '<animate attributeName="stroke-dashoffset" from="0" to="-48" dur="2.4s" repeatCount="indefinite"/>' : ''}</ellipse></g>
      <circle cx="32" cy="32" r="11.5" fill="url(#${id}c)">${anim ? '<animate attributeName="r" values="10.5;13;10.5" dur="1.6s" repeatCount="indefinite"/>' : ''}</circle><circle cx="32" cy="32" r="4.6" fill="#fff"/>
      <path d="M8 32a24 7.2 0 0 0 48 0" transform="rotate(-24 32 32)" fill="none" stroke="#ffd36b" stroke-width="3" opacity=".9"/>
      <circle cx="32" cy="32" r="29" fill="none" stroke="${I}" stroke-width="3.2"/><circle cx="32" cy="32" r="26.6" fill="none" stroke="#8fe9ff" stroke-width="1" opacity=".55"/></svg>`;
  },

  // ---------- carrera: la escalera de rangos, las reglas y la tabla de Quásar ----------
  page() {
    const t = P.tac, me = t.rank, ok = this.placed();
    const lad = D.ranks.map((R, i) => { const cur = ok && Math.min(me.tier, D.RANK_TOP) === i, top = i === D.RANK_TOP;
      return `<div class="rk7c ${cur ? 'cur' : ''} ${top ? 'top' : ''}" style="--c:${R.c}">${cur ? '<span class="tu">TÚ</span>' : ''}<div class="ic">${this.icon({ tier: i, div: top ? 0 : cur ? me.div : 2, rr: 0 }, 76)}</div><b>${R.n.toUpperCase()}</b><i>${R.k}</i><small>${R.m}</small>${top ? '<em>sin divisiones</em>' : '<em>3 divisiones</em>'}</div>`; }).join('');
    const bd = this.board(), lg = ok && me.tier >= D.RANK_TOP;
    const rows = bd.slice(0, 12).map((e, i) => `<tr><td>${i + 1}</td><td>${esc(e.n)}</td><td>${e.rr} RR</td></tr>`).join('') + (lg ? `<tr class="me"><td>${Math.max(1, bd.filter(e => e.rr > me.rr).length + 1)}</td><td>${esc(P.name)}</td><td>${me.rr} RR</td></tr>` : '');
    return `<div class="rkpage rk7p"><div class="rkhead"><h2>RANGO COMPETITIVO</h2><small>TEMPORADA ${t.season}</small></div>
      <div class="rk7lad">${lad}</div>
      <div class="rk7cols"><div><h3>CÓMO FUNCIONA</h3><ul class="rk7rules">
        <li><b>${D.RANK_PLACE} partidas de clasificación</b> para recibir tu primer rango (cuentan las victorias y cómo juegas).</li>
        <li><b>Victoria:</b> entre +8 y +32 RR. <b>Derrota:</b> entre −5 y −30 RR. Una paliza mueve más puntos.</li>
        <li><b>Rendimiento:</b> un ajuste de hasta ±7 RR por tu puesto en el equipo, ACS, bajas, plantados, desactivados y primeras bajas. Nunca convierte una derrota en ganancia.</li>
        <li><b>100 RR</b> por división y 3 divisiones por rango. En <b>Quásar</b> el RR no tiene tope y te mide con los 100 mejores.</li>
        <li><b>No competitivo</b>, Escaramuza, Carrera y el campo de tiro <b>no cambian tu rango</b>. Abandonar: −30 RR y 5 minutos de sanción.</li></ul></div>
        <div><h3>QUÁSAR · TOP 100</h3><table class="lb">${rows}</table>${lg ? '' : `<p class="note">Llega a Quásar para entrar en la tabla${ok ? `: te faltan ${Math.max(0, this.score({ tier: D.RANK_TOP, div: 0, rr: 0 }) - this.score(me))} RR` : ''}.</p>`}</div></div></div>`;
  },
  // perfil: rango actual con su barra y rango máximo de la temporada
  profBox() {
    const t = P.tac, ok = this.placed(), me = t.rank, top = me.tier >= D.RANK_TOP;
    const pips = Array.from({ length: D.RANK_PLACE }, (_, i) => { const v = (t.placeRes || [])[i]; return `<i class="${v === 'W' ? 'w' : v === 'L' ? 'l' : ''}"></i>`; }).join('');
    return `<div class="rkbox rk7box"><div>${this.icon(ok ? me : null, 72)}<small>RANGO ACTUAL</small><b>${esc(this.label())}</b>${ok ? `<em>${me.rr} RR${top ? '' : ' / 100'}</em><i class="rbar"><u style="width:${top ? 100 : me.rr}%"></u></i>` : `<em>Clasificación ${t.placed} / ${D.RANK_PLACE}</em><span class="rk7pips">${pips}</span>`}</div>
      <div>${this.icon(ok ? t.peak : null, 72)}<small>MÁXIMO DE LA TEMPORADA</small><b>${ok ? esc(D.rankName(t.peak)) : '—'}</b><em>Temporada ${t.season}</em></div></div>`;
  },

  // ---------- pantalla de fin de partida ----------
  resultHTML(rr) {
    if (!rr) return '';
    const pips = (rr.pips || []).concat(Array(D.RANK_PLACE).fill('')).slice(0, D.RANK_PLACE).map(v => `<i class="${v === 'W' ? 'w' : v === 'L' ? 'l' : ''}"></i>`).join('');
    if (rr.placement) return `<div class="rrb rk7r"><small>CLASIFICACIÓN</small><b>${rr.placement} / ${D.RANK_PLACE}</b><span class="rk7pips">${pips}</span><span class="ptxt">Tu rango aparece al terminar las ${D.RANK_PLACE} partidas · ${esc(rr.why || '')}</span></div>`;
    if (rr.placed) return `<div class="rrb rk7r up"><div class="rki2 pop">${this.icon(rr.rank, 96)}</div><small>RANGO INICIAL</small><b>${esc(D.rankName(rr.rank))}</b><span class="rk7pips">${pips}</span></div>`;
    const b = rr.before, top = b.tier >= D.RANK_TOP, sg = n => (n >= 0 ? '+' : '−') + Math.abs(n);
    return `<div class="rrb rk7r ${rr.d >= 0 ? 'up' : 'dn'}"><div class="rki2" id="rrico">${this.icon(b, 96)}</div><small id="rrname">${esc(D.rankName(b))}</small>
      <b id="rrd">${sg(rr.d)} RR</b><i class="rbar"><u id="rrbar" style="width:${top ? 100 : b.rr}%"></u></i><span class="rk7val" id="rrval">${b.rr} RR</span>
      <div class="rk7why"><span>${rr.res === 'win' ? 'Victoria' : 'Derrota'}</span><b>${sg(rr.base)}</b><span>Rendimiento <small>${esc(rr.why)}</small></span><b>${sg(rr.perf)}</b></div><em id="rrmsg"></em></div>`;
  },
  animate(rr) {
    if (!rr) return; if (rr.placed) { setTimeout(() => this.up(rr.rank, '¡RANGO!'), 1300); return; } if (rr.placement) return;
    const b = rr.before, a = rr.after, ch = b.tier !== a.tier || b.div !== a.div, up = this.score(a) > this.score(b), topA = a.tier >= D.RANK_TOP;
    const bar = () => $('rrbar'), val = (n) => { const e = $('rrval'); if (e) e.textContent = n + ' RR'; };
    setTimeout(() => {
      const u = bar(); if (!u) return;
      if (!ch) { u.style.width = (topA ? 100 : a.rr) + '%'; val(a.rr); return; }
      u.style.width = (up ? 100 : 0) + '%';
      setTimeout(() => {
        const ic = $('rrico'); if (!ic) return; ic.innerHTML = this.icon(a, 96); ic.classList.remove('pop', 'sink'); void ic.offsetWidth; ic.classList.add(up ? 'pop' : 'sink');
        $('rrname').textContent = D.rankName(a); const msg = $('rrmsg'); if (msg) { msg.textContent = up ? '¡ASCENSO!' : 'DESCENSO'; msg.className = up ? 'up' : 'dn'; }
        u.style.transition = 'none'; u.style.width = (up ? 0 : 100) + '%'; void u.offsetWidth; u.style.transition = ''; u.style.width = (topA ? 100 : a.rr) + '%'; val(a.rr);
        if (up) { Snd.levelup(); setTimeout(() => this.up(a), 900); } else { Snd.deny(); setTimeout(() => this.down(a), 700); }
      }, 950);
    }, 700);
  },
  // "splash" anime al subir (rayos, golpe, katakana) y uno sobrio al bajar
  up(r, title) { if (typeof Revista !== 'undefined' && Revista.ascenso && $('rvsplash')) return Revista.ascenso(r, title); },
  down(r) {
    let el = $('rk7down'); if (!el) { el = document.createElement('div'); el.id = 'rk7down'; document.body.appendChild(el); el.addEventListener('click', () => el.classList.remove('on')); el.addEventListener('animationend', e => { if (e.target === el) el.classList.remove('on'); }); }
    el.innerHTML = `<div class="bd"><div class="ic">${this.icon(r, 150, { still: true })}</div><small>DESCENSO</small><b>${esc(D.rankName(r).toUpperCase())}</b><p>La próxima victoria cuenta igual. Sigue jugando.</p></div>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  },

  // ---------- datos guardados: del sistema antiguo al nuevo (una sola vez) ----------
  migrate() {
    const t = P.tac; if (!t) return;
    if (t.rkv !== 7) {
      // escalera anterior: 7 rangos + top (7). Ahora 8 + top (8). Los dos rangos de equipo desaparecen.
      for (const r of [t.rank, t.peak]) if (r) { if (r.tier >= 7) { r.tier = 8; r.div = 0; } r.tier = clamp(r.tier | 0, 0, 8); r.div = clamp(r.div | 0, 0, 2); r.rr = Math.max(0, r.rr | 0); }
      delete t.trank; delete t.tplaced; t.placeRes = t.placeRes || []; t.placePerf = t.placePerf || 0; t.rkv = 7;
    }
    if (t.history && t.history.length > 10) t.history = t.history.slice(0, 10);
    if (!t.peak || this.score(t.peak) < this.score(t.rank)) t.peak = Object.assign({}, t.rank);
  },
  css: `
.rk7p .rk7lad{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:8px;margin:14px 0 6px}
.rk7c{position:relative;display:grid;justify-items:center;align-content:start;gap:2px;padding:12px 4px 10px;background:rgba(236,232,225,.05);border:2px solid rgba(236,232,225,.1);text-align:center}
.rk7c .ic{height:78px;display:grid;place-items:center}.rk7c b{font:400 22px/1 var(--dp,Impact);letter-spacing:.05em;color:var(--c)}.rk7c i{font:900 11px var(--jp,sans-serif);color:var(--pnk,#ff4fa3);font-style:normal;letter-spacing:.1em}
.rk7c small{font-size:11.5px;line-height:1.2;color:var(--mut,var(--gris));min-height:28px}.rk7c em{font:600 10.5px var(--hd,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:rgba(236,232,225,.45);font-style:normal}
.rk7c.cur{background:rgba(255,70,85,.14);border-color:var(--yel,var(--rojo));transform:translateY(-4px);box-shadow:5px 5px 0 rgba(8,13,19,.5)}.rk7c.top{background:linear-gradient(180deg,rgba(255,210,31,.14),rgba(255,79,163,.08))}
.rk7c .tu{position:absolute;top:-10px;right:-6px;font:400 16px var(--dp,Impact);background:var(--yel,var(--rojo));color:var(--ink,var(--fondo-2));padding:2px 8px;transform:rotate(6deg);box-shadow:2px 2px 0 var(--ink,var(--fondo-2))}
.rk7cols{display:grid;grid-template-columns:1.25fr 1fr;gap:26px}.rk7rules{margin:0;padding-left:18px;display:grid;gap:7px;font-size:14.5px;line-height:1.35}.rk7rules b{color:var(--yel,var(--rojo))}
.rk7box .rbar{display:block;margin:6px auto 0;max-width:180px}.rk7pips{display:flex;gap:5px;justify-content:center;margin-top:6px}.rk7pips i{width:14px;height:14px;transform:rotate(45deg);background:rgba(236,232,225,.12);box-shadow:inset 0 0 0 2px rgba(236,232,225,.25)}
.rk7pips i.w{background:#7ddc5a}.rk7pips i.l{background:var(--rojo)}
.rk7r .rki2{display:block;margin:0 auto 2px}.rk7r .rbar{height:10px}.rk7val{display:block;font:600 12px var(--hd,sans-serif);letter-spacing:.12em;color:#5b4f6b;margin-top:3px}
.rk7why{display:grid;grid-template-columns:1fr auto;gap:2px 10px;text-align:left;margin-top:8px;font-size:13px;font-weight:600}.rk7why b{font:400 18px var(--dp,Impact)!important;text-align:right}.rk7why small{display:block;font-weight:500;font-size:11px;color:#6a5e7a;letter-spacing:0}
.rk7r em{display:block;font:400 26px var(--dp,Impact);font-style:normal;letter-spacing:.08em;margin-top:6px}.rk7r em.up{color:#1f8a3a}.rk7r em.dn{color:#5b4f6b}
.rki2.sink{animation:rk7sink 1.1s ease both}@keyframes rk7sink{0%{transform:translateY(-8px);filter:grayscale(0)}40%{transform:translateY(6px);filter:grayscale(1) brightness(.7)}100%{transform:none;filter:grayscale(.35)}}
#rk7down{position:fixed;inset:0;z-index:80;display:none;place-items:center;background:rgba(14,12,20,.86);cursor:pointer}
#rk7down.on{display:grid;animation:rk7fade 3.4s ease both}@keyframes rk7fade{0%{opacity:0}12%{opacity:1}82%{opacity:1}100%{opacity:0}}
#rk7down .bd{display:grid;justify-items:center;gap:6px;color:#cfc8d8;text-align:center}#rk7down .ic{filter:grayscale(.55) drop-shadow(0 10px 18px rgba(0,0,0,.6));animation:rk7drop 1.2s ease .1s both}
@keyframes rk7drop{0%{transform:translateY(-30px);opacity:0}100%{transform:none;opacity:1}}
#rk7down small{font:600 14px var(--hd,sans-serif);letter-spacing:.5em;color:#8f879c}#rk7down b{font:400 46px var(--dp,Impact);letter-spacing:.08em;color:#e9e4ef}#rk7down p{margin:0;font-size:14px;color:#8f879c}
`,
};
{
  const st = document.createElement('style'); st.id = 'rk7css'; st.textContent = Rank.css; document.head.appendChild(st);
  const L = Save.load.bind(Save); Save.load = function () { const r = L.apply(this, arguments); try { Rank.migrate(); } catch (e) { console.warn('rangos', e); } return r; };
  const sh = Menu.show; Menu.show = function () { Rank.migrate(); Spons.st(); return sh.apply(this, arguments); };
}
