/* ===== Lobby (inicio con grupo, cola y social), páginas de juego, progresión, perfil, colección, práctica, tienda, ajustes, selección de operativo y resultados ===== */
const NAV = [['home', 'INICIO'], ['play', 'JUGAR'], ['prog', 'PROGRESIÓN'], ['prof', 'PERFIL'], ['coll', 'COLECCIÓN'], ['prac', 'PRÁCTICA'], ['shop', 'TIENDA']];
const CHATL = { join: ['¡Voy!', 'Dentro', 'Venga, a por ello', 'Listo cuando quieras'], gg: ['gg', 'gg wp', 'buena partida', 'la siguiente la ganamos', 'qué clutch, tío'], idle: ['¿una más?', 'hoy vamos finos', 'yo voy de centinela', 'pillad humos esta vez', 'quien lleve el núcleo que no se pique', 'subimos a Cobalto hoy'], reply: ['jaja', 'dale', 'ok', 'de una', 'eso', 'pues claro'] };
const Menu = {
  tab: 'home', sub: null, wsel: 'kestrel', csub: 'arm', q: null, chatOpen: true, stage3d: false,
  init() {
    const m = $('menu'); m.innerHTML = `<div id="lbg"><i></i><i></i><i></i></div><header id="lhead"><nav class="ln" id="navl"></nav><div class="logo2">STRYX<small>TÁCTICO</small></div><nav class="ln" id="navr"></nav><div id="ltop"></div></header><main id="lmain"></main><aside id="lsoc"></aside><div id="lchat"></div><div id="lq" class="hidden"></div>`;
    document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t) return; Snd.init(); this.act(t.dataset.act, t.dataset, t); });
    document.addEventListener('mouseover', e => { const t = e.target.closest('#menu [data-act],#agsel [data-act]'); if (t && t !== this._hov) { this._hov = t; Snd.hov && Snd.hov(); } });
    document.addEventListener('input', e => {
      const t = e.target, k = t.dataset && t.dataset.set; if (!k) return;
      if (k === 'name') { P.name = t.value.slice(0, 14) || 'Recluta'; Save.save(); return; }
      if (k.startsWith('x.')) { const f = k.slice(2); P.tac.cross[f] = t.type === 'color' ? t.value : parseFloat(t.value); this.crossPrev(); Save.save(); const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value; return; }
      P.settings[k] = parseFloat(t.value); const o = t.parentElement.querySelector('output'); if (o) o.textContent = k === 'fov' ? t.value + '°' : k === 'vol' ? Math.round(t.value * 100) + ' %' : k === 'rscale' ? Math.round(t.value * 100) + ' %' : (+t.value).toFixed(2);
      if (k === 'vol') Snd.vol(P.settings.vol); if (k === 'rscale') Game.applyQuality(); Save.save();
    });
    document.addEventListener('keydown', e => { if (e.target && e.target.id === 'chatin' && e.key === 'Enter') { const v = e.target.value.trim().slice(0, 120); if (v) { this.say(P.name, v, true); e.target.value = ''; if (P.tac.party.length && Math.random() < 0.6) setTimeout(() => this.say(this.friend(P.tac.party[(Math.random() * P.tac.party.length) | 0]).n, CHATL.reply[(Math.random() * CHATL.reply.length) | 0]), 900 + Math.random() * 1500); } } });
    this.friends();
  },
  // --- amigos y clan (generados, estables por perfil) ---
  friends() {
    if (P.tac.friends) return P.tac.friends; let s = 0; for (const ch of P.name + 'stx') s = (s * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const names = ['Nébula', 'Kairo', 'Selene', 'Granito', 'Pixel', 'Duna', 'Mistral', 'Zarpa', 'Orión', 'Bastet', 'Ícaro', 'Rocío'];
    P.tac.friends = names.map((n, i) => ({ id: i, n, lv: 8 + ((R() * 70) | 0), rank: { tier: (R() * 6) | 0, div: (R() * 3) | 0, rr: (R() * 99) | 0 }, card: D.cards[(R() * D.cards.length) | 0].id, kd: (0.7 + R() * 0.9).toFixed(2), hs: Math.round(14 + R() * 18), on: i < 7, clan: i % 3 === 0 }));
    return P.tac.friends;
  },
  friend(id) { return this.friends()[id]; },
  status(f) { if (!f.on) return 'Desconectado · hace ' + (1 + (f.id * 7) % 20) + ' h'; if (P.tac.party.includes(f.id)) return 'En tu grupo'; return ['En el menú', 'En partida · ' + (3 + f.id % 9) + '-' + (2 + f.id % 7), 'En cola', 'En el campo de tiro'][f.id % 4]; },
  say(who, txt, me) { P.tac.chat.push({ w: who, t: txt, me: !!me }); P.tac.chat = P.tac.chat.slice(-30); if (G.state === 'menu') this.chat(); },
  show() { G.state = 'menu'; document.body.classList.remove('play', 'tacmode', 'tacish'); $('menu').classList.remove('hidden'); $('pause').classList.add('hidden'); $('results').classList.add('hidden'); $('agsel') && $('agsel').classList.add('hidden'); HUD.show(false); HUD.buyMenu(false); this.render(); },
  hide() { $('menu').classList.add('hidden'); this.stage3d = false; },
  go(tab) { this.tab = tab; this.sub = null; this.render(); },
  render() {
    Prog.refreshDaily();
    const nv = ([id, n]) => `<button class="${this.tab === id ? 'sel' : ''}" data-act="tab" data-id="${id}">${n}</button>`;
    $('navl').innerHTML = NAV.slice(0, 3).map(nv).join(''); $('navr').innerHTML = NAV.slice(3).map(nv).join('');
    const lv = Prog.level();
    $('ltop').innerHTML = `<span class="lv">${lv.l}</span><span class="crd">◈ ${P.credits}</span><button class="gear ${this.tab === 'set' ? 'sel' : ''}" data-act="tab" data-id="set" title="Ajustes"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg></button>`;
    const pg = { home: () => this.home(), play: () => this.play(), prog: () => this.progPage(), prof: () => this.prof(), coll: () => this.coll(), prac: () => this.prac(), shop: () => this.shop(), set: () => this.settings() }[this.tab] || (() => this.home());
    $('lmain').className = 'pg-' + this.tab; $('lmain').innerHTML = pg();
    const home = this.tab === 'home'; $('lsoc').classList.toggle('hidden', !home); $('lchat').classList.toggle('hidden', !home);
    if (home) { this.social(); this.chat(); }
    this.queueUI(); if (this.tab === 'set') this.crossPrev();
    this.stage3d = this.tab === 'coll' && this.csub === 'arm'; $('menu').classList.toggle('see3d', this.stage3d); if (this.stage3d) { Stage.weapon(this.wsel); Stage.resize(); }
    this.anim = performance.now();
  },
  // --- INICIO: grupo de 5 tarjetas, selector de modo y botón de búsqueda ---
  pcard(o, me) {
    const c = D.cards.find(k => k.id === o.card) || D.cards[0], rk = o.rank, placed = me ? P.tac.placed >= 5 : true;
    return `<div class="pcard ${me ? 'me' : ''}" style="--k:${c.c[2]}">${cardArt(c)}<div class="pcin"><div class="rk">${Rank.icon(placed ? rk : null, 46)}<small>${placed ? D.rankName(rk) : 'Sin clasificar'}</small></div><b>${esc(o.n)}</b><em>${esc(o.title || '')}</em><div class="pst"><span><small>NIVEL</small>${o.lv}</span><span><small>B/M</small>${o.kd}</span><span><small>HS</small>${o.hs}%</span></div></div>${me ? '<i class="pbadge">LISTO</i>' : '<i class="pbadge2">EN EL GRUPO</i>'}</div>`;
  },
  me() { const s = P.stats; return { n: P.name, card: P.tac.card, rank: P.tac.rank, lv: Prog.level().l, kd: (s.kills / Math.max(1, s.deaths)).toFixed(2), hs: Math.round(s.hs / Math.max(1, s.kills) * 100), title: (D.titles.find(t => t.id === P.tac.title) || D.titles[0]).n }; },
  home() {
    const party = P.tac.party.map(id => this.friend(id)), slots = [party[0], party[1], 'me', party[2], party[3]];
    const md = D.modes[P.sel.mode] || D.modes.unrated, arcade = !D.lobbyModes.includes(P.sel.mode) && md.id !== 'range';
    const modes = D.lobbyModes.map(id => { const sel = id === 'arcade' ? arcade : P.sel.mode === id; return `<button class="${sel ? 'sel' : ''}" data-act="mode" data-id="${id === 'arcade' ? (arcade ? P.sel.mode : 'tdm') : id}">${id === 'arcade' ? 'ARCADE' : D.modes[id].name.toUpperCase()}</button>`; }).join('');
    const pen = P.tac.penaltyUntil > Date.now() && md.ranked;
    return `<div class="hbar"><div class="msel">${modes}</div><button class="find ${this.q ? 'on' : ''}" data-act="${this.q ? 'qcancel' : 'find'}" ${pen ? 'disabled' : ''}>${this.q ? 'CANCELAR' : pen ? 'PENALIZACIÓN ' + Math.ceil((P.tac.penaltyUntil - Date.now()) / 60000) + ' MIN' : 'BUSCAR PARTIDA'}</button><small class="mdesc">${esc(md.desc)}${md.ranked ? ` · Tu rango: <b>${Rank.label()}</b>${P.tac.placed < 5 ? ' (' + P.tac.placed + '/5 de clasificación)' : ' · ' + P.tac.rank.rr + ' RR'}` : ''}${arcade ? ' · ' + esc(md.name) : ''}</small></div>
      <div class="party">${slots.map((o, i) => o === 'me' ? this.pcard(this.me(), true) : o ? `<div class="pwrap" style="--d:${i}">${this.pcard({ n: o.n, card: o.card, rank: o.rank, lv: o.lv, kd: o.kd, hs: o.hs, title: 'Compañero' })}<button class="kick" data-act="kick" data-id="${o.id}">✕</button></div>` : `<button class="pcard empty" data-act="invite"><span>+</span><small>INVITAR</small></button>`).join('')}</div>
      <div class="hfoot">${this.passMini()}${this.dailyMini()}</div>`;
  },
  passMini() { const tier = P.pass.tier, into = P.pass.xp - tier * D.PASS_XP, nx = D.pass[tier]; return `<button class="mini" data-act="tab" data-id="prog"><small>PASE DE BATALLA · NIVEL ${tier}</small><b>${nx ? 'Siguiente: ' + esc(Prog.passRewardName(nx)) : 'Completado'}</b><i><u style="width:${nx ? into / D.PASS_XP * 100 : 100}%"></u></i></button>`; },
  dailyMini() { const done = P.daily.list.filter(x => x.done).length; return `<button class="mini" data-act="tab" data-id="prog"><small>DESAFÍOS DE HOY</small><b>${done}/3 completados</b><i><u style="width:${done / 3 * 100}%"></u></i></button>`; },
  social() {
    const fr = this.friends(), on = fr.filter(f => f.on), off = fr.filter(f => !f.on), clan = fr.filter(f => f.clan);
    const row = f => `<div class="fr ${f.on ? '' : 'off'}">${Rank.icon(f.rank, 26)}<div><b>${esc(f.n)}</b><small>${esc(this.status(f))}</small></div>${f.on && !P.tac.party.includes(f.id) && P.tac.party.length < 4 ? `<button data-act="inv" data-id="${f.id}" title="Invitar al grupo">+</button>` : ''}</div>`;
    $('lsoc').innerHTML = `<h4>GRUPO <b>${P.tac.party.length + 1}/5</b></h4><div class="fr me">${Rank.icon(P.tac.placed >= 5 ? P.tac.rank : null, 26)}<div><b>${esc(P.name)}</b><small>Líder del grupo</small></div></div>${P.tac.party.map(id => row(this.friend(id))).join('')}
      <h4>EN LÍNEA <b>${on.length}</b></h4>${on.filter(f => !P.tac.party.includes(f.id)).map(row).join('')}<h4>DESCONECTADOS <b>${off.length}</b></h4>${off.map(row).join('')}
      <h4>CLAN <b>[STX]</b></h4><div class="clan"><b>Lobos del Puerto</b><small>${clan.length + 1} miembros · nivel de clan 7</small></div>${clan.map(row).join('')}`;
  },
  chat() {
    const c = $('lchat'); if (!c) return; const L = P.tac.chat.slice(-8);
    c.innerHTML = `<div class="ch-h">CHAT DEL GRUPO</div><div class="ch-l">${L.length ? L.map(m => `<p class="${m.me ? 'me' : ''}"><b>${esc(m.w)}:</b> ${esc(m.t)}</p>`).join('') : '<p class="sys">Invita a amigos para jugar en grupo. Escribe aquí y pulsa Intro.</p>'}</div><input id="chatin" maxlength="120" placeholder="Escribe un mensaje…" autocomplete="off">`;
    const l = c.querySelector('.ch-l'); l.scrollTop = l.scrollHeight;
  },
  // --- cola de búsqueda ---
  queueUI() {
    const e = $('lq'); if (!this.q) { e.classList.add('hidden'); return; } e.classList.remove('hidden');
    const t = Math.floor((performance.now() - this.q.t0) / 1000), md = D.modes[P.sel.mode];
    e.innerHTML = this.q.found ? `<b class="found">PARTIDA ENCONTRADA</b><small>${esc(md.name)}</small>` : `<b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} EN COLA</b><small>${esc(md.name)} · tiempo estimado 0:0${Math.round(this.q.need)}</small><button data-act="qcancel">CANCELAR</button>`;
  },
  fs() { try { if (P.settings.fullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { } },
  find() {
    const md = D.modes[P.sel.mode]; this.fs(); if (md.ranked && P.tac.penaltyUntil > Date.now()) { Snd.deny(); return; }
    if (md.ranked && Prog.level().l < 3 && false) return;
    this.q = { t0: performance.now(), need: md.range ? 0 : rnd(2.5, md.ranked ? 7 : 5.5) }; Snd.ok(); this.render();
    clearInterval(this.qi); this.qi = setInterval(() => {
      if (!this.q) { clearInterval(this.qi); return; } const t = (performance.now() - this.q.t0) / 1000;
      if (!this.q.found && t >= this.q.need) { this.q.found = true; Snd.streak(); setTimeout(() => { if (!this.q) return; this.q = null; this.queueUI(); if (md.tac) AgentSel.open(); else Game.deploy(); }, 1300); }
      this.queueUI();
    }, 250);
  },
  // --- JUGAR ---
  play() {
    const card = id => { const m = D.modes[id]; return `<button class="mcard2 ${P.sel.mode === id ? 'sel' : ''}" data-act="mode" data-id="${id}"><b>${m.name}</b><small>${esc(m.desc)}</small>${m.ranked ? `<em>${Rank.icon(P.tac.placed >= 5 ? P.tac.rank : null, 30)} ${Rank.label()}</em>` : ''}</button>`; };
    const mapc = id => { const m = D.tacMaps[id]; return `<div class="tmap">${this.mapThumb(id)}<div><b>${m.name}</b><small>${esc(m.desc)}</small></div></div>`; };
    return `<div class="page"><h2>JUGAR</h2><h3>MODOS TÁCTICOS</h3><div class="mgrid">${['unrated', 'comp', 'rush', 'duo'].map(card).join('')}</div>
      <h3>OTROS MODOS</h3><div class="mgrid">${['dm', 'range'].map(card).join('')}</div>
      <h3>ARCADE <small>los modos clásicos de STRYX, con reaparición</small></h3><div class="mgrid m3">${D.arcadeModes.map(id => `<button class="mcard2 sm ${P.sel.mode === id ? 'sel' : ''}" data-act="mode" data-id="${id}">${MICON[id] || ''}<b>${D.modes[id].name}</b><small>${esc(D.modes[id].desc)}</small></button>`).join('')}</div>
      <h3>MAPAS TÁCTICOS <small>${D.modes[P.sel.mode].tac || D.modes[P.sel.mode].dm ? 'el mapa sale al azar entre estos' : 'los modos arcade usan los mapas clásicos'}</small></h3><div class="mgrid m3">${D.tacMapIds.map(mapc).join('')}</div>
      ${D.modes[P.sel.mode].ranked ? '' : `<h3>DIFICULTAD DE LOS BOTS</h3><div class="seg">${DIFF.map((d, i) => `<button class="${P.settings.diff === i ? 'sel' : ''}" data-act="diff" data-id="${i}">${d.n}</button>`).join('')}</div>`}
      ${D.modes[P.sel.mode].ranked ? '<p class="note">En Competitivo la dificultad de los bots depende de tu rango. Abandonar una partida resta 30 RR y bloquea la cola 5 minutos.</p>' : ''}
      <button class="cta" data-act="${P.sel.mode === 'range' ? 'deploy' : 'findgo'}">${P.sel.mode === 'range' ? 'ENTRAR AL CAMPO DE TIRO' : 'BUSCAR PARTIDA'}</button></div>`;
  },
  mapThumb(id) {
    const m = D.tacMaps[id]; if (!this._th) this._th = {}; if (!this._th[id]) { const S = 5, cv = document.createElement('canvas'); cv.width = m.CW * S; cv.height = m.CH * S; const x = cv.getContext('2d'); const bg = hex6(m.sky); x.fillStyle = '#0d1116'; x.fillRect(0, 0, cv.width, cv.height);
      for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) { const ch = m.rows[j][i]; if (ch === '#') continue; x.fillStyle = ch === 'A' || ch === 'B' ? 'rgba(255,190,90,.55)' : ch === 'k' || ch === 'v' || ch === 'h' ? '#262c35' : ch === '~' ? '#1d6f8a' : ch === 'l' || ch === 'c' ? '#3b4450' : ch === 'a' ? 'rgba(77,184,255,.45)' : ch === 'd' ? 'rgba(255,74,61,.45)' : bg; x.globalAlpha = ch === '.' || ch === 'o' ? 0.55 : 1; x.fillRect(i * S, j * S, S, S); x.globalAlpha = 1; }
      x.font = '700 22px Barlow Condensed,Arial'; x.fillStyle = '#fff'; x.textAlign = 'center'; for (const k of ['A', 'B']) { const c = m.sites[k].center; x.fillText(k, (c[0] + m.size[0] / 2) / m.cell * S, (c[1] + m.size[1] / 2) / m.cell * S + 8); }
      this._th[id] = cv.toDataURL(); }
    return `<img class="mth" src="${this._th[id]}" alt="">`;
  },
  // --- PROGRESIÓN ---
  progPage() {
    const tier = P.pass.tier, into = P.pass.xp - tier * D.PASS_XP;
    const pass = `<div class="passh"><div><small>PASE DE BATALLA · TEMPORADA ${P.tac.season}</small><b>NIVEL ${tier} <span>/ ${D.pass.length}</span></b></div><div class="wl">${tier >= D.pass.length ? '<small>Pase completado</small>' : `<i><u style="width:${into / D.PASS_XP * 100}%"></u></i><small>${into} / ${D.PASS_XP} XP del pase</small>`}</div></div>
      <div class="pgrid">${D.pass.map((r, i) => { const got = i < tier, sp = r.t !== 'cr', c = r.t === 'camo' ? D.camos[r.id] : r.t === 'op' ? D.ops[r.id] : null, rar = c ? c.rar : 0;
        const sw = r.t === 'camo' ? `style="--c1:${c.c[0]};--c2:${c.c[1]};--c3:${c.c[2]};--r:${D.RARC[rar]}"` : r.t === 'op' ? `style="--c1:${hex6(c.uni)};--c2:${hex6(c.vest)};--c3:${hex6(c.acc)};--r:${D.RARC[rar]}"` : `style="--r:#5a6470"`;
        return `<div class="pt ${got ? 'got' : ''} ${sp ? 'sp' : ''} ${i === tier ? 'next' : ''}" ${sw}><small>${i + 1}</small>${sp ? '<i></i>' : ''}<b>${Prog.passRewardName(r)}</b><em>${got ? '✓' : r.t === 'camo' ? 'Aspecto' : r.t === 'op' ? 'Uniforme' : 'Créditos'}</em></div>`; }).join('')}</div>`;
    const daily = P.daily.list.map(k => { const d = D.challenges.find(x => x.id === k.id); return `<div class="ch ${k.done ? 'done' : ''}"><div><b>${d.text}</b><small>+${d.xp} XP · ◈ ${d.cr}</small></div><div class="pr"><i><u style="width:${k.prog / d.n * 100}%"></u></i><span>${k.done ? 'COMPLETADO' : k.prog + ' / ' + d.n}</span></div></div>`; }).join('');
    return `<div class="page wide"><h2>PROGRESIÓN</h2><div class="cols"><div>${pass}</div><div><h3>DESAFÍOS DIARIOS</h3>${daily}<p class="note">Tu rango competitivo, la escalera y la tabla de Quásar están en CARRERA.</p></div></div></div>`;
  },
  // --- PERFIL ---
  prof() {
    const s = P.stats, t = P.tac, me = this.me(), c = D.cards.find(k => k.id === t.card) || D.cards[0];
    const cell = (a, b) => `<div><small>${a}</small><b>${b}</b></div>`, wr = Math.round(s.wins / Math.max(1, s.matches) * 100);
    const hist = t.history.length ? t.history.slice(0, 10).map(h => { const a = D.agentById[h.agent]; return `<div class="mh ${h.res}"><span class="ag" style="--c:${a ? hex6(a.col) : '#555'}">${a ? agentArt(a) : ''}</span><b>${h.res === 'win' ? 'VICTORIA' : h.res === 'aban' ? 'ABANDONO' : 'DERROTA'}</b><span>${esc(h.mode)} · ${esc(h.map)}</span><span class="sc">${esc(h.score)}</span><span>${h.k} / ${h.d} / ${h.a}</span><span>ACS ${h.acs}</span>${h.rr !== null ? `<span class="rr ${h.rr >= 0 ? 'up' : 'dn'}">${h.rr >= 0 ? '+' : ''}${h.rr} RR</span>` : '<span></span>'}</div>`; }).join('') : '<p class="note">Aún no has jugado partidas tácticas.</p>';
    const ag = Object.entries(t.agents).sort((a, b) => b[1].m - a[1].m).map(([id, v]) => `<tr><td>${esc(D.agentById[id].name)}</td><td>${v.m}</td><td>${Math.round(v.w / Math.max(1, v.m) * 100)} %</td><td>${(v.k / Math.max(1, v.d)).toFixed(2)}</td><td>${(v.k / Math.max(1, v.r)).toFixed(2)}</td></tr>`).join('');
    const wp = Object.keys(D.weapons).filter(id => P.weapons[id] && P.weapons[id].kills).sort((a, b) => P.weapons[b].kills - P.weapons[a].kills).map(id => `<tr><td>${esc(D.weapons[id].name)}</td><td>${P.weapons[id].kills}</td><td>${Math.round(P.weapons[id].hs / Math.max(1, P.weapons[id].kills) * 100)} %</td></tr>`).join('');
    return `<div class="page wide"><h2>PERFIL</h2><div class="cols c2"><div><div class="pbig">${this.pcard(me, true)}</div><h3>NOMBRE</h3><input class="name" maxlength="14" value="${esc(P.name)}" data-set="name" spellcheck="false">${Rank.profBox()}</div>
      <div><h3>ESTADÍSTICAS</h3><div class="stats">${cell('Nivel', me.lv)}${cell('Partidas', s.matches)}${cell('Victorias', wr + ' %')}${cell('B/M', me.kd)}${cell('Bajas', s.kills)}${cell('% en la cabeza', me.hs + ' %')}${cell('Precisión', Math.round(s.hits / Math.max(1, s.shots) * 100) + ' %')}${cell('Plantados', t.st.plants)}${cell('Desactivados', t.st.defuses)}${cell('Clutches', t.st.clutch)}${cell('Ases', t.st.aces)}${cell('Rondas', t.st.rounds)}</div>
      <h3>ÚLTIMAS 10 PARTIDAS</h3><div class="hist">${hist}</div>
      <div class="cols c2 tight"><div><h3>POR OPERATIVO</h3><table class="lb"><tr><th>Operativo</th><th>Partidas</th><th>Vict.</th><th>B/M</th><th>B/ronda</th></tr>${ag || '<tr><td colspan="5">—</td></tr>'}</table></div><div><h3>POR ARMA</h3><table class="lb"><tr><th>Arma</th><th>Bajas</th><th>HS</th></tr>${wp || '<tr><td colspan="3">—</td></tr>'}</table></div></div></div></div></div>`;
  },
  // --- COLECCIÓN ---
  coll() {
    const subs = [['arm', 'ARMAS'], ['knife', 'CUCHILLOS'], ['cards', 'TARJETAS'], ['titles', 'TÍTULOS'], ['sprays', 'GRAFITIS']], t = P.tac;
    let h = `<div class="seg sub">${subs.map(([id, n]) => `<button class="${this.csub === id ? 'sel' : ''}" data-act="csub" data-id="${id}">${n}</button>`).join('')}</div>`;
    if (this.csub === 'arm') {
      const id = this.wsel, w = D.weapons[id], pw = P.weapons[id];
      h += `<div class="chips">${Object.keys(D.tacPrice).map(k => `<button class="${k === id ? 'sel' : ''}" data-act="wsel" data-id="${k}">${Icons.img(k)}${D.weapons[k].name}</button>`).join('')}</div>
        <div class="whead"><div><b>${w.name}</b><small>${D.CLS[w.cls]} · ◈ ${D.tacPrice[id]} en partida · ${pw.kills} bajas</small></div><small class="note">Vista previa del aspecto. En partida, pulsa Y para inspeccionar el arma.</small></div>
        <h3>ASPECTOS <small>por niveles de rareza</small></h3><div class="camos">${Object.entries(D.camos).map(([cid, k]) => { const ok = Prog.camoOwned(id, cid); return `<button class="${pw.camo === cid ? 'sel' : ''} ${ok ? '' : 'lock'}" data-act="camo" data-id="${cid}" style="--c1:${k.c[0]};--c2:${k.c[1]};--c3:${k.c[2]};--r:${D.RARC[k.rar]}"><i></i><b>${k.name}</b><small>${D.RAR[k.rar]}${ok ? '' : k.price ? ' · tienda' : k.pass ? ' · pase' : ' · ' + k.need + ' bajas'}</small></button>`; }).join('')}</div>`;
    } else if (this.csub === 'knife') h += `<div class="camos">${D.knives.map(k => { const own = t.owned.knives.includes(k.id), c = D.camos[k.c]; return `<button class="${t.knife === k.id ? 'sel' : ''} ${own ? '' : 'lock'}" data-act="knife" data-id="${k.id}" style="--c1:${c.c[0]};--c2:${c.c[1]};--c3:${c.c[2]};--r:${D.RARC[c.rar]}"><i></i><b>Cuchillo ${k.n}</b><small>${own ? D.RAR[c.rar] : '◈ ' + k.price + ' en la tienda'}</small></button>`; }).join('')}</div>`;
    else if (this.csub === 'cards') h += `<div class="cardg">${D.cards.map(c => { const own = t.owned.cards.includes(c.id) || (c.rank !== undefined && t.placed >= 5 && t.peak.tier >= c.rank); return `<button class="cg ${t.card === c.id ? 'sel' : ''} ${own ? '' : 'lock'}" data-act="card" data-id="${c.id}">${cardArt(c)}<b>${c.name}</b><small>${own ? 'Tuya' : c.rank !== undefined ? 'Llega a ' + D.ranks[c.rank].n : '◈ ' + c.price}</small></button>`; }).join('')}</div>`;
    else if (this.csub === 'titles') h += `<div class="tgrid">${D.titles.map(x => { const ok = this.titleOk(x); return `<button class="${t.title === x.id ? 'sel' : ''} ${ok ? '' : 'lock'}" data-act="title" data-id="${x.id}"><b>${x.n}</b><small>${ok ? 'Desbloqueado' : this.titleReq(x)}</small></button>`; }).join('')}</div>`;
    else h += `<div class="sgrid">${D.sprays.map(x => { const own = t.owned.sprays.includes(x.id); return `<button class="${t.spray === x.id ? 'sel' : ''} ${own ? '' : 'lock'}" data-act="spray" data-id="${x.id}"><img src="${Spray.url(x.id)}" alt=""><b>${x.n}</b><small>${own ? 'Pulsa T en partida' : '◈ ' + x.price}</small></button>`; }).join('')}</div>`;
    return `<div class="page coll"><h2>COLECCIÓN</h2>${h}</div>`;
  },
  titleOk(x) { if (!x.req) return true; const [k, n] = x.req, s = P.stats, t = P.tac.st; const v = { hs: s.hs, kills: s.kills, matches: s.matches, wins: s.wins, clutch: t.clutch, plants: t.plants, defuses: t.defuses }[k] || 0; return v >= n; },
  titleReq(x) { const [k, n] = x.req; return { hs: n + ' tiros en la cabeza', kills: n + ' bajas', matches: n + ' partidas', wins: n + ' victorias', clutch: n + ' clutches', plants: n + ' plantados', defuses: n + ' desactivados' }[k]; },
  // --- PRÁCTICA ---
  prac() {
    return `<div class="page"><h2>PRÁCTICA</h2><div class="prac"><div><h3>CAMPO DE TIRO</h3><p>Armería con todas las armas gratis, galería con dianas a 10, 20, 30 y 50 m (fijas, móviles y emergentes), arena con bots de pie, agachados, en movimiento y con escudo, prueba de precisión con récord, muro de retroceso, práctica de plantado en ataque y defensa con bots y circuito de parkour. Pulsa K dentro para los ajustes.</p><button class="cta" data-act="range">ENTRAR AL CAMPO DE TIRO</button></div>
      <div><h3>CONTROLES TÁCTICOS</h3><div class="keys">${[['W A S D', 'Andar'], ['Mayús / Alt', 'Andar en silencio'], ['3', 'Cuchillo'], ['4', 'Núcleo · G: soltarlo'], ['M', 'Mapa grande'], ['Ctrl', 'Agacharse'], ['Espacio', 'Saltar'], ['Clic derecho', 'Apuntar (menos penalización al moverte)'], ['C · Q', 'Habilidades compradas'], ['E', 'Habilidad gratuita'], ['X', 'Definitiva'], ['F (mantener)', 'Plantar / desactivar · recoger arma'], ['B', 'Comprar'], ['G', 'Soltar arma'], ['T', 'Grafiti'], ['Y', 'Inspeccionar arma'], ['V', 'Cuchillo'], ['Tab', 'Marcador']].map(([k, v]) => `<div><kbd>${k}</kbd><span>${v}</span></div>`).join('')}</div>
      <h3>CONSEJOS</h3><p class="note">El primer disparo es exacto solo si estás quieto. Para en seco antes de disparar, dispara en ráfagas cortas y tira del ratón hacia abajo para controlar el patrón de retroceso: siempre es el mismo para cada arma.</p></div></div></div>`;
  },
  // --- TIENDA ---
  storeItems() {
    const t = P.tac, d = today(); if (t.store.date === d && t.store.items.length) return t.store.items;
    let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; };
    const pool = []; for (const k in D.camos) if (D.camos[k].price) for (const w of ['kestrel', 'bastion', 'vibora', 'aguijon', 'pnueve', 'tempestad']) pool.push({ k: 'skin', id: k, w, price: D.camos[k].price });
    for (const c of D.cards) if (c.price) pool.push({ k: 'card', id: c.id, price: c.price }); for (const s of D.sprays) if (s.price) pool.push({ k: 'spray', id: s.id, price: s.price }); for (const k of D.knives) if (k.price) pool.push({ k: 'knife', id: k.id, price: k.price });
    const out = []; while (out.length < 5 && pool.length) out.push(pool.splice((R() * pool.length) | 0, 1)[0]);
    t.store = { date: d, items: out }; Save.save(); return out;
  },
  owns(it) { const t = P.tac; return it.k === 'skin' ? P.owned.camos.includes(it.id) : it.k === 'card' ? t.owned.cards.includes(it.id) : it.k === 'spray' ? t.owned.sprays.includes(it.id) : t.owned.knives.includes(it.id); },
  itemName(it) { return it.k === 'skin' ? D.camos[it.id].name + ' · ' + D.weapons[it.w].name : it.k === 'card' ? 'Tarjeta ' + D.cards.find(c => c.id === it.id).name : it.k === 'spray' ? 'Grafiti ' + D.sprays.find(s => s.id === it.id).n : 'Cuchillo ' + D.knives.find(k => k.id === it.id).n; },
  itemArt(it) {
    if (it.k === 'card') return cardArt(D.cards.find(c => c.id === it.id)); if (it.k === 'spray') return `<img src="${Spray.url(it.id)}" alt="">`;
    const c = D.camos[it.k === 'knife' ? D.knives.find(k => k.id === it.id).c : it.id]; return `<span class="sw" style="--c1:${c.c[0]};--c2:${c.c[1]};--c3:${c.c[2]}"></span>${it.k === 'skin' ? Icons.img(it.w) : ''}`;
  },
  shop() {
    const items = this.storeItems(), now = new Date(), left = 24 * 60 - now.getHours() * 60 - now.getMinutes();
    return `<div class="page wide"><h2>TIENDA</h2><p class="note">Todo se compra con ◈ créditos que ganas jugando. Sin dinero real. Las ofertas cambian cada día (quedan ${Math.floor(left / 60)} h ${left % 60} min).</p>
      <div class="store">${items.map((it, i) => { const own = this.owns(it), rar = it.k === 'skin' ? D.camos[it.id].rar : it.price > 1000 ? 3 : it.price > 400 ? 2 : 1; return `<div class="sto ${own ? 'own' : ''} ${i === 0 ? 'feat' : ''}" style="--r:${D.RARC[rar]}"><div class="art">${this.itemArt(it)}</div><b>${esc(this.itemName(it))}</b><small>${D.RAR[rar]}</small><button class="buy" data-act="sbuy" data-id="${i}" ${own ? 'disabled' : ''}>${own ? 'EN TU COLECCIÓN' : '◈ ' + it.price}</button></div>`; }).join('')}</div>
      <div class="crate"><div><b>CAJA DE SUMINISTROS</b><small>Un aspecto de arma aleatorio que aún no tengas. Los más raros salen menos.</small></div><button class="buy" data-act="crate">ABRIR · ◈ 400</button></div></div>`;
  },
  // --- AJUSTES ---
  settings() {
    const st = P.settings, x = P.tac.cross, sl = (k, lab, min, max, step, out) => `<label class="sl"><span>${lab}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${st[k]}" data-set="${k}"><output>${out}</output></label>`;
    const xs = (k, lab, min, max, step) => `<label class="sl"><span>${lab}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${x[k]}" data-set="x.${k}"><output>${x[k]}</output></label>`;
    const tri = (k, lab) => `<div class="seg"><span class="lab">${lab}</span>${[[-1, 'Según calidad'], [1, 'Sí'], [0, 'No']].map(([v, n]) => `<button class="${(st[k] === undefined ? -1 : st[k]) === v ? 'sel' : ''}" data-act="opt" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
    const cols = ['#d9f74a', '#ffffff', '#4dffb8', '#00e5ff', '#ff4af0', '#ffde3b', '#ff4a3d'];
    return `<div class="page wide"><h2>AJUSTES</h2><div class="cols c2"><div>
      <h3>CONTROLES</h3>${sl('sens', 'Sensibilidad', 0.2, 3, 0.05, st.sens.toFixed(2))}${sl('adsSens', 'Sensibilidad al apuntar', 0.3, 2, 0.05, st.adsSens.toFixed(2))}
      <h3>VÍDEO</h3><div class="seg">${['Baja', 'Media', 'Alta', 'Ultra'].map((n, i) => `<button class="${st.quality === i ? 'sel' : ''}" data-act="quality" data-id="${i}">Calidad ${n}</button>`).join('')}</div>
      <div class="seg"><span class="lab">Sombras del sol</span>${[[-1, 'Según calidad'], [1, 'Fijas'], [2, 'Dinámicas'], [0, 'No']].map(([v, n]) => `<button class="${(st.shadows === undefined ? -1 : st.shadows) === v ? 'sel' : ''}" data-act="opt" data-k="shadows" data-v="${v}">${n}</button>`).join('')}</div>${tri('post', 'Posprocesado (brillo, viñeta)')}<h3>ESTILO CÓMIC</h3><div class="seg"><span class="lab">Contorno de tinta</span>${[[1.4, 'Grueso'], [1, 'Normal'], [0.7, 'Fino'], [0, 'No']].map(([v, n]) => `<button class="${(st.inkW === undefined ? 1 : st.inkW) === v ? 'sel' : ''}" data-act="opt" data-k="inkW" data-v="${v}">${n}</button>`).join('')}</div>${tri('bloom', 'Brillo de neones (bloom)')}${tri('grano', 'Grano de papel y aberración en los bordes')}${tri('poster', 'Posterizado de color')}${tri('lineas', 'Líneas de velocidad y estiramiento en acciones rápidas')}${sl('rscale', 'Escala de resolución', 0.5, 1, 0.05, Math.round((st.rscale || 1) * 100) + ' %')}
      <div class="seg"><button class="${st.dynres ? 'sel' : ''}" data-act="dynres">Resolución dinámica: ${st.dynres ? 'SÍ' : 'NO'}</button><button class="${st.showFps ? 'sel' : ''}" data-act="showfps">Contador de FPS: ${st.showFps ? 'SÍ' : 'NO'}</button><button class="${st.fullscreen ? 'sel' : ''}" data-act="fsplay">Pantalla completa al jugar: ${st.fullscreen ? 'SÍ' : 'NO'}</button><button data-act="fullscreen">Pantalla completa ahora</button><button class="${st.lockKeys !== false ? 'sel' : ''}" data-act="lockkeys" title="Al entrar en partida pasa a pantalla completa y bloquea los atajos del navegador (Ctrl+W, Ctrl+T, Ctrl+Q) para que agacharse con Ctrl no cierre la pestaña">Bloquear Ctrl+W en partida: ${st.lockKeys !== false ? 'SÍ' : 'NO'}</button></div>
      ${sl('fov', 'Campo de visión', 70, 110, 1, st.fov + '°')}${sl('vol', 'Volumen', 0, 1, 0.05, Math.round(st.vol * 100) + ' %')}
      <p class="note">Baja: sin sombras ni posprocesado (Chromebooks). Media: sombras fijas del mapa y ACES (gráficas integradas). Alta: sombras dinámicas en dos cascadas, oclusión ambiental y filtrado ×8. Ultra: cascadas a 4096, oclusión ambiental fina, supermuestreo ×2 y filtrado anisotrópico máximo. La resolución dinámica baja la resolución interna antes de quitar efectos. GPU detectada: ${esc(Game.gpu || 'desconocida')}.</p></div>
      <div><h3>MIRA</h3><div class="xprev"><div id="xprev"></div></div><div class="swatch">${cols.map(c => `<button style="background:${c}" class="${x.col === c ? 'sel' : ''}" data-act="xcol" data-id="${c}"></button>`).join('')}<label class="cpick"><input type="color" value="${x.col}" data-set="x.col">otro</label></div>
      ${xs('th', 'Grosor', 1, 6, 1)}${xs('len', 'Longitud', 0, 16, 1)}${xs('gap', 'Separación', 0, 14, 1)}${xs('alpha', 'Opacidad', 0.2, 1, 0.05)}
      <div class="seg"><button class="${x.out ? 'sel' : ''}" data-act="xtog" data-id="out">Contorno: ${x.out ? 'SÍ' : 'NO'}</button><button class="${x.dot ? 'sel' : ''}" data-act="xtog" data-id="dot">Punto central: ${x.dot ? 'SÍ' : 'NO'}</button><button class="${x.inner ? 'sel' : ''}" data-act="xtog" data-id="inner">Líneas: ${x.inner ? 'SÍ' : 'NO'}</button></div>
      <h3>CONTORNO DE ENEMIGOS</h3><div class="seg">${Object.entries(D.outlines).map(([k, c]) => `<button class="${P.tac.outline === k ? 'sel' : ''}" data-act="outline" data-id="${k}"><i class="dot" style="background:${c}"></i>${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
      <h3>TECLAS (MODO TÁCTICO)</h3><p class="note">C y Q: habilidades compradas · E: gratuita · 3: cuchillo · 4: núcleo · M: mapa · F mantenida: plantar o desactivar · B: comprar · Alt: andar en silencio · Ctrl: agacharse o deslizarse · G: soltar arma · T: grafiti · Y: inspeccionar.</p></div></div></div>`;
  },
  crossPrev() { const e = $('xprev'); if (e) HUD.buildCross(e, P.tac.cross); },
  act(a, d, el) {
    const id = d.id; let snd = 'ui';
    switch (a) {
      case 'tab': this.go(id); return Snd.ui();
      case 'mode': P.sel.mode = id; break;
      case 'diff': P.settings.diff = +id; break;
      case 'find': this.find(); return;
      case 'findgo': this.tab = 'home'; this.render(); this.find(); return;
      case 'qcancel': this.q = null; clearInterval(this.qi); snd = 'deny'; break;
      case 'invite': this.tab = 'home'; HUD.toast('Invita a un amigo desde la lista de la derecha'); break;
      case 'inv': { const f = this.friend(+id); if (P.tac.party.length >= 4 || P.tac.party.includes(f.id)) break; HUD.toast('Invitación enviada a ' + f.n); setTimeout(() => { if (P.tac.party.length < 4 && !P.tac.party.includes(f.id)) { P.tac.party.push(f.id); Save.save(); Snd.ok(); this.say(f.n, CHATL.join[(Math.random() * CHATL.join.length) | 0]); if (G.state === 'menu') this.render(); } }, 700 + Math.random() * 1200); break; }
      case 'kick': P.tac.party = P.tac.party.filter(x => x !== +id); break;
      case 'range': P.sel.mode = 'range'; Save.save(); this.fs(); Game.deploy(); return;
      case 'dynres': P.settings.dynres = P.settings.dynres ? 0 : 1; break;
      case 'showfps': P.settings.showFps = P.settings.showFps ? 0 : 1; break;
      case 'opt': P.settings[d.k] = +d.v; Game.applyQuality(); break;
      case 'fsplay': P.settings.fullscreen = P.settings.fullscreen ? 0 : 1; break;
      case 'lockkeys': P.settings.lockKeys = P.settings.lockKeys === false; break;
      case 'fullscreen': try { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); } catch (e) { } break;
      case 'quality': P.settings.quality = +id; Game.applyQuality(); if (G.state === 'paused') { Save.save(); Game.pauseUI(); Snd.ui(); return; } break;
      case 'deploy': Save.save(); Game.deploy(); return;
      case 'csub': this.csub = id; break;
      case 'wsel': this.wsel = id; break;
      case 'camo': if (!Prog.camoOwned(this.wsel, id)) { snd = 'deny'; break; } P.weapons[this.wsel].camo = id; break;
      case 'knife': if (!P.tac.owned.knives.includes(id)) { snd = 'deny'; this.tab = 'shop'; break; } P.tac.knife = id; VM.handKey = null; break;
      case 'card': { const c = D.cards.find(k => k.id === id), own = P.tac.owned.cards.includes(id) || (c.rank !== undefined && P.tac.placed >= 5 && P.tac.peak.tier >= c.rank); if (!own) { if (c.price && P.credits >= c.price) { P.credits -= c.price; P.tac.owned.cards.push(id); snd = 'ok'; } else { snd = 'deny'; break; } } P.tac.card = id; break; }
      case 'title': if (!this.titleOk(D.titles.find(t => t.id === id))) { snd = 'deny'; break; } P.tac.title = id; break;
      case 'spray': { const s = D.sprays.find(k => k.id === id); if (!P.tac.owned.sprays.includes(id)) { if (s.price && P.credits >= s.price) { P.credits -= s.price; P.tac.owned.sprays.push(id); snd = 'ok'; } else { snd = 'deny'; HUD.toast('Te faltan créditos'); break; } } P.tac.spray = id; break; }
      case 'sbuy': { const it = this.storeItems()[+id]; if (this.owns(it)) break; if (P.credits < it.price) { snd = 'deny'; HUD.toast('Te faltan ' + (it.price - P.credits) + ' créditos'); break; } P.credits -= it.price; const t = P.tac.owned; if (it.k === 'skin') { P.owned.camos.push(it.id); P.weapons[it.w].camo = it.id; } else if (it.k === 'card') t.cards.push(it.id); else if (it.k === 'spray') t.sprays.push(it.id); else t.knives.push(it.id); snd = 'ok'; HUD.toast('Comprado: ' + this.itemName(it)); break; }
      case 'crate': {
        const pool = Object.keys(D.camos).filter(k => D.camos[k].price && !P.owned.camos.includes(k)); if (!pool.length) { snd = 'deny'; HUD.toast('Ya tienes todos los aspectos'); break; } if (P.credits < 400) { snd = 'deny'; HUD.toast('Te faltan ' + (400 - P.credits) + ' créditos'); break; }
        const wt = [0, 60, 30, 10]; let tot = pool.reduce((s, k) => s + wt[D.camos[k].rar], 0), r = Math.random() * tot, pick = pool[0]; for (const k of pool) { r -= wt[D.camos[k].rar]; if (r <= 0) { pick = k; break; } }
        P.credits -= 400; P.owned.camos.push(pick); snd = ''; const c = D.camos[pick];
        const rv = $('reveal'); rv.innerHTML = `<div class="rvb" style="--r:${D.RARC[c.rar]}"><small>CAJA DE SUMINISTROS</small><b>${c.name}</b><em>${D.RAR[c.rar]} · Aspecto de arma</em><button class="ghost" data-act="closerv">ACEPTAR</button></div>`; rv.classList.remove('hidden'); Snd.levelup(); break;
      }
      case 'closerv': $('reveal').classList.add('hidden'); break;
      case 'xcol': P.tac.cross.col = id; break;
      case 'xtog': P.tac.cross[id] = P.tac.cross[id] ? 0 : 1; break;
      case 'outline': P.tac.outline = id; for (const k in Rig.matCache) if (k.endsWith('_' + D.outlines[id]) === false && /_#/.test(k)) { /* se regeneran en la próxima partida */ } break;
      case 'resume': Game.resume(); return;
      case 'quit': Game.quit(); return;
      case 'again': $('results').classList.add('hidden'); if (D.modes[P.sel.mode].tac) { this.show(); this.find(); } else Game.deploy(); return;
      case 'tomenu': this.tab = 'home'; this.show(); if (Math.random() < 0.7 && P.tac.party.length) setTimeout(() => this.say(this.friend(P.tac.party[0]).n, CHATL.gg[(Math.random() * CHATL.gg.length) | 0]), 1200); return;
      case 'agent': AgentSel.hover(id); return;
      case 'lockin': AgentSel.lock(); return;
      case 'cls': P.activeClass = +id; if (G.state === 'paused') { Save.save(); Game.pauseUI(); return; } break;
      default: return;
    }
    if (snd && Snd[snd]) Snd[snd]();
    Save.save(); if (G.state === 'menu') this.render();
  },
  // --- resultados ---
  results(r) {
    if (!r.tac) return this.resultsArcade(r);
    const won = r.res === 'win', lv = Prog.level(), from = r.up.after > r.up.before ? 0 : r.lvB.into / r.lvB.need * 100, to = lv.max ? 100 : lv.into / lv.need * 100;
    const rk = r.rr ? Rank.resultHTML(r.rr) : '';   // barra de RR animada, desglose y splash (ver 27_ranks.js)
    $('results').innerHTML = `<div class="rs tacr ${r.res}"><h1>${won ? 'VICTORIA' : 'DERROTA'}</h1><p class="big">${r.my} <span>-</span> ${r.th}</p><p>${esc(Match.mode.name)} · ${esc(Match.map.name)} · MVP: ${esc(r.mvp || '—')}</p>
      <div class="rgrid"><div class="sbw">${HUD.tacSb()}</div><div class="rx">${rk}<h3>EXPERIENCIA</h3>${r.rows.map(([n, v]) => `<div class="xr"><span>${esc(n)}</span><b>+${v}</b></div>`).join('')}<div class="xr tot"><span>Total</span><b>+${r.total} XP</b></div><div class="xr"><span>Créditos</span><b>◈ +${r.credits}</b></div>
      <div class="lvl"><b>NIVEL ${lv.l}</b><i><u id="lvbar" style="width:${from}%"></u></i>${r.up.after > r.up.before ? `<em>¡Subes al nivel ${r.up.after}!</em>` : ''}</div>
      <div class="lvl"><b>PASE · NIVEL ${P.pass.tier}</b>${P.pass.tier > r.passB ? `<em>+${P.pass.tier - r.passB} nivel(es) de pase</em>` : ''}${r.passGot.filter(g => !g.startsWith('◈')).map(g => `<em>Recompensa: ${esc(g)}</em>`).join('')}</div></div></div>
      <div class="rb"><button class="cta" data-act="again">JUGAR OTRA VEZ</button><button class="ghost" data-act="tomenu">VOLVER AL LOBBY</button></div></div>`;
    $('results').classList.remove('hidden'); setTimeout(() => { const b = $('lvbar'); if (b) b.style.width = to + '%'; }, 350); if (r.rr) Rank.animate(r.rr);
  },
  resultsArcade(r) {
    const t = r.res === 'win' ? 'VICTORIA' : r.res === 'loss' ? 'DERROTA' : r.res === 'zom' ? 'OLEADA ' + Match.wave : 'EMPATE', lv = Prog.level(), from = r.up.after > r.up.before ? 0 : r.lvB.into / r.lvB.need * 100, to = lv.max ? 100 : lv.into / lv.need * 100;
    $('results').innerHTML = `<div class="rs ${r.res}"><h1>${t}</h1><p>${esc(Match.mode.name)} · ${esc(Match.map.name)}</p><div class="rgrid"><div class="sbw">${HUD.sbHtml()}</div><div class="rx"><h3>EXPERIENCIA</h3>${r.rows.map(([n, v]) => `<div class="xr"><span>${esc(n)}</span><b>+${v}</b></div>`).join('')}<div class="xr tot"><span>Total</span><b>+${r.total} XP</b></div><div class="xr"><span>Créditos</span><b>◈ +${r.credits}</b></div>
      <div class="lvl"><b>NIVEL ${lv.l}</b><i><u id="lvbar" style="width:${from}%"></u></i>${r.up.after > r.up.before ? `<em>¡Subes al nivel ${r.up.after}!</em>` : ''}</div></div></div>
      <div class="rb"><button class="cta" data-act="again">JUGAR OTRA VEZ</button><button class="ghost" data-act="tomenu">VOLVER AL LOBBY</button></div></div>`;
    $('results').classList.remove('hidden'); setTimeout(() => { const b = $('lvbar'); if (b) b.style.width = to + '%'; }, 350);
  },
};
// --- selección de operativo (80 s) y presentación de los equipos ---
const AgentSel = {
  t: 0, sel: null, locked: false, mates: [], timer: null,
  open() {
    const md = D.modes[P.sel.mode], n = md.players, half = n / 2, used = new Set(D.botNames.slice(0, 0));
    const fn = new Set(Menu.friends().map(f => f.n)), names = D.botNames.filter(x => !fn.has(x)).sort(() => Math.random() - 0.5), party = P.tac.party.map(id => Menu.friend(id).n);
    const ro = { names: [P.name], agents: [null] }; let k = 0;
    for (let i = 1; i < n; i++) { const nm = i < half && party[i - 1] ? party[i - 1] : names[k++]; ro.names[i] = nm; ro.agents[i] = null; }
    this.ro = ro; this.n = n; this.half = half; this.t = 80; this.locked = false; this.sel = P.tac.agent && D.agentById[P.tac.agent] ? P.tac.agent : null;
    // los bots eligen a lo largo de los primeros segundos (sin repetir dentro del equipo)
    this.plan = []; for (let i = 1; i < n; i++) this.plan.push({ i, at: rnd(2, 22) });
    let el = $('agsel'); if (!el) { el = document.createElement('div'); el.id = 'agsel'; document.body.appendChild(el); }
    el.classList.remove('hidden'); $('menu').classList.add('hidden'); this.render(); clearInterval(this.timer); this.last = performance.now();
    this.timer = setInterval(() => this.tick(), 200); Snd.wave();
  },
  taken(team) { const s = new Set(); for (let i = 0; i < this.n; i++) if ((i < this.half ? 0 : 1) === team && this.ro.agents[i]) s.add(this.ro.agents[i]); return s; },
  tick() {
    const now = performance.now(), dt = (now - this.last) / 1000; this.last = now; this.t -= dt; const el = 80 - this.t;
    for (const p of this.plan) if (!this.ro.agents[p.i] && el >= p.at) {
      const team = p.i < this.half ? 0 : 1, tk = this.taken(team); if (team === 0 && this.sel && !this.locked) tk.add(this.sel);
      const free = D.agents.filter(a => !tk.has(a.id)); this.ro.agents[p.i] = free[(Math.random() * free.length) | 0].id; if (team === 0) Snd.tick();
    }
    const allMine = this.ro.agents.slice(1, this.half).every(Boolean);
    if (this.t <= 0 && !this.locked) { if (!this.sel || this.taken(0).has(this.sel)) { const f = D.agents.filter(a => !this.taken(0).has(a.id)); this.sel = f[(Math.random() * f.length) | 0].id; } this.lock(); }
    if (this.locked && allMine && this.ro.agents.slice(this.half).every(Boolean) && !this.goT) this.goT = now + 2500;
    if (this.locked && this.t > 6 && allMine) this.t = Math.min(this.t, 6);
    if (this.goT && now >= this.goT) { this.goT = 0; return this.present(); }
    this.render(true);
  },
  hover(id) { if (this.locked || this.taken(0).has(id)) { Snd.deny(); return; } this.sel = id; Snd.ui(); this.render(); },
  lock() { if (this.locked || !this.sel) { Snd.deny(); return; } this.locked = true; this.ro.agents[0] = this.sel; P.tac.agent = this.sel; Save.save(); Snd.streak(); this.render(); },
  render(light) {
    const el = $('agsel'), a = D.agentById[this.sel], tk = this.taken(0), md = D.modes[P.sel.mode];
    const mates = Array.from({ length: this.half }, (_, i) => { const ag = D.agentById[this.ro.agents[i] || (i === 0 ? this.sel : null)], lk = i === 0 ? this.locked : !!this.ro.agents[i]; return `<div class="mate ${lk ? 'lk' : ''}" style="--c:${ag ? hex6(ag.col) : '#333'}">${ag ? agentArt(ag) : '<span class="q">?</span>'}<div><b>${esc(this.ro.names[i])}</b><small>${ag ? ag.name + (lk ? ' · CONFIRMADO' : ' · eligiendo…') : 'Eligiendo…'}</small></div></div>`; }).join('');
    if (light && this._built) { el.querySelector('.ast').textContent = Math.max(0, Math.ceil(this.t)); el.querySelector('.mates').innerHTML = mates; for (const b of el.querySelectorAll('.agt')) b.classList.toggle('tk', tk.has(b.dataset.id) && b.dataset.id !== this.sel); return; }
    this._built = true;
    el.innerHTML = `<div class="ash"><small>${esc(md.name.toUpperCase())} · ELIGE TU OPERATIVO</small><b class="ast">${Math.ceil(this.t)}</b></div><div class="asg"><div class="mates">${mates}</div>
      <div class="adet">${a ? `<div class="abig" style="--c:${hex6(a.col)}">${agentArt(a, true)}</div><div class="ainf"><small>${roleIcon(a.role)} ${a.role.toUpperCase()}</small><b>${a.name}</b><p>${esc(a.bio)}</p>${a.ab.map(ab => `<div class="aab">${abIcon(ab.kind)}<kbd>${ab.key}</kbd><div><b>${esc(ab.name)}</b><small>${esc(ab.desc)}${ab.cost ? ' · ◈ ' + ab.cost + ' · enfriamiento ' + Abil.cd(ab) + ' s' : ab.key === 'X' ? ' · ' + ab.pts + ' puntos' : ' · gratis, se recarga cada ' + Abil.regen(ab) + ' s'}</small></div></div>`).join('')}</div>` : '<div class="ainf"><b>Elige un operativo</b><p>Cada uno tiene cuatro habilidades: dos que se compran (C, Q), una gratuita (E) y una definitiva (X) que se carga con bajas, muertes, orbes y plantando o desactivando.</p></div>'}</div></div>
      <div class="agrid">${Object.keys(D.roles).map(r => `<div class="arow"><small>${roleIcon(r)} ${r.toUpperCase()}</small>${D.agents.filter(x => x.role === r).map(x => `<button class="agt ${this.sel === x.id ? 'sel' : ''} ${tk.has(x.id) && x.id !== this.sel ? 'tk' : ''}" data-act="agent" data-id="${x.id}" data-id2="${x.id}" style="--c:${hex6(x.col)}">${agentArt(x)}<b>${x.name}</b></button>`).join('')}</div>`).join('')}</div>
      <button class="lockin ${this.locked ? 'done' : ''}" data-act="lockin">${this.locked ? 'CONFIRMADO' : 'CONFIRMAR'}</button>`;
    for (const b of el.querySelectorAll('.agt')) b.dataset.id = b.dataset.id2;
  },
  // presentación: los dos equipos aparecen enfrentados y se carga el mapa
  present() {
    clearInterval(this.timer); const el = $('agsel'), md = D.modes[P.sel.mode];
    const map = D.tacMapIds[(Math.random() * D.tacMapIds.length) | 0]; Game.nextMap = map;
    const card = (i, d) => { const ag = D.agentById[this.ro.agents[i]], fr = i > 0 && i < this.half ? Menu.friends().find(f => f.n === this.ro.names[i]) : null, rk = md.ranked ? (i === 0 ? (P.tac.placed >= 5 ? P.tac.rank : null) : fr ? fr.rank : { tier: clamp(P.tac.rank.tier + ((i * 7) % 3) - 1, 0, 7), div: i % 3 }) : null;
      return `<div class="pres" style="--c:${hex6(ag.col)};--d:${d}">${agentArt(ag, true)}<div><b>${esc(this.ro.names[i])}</b><small>${ag.name}</small>${md.ranked ? Rank.icon(rk, 34) : ''}</div></div>`; };
    el.innerHTML = `<div class="prs"><div class="prt al">${Array.from({ length: this.half }, (_, i) => card(i, i)).join('')}</div><div class="vs"><b>${esc(D.tacMaps[map].name.toUpperCase())}</b><small>${esc(md.name)}</small><em>CARGANDO MAPA…</em></div><div class="prt en">${Array.from({ length: this.half }, (_, i) => card(this.half + i, i)).join('')}</div></div>`;
    Tac.roster = this.ro; Snd.wave(); this._built = false;
    setTimeout(() => { el.classList.add('hidden'); Game.deploy(); }, 3600);
  },
};
