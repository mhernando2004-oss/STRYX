/* ===== Patrocinadores: sustituyen a los operativos. Cada uno da 3 habilidades, tiene nivel propio y se desbloquea.
   Pantalla de patrocinador al entrar en partida y pestaña PATROCINADORES en el menú ===== */
D.agents = [
  { id: 'zenit', name: 'Zénit Global', short: 'ZÉNIT', slogan: 'MÁS ALTO', sub: 'Nadie mira hacia abajo', col: 0xff4d3d, col2: 0x5a0f12, own: 1, ab: [
    AB('C', 'Granada de metralla', 'frag', 'Granada que explota al tocar el suelo e inflige hasta 100 de daño en un radio de 5 m.', { cost: 250, dmg: 100, r: 5 }),
    AB('Q', 'Adrenalina', 'heal', 'Te inyectas un estimulante que cura 60 de vida en 3 s.', { cost: 150, amt: 60 }),
    AB('E', 'Granada cegadora', 'flash', 'Destello que ciega a todos los que la estén mirando. Se recarga cada ronda.', {})] },
  { id: 'marea', name: 'Marea Dinámica', short: 'MAREA', slogan: 'FLUYE', sub: 'Siempre un paso por delante', col: 0x2fa8ff, col2: 0x0b2d55, own: 1, ab: [
    AB('C', 'Cortina de vapor', 'smoke', 'Nube de vapor de 15 s donde apuntas.', { cost: 100, max: 2 }),
    AB('Q', 'Corriente', 'dash', 'Te impulsa varios metros en la dirección en la que te mueves.', { cost: 150 }),
    AB('E', 'Ola de choque', 'concuss', 'Onda que aturde a quien esté cerca del impacto.', {})] },
  { id: 'vertex', name: 'Vértex Armamento', short: 'VÉRTEX', slogan: 'PRECISIÓN', sub: 'El primer disparo es el que cuenta', col: 0xa86bff, col2: 0x2a1052, price: 1500, ab: [
    AB('C', 'Sensor de paso', 'trap', 'Cable que revela y frena al enemigo que lo cruce.', { cost: 200 }),
    AB('Q', 'Destello', 'flash', 'Destello cegador de corto alcance.', { cost: 250 }),
    AB('E', 'Pulso radar', 'reveal', 'Revela a los enemigos cercanos al impacto durante 4 s.', {})] },
  { id: 'kobalt', name: 'Kóbalt Defensa', short: 'KÓBALT', slogan: 'AGUANTA', sub: 'Ingeniería que no cede', col: 0x35d0c0, col2: 0x0b3a36, own: 1, ab: [
    AB('C', 'Gel adhesivo', 'slow', 'Campo que frena a quien lo pise durante 5 s.', { cost: 150 }),
    AB('Q', 'Placa extra', 'shield', 'Ganas 50 de escudo al instante.', { cost: 200 }),
    AB('E', 'Muro desplegable', 'wall', 'Levanta un muro de 15 s donde apuntes.', {})] },
  { id: 'halo', name: 'Halo Médica', short: 'HALO', slogan: 'DE PIE', sub: 'Siempre volvemos', col: 0x6ee36b, col2: 0x154a1a, price: 2000, ab: [
    AB('C', 'Barrera corta', 'wall', 'Muro corto de 12 s.', { cost: 300, len: 5, dur: 12 }),
    AB('Q', 'Estímulo', 'stim', 'Tú y tus aliados cercanos disparáis y os movéis más rápido 8 s.', { cost: 200 }),
    AB('E', 'Sutura', 'heal', 'Cura 60 a ti o al aliado más cercano que mires.', { amt: 60, ally: 1 })] },
  { id: 'ascua', name: 'Ascua Química', short: 'ASCUA', slogan: 'QUEMA', sub: 'Fuego bajo control', col: 0xff8a2a, col2: 0x5a2306, own: 1, ab: [
    AB('C', 'Cóctel ígneo', 'molly', 'Granada que deja fuego en el suelo durante 7 s.', { cost: 200 }),
    AB('Q', 'Humo denso', 'smoke', 'Nube de humo donde apuntes.', { cost: 100 }),
    AB('E', 'Zancada', 'dash', 'Impulso rápido en la dirección de movimiento.', {})] },
  { id: 'lince', name: 'Lince Óptica', short: 'LINCE', slogan: 'LO VEMOS TODO', sub: 'Visión más allá de la pared', col: 0xffd23a, col2: 0x5a4300, price: 1500, ab: [
    AB('C', 'Dardo sónico', 'reveal', 'Revela enemigos en la zona del impacto.', { cost: 200 }),
    AB('Q', 'Bengala', 'flash', 'Destello cegador.', { cost: 200, max: 2 }),
    AB('E', 'Cable trampa', 'trap', 'Cable que revela y frena.', {})] },
  { id: 'ferro', name: 'Ferro & Rayo', short: 'FERRO', slogan: 'HECHO PARA DURAR', sub: 'Fuerza sin adornos', col: 0xc9d1db, col2: 0x2a3038, price: 1000, ab: [
    AB('C', 'Disco aturdidor', 'concuss', 'Aturde la zona de impacto.', { cost: 200 }),
    AB('Q', 'Cortina', 'smoke', 'Nube de humo.', { cost: 100 }),
    AB('E', 'Impulso', 'dash', 'Impulso rápido.', {})] },
];
D.agentById = {}; for (const a of D.agents) { D.agentById[a.id] = a; a.role = 'Patrocinador'; a.bio = a.sub; }
D.roles = { Patrocinador: '' };
// --- logos originales (SVG) ---
const SPLOGO = {
  zenit: '<path d="M8 40 24 12l7 12 5-7 12 23z"/><circle cx="36" cy="12" r="4.5"/>',
  marea: '<path d="M6 30c6-10 14-14 22-10 6 3 6 10 0 11-5 1-7-4-3-6M10 38c8 4 22 4 32-6"/>',
  vertex: '<path d="M6 10h10l8 18 8-18h10L28 40h-8z"/>',
  kobalt: '<path d="M24 5 41 15v18L24 43 7 33V15z" fill="none" stroke-width="4"/><path d="M27 12l-9 14h7l-3 10 9-14h-7z"/>',
  halo: '<circle cx="24" cy="24" r="17" fill="none" stroke-width="4"/><path d="M20 12h8v8h8v8h-8v8h-8v-8h-8v-8h8z"/>',
  ascua: '<path d="M24 4c3 9 13 13 13 25a13 13 0 0 1-26 0c0-7 4-10 6-14 1 5 3 7 6 8-2-7-1-13 1-19z"/>',
  lince: '<path d="M4 24c8-12 32-12 40 0-8 12-32 12-40 0z" fill="none" stroke-width="4"/><path d="M24 15l4 9-4 9-4-9z"/><path d="M8 8l8 6M40 8l-8 6"/>',
  ferro: '<rect x="7" y="7" width="34" height="34" rx="3" fill="none" stroke-width="4"/><path d="M27 10 15 27h9l-3 11 12-17h-9z"/>',
};
const spLogo = (a, cls) => `<svg viewBox="0 0 48 48" class="splogo ${cls || ''}" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="${/marea/.test(a.id) ? 4 : 0}">${SPLOGO[a.id] || ''}</svg>`;
// el retrato de los marcadores pasa a ser el logo del patrocinador sobre su color
agentArt = function (a, big) { if (!a) return ''; return `<span class="agart sp${big ? ' big' : ''}" style="--c:${hex6(a.col)};--c2:${hex6(a.col2)}">${spLogo(a)}</span>`; };
// ilustraciones grandes de los objetos de cada habilidad (estilo cómic: tinta gruesa y sombras planas)
const ABART = {
  frag: c => `<g><ellipse cx="60" cy="72" rx="30" ry="34" fill="${c}"/><path d="M34 60c8-10 44-10 52 0M32 76c10-8 46-8 56 0M40 94c8-6 32-6 40 0" stroke="#111" stroke-width="3" fill="none" opacity=".55"/><path d="M45 52c4-18 26-18 30 0" fill="${c}"/><rect x="48" y="26" width="24" height="18" rx="3" fill="#2b2e35"/><path d="M72 30c18-4 22 10 10 18" fill="none" stroke="#c7ccd3" stroke-width="5"/><circle cx="83" cy="49" r="7" fill="none" stroke="#c7ccd3" stroke-width="4"/><path d="M44 64c2-10 10-14 16-14" stroke="#fff" stroke-width="5" opacity=".45" fill="none"/></g>`,
  heal: c => `<g transform="rotate(-25 60 60)"><rect x="46" y="14" width="28" height="70" rx="6" fill="${c}"/><rect x="50" y="34" width="20" height="34" rx="3" fill="#bff9ff" opacity=".85"/><rect x="48" y="84" width="24" height="10" fill="#2b2e35"/><path d="M60 94v18" stroke="#c7ccd3" stroke-width="4"/><rect x="42" y="8" width="36" height="10" rx="3" fill="#2b2e35"/><path d="M54 48h12M60 42v12" stroke="#fff" stroke-width="4"/></g>`,
  flash: c => `<g><rect x="38" y="26" width="44" height="72" rx="10" fill="#e9edf2"/><rect x="38" y="44" width="44" height="10" fill="${c}"/><rect x="38" y="74" width="44" height="10" fill="${c}"/><rect x="46" y="14" width="28" height="14" rx="3" fill="#2b2e35"/><path d="M74 18c16-6 22 8 12 16" stroke="#c7ccd3" stroke-width="5" fill="none"/><path d="M44 34v56" stroke="#fff" stroke-width="5" opacity=".6"/></g>`,
  smoke: c => `<g><rect x="40" y="24" width="40" height="76" rx="8" fill="#5b6470"/><rect x="40" y="58" width="40" height="14" fill="${c}"/><rect x="44" y="12" width="32" height="14" rx="3" fill="#2b2e35"/><circle cx="30" cy="30" r="14" fill="#dde3ea" opacity=".8"/><circle cx="20" cy="46" r="10" fill="#dde3ea" opacity=".6"/></g>`,
  dash: c => `<g><path d="M24 70h46l20-16 10 6-14 24H24z" fill="${c}"/><path d="M24 84h62v10H24z" fill="#2b2e35"/><path d="M6 56h26M2 68h22M10 80h16" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>`,
  concuss: c => `<g><ellipse cx="60" cy="66" rx="40" ry="16" fill="#2b2e35"/><ellipse cx="60" cy="60" rx="40" ry="16" fill="${c}"/><ellipse cx="60" cy="58" rx="16" ry="6" fill="#fff" opacity=".7"/><path d="M14 40c6-8 14-10 22-8M106 40c-6-8-14-10-22-8" stroke="${c}" stroke-width="4" fill="none"/></g>`,
  trap: c => `<g><rect x="22" y="56" width="26" height="30" rx="4" fill="#2b2e35"/><rect x="72" y="56" width="26" height="30" rx="4" fill="#2b2e35"/><path d="M48 70h24" stroke="${c}" stroke-width="5"/><circle cx="35" cy="66" r="5" fill="${c}"/><circle cx="85" cy="66" r="5" fill="${c}"/></g>`,
  reveal: c => `<g transform="rotate(-30 60 60)"><path d="M60 10l12 30H48z" fill="${c}"/><rect x="50" y="40" width="20" height="50" rx="4" fill="#e9edf2"/><path d="M50 90l-10 16h40l-10-16z" fill="#2b2e35"/><circle cx="60" cy="58" r="6" fill="${c}"/></g>`,
  slow: c => `<g><rect x="36" y="28" width="48" height="66" rx="12" fill="${c}"/><rect x="44" y="16" width="32" height="14" rx="4" fill="#2b2e35"/><path d="M36 64c10 8 38 8 48 0" stroke="#111" stroke-width="3" opacity=".4" fill="none"/><path d="M30 100c10-6 50-6 60 0" stroke="${c}" stroke-width="6" stroke-linecap="round"/></g>`,
  wall: c => `<g><path d="M16 92V40l44-16 44 16v52z" fill="${c}" opacity=".85"/><path d="M16 40l44-16 44 16M60 24v68" stroke="#fff" stroke-width="3" opacity=".6" fill="none"/><rect x="40" y="90" width="40" height="12" rx="3" fill="#2b2e35"/></g>`,
  shield: c => `<g><path d="M60 14 96 26v30c0 22-16 38-36 48C40 94 24 78 24 56V26z" fill="${c}"/><path d="M60 26 84 34v22c0 14-10 26-24 32" stroke="#fff" stroke-width="5" opacity=".5" fill="none"/></g>`,
  molly: c => `<g><path d="M48 40h24v56a6 6 0 0 1-6 6H54a6 6 0 0 1-6-6z" fill="#a4d6c9" opacity=".8"/><rect x="52" y="20" width="16" height="22" fill="#a4d6c9" opacity=".8"/><path d="M60 4c4 6 8 8 8 14a8 8 0 0 1-16 0c0-4 4-8 8-14z" fill="${c}"/><rect x="48" y="64" width="24" height="30" fill="${c}" opacity=".7"/></g>`,
  stim: c => `<g transform="rotate(20 60 60)"><rect x="48" y="18" width="24" height="64" rx="4" fill="#e9edf2"/><rect x="52" y="36" width="16" height="40" fill="${c}"/><path d="M60 82v24" stroke="#c7ccd3" stroke-width="4"/><rect x="44" y="12" width="32" height="8" rx="2" fill="#2b2e35"/></g>`,
};
const abArt = (k, c) => `<svg viewBox="0 0 120 120" class="abart">${(ABART[k] || ABART.frag)(c)}</svg>`;
// --- progreso de patrocinadores ---
const Spons = {
  st() { const t = P.tac; if (!t.spons) t.spons = { owned: D.agents.filter(a => a.own).map(a => a.id), xp: {} }; for (const a of D.agents) if (a.own && !t.spons.owned.includes(a.id)) t.spons.owned.push(a.id); if (!D.agentById[t.agent]) t.agent = 'zenit'; return t.spons; },
  owned(id) { return this.st().owned.includes(id); },
  lv(id) { const xp = this.st().xp[id] || 0; let l = 1, need = 2500, acc = 0; while (xp >= acc + need && l < 20) { acc += need; l++; need = 2500 + (l - 1) * 1500; } return { l, into: xp - acc, need, xp }; },
  award(id, n) { const s = this.st(); s.xp[id] = (s.xp[id] || 0) + n; },
  buy(id) { const a = D.agentById[id]; if (!a || this.owned(id) || P.credits < a.price) return false; P.credits -= a.price; this.st().owned.push(id); Save.save(); return true; },
  reward(l) { return ['Tarjeta del patrocinador', 'Grafiti del patrocinador', 'Título del patrocinador', 'Aspecto de cuchillo', 'Tarjeta animada'][(l - 1) % 5]; },
  // panel completo (rejilla + nombre grande + detalle) para la selección y para la pestaña del menú
  panel(sel, mode) {
    const s = this.st(), a = D.agentById[sel] || D.agents[0], c = hex6(a.col), L = this.lv(a.id), own = this.owned(a.id), act = P.tac.agent === a.id;
    const tiles = D.agents.map(x => { const o = this.owned(x.id); return `<button class="sptile ${x.id === a.id ? 'sel' : ''} ${o ? '' : 'lock'} ${P.tac.agent === x.id ? 'act' : ''}" data-act="${mode === 'pick' ? 'agent' : 'spsel'}" data-id="${x.id}" style="--c:${hex6(x.col)}">${spLogo(x)}${o ? '' : '<i class="lk">🔒</i>'}</button>`; }).join('');
    const btn = mode === 'pick' ? '' : own ? `<button class="spb ${act ? 'on' : ''}" data-act="spact" data-id="${a.id}"><kbd>✓</kbd>${act ? 'RESPALDO ACTIVO' : 'ELEGIR COMO RESPALDO'}</button>` : `<button class="spb buy" data-act="spbuy" data-id="${a.id}" ${P.credits < a.price ? 'disabled' : ''}><kbd>◈</kbd>DESBLOQUEAR · ${a.price}</button>`;
    return `<div class="spl"><h1>PATROCINADOR</h1><small>${s.owned.length}/${D.agents.length} PATROCINADORES DESBLOQUEADOS</small><div class="spgrid">${tiles}</div></div>
      <div class="spc" style="--c:${c};--c2:${hex6(a.col2)}"><div class="spwm">${spLogo(a)}</div><h2 data-t="${esc(a.short)}">${esc(a.short)}</h2><em>${esc(a.name.replace(a.short, '').trim() || a.name).toUpperCase()}</em>
        <div class="sparts">${a.ab.map((ab, i) => `<div class="spa a${i}">${abArt(ab.kind, c)}</div>`).join('')}</div><div class="spbadge">${spLogo(a)}</div></div>
      <div class="spr" style="--c:${c}"><div class="sphd"><b>${esc(a.slogan)}</b><small>${esc(a.sub)}</small></div>
        <h3>${esc(a.name.toUpperCase())}</h3><small class="spsub">${esc(a.slogan)}</small>
        <div class="splv"><span>${esc(a.name)} · NIVEL ${L.l}</span><span>${(L.into).toLocaleString('es')} / ${L.need.toLocaleString('es')}</span><i><u style="width:${(L.into / L.need * 100).toFixed(1)}%"></u></i><em>Nivel ${L.l + 1}: ${this.reward(L.l + 1)}</em></div>
        ${btn}
        ${a.ab.map(ab => `<div class="spab">${abIcon(ab.kind)}<div><b>${esc(ab.name.toUpperCase())} <kbd>${ab.key}</kbd>${ab.cost ? `<span class="pr">◈ ${ab.cost}</span>` : '<span class="pr fr">GRATIS</span>'}</b><small>${esc(ab.desc)}</small></div></div>`).join('')}</div>`;
  },
};
// --- selección al entrar en partida (sustituye a la de operativos) ---
Object.assign(AgentSel, {
  taken() { return new Set(); },
  hover(id) { if (this.locked) { Snd.deny(); return; } if (!Spons.owned(id)) { Snd.deny(); this.sel = id; this.render(); return; } this.sel = id; Snd.ui(); this.render(); },
  lock() { if (this.locked || !this.sel || !Spons.owned(this.sel)) { Snd.deny(); return; } this.locked = true; this.ro.agents[0] = this.sel; P.tac.agent = this.sel; Save.save(); Snd.streak(); this.render(); },
  render(light) {
    Spons.st(); if (!this.sel || !D.agentById[this.sel]) this.sel = P.tac.agent;
    const el = $('agsel'), md = D.modes[P.sel.mode];
    const mates = Array.from({ length: this.half }, (_, i) => { const ag = D.agentById[this.ro.agents[i] || (i === 0 ? this.sel : null)], lk = i === 0 ? this.locked : !!this.ro.agents[i]; return `<div class="mate ${lk ? 'lk' : ''}" style="--c:${ag ? hex6(ag.col) : '#333'}">${ag ? agentArt(ag) : '<span class="q">?</span>'}<div><b>${esc(this.ro.names[i])}</b><small>${ag ? ag.short + (lk ? ' · LISTO' : '') : 'Eligiendo…'}</small></div></div>`; }).join('');
    el.classList.add('spmode');
    if (light && this._built) { el.querySelector('.ast').textContent = Math.max(0, Math.ceil(this.t)); el.querySelector('.mates').innerHTML = mates; return; }
    this._built = true;
    el.innerHTML = `<div class="spbg"></div><div class="ash"><small>${esc(md.name.toUpperCase())} · ELIGE PATROCINADOR</small><b class="ast">${Math.ceil(this.t)}</b></div><div class="mates">${mates}</div>
      <div class="spwrap">${Spons.panel(this.sel, 'pick')}</div>
      <button class="lockin ${this.locked ? 'done' : ''}" data-act="lockin" ${Spons.owned(this.sel) ? '' : 'disabled'}>${this.locked ? 'LISTO' : Spons.owned(this.sel) ? 'CONFIRMAR' : 'BLOQUEADO'}</button>`;
  },
});
// si el tiempo se acaba con uno bloqueado seleccionado, entra con el respaldo activo
{ const tk = AgentSel.tick; AgentSel.tick = function () { if (this.t - 0.25 <= 0 && !this.locked && !Spons.owned(this.sel)) this.sel = P.tac.agent; return tk.call(this); }; }
// pestaña PATROCINADORES del menú
Menu.spons = function () { Spons.st(); return `<div class="sppage">${Spons.panel(this.spSel || P.tac.agent, 'menu')}</div>`; };
{ const act = Menu.act; Menu.act = function (a, d, el) {
  if (a === 'spsel') { this.spSel = d.id; Snd.ui(); this.render(); return; }
  if (a === 'spact') { if (Spons.owned(d.id)) { P.tac.agent = d.id; Save.save(); Snd.ok(); } this.render(); return; }
  if (a === 'spbuy') { if (Spons.buy(d.id)) { Snd.streak(); HUD.toast('Patrocinador desbloqueado: ' + D.agentById[d.id].name); } else Snd.deny(); this.render(); return; }
  return act.call(this, a, d, el); }; }
