/* ===== Paso 2.6: sistema de TARJETAS DE JUGADOR =====
   Una tarjeta es un objeto de datos; el juego la dibuja en tres formatos: alta (estandarte del menú y del perfil), ancha
   (placa del grupo y de los marcadores) y textura 3D (estandarte detrás del personaje en el menú principal).

   ─── CÓMO AÑADIR TARJETAS ────────────────────────────────────────────────────────────────────────────────────────────
   Cards.add({
     id: 'mi_tarjeta',              // único, sin espacios
     name: 'Mi tarjeta',            // nombre visible
     rar: 2,                        // 0 Común · 1 Rara · 2 Épica · 3 Legendaria · 4 Mítica (color del marco)
     c: ['#ff8a3d', '#1a0f2a', '#ffd84a'],   // fondo, fondo oscuro y acento
     art: 'skyline',                // dibujo: lines sun grid tri waves shards rings skyline storm koi circuit moon claw crown quasar image
     img: 'data:image/png;base64,…',          // solo con art: 'image' (imagen vertical de unos 300×600)
     anim: 'shine',                 // none · shine (barrido de luz) · pulse (brillo) · scan (líneas de escáner)
     price: 450,                    // si tiene precio se puede comprar (tienda y taquilla)
     rank: 5,                       // o se desbloquea al llegar a ese rango (índice de D.ranks)
     owner: 'NombreDelJugador',     // tarjeta personal: solo la ve y la equipa el jugador con ese nombre
     quote: 'Frase corta',          // aparece en el estandarte grande
   });
   Nada más: aparece en la taquilla, se puede equipar y se ve en el menú, el perfil y el grupo.
   ───────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const Cards = {
  list: [], byId: {},
  add(def) {
    const d = Object.assign({ rar: 0, c: ['#1d2633', '#0b0f15', '#d9f74a'], art: 'lines', anim: 'none' }, def); if (!d.id) return null;
    if (!d.art && d.p) d.art = d.p; d.p = d.p || d.art; d.name = d.name || d.id; this.byId[d.id] = d; const i = this.list.findIndex(x => x.id === d.id); if (i >= 0) this.list[i] = d; else this.list.push(d);
    // compatibilidad: el resto del juego (taquilla, tienda, perfil) sigue leyendo D.cards
    const j = D.cards.findIndex(x => x.id === d.id); if (j >= 0) D.cards[j] = d; else D.cards.push(d); return d;
  },
  get(id) { return this.byId[id] || this.byId.base || this.list[0]; },
  mine(c) { return !c.owner || c.owner === P.name; },
  // las tarjetas personales de este jugador pasan a su colección sin comprarlas
  grant() { const o = P.tac.owned.cards; for (const c of this.list) if (c.owner && c.owner === P.name && !o.includes(c.id)) o.push(c.id); },
  owned(c) { const t = P.tac; return !!c && this.mine(c) && (c.id === 'base' || (t.owned.cards || []).includes(c.id) || (c.rank !== undefined && t.placed >= D.RANK_PLACE && t.peak.tier >= c.rank) || (c.owner && c.owner === P.name)); },
  // ---------- dibujo (SVG 100 × 160) ----------
  ART: {
    lines: (a, b, k) => Array.from({ length: 9 }, (_, i) => `<path d="M${-20 + i * 18} 160 L${40 + i * 18} 0" stroke="${k}" stroke-width="2" opacity=".35"/>`).join(''),
    sun: (a, b, k) => `<circle cx="50" cy="70" r="34" fill="${k}" opacity=".55"/>` + Array.from({ length: 6 }, (_, i) => `<rect x="0" y="${76 + i * 8}" width="100" height="3" fill="${b}"/>`).join(''),
    grid: (a, b, k) => Array.from({ length: 12 }, (_, i) => `<path d="M0 ${90 + i * 8}H100M${i * 10} 90 L${-60 + i * 22} 160" stroke="${k}" opacity=".5"/>`).join('') + `<path d="M0 90H100" stroke="${k}" stroke-width="2"/>`,
    tri: (a, b, k) => Array.from({ length: 7 }, (_, i) => `<path d="M${i * 16 - 8} 160 L${i * 16 + 8} ${100 - (i % 3) * 18} L${i * 16 + 24} 160z" fill="${k}" opacity="${0.2 + (i % 3) * 0.12}"/>`).join(''),
    waves: (a, b, k) => Array.from({ length: 6 }, (_, i) => `<path d="M0 ${70 + i * 14} Q25 ${60 + i * 14} 50 ${70 + i * 14} T100 ${70 + i * 14}" fill="none" stroke="${k}" stroke-width="2" opacity=".5"/>`).join(''),
    shards: (a, b, k) => Array.from({ length: 8 }, (_, i) => `<path d="M${(i * 37) % 100} ${(i * 53) % 160} l14 -24 l10 30z" fill="${k}" opacity=".35"/>`).join(''),
    rings: (a, b, k) => Array.from({ length: 5 }, (_, i) => `<circle cx="50" cy="64" r="${10 + i * 12}" fill="none" stroke="${k}" stroke-width="2" opacity="${0.7 - i * 0.12}"/>`).join(''),
    // nuevas: ciudad al atardecer, tormenta sobre el puerto, carpas koi, circuito, luna sobre las azoteas, zarpazo y corona
    skyline: (a, b, k) => `<circle cx="64" cy="58" r="20" fill="${k}" opacity=".9"/>` + [[2, 74, 12], [15, 62, 10], [26, 84, 9], [36, 48, 12], [49, 70, 8], [58, 40, 11], [70, 66, 10], [81, 54, 9], [91, 78, 9]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${160 - y}" fill="${b}"/>` + Array.from({ length: Math.floor((150 - y) / 9) }, (_, j) => `<rect x="${x + 2}" y="${y + 5 + j * 9}" width="2" height="3" fill="${k}" opacity="${(j + x) % 3 ? 0.15 : 0.75}"/><rect x="${x + w - 4}" y="${y + 5 + j * 9}" width="2" height="3" fill="${k}" opacity="${(j * 2 + x) % 4 ? 0.12 : 0.6}"/>`).join('')).join('') + `<rect x="0" y="146" width="100" height="14" fill="${b}"/>`,
    storm: (a, b, k) => Array.from({ length: 14 }, (_, i) => `<path d="M${i * 8} 0 l-6 160" stroke="#fff" stroke-width=".6" opacity=".12"/>`).join('') + `<path d="M8 160V96h4v-8h18v8h-14v64M62 160V84h3v-6h28v6h-22v76" fill="${b}"/><path d="M12 92l18-10M65 82l26-14" stroke="${b}" stroke-width="2"/>` + `<path d="M58 10 44 58h12L40 108l30-58H58l12-40z" fill="${k}"/><path d="M58 10 44 58h12L40 108l30-58H58l12-40z" fill="none" stroke="#fff" stroke-width="1" opacity=".8"/>`,
    koi: (a, b, k) => Array.from({ length: 4 }, (_, i) => `<circle cx="50" cy="80" r="${16 + i * 13}" fill="none" stroke="#fff" stroke-width="1" opacity="${0.22 - i * 0.04}"/>`).join('') + `<g transform="rotate(-30 50 80)"><ellipse cx="50" cy="56" rx="9" ry="18" fill="${k}"/><path d="M50 72l-9 12h18z" fill="${k}"/><circle cx="47" cy="44" r="1.6" fill="${b}"/><ellipse cx="53" cy="58" rx="3" ry="5" fill="#fff" opacity=".7"/></g><g transform="rotate(150 50 80)"><ellipse cx="50" cy="56" rx="9" ry="18" fill="#fff"/><path d="M50 72l-9 12h18z" fill="#fff"/><circle cx="47" cy="44" r="1.6" fill="${b}"/><ellipse cx="48" cy="60" rx="4" ry="6" fill="${k}" opacity=".8"/></g>`,
    circuit: (a, b, k) => [[10, 150, 10, 110, 30, 90, 30, 40], [30, 160, 30, 128, 50, 108, 50, 20], [58, 160, 58, 120, 74, 104, 74, 60, 90, 44], [88, 150, 88, 96], [18, 30, 40, 30, 50, 20]].map(p => `<polyline points="${p.join(' ')}" fill="none" stroke="${k}" stroke-width="2" opacity=".75"/><circle cx="${p[p.length - 2]}" cy="${p[p.length - 1]}" r="3" fill="${b}" stroke="${k}" stroke-width="1.6"/>`).join('') + `<rect x="36" y="64" width="28" height="28" fill="${b}" stroke="${k}" stroke-width="2"/><rect x="43" y="71" width="14" height="14" fill="${k}" opacity=".85"/>`,
    moon: (a, b, k) => `<circle cx="58" cy="54" r="26" fill="${k}"/><circle cx="66" cy="48" r="5" fill="${b}" opacity=".18"/><circle cx="50" cy="62" r="3" fill="${b}" opacity=".15"/><path d="M0 70 q20 -8 40 0 t40 0 t40 0" fill="none" stroke="#fff" stroke-width="5" opacity=".14"/>` + `<path d="M0 160V118h22v-8h18v8h10v-18h4v18h26v-6h20v48z" fill="${b}"/><path d="M52 100V80M48 84h8" stroke="${b}" stroke-width="1.6"/>`,
    claw: (a, b, k) => [0, 1, 2].map(i => `<path d="M${18 + i * 22} 24 Q${34 + i * 22} 80 ${26 + i * 22} 140 Q${30 + i * 22} 80 ${22 + i * 22} 24z" fill="${k}"/><path d="M${18 + i * 22} 24 Q${34 + i * 22} 80 ${26 + i * 22} 140" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/>`).join(''),
    quasar: (a, b, k) => Array.from({ length: 16 }, (_, i) => `<circle cx="${(i * 41) % 100}" cy="${(i * 67) % 160}" r="${i % 4 ? 0.6 : 1.1}" fill="#fff" opacity="${0.3 + (i % 3) * 0.2}"/>`).join('') + `<path d="M46 0 L50 72 L54 0z" fill="${k}" opacity=".4"/><path d="M46 160 L50 72 L54 160z" fill="${k}" opacity=".4"/><circle cx="50" cy="72" r="24" fill="${k}" opacity=".18"/><g transform="rotate(-16 50 72)"><ellipse cx="50" cy="72" rx="42" ry="9" fill="none" stroke="${k}" stroke-width="3" opacity=".85"/><ellipse cx="50" cy="72" rx="30" ry="6" fill="none" stroke="#fff" stroke-width="1.2" opacity=".7"/></g><circle cx="50" cy="72" r="8" fill="#fff"/>`,
    crown: (a, b, k) => `<circle cx="50" cy="66" r="40" fill="${k}" opacity=".12"/><path d="M24 84 L28 48 L40 62 L50 40 L60 62 L72 48 L76 84 Z" fill="${k}" stroke="#fff" stroke-width="1.2"/><rect x="24" y="86" width="52" height="8" fill="${k}"/><circle cx="50" cy="40" r="3" fill="#fff"/><circle cx="28" cy="48" r="2.4" fill="#fff"/><circle cx="72" cy="48" r="2.4" fill="#fff"/>`,
  },
  svg(c, cls) {
    c = c || this.get('base'); const [a, b, k] = c.c, id = 'cd' + c.id + (this._n = (this._n || 0) + 1);
    const body = c.art === 'image' && c.img ? `<image href="${c.img}" x="0" y="0" width="100" height="160" preserveAspectRatio="xMidYMid slice"/>` : (this.ART[c.art] || this.ART.lines)(a, b, k);
    return `<svg class="cart cardart ${cls || ''}" viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="160" fill="url(#${id})"/>${body}</svg>`;
  },
  // ---------- formatos ----------
  who(o) { const me = !o; o = o || Menu.me(); return Object.assign({ me }, o); },
  tall(cardId, o, cls) {
    const c = this.get(cardId), p = this.who(o), placed = p.me ? P.tac.placed >= D.RANK_PLACE : true;
    return `<div class="ptall an-${c.anim} ${cls || ''}" style="--r:${D.RARC[c.rar || 0]};--k:${c.c[2]}">${this.svg(c)}<div class="pt-in"><div class="pt-rk">${Rank.icon(placed ? p.rank : null, 42)}<small>${placed ? esc(D.rankName(p.rank)) : 'Sin clasificar'}</small></div>${c.quote ? `<q>${esc(c.quote)}</q>` : ''}<span class="pt-lv">${p.lv}</span><b>${esc(p.n)}</b><em>${esc(p.title || '')}</em></div></div>`;
  },
  wide(cardId, o, cls) {
    const c = this.get(cardId), p = this.who(o), placed = p.me ? P.tac.placed >= D.RANK_PLACE : true;
    return `<div class="pwide an-${c.anim} ${cls || ''}" style="--r:${D.RARC[c.rar || 0]};--k:${c.c[2]}">${this.svg(c, 'wd')}<span class="pw-lv">${p.lv}</span><b>${esc(p.n)}</b><em>${esc(p.title || '')}</em>${p.rank ? `<span class="pw-rk" title="${esc(placed ? D.rankName(p.rank) : 'Sin clasificar')}">${Rank.icon(placed ? p.rank : null, 30, { still: true })}</span>` : ''}</div>`;
  },
  // textura para el estandarte 3D del menú (arte + datos del jugador)
  tex(cardId, o) {
    const c = this.get(cardId), p = this.who(o), key = c.id + '|' + p.n + '|' + p.title + '|' + p.lv + '|' + D.rankName(p.rank) + '|' + P.tac.placed; this._tx = this._tx || {}; if (this._tx[key]) return this._tx[key];
    const W = 640, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    // el personaje tapa el centro y la derecha del estandarte: los datos van por el borde izquierdo (emblema y nivel arriba,
    // nombre en vertical de abajo arriba)
    const draw = (img, rk) => { x.clearRect(0, 0, W, H); if (img) x.drawImage(img, 0, 0, W, H); else { x.fillStyle = c.c[1]; x.fillRect(0, 0, W, H); }
      let g = x.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, 'rgba(6,8,12,0)'); g.addColorStop(1, 'rgba(6,8,12,.8)'); x.fillStyle = g; x.fillRect(0, H * 0.6, W, H * 0.4);
      g = x.createLinearGradient(0, 0, W * 0.4, 0); g.addColorStop(0, 'rgba(6,8,12,.75)'); g.addColorStop(1, 'rgba(6,8,12,0)'); x.fillStyle = g; x.fillRect(0, 0, W * 0.4, H);
      x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 3; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = c.c[2]; x.fillRect(0, H - 12, W, 12);
      x.fillStyle = 'rgba(6,8,12,.6)'; x.fillRect(28, 28, 150, 176); if (rk) x.drawImage(rk, 38, 34, 130, 130);
      x.textAlign = 'center'; x.fillStyle = '#e9edf1'; x.font = '700 22px "Barlow Condensed",Arial Narrow,sans-serif'; x.fillText((placed ? D.rankName(p.rank) : 'Sin clasificar').toUpperCase(), 103, 190);
      x.textAlign = 'left'; x.fillStyle = c.c[2]; x.fillRect(28, 214, 150, 44); x.fillStyle = '#111'; x.font = '700 28px "Barlow Condensed",Arial Narrow,sans-serif'; x.fillText('NIVEL ' + p.lv, 42, 246);
      x.save(); x.translate(118, H - 40); x.rotate(-Math.PI / 2); x.fillStyle = '#fff'; x.font = '400 112px "Bebas Neue",Impact,sans-serif'; x.fillText(p.n.toUpperCase(), 0, 0);
      x.fillStyle = c.c[2]; x.font = '700 30px "Barlow Condensed",Arial Narrow,sans-serif'; x.fillText((p.title || '').toUpperCase() + (c.quote ? '  ·  ' + c.quote.toUpperCase() : ''), 4, 38); x.restore(); t.needsUpdate = true; };
    const toImg = svg => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); });
    const placed = p.me ? P.tac.placed >= D.RANK_PLACE : true; draw(null, null);
    Promise.all([toImg(this.svg(c).replace('viewBox="0 0 100 160"', 'width="640" height="1024" viewBox="0 0 100 160"')), toImg(Rank.icon(placed ? p.rank : null, 140, { still: true }))]).then(([a, r]) => draw(a, r));
    return (this._tx[key] = t);
  },
};
// tarjetas de siempre (y las de las colecciones de la fase 9) al registro; y las nuevas
for (const c of D.cards.slice()) Cards.add(Object.assign({ art: c.p, rar: c.rar !== undefined ? c.rar : c.price >= 600 ? 3 : c.price >= 400 ? 2 : c.price ? 1 : c.rank !== undefined ? 3 : 0, anim: c.rank === 8 ? 'pulse' : c.price >= 500 ? 'shine' : 'none' }, c));
[
  { id: 'horizonte', name: 'Horizonte', rar: 2, c: ['#ff8a3d', '#2a1030', '#ffd84a'], art: 'skyline', anim: 'shine', price: 450, quote: 'La ciudad nunca duerme' },
  { id: 'tormenta', name: 'Tormenta', rar: 3, c: ['#24324a', '#05070d', '#7af0ff'], art: 'storm', anim: 'pulse', price: 650, quote: 'Cuando cae el rayo, ya es tarde' },
  { id: 'koi', name: 'Koi', rar: 2, c: ['#0d4a5a', '#03141c', '#ff6a3d'], art: 'koi', anim: 'none', price: 450 },
  { id: 'circuito', name: 'Circuito', rar: 1, c: ['#0b2a1e', '#020a07', '#3dffb0'], art: 'circuit', anim: 'scan', price: 300 },
  { id: 'luna', name: 'Luna de azotea', rar: 1, c: ['#1b2450', '#07091a', '#f4ead5'], art: 'moon', anim: 'none', price: 300 },
  { id: 'zarpazo', name: 'Zarpazo', rar: 3, c: ['#3a0b12', '#0c0204', '#ff3b3b'], art: 'claw', anim: 'shine', price: 650 },
  // ejemplo de tarjeta personal: solo la ve y la equipa el jugador que se llama así (cambia "owner" por tu nombre de jugador)
  { id: 'personal_recluta', name: 'Corona del recluta', rar: 4, c: ['#2a1466', '#07051a', '#ffd23a'], art: 'crown', anim: 'pulse', owner: 'Recluta', quote: 'Tarjeta personal' },
].forEach(c => Cards.add(c));
Object.assign(Cards.byId.leyenda, { art: 'quasar', anim: 'pulse', rar: 4, quote: 'Más allá de la luz' });
// todo el juego dibuja las tarjetas con el sistema nuevo
cardArt = function (c) { return Cards.svg(c && c.id ? (Cards.byId[c.id] || c) : c); };
{ const pc0 = Menu.pcard; Menu.pcard = function (o, me) {
    const c = Cards.get(o.card || (me ? P.tac.card : 'base')); let h = pc0.call(this, o, me);
    h = h.replace('<div class="pcard ', `<div class="pcard an-${c.anim} `).replace('style="--k:', `style="--r:${D.RARC[c.rar || 0]};--k:`);
    return c.quote ? h.replace(/(<div class="rk">[\s\S]*?<\/small><\/div>)/, `$1<q class="pcq">${esc(c.quote)}</q>`) : h;
  }; }
// la taquilla solo enseña las tarjetas personales de este jugador y no deja equipar las de otro
{ const cl = Menu.coll; Menu.coll = function () { Cards.grant(); const keep = D.cards; if (this.csub === 'cards') D.cards = keep.filter(c => Cards.mine(c)); let h; try { h = cl.apply(this, arguments); } finally { D.cards = keep; }
  return this.csub !== 'cards' ? h : h.replace(/<button class="cg ([^"]*)" data-act="card" data-id="([^"]+)">/g, (m, cls, id) => { const c = Cards.byId[id]; return c ? `<button class="cg ${cls} an-${c.anim}" data-act="card" data-id="${id}" style="--r:${D.RARC[c.rar || 0]}"><i class="cg-r">${c.owner ? 'PERSONAL' : D.RAR[c.rar || 0].toUpperCase()}</i>` : m; }); }; }
{ const act = Menu.act; Menu.act = function (a, d) { if (a === 'card') { const c = Cards.byId[d.id]; if (c && !Cards.mine(c)) { Snd.deny(); return; } if (c && c.owner === P.name && !P.tac.owned.cards.includes(c.id)) P.tac.owned.cards.push(c.id); } return act.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `
.ptall{position:relative;width:100%;aspect-ratio:5/8;overflow:hidden;border:2px solid var(--r);box-shadow:0 14px 30px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.08);background:var(--fondo)}
.ptall>svg{position:absolute;inset:0;width:100%;height:100%}.pt-in{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:40px 10px 12px;background:linear-gradient(180deg,transparent,rgba(6,8,12,.94) 55%);text-align:center}
.pt-rk{display:flex;flex-direction:column;align-items:center;margin-bottom:4px}.pt-rk small{font:700 10.5px var(--hd);letter-spacing:.12em;color:#c3cbd4;text-transform:uppercase}
.pt-in q{font:italic 500 11.5px var(--bd);color:#c3cbd4;quotes:none;margin-bottom:3px}.pt-lv{font:700 12px var(--hd);color:#111;background:var(--k);padding:1px 8px;margin-bottom:2px}
.pt-in b{font:400 26px/1 var(--dp);letter-spacing:.05em;color:#fff}.pt-in em{font:700 10.5px var(--hd);letter-spacing:.16em;color:var(--k);font-style:normal;text-transform:uppercase}
.pwide{position:relative;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;align-items:center;column-gap:8px;height:52px;padding:0 12px 0 8px;overflow:hidden;border:1px solid var(--r);background:var(--fondo)}
.pwide>svg{position:absolute;inset:0;width:100%;height:100%;opacity:.85}.pwide:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,8,12,.2),rgba(6,8,12,.85) 60%)}
.pwide>*:not(svg){position:relative;z-index:1}.pw-lv{grid-row:1/3;font:700 12px var(--hd);color:#111;background:var(--k);padding:2px 6px}.pwide b{font:400 21px/1 var(--dp);letter-spacing:.05em;color:#fff;align-self:end}.pwide em{font:700 10px var(--hd);letter-spacing:.14em;color:var(--k);font-style:normal;align-self:start;text-transform:uppercase}
.an-shine:before,.an-scan:before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none}
.an-shine:before{background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.28) 48%,transparent 60%);background-size:250% 100%;animation:cdshine 3.6s ease-in-out infinite}@keyframes cdshine{0%{background-position:130% 0}60%,100%{background-position:-60% 0}}
.an-pulse{animation:cdpulse 2.4s ease-in-out infinite}@keyframes cdpulse{50%{box-shadow:0 14px 30px rgba(0,0,0,.5),0 0 22px var(--k),inset 0 0 0 1px rgba(255,255,255,.12)}}
.an-scan:before{background:repeating-linear-gradient(180deg,rgba(255,255,255,.06) 0 2px,transparent 2px 5px);animation:cdscan 1.8s linear infinite}@keyframes cdscan{to{background-position:0 20px}}
.pcard:not(.empty):not(.me){border-color:var(--r,rgba(255,255,255,.1))!important}.cg[style*="--r"]{border-color:color-mix(in srgb,var(--r) 55%,transparent)}.cg[style*="--r"]:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--r)}.cg-r{position:absolute;right:6px;top:6px;z-index:3;font:700 9.5px var(--hd);letter-spacing:.14em;font-style:normal;color:#111;background:var(--r);padding:1px 5px}
.pw-rk{grid-row:1/3;grid-column:3;justify-self:end;display:flex}.pw-rk svg{width:30px;height:30px}.pwide{grid-template-columns:auto 1fr auto}
.pcq{display:block;font:italic 500 11.5px var(--bd);color:#c3cbd4;quotes:none;margin:-2px 0 6px}
`; document.head.appendChild(st); }
