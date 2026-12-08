/* ===== HUD táctico: marcador por rondas, habilidades, vida y escudo, compra, minimapa con zonas, mira personalizada, resumen de ronda ===== */
const ABI = {
  smoke: '<path d="M6 16a4 4 0 0 1 1-7.9A5 5 0 0 1 16.6 7 3.5 3.5 0 0 1 18 16z"/>', flash: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M5 19l3.5-3.5M15.5 8.5 19 5"/><circle cx="12" cy="12" r="2.5"/>',
  molly: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3 0-5 1-7z"/>', wall: '<path d="M3 6h18v12H3zM3 12h18M9 6v6M15 12v6"/>', reveal: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  heal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', dash: '<path d="M3 12h11M10 6l6 6-6 6M17 6l4 6-4 6"/>', trap: '<path d="M3 18h18M6 18l6-12 6 12M12 6v12"/>', slow: '<path d="M12 2v20M3 7l18 10M21 7 3 17"/>',
  stim: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>', shield: '<path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5z"/>', concuss: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="10.5" opacity=".5"/>',
  strike: '<circle cx="12" cy="12" r="8"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>', rampage: '<path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h9"/>', blindAll: '<circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3"/>',
  revealAll: '<circle cx="12" cy="12" r="9"/><path d="M12 12 18 6"/><circle cx="12" cy="12" r="4"/>', revive: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/><path d="M12 9v6M9 12h6"/>', lockdown: '<rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
};
const abIcon = k => `<svg viewBox="0 0 24 24" class="abi">${ABI[k] || ABI.strike}</svg>`;
const ROLEI = { Duelista: '<path d="M4 20 20 4M14 4h6v6"/>', Iniciador: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>', Controlador: '<path d="M6 16a4 4 0 0 1 1-7.9A5 5 0 0 1 16.6 7 3.5 3.5 0 0 1 18 16z"/>', Centinela: '<path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5z"/>' };
const roleIcon = r => `<svg viewBox="0 0 24 24" class="roi">${ROLEI[r]}</svg>`;
const hex6 = n => '#' + n.toString(16).padStart(6, '0');
// retrato original del operativo: silueta geométrica sobre su color
function agentArt(a, big) {
  const c = hex6(a.col), c2 = hex6(a.col2), k = D.agents.indexOf(a), id = 'ag' + k + (big ? 'b' : '');
  const bg = ['M50 18l22 14v26L50 72 28 58V32z', 'M30 20h40l10 30-30 30-30-30z', 'M50 14 80 40 66 78H34L20 40z', 'M26 26 50 12l24 14v30L50 80 26 56z'][k % 4];
  // cabeza: capucha, casco con cresta, melena, máscara; visor: barra, uve, dos ojos, rendija
  const head = [`<path d="M32 50c0-16 8-26 18-26s18 10 18 26l-4 6H36z" fill="#0b0e12"/>`, `<circle cx="50" cy="42" r="15" fill="#0b0e12"/><path d="M47 22h6l-1 9h-4z" fill="${c}"/>`, `<path d="M33 46c0-14 7-22 17-22s17 8 17 22l3 16-8-8-12 3-12-3-8 8z" fill="#0b0e12"/>`, `<path d="M36 30h28l4 14-6 14H38l-6-14z" fill="#0b0e12"/>`][k % 4];
  const visor = [`<rect x="40" y="38" width="20" height="4" fill="${c}"/>`, `<path d="M39 37l11 7 11-7" stroke="${c}" stroke-width="3" fill="none"/>`, `<circle cx="44" cy="40" r="2.6" fill="${c}"/><circle cx="56" cy="40" r="2.6" fill="${c}"/>`][k % 3];
  const body = [`<path d="M20 100c2-20 14-30 30-30s28 10 30 30z" fill="#0b0e12"/>`, `<path d="M18 100l8-24 14-6h20l14 6 8 24z" fill="#0b0e12"/><path d="M26 76l-8-4 6 14z" fill="${c}" opacity=".7"/>`, `<path d="M22 100c0-18 10-28 28-28s28 10 28 28z" fill="#0b0e12"/><path d="M50 74v26" stroke="${c}" stroke-width="2"/>`][k % 3];
  return `<svg viewBox="0 0 100 100" class="agart${big ? ' big' : ''}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id})"/><path d="${bg}" fill="#000" opacity=".2" transform="translate(6 8)"/>${body}${head}${visor}${big ? `<text x="8" y="94" font-family="Barlow Condensed,Arial" font-weight="700" font-size="22" fill="#fff" opacity=".2">${a.name.toUpperCase()}</text>` : ''}</svg>`;
}
Object.assign(HUD, {
  buyOpen: false, flashT: 0, flashMax: 1, progOn: false, tacInit() {
    const t = document.createElement('div'); t.id = 'tac'; $('hud').appendChild(t);
    t.innerHTML = `<div id="tbar"><div class="tside al" id="tpa"></div><div class="tsc"><b id="ts0">0</b><div class="tmid"><span id="tclock">0:30</span><small id="tphase">COMPRA</small></div><b id="ts1">0</b></div><div class="tside en" id="tpe"></div></div>
      <div id="tcall"></div><div id="thp"><div class="hp"><b id="thpn">100</b><i><u id="thpb"></u></i></div><div class="sh" id="tshw"><svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5z"/></svg><b id="tshn">0</b></div></div>
      <div id="tabs2"></div><div id="tcr"></div><div id="tcore" class="hidden"><svg viewBox="0 0 24 24"><path d="M12 2 20 7v10l-8 5-8-5V7z"/></svg>${D.CORE.toUpperCase()}</div>
      <div id="tprog" class="hidden"><span></span><i><u></u><em></em></i></div><div id="tbuy" class="hidden"></div><div id="tflash"></div><div id="tspec" class="hidden"></div><div id="tround" class="hidden"></div><div id="tmarks"></div><div id="xh2"></div><div id="tsil" class="hidden">SILENCIOSO</div>`;
    for (let i = 0; i < 6; i++) { const m = document.createElement('i'); m.className = 'tmk'; $('tmarks').appendChild(m); }
    t.addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (!b) return; this.buyClick(b.dataset.buy, b.dataset.id, e); });
    t.addEventListener('contextmenu', e => { const b = e.target.closest('[data-buy="w"]'); if (b && Tac.on) { e.preventDefault(); Tac.request(b.dataset.id); this.buyRender(); } });
  },
  tacSetup() {
    const on = Tac.on; $('tac').classList.toggle('hidden', !G.tacish); document.body.classList.toggle('tacmode', on); document.body.classList.toggle('tacish', G.tacish);
    this.buildCross($('xh2'), P.tac.cross); if (this.sprayM) this.sprayM.visible = false; this.sprayR = -1; this.flashT = 0; $('tflash').style.opacity = 0; $('tround').classList.add('hidden'); $('tspec').classList.add('hidden');
    if (!on) { $('tbar').classList.add('hidden'); $('tabs2').innerHTML = ''; $('tcr').textContent = ''; return; }
    $('tbar').classList.remove('hidden');
    const port = s => { const a = D.agentById[s.agent]; return `<div class="tp" id="tp${s.id}" style="--c:${hex6(a.col)}">${agentArt(a)}<b>${esc(s.isPlayer ? 'TÚ' : s.name.slice(0, 8))}</b><s></s></div>`; };
    const mine = G.soldiers.filter(s => s.team === Pl.team), th = G.soldiers.filter(s => s.team !== Pl.team);
    $('tpa').innerHTML = mine.map(port).join(''); $('tpe').innerHTML = th.map(port).join('');
    const ag = D.agentById[Pl.agent]; $('tabs2').innerHTML = ag.ab.map(ab => `<div class="ab ${ab.key === 'X' ? 'ult' : ''}" id="ab${ab.key}" title="${esc(ab.name)}">${abIcon(ab.kind)}<kbd>${ab.key}</kbd><span class="pips"></span><i class="cdv"></i><b class="cdn"></b><u class="rgn"></u></div>`).join('');
    // minimapa estático prerenderizado
    const m = Match.map, cv = this.mcv = this.mcv || document.createElement('canvas'), S = 4; cv.width = m.CW * S; cv.height = m.CH * S; const x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height);
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) { const ch = m.rows[j][i]; x.fillStyle = ch === '#' ? 'rgba(10,13,17,0)' : ch === 'k' || ch === 'v' || ch === 'h' ? 'rgba(40,46,56,.95)' : ch === '~' ? 'rgba(30,110,140,.6)' : ch === 'A' || ch === 'B' ? 'rgba(255,190,90,.30)' : ch === 'l' || ch === 'c' ? 'rgba(80,92,106,.9)' : ch === 'a' ? 'rgba(77,184,255,.12)' : ch === 'd' ? 'rgba(255,74,61,.12)' : 'rgba(150,165,182,.42)'; x.fillRect(i * S, j * S, S, S); }
    x.font = '700 16px Barlow Condensed,Arial'; x.fillStyle = 'rgba(255,220,150,.95)'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const k of ['A', 'B']) { const c = m.sites[k].center; x.fillText(k, (c[0] + m.size[0] / 2) / m.cell * S, (c[1] + m.size[1] / 2) / m.cell * S); }
    this.tTxt = {};
  },
  tt(id, v) { if (this.tTxt[id] !== v) { this.tTxt[id] = v; const e = $(id); if (e) e.textContent = v; } },
  buildCross(el, c) {
    const o = c.out ? `0 0 0 1px rgba(0,0,0,.85)` : 'none', L = c.len, T = c.th, g = c.gap, col = c.col;
    el.innerHTML = (c.inner ? [[0, -(g + L / 2)], [0, g + L / 2], [-(g + L / 2), 0], [g + L / 2, 0]].map(([x, y], i) => `<i style="width:${i < 2 ? T : L}px;height:${i < 2 ? L : T}px;transform:translate(calc(-50% + ${x}px),calc(-50% + ${y}px));background:${col};box-shadow:${o};opacity:${c.alpha}"></i>`).join('') : '') + (c.dot ? `<i style="width:${T}px;height:${T}px;transform:translate(-50%,-50%);background:${col};box-shadow:${o}"></i>` : '');
  },
  tacUpdate(dt) {
    const p = Pl;
    if (this.flashT > 0) { this.flashT -= dt; $('tflash').style.opacity = clamp(this.flashT / Math.min(0.9, this.flashMax), 0, 1).toFixed(2); } else if (this._fo !== 0) { this._fo = 0; $('tflash').style.opacity = 0; }
    $('xh2').style.opacity = !p.alive || p.ads > 0.45 || p.busy ? 0 : 1;
    $('tsil').classList.toggle('hidden', !p.silent);
    this.tt('thpn', '' + Math.max(0, Math.ceil(p.hp))); $('thpb').style.width = clamp(p.hp, 0, 100) + '%'; this.tt('tshn', '' + Math.ceil(p.armor || 0)); $('tshw').classList.toggle('off', !(p.armor > 0));
    $('thp').classList.toggle('low', p.hp < 35);
    if (!Tac.on) { if ((this.miniT2 = (this.miniT2 || 0) - dt) <= 0) this.miniT2 = 0; return; }
    const m = Tac.mode, ph = Tac.phase, t = Math.max(0, Tac.t);
    this.tt('ts0', '' + Match.scores[Pl.team]); this.tt('ts1', '' + Match.scores[1 - Pl.team]);
    this.tt('tclock', ph === 'planted' ? '◆' : m.range ? '∞' : Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'));
    this.tt('tphase', ph === 'buy' ? 'FASE DE COMPRA' : ph === 'planted' ? D.CORE.toUpperCase() + ' PLANTADO' : ph === 'end' ? 'FIN DE RONDA' : m.range ? 'CAMPO DE TIRO' : 'RONDA ' + Tac.round);
    $('tclock').classList.toggle('pl', ph === 'planted'); $('tclock').classList.toggle('low', ph === 'live' && t < 10);
    this.tt('tcr', ph === 'buy' || m.range ? '◈ ' + p.cr + (m.range ? '' : '  ·  B: COMPRAR') : '');
    $('tcore').classList.toggle('hidden', !(Tac.core.holder === Pl));
    this.tt('tcall', Match.map.callout(p.alive ? p.pos.x : (Tac.spec || p).pos.x, p.alive ? p.pos.z : (Tac.spec || p).pos.z).toUpperCase());
    // retratos
    for (const s of G.soldiers) { const e = $('tp' + s.id); if (!e) continue; const st = (s.alive ? 'v' : 'd') + (s.ult >= (Abil.def(s, 'X') || {}).pts ? 'u' : ''); if (e._s !== st) { e._s = st; e.classList.toggle('dead', !s.alive); e.classList.toggle('ultr', st.endsWith('u') && s.team === Pl.team); } }
    // habilidades
    const ag = D.agentById[p.agent];
    for (const ab of ag.ab) {
      const e = $('ab' + ab.key); if (!e) continue; const n = ab.key === 'X' ? p.ult : p.ch[ab.key] || 0, mx = ab.key === 'X' ? ab.pts : ab.max, key = n + '/' + mx + (m.range ? 'r' : '');
      const cl = ab.key === 'X' ? 0 : Abil.cdLeft(p, ab.key), cdk = cl > 0 ? Math.ceil(cl) : 0;
      if (e._k !== key + '|' + cdk) { e._k = key + '|' + cdk; e.querySelector('.pips').innerHTML = Array.from({ length: mx }, (_, i) => `<i class="${i < n || m.range ? 'f' : ''}"></i>`).join(''); e.classList.toggle('rdy', !!(ab.key === 'X' ? n >= mx || m.range : (n > 0 || m.range) && !cdk)); e.classList.toggle('cool', cdk > 0); e.querySelector('.cdn').textContent = cdk ? cdk : ''; }
      if (cl > 0) e.querySelector('.cdv').style.setProperty('--k', (cl / (Abil.cd(ab) * (m.range ? 0.25 : 1)) * 360).toFixed(0) + 'deg');
      if (ab.key === 'E') { const rg = p.eRegenAt ? clamp(1 - (p.eRegenAt - G.now) / Abil.regen(ab), 0, 1) : 0; e.querySelector('.rgn').style.width = (rg * 100).toFixed(0) + '%'; }
    }
    // espectador
    const sp = !p.alive && Tac.spec && Tac.spec.alive ? Tac.spec : null, sk = sp ? sp.name : '';
    if (this._sp !== sk) { this._sp = sk; $('tspec').classList.toggle('hidden', !sp); $('hud').classList.toggle('specing', !!sp); this.tTxt.tsphn = this.tTxt.tspa = this.tTxt.tspw = null; if (sp) $('tspec').innerHTML = `<small>OBSERVANDO A</small><b>${esc(sp.name)}</b><div class="sps"><span class="sph"><i id="tsphb"></i><u id="tsphn"></u></span><span id="tspa"></span><span id="tspw"></span></div><em>${esc(D.agentById[sp.agent].name)} · clic / espacio: siguiente · clic derecho: 1ª / 3ª persona</em>`; }
    if (sp) { const hp = Math.max(0, Math.ceil(sp.hp)); this.tt('tsphn', '' + hp); $('tsphb').style.width = clamp(sp.hp, 0, 100) + '%'; this.tt('tspa', sp.armor > 0 ? '⛉ ' + Math.ceil(sp.armor) : ''); this.tt('tspw', (D.weapons[sp.wid] || {}).name + ' · ' + sp.ammo + '/' + ((D.weapons[sp.wid] || {}).mag || 0)); }
    // marcadores de enemigos revelados
    const mk = $('tmarks').children; let k = 0; const cam = Game.cam;
    for (const s of G.soldiers) {
      if (k >= mk.length) break; if (!s.alive || s.team === Pl.team || !(s.revealT > 0 && s.revealBy === Pl.team)) continue;
      _hv.set(s.pos.x, s.pos.y + 1.2, s.pos.z).project(cam); if (_hv.z > 1) continue;
      const e = mk[k++]; e.style.display = 'block'; e.style.transform = `translate(${((_hv.x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - _hv.y) / 2 * innerHeight).toFixed(0)}px) rotate(45deg)`;
    }
    for (; k < mk.length; k++) mk[k].style.display = 'none';
  },
  // minimapa táctico (norte arriba, con zonas y enemigos detectados por el equipo)
  tacMini() {
    const x = this.mctx, S = 170, m = Match.map, p = Pl, sc = S / Math.max(m.size[0], m.size[1]) * 1.02, now = G.now;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.fillStyle = 'rgba(8,11,15,.78)'; x.fillRect(0, 0, S, S);
    const ox = S / 2 - 0, oz = S / 2; x.translate(ox, oz); x.scale(sc, sc);
    if (this.mcv) x.drawImage(this.mcv, -m.size[0] / 2, -m.size[1] / 2, m.size[0], m.size[1]);
    for (const w of Abil.walls) { x.fillStyle = 'rgba(160,240,255,.9)'; x.fillRect(w.b.x0, w.b.z0, w.b.x1 - w.b.x0, w.b.z1 - w.b.z0); }
    for (const s of Abil.smokes) { x.beginPath(); x.arc(s.x, s.z, s.r, 0, 6.3); x.fillStyle = 'rgba(200,210,220,.55)'; x.fill(); }
    const c = Tac.core; if (c.state === 'dropped' || c.state === 'planted') { x.fillStyle = c.state === 'planted' ? (Math.sin(now * 10) > 0 ? '#ff4a3d' : '#ffd84a') : '#c06bff'; x.beginPath(); x.moveTo(c.x, c.z - 1.6); x.lineTo(c.x + 1.3, c.z); x.lineTo(c.x, c.z + 1.6); x.lineTo(c.x - 1.3, c.z); x.fill(); }
    if (typeof PREP !== 'undefined') PREP.mini(x, 1);
    // enemigos: visibles para cualquier aliado, revelados o que acaban de disparar
    const allies = G.soldiers.filter(s => s.alive && s.team === p.team);
    for (const s of G.soldiers) {
      if (!s.alive) continue; const ally = s.team === p.team;
      if (!ally) {
        let seen = (s.revealT > 0 && s.revealBy === p.team) || now - s.lastShotT < 1.2;
        if (!seen && (this._seeF = (this._seeF || 0) + 1) % 1 === 0) for (const a of allies) { const ay = a.pos.y + (a.isPlayer ? a.eyeH : 1.5); if (Math.hypot(a.pos.x - s.pos.x, a.pos.z - s.pos.z) < 45 && World.visible(a.pos.x, ay, a.pos.z, s.pos.x, s.pos.y + 1.3, s.pos.z) && !Abil.smoked(a.pos.x, ay, a.pos.z, s.pos.x, s.pos.y + 1.3, s.pos.z)) { seen = true; break; } }
        if (!seen) continue;
      }
      if (s === p) continue;
      const a = D.agentById[s.agent]; x.beginPath(); x.arc(s.pos.x, s.pos.z, 1.15, 0, 6.3); x.fillStyle = ally ? '#4db8ff' : '#ff4a3d'; x.fill();
      if (ally) { x.strokeStyle = 'rgba(77,184,255,.35)'; x.lineWidth = 0.35; x.beginPath(); x.moveTo(s.pos.x, s.pos.z); x.lineTo(s.pos.x - Math.sin(s.yaw) * 4, s.pos.z - Math.cos(s.yaw) * 4); x.stroke(); }
      if (c.holder === s && ally) { x.fillStyle = '#c06bff'; x.fillRect(s.pos.x - 0.5, s.pos.z - 2.4, 1, 1); }
    }
    if (p.alive) { x.save(); x.translate(p.pos.x, p.pos.z); x.rotate(-p.yaw); x.fillStyle = '#d9f74a'; x.beginPath(); x.moveTo(0, -2.2); x.lineTo(1.5, 1.6); x.lineTo(0, 0.7); x.lineTo(-1.5, 1.6); x.closePath(); x.fill(); x.restore(); }
    x.setTransform(1, 0, 0, 1, 0, 0);
  },
  flash(t) { this.flashT = Math.max(this.flashT, t); this.flashMax = this.flashT; Pl.blindT = t; Snd.tone(3400, 3200, Math.min(2, t), 0.08, 'sine'); },
  prog(label, k, ck) {
    const e = $('tprog'); if (label === null) { if (this.progOn) { this.progOn = false; e.classList.add('hidden'); } return; }
    if (!this.progOn) { this.progOn = true; e.classList.remove('hidden'); } this.tt2 = label; e.querySelector('span').textContent = label; e.querySelector('u').style.width = (clamp(k, 0, 1) * 100).toFixed(1) + '%'; e.querySelector('em').style.left = ck ? '50%' : '-10px';
  },
  tacRound(n, side, sub) {
    const e = $('tround'); $('banner').className = ''; this.bannerT = 0; e.className = 'start'; e.innerHTML = `<small>${Tac.mode.range ? '' : 'RONDA ' + n}</small><b>${side === 'atk' ? 'ATACANTES' : 'DEFENSORES'}</b><em>${esc(sub || (side === 'atk' ? 'Lleva el ' + D.CORE.toLowerCase() + ' a un sitio y plántalo' : 'Que no planten · y si lo plantan, desactívalo'))}</em>`;
    clearTimeout(this._rt); this._rt = setTimeout(() => e.classList.add('hidden'), 3200);
  },
  tacRoundEnd(won, reason, mvp) {
    const R = { elim: won ? 'Equipo rival eliminado' : 'Tu equipo ha sido eliminado', time: 'Se acabó el tiempo', boom: 'El ' + D.CORE.toLowerCase() + ' ha explotado', defuse: D.CORE + ' desactivado' }[reason];
    const p = Pl, to = Object.entries(p.rdmgTo || {}).map(([id, d]) => { const s = G.soldiers[id]; return s ? `<span>${esc(s.name)} <b>${Math.round(d)}</b></span>` : ''; }).join('');
    const ma = mvp && D.agentById[mvp.agent]; $('banner').className = ''; this.bannerT = 0;
    const e = $('tround'); e.className = won ? 'win' : 'loss';
    e.innerHTML = `<small>RONDA ${Tac.round} · ${Match.scores[Pl.team]} - ${Match.scores[1 - Pl.team]}</small><b>${won ? 'RONDA GANADA' : 'RONDA PERDIDA'}</b><em>${esc(R)}</em>
      <div class="rsum">${ma ? `<div class="mvp" style="--c:${hex6(ma.col)}">${agentArt(ma)}<div><small>MVP DE LA RONDA</small><b>${esc(mvp.name)}</b><span>${mvp.rk || 0} bajas · ${Math.round(mvp.rdmg || 0)} de daño</span></div></div>` : ''}
      <div class="mine"><small>TU RONDA</small><span>Daño hecho <b>${Math.round(p.rdmg || 0)}</b></span><span>Daño recibido <b>${Math.round(p.rtaken || 0)}</b></span><span>Bajas <b>${p.rk || 0}</b></span>${to ? '<div class="to">' + to + '</div>' : ''}</div></div>`;
    clearTimeout(this._rt); this._rt = setTimeout(() => e.classList.add('hidden'), 6200); won ? Snd.levelup() : Snd.deny();
  },
  // --- menú de compra ---
  buyMenu(open) {
    if (open && !(G.tacish && Pl.alive && (Tac.on ? Tac.canBuy() : Match.mode.dm))) { if (open) { Snd.deny(); HUD.toast(Tac.on && Tac.mode.rush ? 'En Carrera rápida el equipo es gratis y aleatorio' : 'Solo puedes comprar en la fase de compra'); } return; }
    if (this.buyOpen === open) return; this.buyOpen = open; G.uiOpen = open; $('tbuy').classList.toggle('hidden', !open);
    if (open) { this.buyRender(); if (Game.locked()) document.exitPointerLock(); Input.lmb = Input.rmb = false; }
    else if (G.state === 'playing' && !G.noLock) Game.lock();
  },
  buyRender() {
    const p = Pl, dm = Match.mode.dm, owned = id => dm ? (P.tac.dmGun === id || P.tac.dmSide === id) : (p.prim === id || p.sec === id), price = id => dm ? 0 : Tac.price(id);
    const wcard = id => { const w = D.weapons[id], pr = price(id), ok = p.cr >= pr || owned(id); return `<button class="bw ${owned(id) ? 'own' : ''} ${ok ? '' : 'no'}" data-buy="w" data-id="${id}"><div class="bi">${Icons.img(id) || '<span class="ph">' + esc(w.name) + '</span>'}</div><b>${esc(w.name)}</b><em>${pr ? '◈ ' + pr : 'GRATIS'}</em><small>${Math.round(w.dmg * (w.head || 3))} · ${Math.round(w.dmg)} · ${Math.round(w.dmg * 0.85)} &nbsp;|&nbsp; ${w.rpm} dpm${w.pen >= 1.5 ? ' · atraviesa' : ''}</small></button>`; };
    const ag = D.agentById[p.agent], team = G.soldiers.filter(s => s.team === p.team && !s.isPlayer);
    $('tbuy').innerHTML = `<div class="bh"><b>${dm ? 'ELIGE TU ARMA' : 'ARSENAL'}</b><span class="crd">◈ ${dm ? '∞' : p.cr}</span><button class="bx" data-buy="close">✕ CERRAR (B)</button></div>
      <div class="bgrid">${D.tacCats.map(([n, ids]) => `<div class="bc"><h5>${n}</h5>${ids.map(wcard).join('')}</div>`).join('')}
      ${dm ? '' : `<div class="bc"><h5>Escudos</h5>${Object.entries(D.armor).map(([k, a]) => `<button class="bw ${(p.armor || 0) >= a.v ? 'own' : ''} ${p.cr >= a.price ? '' : 'no'}" data-buy="a" data-id="${k}"><div class="bi sh">${abIcon('shield')}</div><b>${a.name}</b><em>◈ ${a.price}</em><small>+${a.v} de escudo · absorbe el 66 % del daño</small></button>`).join('')}
        <h5>Habilidades · ${esc(ag.name)}</h5>${ag.ab.filter(ab => ab.cost).map(ab => `<button class="bw bwab ${p.ch[ab.key] >= ab.max ? 'own' : ''} ${p.cr >= ab.cost ? '' : 'no'}" data-buy="ab" data-id="${ab.key}"><div class="bi sh">${abIcon(ab.kind)}</div><b>${ab.key} · ${esc(ab.name)}</b><em>◈ ${ab.cost}</em><small>${p.ch[ab.key]}/${ab.max} cargas · ${esc(ab.desc)}</small></button>`).join('')}</div>`}</div>
      ${dm ? '<p class="bn">Las armas son gratis en Combate a muerte. La elegida se te da al instante y al reaparecer.</p>' : `<div class="bteam"><h5>EQUIPO</h5>${team.map(s => `<span><b>${esc(s.name)}</b> ◈ ${s.cr} · ${s.prim ? D.weapons[s.prim].name : 'sin principal'}</span>`).join('')}</div><p class="bn">Clic: comprar · clic en lo que ya tienes: vender · clic derecho en un arma: pedírsela a un compañero · G: soltar el arma para regalarla</p>`}`;
  },
  buyClick(kind, id, e) {
    if (kind === 'close') return this.buyMenu(false);
    const p = Pl; let ok = false;
    if (Match.mode.dm) { if (kind === 'w') { const side = D.weapons[id].cls === 'pi'; if (side) P.tac.dmSide = id; else P.tac.dmGun = id; p.giveWeapon && (p.slots = [p.mkSlot(P.tac.dmGun || 'kestrel'), p.mkSlot(P.tac.dmSide || 'pnueve')], p.cur = side ? 1 : 0, VM.set(p.slot())); Snd.buy(); Save.save(); ok = true; } }
    else if (kind === 'w') { if (p.prim === id || p.sec === id) { if (Tac.phase === 'buy') Tac.sellWeapon(p, id); ok = true; } else ok = Tac.buyWeapon(p, id); }
    else if (kind === 'a') ok = Tac.buyArmor(p, id);
    else if (kind === 'ab') ok = Tac.buyAbility(p, id);
    if (!ok) Snd.deny(); this.buyRender();
  },
  // grafiti: un dibujo original en la pared a la que apuntas (uno por ronda)
  spray() {
    if (!Pl.alive || (this.sprayR === Tac.round && Tac.on && !Tac.mode.range)) { Snd.deny(); return; }
    const o = Pl.eye(), d = Pl.aimDir(), t = World.ray(o.x, o.y, o.z, d.x, d.y, d.z, 6); if (t >= 6) { HUD.toast('Acércate a una pared para dejar tu grafiti'); return; }
    const n = World.hitN, px = o.x + d.x * t + n[0] * 0.02, py = o.y + d.y * t + n[1] * 0.02, pz = o.z + d.z * t + n[2] * 0.02;
    if (!this.sprayM) { this.sprayM = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); G.scene.add(this.sprayM); }
    const tex = Spray.tex(P.tac.spray); if (this.sprayM.material.map !== tex) { this.sprayM.material.map = tex; this.sprayM.material.needsUpdate = true; }
    this.sprayM.position.set(px, py, pz); this.sprayM.lookAt(px + n[0], py + n[1], pz + n[2]); this.sprayM.visible = true; this.sprayR = Tac.round;
    Snd.noise(0.5, 3000, 2000, 0.12, 0, 'highpass');
  },
});
const _hv = new THREE.Vector3();
// dibujos de grafitis (originales, hechos con canvas)
const Spray = {
  cache: {},
  draw(x, id, S) {
    x.lineWidth = S * 0.06; x.lineCap = x.lineJoin = 'round'; const c = S / 2;
    const col = { calavera: '#f2f2f2', rayo: '#ffd84a', diana: '#ff4a3d', corona: '#ffd84a', gg: '#d9f74a', ojo: '#4db8ff', llama: '#ff6a2a', estrella: '#c06bff' }[id] || '#fff';
    x.strokeStyle = col; x.fillStyle = col;
    if (id === 'calavera') { x.beginPath(); x.arc(c, c * 0.9, S * 0.3, Math.PI, 0); x.lineTo(c + S * 0.22, c * 1.35); x.lineTo(c - S * 0.22, c * 1.35); x.closePath(); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(c - S * 0.12, c * 0.95, S * 0.07, 0, 7); x.arc(c + S * 0.12, c * 0.95, S * 0.07, 0, 7); x.fill(); x.fillRect(c - S * 0.12, c * 1.22, S * 0.24, S * 0.04); }
    else if (id === 'rayo') { x.beginPath(); x.moveTo(c + S * 0.08, S * 0.1); x.lineTo(c - S * 0.18, c + S * 0.04); x.lineTo(c, c + S * 0.04); x.lineTo(c - S * 0.08, S * 0.9); x.lineTo(c + S * 0.2, c - S * 0.06); x.lineTo(c, c - S * 0.06); x.closePath(); x.fill(); }
    else if (id === 'diana') { for (let r = 0.4; r > 0; r -= 0.13) { x.beginPath(); x.arc(c, c, S * r, 0, 7); x.stroke(); } }
    else if (id === 'corona') { x.beginPath(); x.moveTo(S * 0.15, S * 0.7); x.lineTo(S * 0.2, S * 0.3); x.lineTo(S * 0.36, S * 0.5); x.lineTo(c, S * 0.22); x.lineTo(S * 0.64, S * 0.5); x.lineTo(S * 0.8, S * 0.3); x.lineTo(S * 0.85, S * 0.7); x.closePath(); x.fill(); }
    else if (id === 'gg') { x.font = `900 ${S * 0.5}px Barlow Condensed,Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GG', c, c); }
    else if (id === 'ojo') { x.beginPath(); x.moveTo(S * 0.1, c); x.quadraticCurveTo(c, S * 0.15, S * 0.9, c); x.quadraticCurveTo(c, S * 0.85, S * 0.1, c); x.stroke(); x.beginPath(); x.arc(c, c, S * 0.12, 0, 7); x.fill(); }
    else if (id === 'llama') { x.beginPath(); x.moveTo(c, S * 0.1); x.bezierCurveTo(S * 0.85, S * 0.45, S * 0.8, S * 0.9, c, S * 0.9); x.bezierCurveTo(S * 0.2, S * 0.9, S * 0.15, S * 0.5, S * 0.38, S * 0.35); x.bezierCurveTo(S * 0.4, S * 0.55, S * 0.5, S * 0.55, c, S * 0.1); x.fill(); }
    else { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? S * 0.17 : S * 0.4; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.closePath(); x.fill(); }
  },
  tex(id) { if (this.cache[id]) return this.cache[id]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); this.draw(x, id, 128); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return (this.cache[id] = t); },
  url(id) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; this.draw(cv.getContext('2d'), id, 96); return cv.toDataURL(); },
};
// patrones de las tarjetas de jugador (originales)
function cardArt(c) {
  const [a, b, k] = c.c, id = c.id; let pat = '';
  if (c.p === 'lines') pat = Array.from({ length: 9 }, (_, i) => `<path d="M${-20 + i * 18} 160 L${40 + i * 18} 0" stroke="${k}" stroke-width="2" opacity=".35"/>`).join('');
  else if (c.p === 'sun') pat = `<circle cx="50" cy="70" r="34" fill="${k}" opacity=".55"/>` + Array.from({ length: 6 }, (_, i) => `<rect x="0" y="${76 + i * 8}" width="100" height="3" fill="${b}"/>`).join('');
  else if (c.p === 'grid') pat = Array.from({ length: 12 }, (_, i) => `<path d="M0 ${90 + i * 8}H100M${i * 10} 90 L${-60 + i * 22} 160" stroke="${k}" opacity=".5"/>`).join('') + `<path d="M0 90H100" stroke="${k}" stroke-width="2"/>`;
  else if (c.p === 'tri') pat = Array.from({ length: 7 }, (_, i) => `<path d="M${i * 16 - 8} 160 L${i * 16 + 8} ${100 - (i % 3) * 18} L${i * 16 + 24} 160z" fill="${k}" opacity="${0.2 + (i % 3) * 0.12}"/>`).join('');
  else if (c.p === 'waves') pat = Array.from({ length: 6 }, (_, i) => `<path d="M0 ${70 + i * 14} Q25 ${60 + i * 14} 50 ${70 + i * 14} T100 ${70 + i * 14}" fill="none" stroke="${k}" stroke-width="2" opacity=".5"/>`).join('');
  else if (c.p === 'shards') pat = Array.from({ length: 8 }, (_, i) => `<path d="M${(i * 37) % 100} ${(i * 53) % 160} l14 -24 l10 30z" fill="${k}" opacity=".35"/>`).join('');
  else pat = Array.from({ length: 5 }, (_, i) => `<circle cx="50" cy="64" r="${10 + i * 12}" fill="none" stroke="${k}" stroke-width="2" opacity="${0.7 - i * 0.12}"/>`).join('');
  return `<svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" class="cart"><defs><linearGradient id="cg_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="160" fill="url(#cg_${id})"/>${pat}</svg>`;
}
