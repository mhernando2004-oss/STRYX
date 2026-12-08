/* ===== Fase 7 · TARJETAS DE JUGADOR: tres formatos, marcos por nivel y rango, títulos y personalización =====
   La misma tarjeta se dibuja en tres formatos:
   - ALTA (proporción 268 × 640): perfil, sala del grupo y pantalla de carga 5c5.
   - ANCHA (452 × 128): lista del grupo (panel de amigos).
   - CUADRADA (128 × 128): marcador (TAB), lista de bajas y barra superior.
   Todas llevan el arte a sangre con un degradado hacia #0F1923 abajo, el nombre en mayúsculas condensadas, el título,
   el nivel dentro de un marco (cambia cada pocos niveles) y el icono de rango. El MARCO exterior depende del nivel o del
   rango máximo; los de rango alto son más elaborados y los dos últimos, animados.
   Se personaliza en CARRERA › TARJETA: tarjeta, título y marco, con vista previa en vivo de los tres formatos.
   El catálogo nuevo vive en assets_src/tarjetas/tarjetas.json (id, nombre, imagen, rareza, foco, nivel/precio/rango,
   cita) y va dentro del código como TARJETAS_JSON; las tarjetas antiguas (dibujadas con SVG) siguen funcionando.
   Los textos escalan con el tamaño de cada tarjeta (unidades de contenedor, cqw), así sirven igual a 40 px que a 600 px. */

// ---------- marcos y títulos nuevos ----------
D.marcos = [
  { id: 'linea', n: 'Línea', lv: 1 },
  { id: 'doble', n: 'Doble filo', lv: 10 },
  { id: 'escuadra', n: 'Escuadra', lv: 20 },
  { id: 'acero', n: 'Acero', lv: 35 },
  { id: 'lingote', n: 'Lingote', rk: 3 },
  { id: 'jade', n: 'Jade', rk: 5 },
  { id: 'prisma', n: 'Prisma', rk: 7, anim: 1 },
  { id: 'quasar', n: 'Quásar', rk: 8, anim: 1 },
];
[
  { id: 'promesa', n: 'Promesa', req: ['lv', 5] },
  { id: 'intocable', n: 'El intocable', req: ['wins', 30] },
  { id: 'halcon', n: 'Ojo de halcón', req: ['hs', 250] },
  { id: 'sombra', n: 'Sombra del núcleo', req: ['plants', 40] },
  { id: 'muralla', n: 'La muralla', req: ['defuses', 25] },
  { id: 'as', n: 'As de la ronda', req: ['aces', 3] },
  { id: 'neokaigan', n: 'Leyenda de Neo-Kaigan', req: ['lv', 50] },
].forEach(x => { if (!D.titles.some(t => t.id === x.id)) D.titles.push(x); });

const TJ = {
  RAR: { 'común': 0, comun: 0, rara: 1, 'épica': 2, epica: 2, legendaria: 3, 'mítica': 4, mitica: 4 },
  // fondo, fondo oscuro y acento de cada arte nuevo (los usan los sitios que aún pintan con el color de la tarjeta)
  COL: {
    base: ['#2a2f38', '#0F1923', '#FF4655'], circuito: ['#12302a', '#06100e', '#3dffb0'], marea: ['#0f4f5c', '#082a33', '#ff5a5f'],
    cumbre: ['#1b2e43', '#0c1420', '#7ff0d0'], ceniza: ['#38241e', '#120d0c', '#ff8a3d'], cobalto: ['#19366d', '#091733', '#3fd9c3'],
    neokaigan: ['#3b2144', '#100c1c', '#ff6b7d'], lince: ['#2e3136', '#121820', '#e0b070'], halo: ['#1c4950', '#0b1d22', '#bff2ea'],
    ascua: ['#491a1f', '#140709', '#ffb05a'], nucleo: ['#5f1f29', '#0d080d', '#ff4655'], tormenta: ['#313369', '#0c0f1e', '#a9c4ff'],
  },
  CORONA: '<svg viewBox="0 0 24 24"><path d="M3 18h18l1.2-11-6.2 4.2L12 4 8 11.2 1.8 7z"/></svg>',
  CANDADO: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  mapa: {}, lista: [], ui: { tab: 'cards', ver: null }, _hk: '',
  registrar() {
    const L = typeof TARJETAS_JSON !== 'undefined' && Array.isArray(TARJETAS_JSON) ? TARJETAS_JSON : [];
    for (const j of L) {
      if (!j || !j.id) continue; const prev = Cards.byId[j.id], rar = this.RAR[String(j.rareza || '').toLowerCase()] || 0;
      Cards.add({ id: j.id, name: j.nombre || j.id, rar, c: this.COL[j.id] || (prev && prev.c) || ['#1F2731', '#0F1923', '#FF4655'], art: 'image', img: j.imagen, foco: Array.isArray(j.foco) ? j.foco : [0.5, 0.5],
        price: j.precio || undefined, nivel: j.nivel || undefined, rank: typeof j.rango === 'number' ? j.rango : undefined, quote: j.cita || '', anim: rar >= 3 ? 'shine' : 'none', json: 1 });
    }
  },
  // ---------- propiedad ----------
  tiene(c) { return !!c && Cards.owned(c); },
  // las tarjetas que se ganan por nivel pasan a la colección (así la taquilla y la tienda también las ven como tuyas)
  otorgar() { const o = P.tac.owned.cards, lv = Prog.level().l; for (const c of Cards.list) if (c.nivel && lv >= c.nivel && Cards.mine(c) && !o.includes(c.id)) o.push(c.id); },
  reqCarta(c) { if (c.owner) return 'Personal'; if (c.nivel) return 'Nivel ' + c.nivel; if (c.rank !== undefined) return 'Rango ' + D.ranks[c.rank].n; if (c.price) return '◈ ' + c.price; return 'Bloqueada'; },
  // ---------- marcos ----------
  marco(id) { return D.marcos.find(m => m.id === id) || D.marcos[0]; },
  marcoOk(m, lv, rk) { return m.rk !== undefined ? !!rk && rk.tier >= m.rk : (lv | 0) >= (m.lv || 1); },
  marcoAuto(lv, rk) { for (let i = D.marcos.length - 1; i >= 0; i--) if (this.marcoOk(D.marcos[i], lv, rk)) return D.marcos[i].id; return 'linea'; },
  pico() { return Rank.placed() ? P.tac.peak : null; },
  marcoMio() { const f = P.tac.frame || 'auto', lv = Prog.level().l, pk = this.pico(); return f !== 'auto' && D.marcos.some(m => m.id === f) && this.marcoOk(this.marco(f), lv, pk) ? f : this.marcoAuto(lv, pk); },
  reqMarco(m) { return m.rk !== undefined ? 'rango máximo ' + D.ranks[m.rk].n : 'nivel ' + m.lv; },
  // ---------- títulos ----------
  titulo(id) { const x = D.titles.find(t => t.id === id); return x ? x.n : ''; },
  progTitulo(x) {
    if (!x || !x.req) return null; const [k, n] = x.req, s = P.stats, t = P.tac.st;
    const v = { hs: s.hs, kills: s.kills, matches: s.matches, wins: s.wins, clutch: t.clutch, plants: t.plants, defuses: t.defuses, aces: t.aces, lv: Prog.level().l }[k] || 0; return { v: Math.min(v, n), n };
  },
  // ---------- de quién es cada tarjeta ----------
  yo() { const t = P.tac; return { n: P.name, cd: t.card, ti: this.titulo(t.title) || D.titles[0].n, fr: this.marcoMio(), lv: Prog.level().l, rk: Rank.placed() ? t.rank : null, me: true }; },
  visible(id) { const c = Cards.byId[id]; return c && !c.owner ? id : 'base'; },        // las tarjetas personales solo las ve su dueño
  dePresencia(o) {
    if (!o) return null; const lv = o.lv | 0, rk = o.rank || null;
    return { n: o.n, cd: this.visible(o.card), ti: this.titulo(o.ti), fr: D.marcos.some(m => m.id === o.fr) ? o.fr : this.marcoAuto(lv, rk), lv, rk, peer: o.peer };
  },
  deObj(o) { const lv = o.lv | 0, rk = o.rank || null; return { n: o.n, cd: this.visible(o.card), ti: o.title || '', fr: this.marcoAuto(lv, rk), lv, rk }; },
  // bots: tarjeta, título y nivel estables según el nombre; en las partidas en grupo ("BOT …") van marcados
  deBot(n) {
    n = String(n || 'Bot'); if (/^BOT /.test(n)) return { n, cd: 'base', ti: 'Bot', fr: 'linea', lv: 0, rk: undefined, bot: true };
    let h = 7; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const pool = Cards.list.filter(c => !c.owner && (c.rar || 0) < 4), lv = 4 + ((R() * 86) | 0), ti = D.titles[(R() * D.titles.length) | 0];
    return { n, cd: pool.length ? pool[(R() * pool.length) | 0].id : 'base', ti: ti.n, fr: this.marcoAuto(lv, null), lv, rk: undefined };
  },
  porNombre(n) {
    const m = this.mapa[n]; if (m) return m;
    if (typeof NET !== 'undefined') { const o = NET.online().find(x => x.n === n); if (o) return this.dePresencia(o); }
    return this.deBot(n);
  },
  deSoldado(s) {
    if (!s) return this.deBot(''); if (s.isPlayer) return this.yo();
    const l = this.lista[G.soldiers.indexOf(s)]; if (l && l.n === s.name) return l;
    return this.porNombre(s.name);
  },
  // quién ocupa el puesto l de la selección: en partida en grupo se busca por su conexión (dos jugadores pueden llamarse igual)
  deRoster(sel, l) {
    if (l === 0) return this.yo(); const n = sel.ro.names[l];
    if (typeof NM !== 'undefined' && NM.role && NM.mt && Array.isArray(NM.mt.peers) && typeof NET !== 'undefined') {
      for (let h = 0; h < NM.mt.peers.length; h++) if (NM.L(h) === l) { const o = NET.find(NM.mt.peers[h]); if (o) return this.dePresencia(o); }
    }
    return this.porNombre(n);
  },
  // ---------- dibujo ----------
  arte(c) {
    if (c.img) { const f = c.foco || [0.5, 0.5]; return `<i class="tj-art" style="background-image:url('${c.img}');--fx:${Math.round(f[0] * 100)}%;--fy:${Math.round(f[1] * 100)}%"></i>`; }
    return `<i class="tj-art">${Cards.svg(c)}</i>`;
  },
  banda(lv) { return lv >= 100 ? 4 : lv >= 50 ? 3 : lv >= 25 ? 2 : lv >= 10 ? 1 : 0; },
  nivel(i) { return i.bot ? '<span class="tj-lv bot"><b>BOT</b></span>' : `<span class="tj-lv b${this.banda(i.lv | 0)}"><b>${i.lv | 0}</b></span>`; },
  rango(rk, anim) { return rk === undefined ? '' : `<span class="tj-rk">${Rank.icon(rk, 64, { still: !anim })}</span>`; },
  agente(a) { return a ? `<span class="tj-ag" style="--c:${hex6(a.col)}">${typeof AGIMG !== 'undefined' && AGIMG.ok[a.id] ? AGIMG.face(a.id) : spLogo(a)}</span>` : ''; },
  caja(k, i, o, c) { return `class="tj tj-${k} mk-${i.fr || 'linea'}${c.anim === 'shine' ? ' an-sh' : ''}${i.bot ? ' bot' : ''}${i.me ? ' yo' : ''} ${o.cls || ''}" style="--k:${c.c[2]};--r:${D.RARC[c.rar || 0]}"`; },
  alta(i, o) {
    o = o || {}; const c = Cards.get(i.cd);
    return `<div ${this.caja('a', i, o, c)}>${this.arte(c)}<i class="tj-sh"></i>${this.nivel(i)}${o.ag ? this.agente(o.ag) : ''}<div class="tj-pie">${this.rango(i.rk, o.anim)}<i class="tj-raya"></i><b class="tj-n">${esc(i.n)}</b>${i.ti ? `<em class="tj-ti">${esc(i.ti)}</em>` : ''}${o.sub ? `<small class="tj-sub">${esc(o.sub)}</small>` : ''}</div><i class="tj-or"></i><i class="tj-mk"></i></div>`;
  },
  ancha(i, o) {
    o = o || {}; const c = Cards.get(i.cd);
    return `<div ${this.caja('w', i, o, c)}>${this.arte(c)}<i class="tj-sh"></i>${this.nivel(i)}<div class="tj-tx"><b class="tj-n">${esc(i.n)}</b>${i.ti ? `<em class="tj-ti">${esc(i.ti)}</em>` : ''}${o.sub ? `<small class="tj-sub">${esc(o.sub)}</small>` : ''}</div>${this.rango(i.rk, o.anim)}<i class="tj-or"></i><i class="tj-mk"></i></div>`;
  },
  mini(i, o) {
    o = o || {}; const c = Cards.get(i.cd);
    return `<div ${this.caja('m', i, o, c)} title="${esc(i.n)}">${this.arte(c)}<i class="tj-sh"></i>${o.lv === false ? '' : this.nivel(i)}<i class="tj-or"></i><i class="tj-mk"></i></div>`;
  },
  // ---------- CARRERA › TARJETA ----------
  pagina() {
    this.otorgar(); const u = this.ui, t = P.tac, lv = Prog.level().l, pk = this.pico(), yo = this.yo();
    const cards = Cards.list.filter(c => Cards.mine(c)), own = c => this.tiene(c), vis = (k, id) => u.ver && u.ver[k] === id ? ' vis' : '';
    const nC = cards.filter(own).length, nT = D.titles.filter(x => Menu.titleOk(x)).length, nF = D.marcos.filter(m => this.marcoOk(m, lv, pk)).length;
    const tabs = [['cards', 'TARJETAS', nC + ' / ' + cards.length], ['titles', 'TÍTULOS', nT + ' / ' + D.titles.length], ['frames', 'MARCOS', nF + ' / ' + D.marcos.length]];
    const ok = '<i class="tj-ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>', lk = `<i class="tj-lk">${this.CANDADO}</i>`;
    let lista = '';
    if (u.tab === 'titles') {
      lista = `<div class="tj-gt">${D.titles.map(x => { const si = Menu.titleOk(x), eq = t.title === x.id, p = this.progTitulo(x);
        return `<button class="tj-it tjt${si ? '' : ' lock'}${eq ? ' eq' : ''}${vis('ti', x.id)}" data-act="tjti" data-id="${x.id}" data-tjh="ti:${x.id}"><b>${esc(x.n)}</b><small>${eq ? 'EQUIPADO' : si ? 'Desbloqueado' : esc(Menu.titleReq(x))}</small>${!si && p ? `<i class="tjt-bar"><u style="width:${(p.v / p.n * 100).toFixed(1)}%"></u></i><em>${p.v} / ${p.n}</em>` : ''}${eq ? ok : si ? '' : lk}</button>`; }).join('')}</div>`;
    } else if (u.tab === 'frames') {
      const auto = (t.frame || 'auto') === 'auto';
      lista = `<div class="tj-gf"><button class="tj-it tjf${auto ? ' eq' : ''}${vis('fr', 'auto')}" data-act="tjfr" data-id="auto" data-tjh="fr:auto"><span class="tjf-m">${this.mini(Object.assign({}, yo, { fr: this.marcoAuto(lv, pk) }))}</span><b>Automático</b><small>${auto ? 'EQUIPADO' : 'El mejor que tengas'}</small>${auto ? ok : ''}</button>` +
        D.marcos.map(m => { const si = this.marcoOk(m, lv, pk), eq = t.frame === m.id;
          return `<button class="tj-it tjf${si ? '' : ' lock'}${eq ? ' eq' : ''}${vis('fr', m.id)}" data-act="tjfr" data-id="${m.id}" data-tjh="fr:${m.id}"><span class="tjf-m">${this.mini(Object.assign({}, yo, { fr: m.id }))}</span><b>${esc(m.n)}${m.anim ? ' <i class="tjf-an">ANIMADO</i>' : ''}</b><small>${eq ? 'EQUIPADO' : si ? 'Desbloqueado' : 'Con ' + this.reqMarco(m)}</small>${eq ? ok : si ? '' : lk}</button>`; }).join('') + '</div>';
    } else {
      const orden = cards.slice().sort((a, b) => (own(b) - own(a)) || ((a.rar || 0) - (b.rar || 0)) || a.name.localeCompare(b.name, 'es'));
      lista = `<div class="tj-gc">${orden.map(c => { const si = own(c), eq = t.card === c.id;
        return `<button class="tj-it tjc${si ? '' : ' lock'}${eq ? ' eq' : ''}${vis('cd', c.id)}" data-act="tjcd" data-id="${c.id}" data-tjh="cd:${c.id}" style="--r:${D.RARC[c.rar || 0]}"><span class="tjc-art">${this.arte(c)}</span><b>${esc(c.name)}</b><small>${eq ? 'EQUIPADA' : si ? D.RAR[c.rar || 0] : esc(this.reqCarta(c))}</small>${eq ? ok : si ? '' : lk}</button>`; }).join('')}</div>`;
    }
    return `<div class="page wide tjpag">
      <div class="tj-hd"><small>CARRERA · IDENTIDAD</small><h2>TARJETA DE JUGADOR</h2><p>Así te ven los demás: en el grupo, en la pantalla de carga y en el marcador. Pasa el ratón por encima para probar y haz clic para equipar.</p></div>
      <div class="tj-cols"><section class="tj-vista" id="tjvista">${this.vistaHtml()}</section>
        <section class="tj-sel"><nav class="tj-tabs">${tabs.map(([id, n, k]) => `<button class="${u.tab === id ? 'sel' : ''}" data-act="tjtab" data-id="${id}">${n}<small>${k}</small></button>`).join('')}</nav><div class="tj-lista">${lista}</div></section></div></div>`;
  },
  vistaHtml(over) {
    const sel = over || this.ui.ver, v = Object.assign({}, this.ui.ver || {}, over || {}), i = this.yo(), pk = this.pico();
    if (v.cd) i.cd = v.cd; if (v.ti) i.ti = this.titulo(v.ti); if (v.fr) i.fr = v.fr === 'auto' ? this.marcoAuto(i.lv, pk) : v.fr;
    const ag = D.agentById[P.tac.agent] || D.agents[0];
    return `<div class="tjv-a"><small class="tjv-l">PERFIL · PANTALLA DE CARGA</small>${this.alta(i, { anim: true })}</div>
      <div class="tjv-b"><small class="tjv-l">GRUPO</small>${this.ancha(i, { anim: true })}
        <div class="tjv-c"><div><small class="tjv-l">MARCADOR</small><div class="tjv-sb"><span class="ag" style="--c:${hex6(ag.col)}">${agentArt(ag)}</span>${this.mini(i)}<b>${esc(i.n)}<small>${esc(ag.name)}</small></b></div></div>
          <div><small class="tjv-l">BAJAS</small><div class="tjv-kf">${this.mini(i, { lv: false })}<b>${esc(i.n)}</b>${Icons.img('kestrel')}<span>RIVAL</span></div></div></div>
        ${this.ficha(sel)}</div>`;
  },
  ficha(s) {
    const t = P.tac, lv = Prog.level().l, pk = this.pico();
    if (s && s.cd) {
      const c = Cards.get(s.cd), si = this.tiene(c), eq = t.card === c.id;
      return `<div class="tjv-f" style="--r:${D.RARC[c.rar || 0]}"><small>TARJETA · <i>${D.RAR[c.rar || 0].toUpperCase()}</i></small><b>${esc(c.name)}</b>${c.quote ? `<q>${esc(c.quote)}</q>` : ''}<p>${eq ? 'La llevas equipada.' : si ? 'Es tuya: haz clic para equiparla.' : 'Se consigue con: ' + esc(this.reqCarta(c)) + '.'}</p>${!si && c.price ? `<button class="tjv-buy${P.credits >= c.price ? '' : ' dis'}" data-act="tjbuy" data-id="${c.id}">COMPRAR · ◈ ${c.price}</button>` : ''}</div>`;
    }
    if (s && s.ti) {
      const x = D.titles.find(k => k.id === s.ti) || D.titles[0], si = Menu.titleOk(x), p = this.progTitulo(x);
      return `<div class="tjv-f"><small>TÍTULO</small><b>${esc(x.n)}</b><p>${t.title === x.id ? 'Lo llevas equipado.' : si ? 'Desbloqueado: haz clic para usarlo.' : 'Se consigue con ' + esc(Menu.titleReq(x)) + (p ? ' (llevas ' + p.v + ')' : '') + '.'}</p></div>`;
    }
    if (s && s.fr) {
      if (s.fr === 'auto') return `<div class="tjv-f"><small>MARCO</small><b>Automático</b><p>Lleva siempre el mejor marco que tengas: el de tu nivel o, si es mejor, el de tu rango máximo.</p></div>`;
      const m = this.marco(s.fr), si = this.marcoOk(m, lv, pk);
      return `<div class="tjv-f"><small>MARCO${m.anim ? ' · ANIMADO' : ''}</small><b>${esc(m.n)}</b><p>${t.frame === m.id ? 'Lo llevas equipado.' : si ? 'Desbloqueado: haz clic para usarlo.' : 'Se consigue al llegar a ' + this.reqMarco(m) + '.'}</p></div>`;
    }
    const c = Cards.get(t.card), f = this.marco(this.marcoMio());
    return `<div class="tjv-f res"><small>LO QUE LLEVAS</small><dl><dt>Tarjeta</dt><dd>${esc(c.name)} <i style="color:${D.RARC[c.rar || 0]}">${D.RAR[c.rar || 0]}</i></dd><dt>Título</dt><dd>${esc(this.titulo(t.title) || D.titles[0].n)}</dd><dt>Marco</dt><dd>${esc(f.n)}${(t.frame || 'auto') === 'auto' ? ' · automático' : ''}</dd></dl></div>`;
  },
  vista(k) { const el = $('tjvista'); if (!el) return; let over = null; if (k) { const p = k.indexOf(':'); over = { [k.slice(0, p)]: k.slice(p + 1) }; } el.innerHTML = this.vistaHtml(over); },
  accion(a, id) {
    const t = P.tac, u = this.ui; let snd = 'ui';
    if (a === 'tjtab') { u.tab = id; u.ver = null; }
    else if (a === 'tjcd') { const c = Cards.byId[id]; if (!c || !Cards.mine(c)) return; if (this.tiene(c)) { if (!t.owned.cards.includes(c.id)) t.owned.cards.push(c.id); t.card = c.id; u.ver = null; snd = 'ok'; } else u.ver = { cd: c.id }; }
    else if (a === 'tjti') { const x = D.titles.find(k => k.id === id); if (!x) return; if (Menu.titleOk(x)) { t.title = x.id; u.ver = null; snd = 'ok'; } else u.ver = { ti: x.id }; }
    else if (a === 'tjfr') { if (id === 'auto' || this.marcoOk(this.marco(id), Prog.level().l, this.pico())) { t.frame = id; u.ver = null; snd = 'ok'; } else u.ver = { fr: id }; }
    else if (a === 'tjbuy') {
      const c = Cards.byId[id]; if (!c || !c.price || this.tiene(c)) return;
      if (P.credits < c.price) { Snd.deny(); HUD.toast('Te faltan ' + (c.price - P.credits) + ' créditos'); return; }
      P.credits -= c.price; t.owned.cards.push(c.id); t.card = c.id; u.ver = null; snd = 'levelup'; HUD.toast('Tarjeta comprada y equipada: ' + c.name);
    } else return;
    this._hk = ''; if (Snd[snd]) Snd[snd](); Save.save(); Menu.render();
  },
  // ---------- pantalla de carga 5c5 ----------
  carga(sel) {
    const el = $('agsel'); if (!el || !sel || !sel.ro) return; const md = D.modes[P.sel.mode] || {}, half = sel.half;
    this.mapa = {}; this.lista = [];
    for (let l = 0; l < sel.n; l++) {
      const i = Object.assign({}, this.deRoster(sel, l));
      if (md.ranked) { if (i.rk === undefined) i.rk = { tier: clamp(P.tac.rank.tier + ((l * 7) % 3) - 1, 0, 7), div: l % 3 }; } else i.rk = undefined;
      this.lista[l] = i; if (!(i.n in this.mapa)) this.mapa[i.n] = i;
    }
    const pinta = (nodos, base) => nodos.forEach((p, k) => {
      const l = base + k, i = this.lista[l], ag = D.agentById[sel.ro.agents[l]]; if (!i) return;
      const d = document.createElement('div'); d.className = 'pres tjp' + (l === 0 ? ' me' : ''); d.style.cssText = p.style.cssText;
      d.innerHTML = this.alta(i, { cls: 'tj-ld', ag, sub: ag ? ag.name : '' }); p.replaceWith(d);
    });
    pinta(el.querySelectorAll('.prt.al .pres'), 0); pinta(el.querySelectorAll('.prt.en .pres'), half);
  },
  scroll() { const l = document.querySelector('.tj-lista'), m = $('lmain'); return { l: l ? l.scrollTop : 0, m: m ? m.scrollTop : 0 }; },
  restaurar(s) { const l = document.querySelector('.tj-lista'), m = $('lmain'); if (l) l.scrollTop = s.l; if (m) m.scrollTop = s.m; },
};
TJ.registrar();

// ---------- propiedad y dibujo de las tarjetas en el resto del juego ----------
{ const o0 = Cards.owned.bind(Cards); Cards.owned = function (c) { return o0(c) || (!!c && !!c.nivel && Cards.mine(c) && Prog.level().l >= c.nivel); }; }
// en los SVG de siempre (taquilla, tienda), el arte nuevo se encuadra por su punto de interés en lugar de por el centro
{ const s0 = Cards.svg.bind(Cards); Cards.svg = function (c, cls) {
    const h = s0(c, cls); if (!c || !c.img || !c.foco) return h;
    const x = clamp(50 - c.foco[0] * 160, -60, 0).toFixed(1);
    return h.replace('x="0" y="0" width="100" height="160" preserveAspectRatio="xMidYMid slice"', `x="${x}" y="0" width="160" height="160" preserveAspectRatio="xMidYMid slice"`);
  }; }
{ const ok0 = Menu.titleOk; Menu.titleOk = function (x) { if (x && x.req && (x.req[0] === 'lv' || x.req[0] === 'aces')) { const p = TJ.progTitulo(x); return p.v >= p.n; } return ok0.apply(this, arguments); }; }
{ const rq0 = Menu.titleReq; Menu.titleReq = function (x) { if (x && x.req && x.req[0] === 'lv') return 'Nivel ' + x.req[1]; if (x && x.req && x.req[0] === 'aces') return x.req[1] + ' ases'; return rq0.apply(this, arguments); }; }

// ---------- CARRERA › TARJETA ----------
{ const g = MENU3.NAV.find(n => n.id === 'prof'); if (g && !g.tabs.includes('tarj')) g.tabs.push('tarj'); if (MENU3.SUB.prof && !MENU3.SUB.prof.some(s => s[0] === 'tarj')) MENU3.SUB.prof.splice(1, 0, ['tarj', 'TARJETA']); }
{ const r0 = Menu.render; Menu.render = function () {
    try { TJ.otorgar(); } catch (e) { }
    if (this.tab !== 'tarj') return r0.apply(this, arguments);
    const lm = $('lmain'), misma = !!lm && lm.classList.contains('pg-tarj'), sv = misma ? TJ.scroll() : null, h0 = this.home; if (!misma) { TJ.ui.ver = null; TJ._hk = ''; } this.home = () => TJ.pagina();
    let r; try { r = r0.apply(this, arguments); } finally { this.home = h0; }
    if (sv) TJ.restaurar(sv); return r;
  }; }
{ const a0 = Menu.act; Menu.act = function (a, d) { if (typeof a === 'string' && a.startsWith('tj')) { TJ.accion(a, d && d.id); return; } return a0.apply(this, arguments); }; }
document.addEventListener('mouseover', e => {
  if (typeof Menu === 'undefined' || Menu.tab !== 'tarj' || G.state !== 'menu') return;
  const t = e.target && e.target.closest ? e.target.closest('[data-tjh]') : null, k = t ? t.dataset.tjh : '';
  if (k === TJ._hk) return; TJ._hk = k; TJ.vista(k);
});

// ---------- perfil: la tarjeta alta, con acceso directo a personalizarla ----------
Menu.pcard = function (o, me) { const i = me ? TJ.yo() : TJ.deObj(o || {}); return `<div class="pcard-tj">${TJ.alta(i, { anim: !!me })}</div>`; };
{ const p0 = Menu.prof; Menu.prof = function () { return p0.apply(this, arguments).replace('</div><h3>NOMBRE</h3>', '</div><button class="tj-edit" data-act="tab" data-id="tarj">PERSONALIZAR TARJETA</button><h3>NOMBRE</h3>'); }; }
// la taquilla avisa de que la tarjeta completa (arte, título y marco) se edita en CARRERA
{ const c0 = Menu.coll; Menu.coll = function () {
    let h = c0.apply(this, arguments); if (this.csub !== 'cards' && this.csub !== 'titles') return h;
    // las tarjetas que se ganan por nivel no tienen precio: se dice el nivel
    if (this.csub === 'cards') h = h.replace(/data-id="([^"]+)"([^>]*>(?:(?!data-id=)[\s\S])*?<small>)◈ undefined<\/small>/g, (m, id, mid) => { const c = Cards.byId[id]; return `data-id="${id}"${mid}${c ? esc(TJ.reqCarta(c)) : ''}</small>`; });
    return h.replace(/(<div class="seg sub">[\s\S]*?<\/div>)/, '$1<div class="tj-aviso"><span>Tu tarjeta completa (arte, título y marco, con vista previa) se edita en <b>CARRERA › TARJETA</b>.</span><button data-act="tab" data-id="tarj">IR</button></div>');
  }; }

// ---------- sala del grupo: tarjetas altas ----------
{ const c0 = LOBBY.card.bind(LOBBY); LOBBY.card = function (o, i) {
    if (!o) return c0(o, i);
    const me = o === 'me', net = typeof NET !== 'undefined' && NET.inParty();
    const info = me ? TJ.yo() : o.peer ? TJ.dePresencia(o) : TJ.deObj({ n: o.n, card: o.card, lv: o.lv, rank: o.rank, title: D.titles[((o.id | 0) * 7 + (o.lv | 0)) % D.titles.length].n });
    const lead = net ? (me ? NET.isLead() : (NET.leader() || {}).peer === o.peer) : false;
    const kick = me ? '' : o.peer ? (NET.isLead() ? `<button class="lb-kick" data-act="kick" data-id="${esc(o.peer)}" title="Sacar del grupo">✕</button>` : '') : `<button class="lb-kick" data-act="kick" data-id="${o.id}" title="Sacar del grupo">✕</button>`;
    return `<div class="lb-slot lb-tj${me ? ' me' : ''}" style="--d:${i * 0.06}s">${TJ.alta(info, { cls: 'tj-lob', anim: me })}${lead ? `<i class="lb-lid">${TJ.CORONA}LÍDER</i>` : ''}${kick}</div>`;
  }; }
// panel del grupo: cada miembro con su tarjeta ancha
{ const s0 = Menu.social; Menu.social = function () {
    const r = s0.apply(this, arguments), el = $('lsoc'); if (!el || typeof NET === 'undefined') return r;
    const mem = NET.order(), rows = el.querySelectorAll(':scope > .fr'), lead = NET.isLead() ? NET.myPeer() : (NET.leader() || {}).peer;
    mem.forEach((o, k) => {
      const row = rows[k]; if (!row) return; const i = o.me ? TJ.yo() : TJ.dePresencia(NET.find(o.peer)) || TJ.deBot(o.n), b = row.querySelector('button');
      const w = document.createElement('div'); w.className = 'fr-tj'; w.innerHTML = TJ.ancha(i, { sub: (o.peer === lead && mem.length > 1 ? 'LÍDER · ' : '') + (o.me ? 'TÚ' : 'EN EL GRUPO') }); if (b) w.appendChild(b); row.replaceWith(w);
    });
    return r;
  }; }
// barra superior: el grupo con tarjetas cuadradas
{ const h0 = MENU3.head.bind(MENU3); MENU3.head = function () {
    const h = h0(), mem = typeof NET !== 'undefined' ? NET.order() : [{ me: true }];
    const minis = mem.map(o => { const i = o.me ? TJ.yo() : TJ.dePresencia(NET.find(o.peer)) || TJ.deBot(o.n); return `<span class="t3m" title="${esc(i.n)}">${TJ.mini(i, { lv: false })}</span>`; }).join('');
    return h.replace(/<div class="t3party"[^>]*>[\s\S]*?<\/div>/, `<div class="t3party" title="Tu grupo">${minis}${mem.length < 5 ? '<button data-act="friends" title="Invitar a un amigo">+</button>' : ''}</div>`);
  }; }
// la red publica el marco que llevas (el resto ya viajaba: tarjeta, título, nivel y rango)
if (typeof NET !== 'undefined') {
  { const m0 = NET.mine; NET.mine = function () { const m = m0.apply(this, arguments); try { m.fr = TJ.marcoMio(); } catch (e) { } return m; }; }
  { const w0 = NET.wrap; NET.wrap = function (p) { const o = w0.apply(this, arguments), s = (p && p.presence) || {}; o.fr = typeof s.fr === 'string' ? s.fr.slice(0, 12) : ''; return o; }; }
}

// ---------- pantalla de carga 5c5: la tarjeta alta de cada jugador con su patrocinador ----------
{ const pr = AgentSel.present; AgentSel.present = function () { const r = pr.apply(this, arguments); try { TJ.carga(this); } catch (e) { console.warn('tarjetas', e); } return r; }; }

// ---------- marcador (TAB) y lista de bajas: tarjeta cuadrada ----------
HUD.tacSb = function () {
  const R = Math.max(1, Tac.round), row = s => { const a = D.agentById[s.agent] || D.agents[0], mine = s.team === Pl.team, i = TJ.deSoldado(s);
    return `<tr class="${s.isPlayer ? 'me' : ''} ${s.alive ? '' : 'dead'}"><td class="ag" style="--c:${hex6(a.col)}">${agentArt(a)}</td><td class="tjsb">${TJ.mini(i)}</td><td>${esc(s.name)}<small>${esc(a.name)}</small></td><td>${Math.round(s.cs / R)}</td><td>${s.kills}</td><td>${s.deaths}</td><td>${s.as}</td><td>${mine ? '◈ ' + s.cr : '—'}</td><td>${s.armor > 0 ? '⛉ ' + Math.ceil(s.armor) : '—'}</td></tr>`; };
  const head = '<tr><th></th><th></th><th>Jugador</th><th>ACS</th><th>B</th><th>M</th><th>A</th><th>Créditos</th><th>Escudo</th></tr>', sort = t => G.soldiers.filter(s => s.team === t).sort((a, b) => b.cs - a.cs).map(row).join('');
  const hist = Tac.hist.map((h, i) => `<i class="${h.win === Pl.team ? 'w' : 'l'}" title="Ronda ${i + 1}">${{ elim: '✕', time: '◷', boom: '✸', defuse: '✓' }[h.reason]}</i>`).join('');
  return `<div class="sbt tsb"><h4 class="al">TU EQUIPO · ${Match.scores[Pl.team]}</h4><table>${head}${sort(Pl.team)}</table><h4 class="en">RIVALES · ${Match.scores[1 - Pl.team]}</h4><table>${head}${sort(1 - Pl.team)}</table><div class="rhist">${hist}</div><p class="note">${esc(Tac.mode.name)} · ${esc(Match.map.name)} · ronda ${Tac.round}${Tac.ot ? ' · prórroga' : ''}</p></div>`;
};
{ const sb0 = HUD.scoreboard; HUD.scoreboard = function (show) { const r = sb0.apply(this, arguments); document.body.classList.toggle('sbon', !!show); return r; }; }
{ const f0 = HUD.feed; HUD.feed = function (killer, victim) {
    const r = f0.apply(this, arguments);
    if (G.tacish) try {
      const row = $('feed').lastElementChild; if (row) {
        const sp = row.querySelectorAll(':scope > span'), mk = (s, k) => { const d = document.createElement('i'); d.className = 'kf-tj ' + k; d.innerHTML = TJ.mini(TJ.deSoldado(s), { lv: false }); return d; };
        if (killer && sp.length > 1) sp[0].before(mk(killer, 'k1')); if (victim && sp.length) sp[sp.length - 1].after(mk(victim, 'k2'));
      }
    } catch (e) { }
    return r;
  }; }

{ const st = document.createElement('style'); st.textContent = `
/* ---------- tarjeta: base común a los tres formatos ---------- */
.tj{position:relative;display:block;width:100%;container-type:inline-size;overflow:hidden;background:var(--fondo);color:var(--hueso);isolation:isolate;font-family:var(--f-sub);text-align:left;user-select:none}
.tj>i,.tj>span,.tj>div{position:absolute;display:block}
.tj-a{aspect-ratio:268/640}.tj-w{aspect-ratio:452/128}.tj-m{aspect-ratio:1}
.tj-art{inset:0;z-index:0;background-size:cover;background-position:var(--fx,50%) var(--fy,50%);background-repeat:no-repeat;transition:transform .6s var(--ease)}.tj-art>svg{display:block;width:100%;height:100%}
.tj-sh{inset:0;z-index:1;pointer-events:none}
.tj-a .tj-sh{background:linear-gradient(180deg,rgba(15,25,35,.55) 0,rgba(15,25,35,0) 15%,rgba(15,25,35,0) 42%,rgba(15,25,35,.7) 60%,#0F1923 82%)}
.tj-w .tj-art{background-size:64% auto;background-position:100% var(--fy,50%);-webkit-mask-image:linear-gradient(90deg,transparent 30%,#000 58%);mask-image:linear-gradient(90deg,transparent 30%,#000 58%)}
.tj-w .tj-sh{background:linear-gradient(90deg,rgba(15,25,35,.94) 0,rgba(15,25,35,.66) 40%,rgba(15,25,35,.08) 82%),linear-gradient(180deg,rgba(15,25,35,0) 30%,#0F1923 100%)}
.tj-m .tj-sh{background:linear-gradient(180deg,rgba(15,25,35,0) 52%,rgba(15,25,35,.88))}
.tj.bot .tj-art{filter:grayscale(.9) brightness(.55)}
/* nombre, título y textos */
.tj-n{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:400 1em/.92 var(--f-tit);letter-spacing:.03em;text-transform:uppercase;color:var(--hueso)}
.tj-ti{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 1em/1.15 var(--f-sub);font-style:normal;letter-spacing:.16em;text-transform:uppercase;color:rgba(236,232,225,.74)}
.tj-sub{display:block;font:700 1em/1.1 var(--f-sub);letter-spacing:.14em;text-transform:uppercase;color:var(--c,var(--cian))}
.tj-rk svg{display:block;width:100%;height:100%;filter:drop-shadow(0 2px 4px rgba(0,0,0,.55))}
/* nivel dentro de su marco: cambia a los 10, 25, 50 y 100 */
.tj-lv{z-index:2;display:flex!important;align-items:center;justify-content:center}
.tj-lv:before,.tj-lv:after{content:"";position:absolute;z-index:-1;clip-path:polygon(15% 0,85% 0,100% 50%,85% 100%,15% 100%,0 50%)}
.tj-lv:before{inset:0;background:var(--lvb,rgba(236,232,225,.6))}.tj-lv:after{inset:max(1px,.5cqw);background:rgba(15,25,35,.94)}
.tj-lv b{position:relative;font:600 1em/1 var(--f-sub);letter-spacing:.05em;color:var(--hueso);font-variant-numeric:tabular-nums}
.tj-lv.b1{--lvb:var(--cian)}.tj-lv.b2{--lvb:var(--rojo)}
.tj-lv.b3{--lvb:linear-gradient(90deg,#a87422,#ffe08a,#a87422)}.tj-lv.b3 b{color:#ffe08a}
.tj-lv.b4{--lvb:linear-gradient(90deg,#ff4655,#ffd36b,#3fd9c3,#b36bff,#ff4655);filter:drop-shadow(0 0 4px rgba(255,211,107,.55))}.tj-lv.b4 b{color:#fff}
.tj-lv.bot{--lvb:var(--gris)}.tj-lv.bot b{color:var(--gris);letter-spacing:.12em}
/* patrocinador (pantalla de carga) */
.tj-ag{z-index:3;overflow:hidden;background:#0b1118;box-shadow:inset 0 0 0 max(1px,.6cqw) var(--c)}
.tj-ag .fimg,.tj-ag img{display:block;width:100%;height:100%;object-fit:cover}.tj-ag>svg{width:70%;height:70%;margin:15%;color:var(--c)}
/* ---------- ALTA ---------- */
.tj-a .tj-lv{left:50%;top:5cqw;transform:translateX(-50%);font-size:7.4cqw;min-width:22cqw;height:11cqw;padding:0 4cqw}
.tj-a .tj-pie{left:0;right:0;bottom:0;z-index:2;display:flex!important;flex-direction:column;align-items:center;padding:0 6cqw 8cqw;text-align:center}
.tj-a .tj-rk{width:25cqw;height:25cqw;margin-bottom:3cqw}
.tj-a .tj-raya{display:block;width:11cqw;height:max(2px,1cqw);background:var(--rojo);margin-bottom:3.4cqw}
.tj-a .tj-n{font-size:15.5cqw}.tj-a .tj-ti{font-size:5.4cqw;margin-top:2.6cqw}.tj-a .tj-sub{font-size:5cqw;margin-top:2cqw}
.tj-a .tj-ag{left:5cqw;top:5cqw;width:20cqw;height:20cqw}
/* ---------- ANCHA ---------- */
.tj-w .tj-lv{left:3cqw;top:50%;transform:translateY(-50%);font-size:3.3cqw;min-width:10.5cqw;height:5.8cqw;padding:0 1.8cqw}
.tj-w .tj-tx{left:16cqw;right:19cqw;top:50%;transform:translateY(-50%);z-index:2}
.tj-w .tj-n{font-size:7.4cqw}.tj-w .tj-ti{font-size:max(9px,2.5cqw);margin-top:.9cqw}.tj-w .tj-sub{font-size:max(8.5px,2.2cqw);margin-top:.7cqw;color:var(--cian)}
.tj-w .tj-rk{right:3cqw;top:50%;transform:translateY(-50%);z-index:2;width:15cqw;height:15cqw}
/* ---------- CUADRADA ---------- */
.tj-m .tj-lv{left:50%;bottom:5cqw;transform:translateX(-50%);font-size:13cqw;min-width:38cqw;height:19cqw;padding:0 6cqw}
@container (max-width:63px){.tj-m .tj-lv{display:none!important}}
/* ---------- marcos (dependen del nivel o del rango máximo) ---------- */
.tj-or,.tj-mk{inset:0;pointer-events:none}.tj-or{z-index:3}.tj-mk{z-index:4}
.tj-or:before,.tj-or:after{content:"";position:absolute;display:none}
.mk-linea .tj-mk{box-shadow:inset 0 0 0 1px rgba(236,232,225,.26)}
.mk-doble .tj-mk{box-shadow:inset 0 0 0 1px rgba(236,232,225,.6),inset 0 0 0 max(3px,1.6cqw) rgba(15,25,35,.78),inset 0 0 0 calc(max(3px,1.6cqw) + 1px) rgba(236,232,225,.32)}
.mk-escuadra .tj-mk{box-shadow:inset 0 0 0 1px rgba(236,232,225,.2)}
.mk-escuadra .tj-or{--L:max(7px,13cqw);--T:max(2px,1.3cqw);--C:var(--rojo);background:linear-gradient(var(--C),var(--C)) 0 0/var(--L) var(--T),linear-gradient(var(--C),var(--C)) 0 0/var(--T) var(--L),linear-gradient(var(--C),var(--C)) 100% 0/var(--L) var(--T),linear-gradient(var(--C),var(--C)) 100% 0/var(--T) var(--L),linear-gradient(var(--C),var(--C)) 0 100%/var(--L) var(--T),linear-gradient(var(--C),var(--C)) 0 100%/var(--T) var(--L),linear-gradient(var(--C),var(--C)) 100% 100%/var(--L) var(--T),linear-gradient(var(--C),var(--C)) 100% 100%/var(--T) var(--L);background-repeat:no-repeat}
.tj-w.mk-escuadra .tj-or{--L:5cqw;--T:max(2px,.55cqw)}
.mk-acero .tj-mk{border:max(2px,1.2cqw) solid;border-image:linear-gradient(160deg,#f2f5f7,#7b8592 28%,#dde3e8 52%,#56606b 78%,#c3cad2) 1;box-shadow:inset 0 0 0 1px rgba(10,14,20,.85)}
.mk-acero .tj-or{--h:max(3px,1.8cqw);background:linear-gradient(180deg,#eef2f5,#8a939e) 50% 0/26% var(--h) no-repeat,linear-gradient(0deg,#eef2f5,#8a939e) 50% 100%/26% var(--h) no-repeat}
.tj-w.mk-acero .tj-mk{border-width:max(2px,.6cqw)}.tj-w.mk-acero .tj-or{--h:max(3px,.9cqw);background-size:14% var(--h)}
.mk-lingote .tj-mk{border:max(2px,1.3cqw) solid;border-image:linear-gradient(145deg,#fff1b8,#c8912e 30%,#ffe089 55%,#8a5a12 80%,#f3cf6e) 1;box-shadow:inset 0 0 0 1px rgba(60,36,6,.85),inset 0 0 10cqw rgba(255,196,90,.22)}
.mk-lingote .tj-or:before,.mk-lingote .tj-or:after,.mk-jade .tj-or:before,.mk-jade .tj-or:after{display:block;left:50%;width:max(6px,5cqw);aspect-ratio:1;transform:translate(-50%,-50%) rotate(45deg)}
.mk-lingote .tj-or:before,.mk-lingote .tj-or:after{background:linear-gradient(135deg,#fff3c4,#c8912e);box-shadow:0 0 0 1px rgba(60,36,6,.85),0 0 3cqw rgba(255,200,90,.8)}
.mk-lingote .tj-or:before{top:0}.mk-lingote .tj-or:after{top:100%}
.tj-w.mk-lingote .tj-mk,.tj-w.mk-jade .tj-mk{border-width:max(2px,.65cqw)}.tj-w.mk-lingote .tj-or:before,.tj-w.mk-lingote .tj-or:after,.tj-w.mk-jade .tj-or:before,.tj-w.mk-jade .tj-or:after{width:max(6px,2.2cqw)}
.mk-jade .tj-mk{border:max(2px,1.3cqw) solid;border-image:linear-gradient(160deg,#d6fff0,#2fbf8f 30%,#0d6b52 55%,#5ff0bd 80%,#0f8a66) 1;box-shadow:inset 0 0 0 1px rgba(3,40,30,.85),inset 0 0 12cqw rgba(63,217,160,.26)}
.mk-jade .tj-or{background:radial-gradient(circle at 0 0,rgba(95,240,189,.5),transparent 22cqw),radial-gradient(circle at 100% 0,rgba(95,240,189,.5),transparent 22cqw),radial-gradient(circle at 0 100%,rgba(95,240,189,.4),transparent 22cqw),radial-gradient(circle at 100% 100%,rgba(95,240,189,.4),transparent 22cqw)}
.mk-jade .tj-or:before,.mk-jade .tj-or:after{top:50%;background:linear-gradient(135deg,#d6fff0,#1fbf86 55%,#0a5a3f);box-shadow:0 0 0 1px rgba(3,40,30,.9),0 0 3cqw rgba(95,240,189,.8)}
.mk-jade .tj-or:before{left:0}.mk-jade .tj-or:after{left:100%}
@property --tja{syntax:'<angle>';inherits:false;initial-value:0deg}
.mk-prisma .tj-mk,.mk-quasar .tj-mk{padding:max(2px,1.4cqw);background:conic-gradient(from var(--tja),#ff4655,#ffb35a,#fff07a,#3fd9c3,#5aa9ff,#b36bff,#ff4655);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:tjGira 5s linear infinite}
.mk-prisma .tj-or{box-shadow:inset 0 0 12cqw rgba(179,107,255,.3);animation:tjTono 5s linear infinite}
.mk-quasar .tj-mk{padding:max(3px,2cqw);background:conic-gradient(from var(--tja),#8fe9ff,#fff 10%,#b36bff 28%,#ff4fc3 44%,#8fe9ff 58%,#fff 70%,#5aa9ff 84%,#8fe9ff);animation-duration:3.4s}
.mk-quasar{box-shadow:0 0 0 1px rgba(143,233,255,.45),0 0 18px rgba(143,233,255,.28)}
.mk-quasar .tj-or{box-shadow:inset 0 0 14cqw rgba(143,233,255,.3);background:radial-gradient(circle at 8cqw 8cqw,#fff 0 .8cqw,transparent 1.4cqw),radial-gradient(circle at calc(100% - 8cqw) 8cqw,#fff 0 .8cqw,transparent 1.4cqw),radial-gradient(circle at 8cqw calc(100% - 8cqw),#fff 0 .8cqw,transparent 1.4cqw),radial-gradient(circle at calc(100% - 8cqw) calc(100% - 8cqw),#fff 0 .8cqw,transparent 1.4cqw)}
.mk-quasar .tj-or:before{display:block;left:50%;top:100%;width:max(7px,7cqw);aspect-ratio:1;transform:translate(-50%,-50%) rotate(45deg);background:linear-gradient(135deg,#fff,#8fe9ff 45%,#5a2bd9);box-shadow:0 0 0 1px rgba(20,10,60,.8),0 0 5cqw #8fe9ff;animation:tjLatido 2.2s ease-in-out infinite}
.mk-quasar .tj-or:after{display:block;inset:-20% auto -20% -60%;width:40%;background:linear-gradient(100deg,transparent,rgba(190,245,255,.22),transparent);transform:skewX(-18deg);animation:tjBarrido 4.6s ease-in-out infinite}
.tj-w.mk-quasar .tj-or:before{width:max(7px,3cqw)}
@keyframes tjGira{to{--tja:360deg}}@keyframes tjTono{to{filter:hue-rotate(360deg)}}
@keyframes tjLatido{50%{box-shadow:0 0 0 1px rgba(20,10,60,.8),0 0 9cqw #8fe9ff;filter:brightness(1.3)}}
@keyframes tjBarrido{0%,35%{left:-60%}75%,100%{left:120%}}
.tj.an-sh .tj-art:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.2) 48%,transparent 60%);background-size:250% 100%;animation:cdshine 4.2s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.tj-mk,.tj-or,.tj-or:before,.tj-or:after,.tj-art:after{animation:none!important}}

/* ---------- sala del grupo ---------- */
.lb-tj{position:relative}.lb-tj .tj{height:100%;aspect-ratio:auto;box-shadow:0 18px 40px rgba(0,0,0,.45);transition:box-shadow .2s var(--ease)}
.lb-tj{transition:transform .2s var(--ease)}.lb-tj:hover{transform:translateY(-6px)}.lb-tj:hover .tj-art{transform:scale(1.04)}
.lb-tj.me{height:clamp(320px,58vh,560px)}.lb-tj.me .tj{box-shadow:0 0 0 2px var(--hueso),0 22px 50px rgba(0,0,0,.5)}
.lb-tj .lb-kick{z-index:6}.lb-tj:hover .lb-kick{opacity:1}
.lb-lid{position:absolute;z-index:6;left:50%;bottom:0;transform:translate(-50%,50%);display:flex;align-items:center;gap:5px;height:22px;padding:0 10px;background:var(--rojo);color:#fff;font:700 11px var(--f-sub);font-style:normal;letter-spacing:.2em;white-space:nowrap}
.lb-lid svg{width:13px;height:13px;fill:currentColor}
/* panel del grupo (amigos) */
#lsoc .fr-tj{position:relative;margin:0 0 6px}#lsoc .fr-tj .tj{box-shadow:0 6px 16px rgba(0,0,0,.35)}
#lsoc .fr-tj>button{position:absolute;z-index:6;right:6px;top:6px;width:22px;height:22px;border:0;border-radius:50%;background:var(--rojo);color:#fff;font-size:11px;cursor:pointer;opacity:0;transition:opacity var(--t-r)}#lsoc .fr-tj:hover>button{opacity:1}
/* barra superior */
.t3party .t3m{width:30px;height:30px;padding:0;border:0!important;background:none!important;display:block!important}.t3party .t3m .tj{box-shadow:0 0 0 1px var(--linea-2)}
/* perfil */
.pcard-tj{width:min(200px,100%)}.pbig .pcard-tj{margin:0 auto 0 0}
.tj-edit{display:block;width:min(200px,100%);height:36px;margin:10px 0 4px;border:1px solid var(--linea-2);background:rgba(236,232,225,.04);color:var(--hueso);font:600 12px var(--f-sub);letter-spacing:.2em;cursor:pointer;transition:border-color var(--t-r),background var(--t-r)}
.tj-edit:hover{border-color:var(--rojo);background:rgba(255,70,85,.12)}
.tj-aviso{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px;padding:10px 14px;border-left:2px solid var(--rojo);background:rgba(236,232,225,.04);font:500 13px var(--f-txt);color:var(--gris)}
.tj-aviso b{color:var(--hueso);font-weight:600}.tj-aviso button{height:30px;padding:0 16px;border:0;background:var(--rojo);color:#fff;font:600 12px var(--f-sub);letter-spacing:.2em;cursor:pointer}
/* pantalla de carga */
#agsel .pres.tjp{width:auto!important;max-width:none;padding:0;background:none!important;border:0;border-radius:0!important;box-shadow:none!important;overflow:visible}
.tjp .tj-ld{width:calc(min(37vh,390px) * 268 / 640);box-shadow:0 14px 34px rgba(0,0,0,.55)}
.prt.al .tjp .tj-ld{box-shadow:0 0 0 1px rgba(63,217,195,.55),0 14px 34px rgba(0,0,0,.55)}.prt.en .tjp .tj-ld{box-shadow:0 0 0 1px rgba(255,70,85,.55),0 14px 34px rgba(0,0,0,.55)}
.tjp.me .tj-ld{box-shadow:0 0 0 2px var(--hueso),0 14px 34px rgba(0,0,0,.55)!important}
.prt.al .tjp .tj-raya{background:var(--cian)}
.tj-ld .tj-ti{font-size:max(9.5px,6.2cqw)}.tj-ld .tj-sub{font-size:max(9px,5.6cqw)}.tj-ld .tj-lv{font-size:max(10px,7.4cqw)}
/* marcador */
.tsb td.tjsb{width:34px;padding:2px 4px 2px 0}.tsb td.tjsb .tj{width:30px}.tsb td:nth-child(2),.tsb th:nth-child(2){text-align:left}.tsb td:nth-child(3),.tsb th:nth-child(3){text-align:left}
body.sbon #hvbuy,body.sbon #sitios{visibility:hidden}
/* lista de bajas */
#feed .fr{display:flex!important;align-items:center;white-space:nowrap}#feed .fr img{display:block;flex:none;height:16px;width:auto;margin:0 8px}
#feed .kf-tj{display:inline-block;vertical-align:middle;width:20px;margin:-3px 0 -1px;font-style:normal}#feed .kf-tj.k1{margin-right:7px}#feed .kf-tj.k2{margin-left:7px}
#feed .kf-tj .tj{box-shadow:0 0 0 1px rgba(236,232,225,.25)}

/* ---------- CARRERA › TARJETA ---------- */
.tjpag{display:flex;flex-direction:column;gap:16px}
.tj-hd small{font:600 11px var(--f-sub);letter-spacing:.3em;color:var(--rojo)}.tj-hd h2{margin:2px 0 4px}.tj-hd p{margin:0;font:400 13.5px var(--f-txt);color:var(--gris);max-width:760px}
.tj-cols{display:grid;grid-template-columns:auto minmax(0,1fr);gap:28px;align-items:start}
.tj-vista{display:grid;grid-template-columns:auto 300px;gap:20px;align-items:start}
.tjv-l{display:block;margin:0 0 7px;font:600 10.5px var(--f-sub);letter-spacing:.24em;color:var(--gris)}
.tjv-a .tj{width:calc(min(calc(60vh / var(--uiz,1)), 600px) * 268 / 640);box-shadow:0 20px 50px rgba(0,0,0,.5)}
.tjv-b{display:flex;flex-direction:column;gap:16px}.tjv-b .tj-w{box-shadow:0 12px 30px rgba(0,0,0,.45)}
.tjv-c{display:grid;grid-template-columns:1fr;gap:14px}
.tjv-sb{display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(15,25,35,.86);border:1px solid var(--linea)}
.tjv-sb .ag{width:34px;height:34px;flex:none;box-shadow:inset 0 0 0 1px var(--c)}.tjv-sb .ag>*{width:100%;height:100%}.tjv-sb .tj{width:34px;flex:none}
.tjv-sb b{display:flex;flex-direction:column;font:600 14px var(--f-txt);color:var(--hueso)}.tjv-sb b small{font:400 11px var(--f-txt);color:var(--gris)}
.tjv-kf{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px 0 6px;background:rgba(15,25,35,.86);border-right:3px solid var(--rojo);font:600 14px var(--f-sub);letter-spacing:.04em}
.tjv-kf .tj{width:20px}.tjv-kf b{color:var(--cian);font-weight:600}.tjv-kf img{height:16px;width:auto;opacity:.9}.tjv-kf span{color:var(--rojo)}
.tjv-f{padding:14px 16px;background:rgba(236,232,225,.04);border:1px solid var(--linea);border-left:2px solid var(--r,var(--rojo))}
.tjv-f small{display:block;font:600 10.5px var(--f-sub);letter-spacing:.24em;color:var(--gris)}.tjv-f small i{font-style:normal;color:var(--r,var(--hueso))}
.tjv-f>b{display:block;margin:4px 0 2px;font:400 28px/1 var(--f-tit);letter-spacing:.04em;text-transform:uppercase}
.tjv-f q{display:block;font:italic 400 13px var(--f-txt);color:var(--hueso);opacity:.8;quotes:"«" "»"}.tjv-f q:before{content:open-quote}.tjv-f q:after{content:close-quote}
.tjv-f p{margin:8px 0 0;font:400 13px/1.45 var(--f-txt);color:var(--gris)}
.tjv-f dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:8px 0 0}.tjv-f dt{font:600 11px var(--f-sub);letter-spacing:.18em;color:var(--gris);text-transform:uppercase;align-self:center}.tjv-f dd{margin:0;font:500 14px var(--f-txt);color:var(--hueso)}.tjv-f dd i{font-style:normal;font-size:12px;margin-left:4px}
.tjv-buy{display:block;margin-top:12px;width:100%;height:40px;border:0;text-align:center;background:var(--rojo);color:#fff;font:600 14px var(--f-sub);letter-spacing:.2em;cursor:pointer;transition:filter var(--t-r)}.tjv-buy:hover{filter:brightness(1.1)}.tjv-buy.dis{background:#3a4350;color:var(--gris);cursor:not-allowed}
.tj-sel{min-width:0}
.tj-tabs{display:flex;gap:4px;margin-bottom:12px;border-bottom:1px solid var(--linea)}
.tj-tabs button{position:relative;height:42px;padding:0 18px;border:0;background:none;color:var(--gris);font:600 14px var(--f-sub);letter-spacing:.2em;cursor:pointer;transition:color var(--t-r)}
.tj-tabs button small{margin-left:8px;font:500 11px var(--f-txt);letter-spacing:0;color:var(--gris);opacity:.8}
.tj-tabs button:after{content:"";position:absolute;left:12px;right:12px;bottom:-1px;height:2px;background:var(--rojo);transform:scaleX(0);transition:transform var(--t-m) var(--ease)}
.tj-tabs button:hover{color:var(--hueso)}.tj-tabs button.sel{color:var(--hueso)}.tj-tabs button.sel:after{transform:scaleX(1)}
.tj-lista{max-height:calc(100vh / var(--uiz,1) - 350px);min-height:300px;overflow:auto;padding:4px 6px 12px 4px;scrollbar-width:thin}
.tj-it{position:relative;border:1px solid var(--linea);background:rgba(236,232,225,.03);color:var(--hueso);cursor:pointer;text-align:left;transition:transform var(--t-r) var(--ease),border-color var(--t-r),box-shadow var(--t-r),background var(--t-r)}
.tj-it:hover{transform:translateY(-3px);border-color:var(--linea-2);box-shadow:0 10px 24px rgba(0,0,0,.4),0 0 0 1px rgba(255,70,85,.25)}
.tj-it.eq{border-color:var(--rojo);box-shadow:0 0 0 1px var(--rojo)}.tj-it.vis{border-color:var(--hueso)}
.tj-it b{display:block;font:600 13px/1.2 var(--f-sub);letter-spacing:.08em;text-transform:uppercase}.tj-it small{display:block;font:500 11px var(--f-txt);color:var(--gris);margin-top:2px}
.tj-it.eq small{color:var(--rojo);font-weight:700;letter-spacing:.12em}
.tj-ok{position:absolute;z-index:5;right:6px;top:6px;width:22px;height:22px;display:grid;place-items:center;background:var(--rojo);box-shadow:0 2px 8px rgba(0,0,0,.4)}.tj-ok svg{width:15px;height:15px;fill:none;stroke:#fff;stroke-width:3}
.tj-lk{position:absolute;z-index:5;right:7px;top:7px;width:20px;height:20px;display:grid;place-items:center;background:rgba(15,25,35,.85)}.tj-lk svg{width:13px;height:13px;fill:none;stroke:var(--gris);stroke-width:2}
.tj-gc{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:10px}
.tjc{padding:0 0 9px}.tjc-art{position:relative;display:block;aspect-ratio:3/4;overflow:hidden;margin-bottom:8px;background:var(--fondo)}.tjc-art .tj-art{position:absolute;inset:0;background-size:cover}.tjc-art .tj-art svg{width:100%;height:100%;display:block}
.tjc:after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--r)}.tjc b,.tjc small{padding:0 9px}
.tjc:hover .tj-art{transform:scale(1.05)}.tj-it.lock .tjc-art .tj-art{filter:grayscale(.85) brightness(.55)}.tj-it.lock b{color:var(--gris)}
.tj-gt{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}
.tjt{padding:12px 14px}.tjt b{font:400 22px/1 var(--f-tit);letter-spacing:.05em}.tjt-bar{display:block;height:3px;margin-top:8px;background:rgba(236,232,225,.1)}.tjt-bar u{display:block;height:100%;background:var(--cian)}.tjt em{display:block;margin-top:4px;font:500 11px var(--f-txt);font-style:normal;color:var(--gris)}
.tj-gf{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.tjf{padding:12px}.tjf-m{display:block;width:96px;margin:0 auto 10px}.tjf b,.tjf small{text-align:center}.tjf-an{font-style:normal;font-size:9px;letter-spacing:.16em;color:var(--cian);vertical-align:2px}
.tj-it.lock .tjf-m{filter:grayscale(.6) brightness(.7)}
@media (max-width:1400px){.tj-vista{grid-template-columns:auto 250px}}
@media (max-width:1200px){.tj-cols{grid-template-columns:1fr}.tj-lista{max-height:none}}
`; document.head.appendChild(st); }
