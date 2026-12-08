/* ===== Menú principal nuevo: sala del grupo (estilo competitivo, identidad STRYX) =====
   Sin personaje 3D. Arriba la barra de secciones; a la izquierda el modo y las opciones del grupo; en el centro las
   tarjetas de jugador de los cinco huecos del grupo (tú en el centro, tus amigos a los lados, huecos libres para
   invitar); arriba en el centro los contratos; abajo BUSCAR PARTIDA; a la derecha la lista de amigos.
   Fondo propio: esquirlas ámbar y verde azulado sobre carbón, rayado fino y la marca en katakana. */
const LOBBY = {
  on: true, open: false,
  ICO: { // iconos propios de cada modo (trazo)
    unrated: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><path d="M8 40L40 8M28 8h12v12M8 8l12 12M40 40L28 28"/></svg>',
    comp: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><path d="M24 4l18 20-18 20L6 24z"/><path d="M24 14l8 10-8 10-8-10z"/></svg>',
    rush: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 14h18M2 24h22M8 34h16M26 6l16 18-16 18"/></svg>',
    duo: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><circle cx="17" cy="16" r="6"/><circle cx="33" cy="16" r="6"/><path d="M5 40c1-8 6-12 12-12s11 4 12 12M23 32c2-3 6-4 10-4 6 0 11 4 12 12"/></svg>',
    dm: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="4"/><path d="M24 2v12M24 34v12M2 24h12M34 24h12"/></svg>',
    range: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="11"/><circle cx="24" cy="24" r="4"/></svg>',
  },
  slots() { // orden de los cinco huecos: el jugador en el centro
    const fr = P.tac.party.map(id => Menu.friend(id)).filter(Boolean), s = [null, null, 'me', null, null], order = [1, 3, 0, 4];
    fr.forEach((f, i) => { s[order[i]] = f; }); return s;
  },
  card(o, i) {
    if (!o) return `<button class="lb-slot lb-empty" data-act="friends" style="--d:${i * 0.06}s"><span class="lb-plus"><i>+</i></span><b>INVITAR</b><small>Hueco libre</small></button>`;
    const me = o === 'me', t = P.tac, f = me ? null : o, cid = me ? t.card : (Cards.byId[f.card] && !Cards.byId[f.card].owner ? f.card : 'base'), c = Cards.get(cid);
    const lv = me ? Prog.level().l : f.lv, name = me ? P.name : f.n, title = me ? (D.titles.find(x => x.id === t.title) || D.titles[0]).n : D.titles[(f.id * 7 + f.lv) % D.titles.length].n;
    const placed = me ? Rank.placed() : true, rk = me ? t.rank : f.rank, ag = me ? (D.agentById[t.agent] || D.agents[0]) : D.agents[(f.id * 3) % D.agents.length];
    return `<div class="lb-slot lb-card ${me ? 'me' : ''} an-${c.anim}" style="--d:${i * 0.06}s;--r:${D.RARC[c.rar || 0]};--k:${c.c[2]}">
      <div class="lb-lv"><span>${lv}</span></div><div class="lb-art">${Cards.svg(c, 'lb-svg')}</div>
      <div class="lb-info"><i class="lb-ready">LISTO</i><b>${esc(name)}</b><small>${esc(title)}</small>
        <div class="lb-foot"><span class="lb-sp" style="--c:${hex6(ag.col)}" title="${esc(ag.name)}">${spLogo(ag)}</span><span class="lb-rk" title="${esc(placed ? D.rankName(rk) : 'Sin clasificar')}">${Rank.icon(placed ? rk : null, 40, { still: true })}</span></div></div>
      ${me ? '' : `<button class="lb-kick" data-act="kick" data-id="${f.id}" title="Sacar del grupo">✕</button>`}<em class="lb-corner l"></em><em class="lb-corner r"></em></div>`;
  },
  contracts() {
    const daily = P.daily.list.map(k => { const d = D.challenges.find(x => x.id === k.id); return d ? { t: d.text, v: Math.min(k.prog, d.n), n: d.n, done: k.done, r: d.cr || d.xp } : null; }).filter(Boolean);
    const week = Menu.weekly().map(o => ({ t: o.c.text, v: o.v, n: o.c.n, done: o.done, r: o.c.cr }));
    const row = c => `<div class="lb-ct ${c.done ? 'done' : ''}"><div><b>${esc(c.t)}</b><i><u style="width:${Math.min(100, c.v / c.n * 100)}%"></u></i></div><span>${c.done ? '✓' : c.v + ' / ' + c.n}</span></div>`;
    const dd = daily.filter(c => c.done).length, wd = week.filter(c => c.done).length;
    return `<div class="lb-daily ${this.open ? 'open' : ''}"><button data-act="lobct"><span><small>CONTRATOS DIARIOS</small><b>${dd} / ${daily.length}</b></span><em class="lb-dia"><b>${daily.length - dd}</b></em><span><small>SEMANALES</small><b>${wd} / ${week.length}</b></span><i class="lb-bars"><u></u><u></u><u></u></i></button>
      <div class="lb-ctl"><h5>DIARIOS <small>se renuevan cada día</small></h5>${daily.map(row).join('')}<h5>SEMANALES</h5>${week.map(row).join('')}</div></div>`;
  },
  friendsRail() {
    const fs = Menu.friends().slice().sort((a, b) => (b.on - a.on) || (P.tac.party.includes(b.id) - P.tac.party.includes(a.id)));
    const av = f => { const ag = D.agents[(f.id * 3) % D.agents.length], inP = P.tac.party.includes(f.id); return `<button class="lb-fr ${f.on ? 'on' : 'off'} ${inP ? 'inp' : ''}" data-act="${inP || !f.on ? 'friends' : 'inv'}" data-id="${f.id}" style="--c:${hex6(ag.col)}"><span>${spLogo(ag)}</span><i></i><em><b>${esc(f.n)}</b><small>${esc(Menu.status(f))}</small></em></button>`; };
    return `<aside class="lb-rail"><button class="lb-addf" data-act="friends" title="Amigos y grupo"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg></button><div class="lb-frs">${fs.map(av).join('')}</div><small class="lb-frn">${fs.filter(f => f.on).length} CONECTADOS</small></aside>`;
  },
  html() {
    const md = D.modes[P.sel.mode] || D.modes.unrated, t = P.tac, n = P.tac.party.length + 1, q = Menu.q, pen = t.penaltyUntil > Date.now() && md.ranked;
    const ico = LOBBY.ICO[md.id] || LOBBY.ICO.unrated, kana = { comp: 'コンペ', unrated: 'アンレート', rush: 'ラッシュ', duo: 'デュオ', dm: 'デスマッチ', range: 'トレーニング' }[md.id] || 'モード';
    const opts = [['MAPAS', 'tab', 'play', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'], ['CLASIFICACIÓN', 'tab', 'prof', '<path d="M5 20V10M12 20V4M19 20v-7"/>'], ['ENTRAR AL CAMPO DE TIRO', 'range', '', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>'],
      ['CÓDIGO DE GRUPO', 'lobcode', '', '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h2M11 10h2M15 10h2M7 14h10"/>'], [`GRUPO ${t.partyClosed ? 'CERRADO' : 'ABIERTO'}`, 'lobclose', '', t.partyClosed ? '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' : '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', true],
      ['ABANDONAR GRUPO', 'lobleave', '', '<path d="M14 4h5v16h-5M10 12h10M6 8l-4 4 4 4"/>']];
    const opt = ([l, a, id, svg, tog]) => `<button class="lb-opt ${a === 'lobleave' && !P.tac.party.length ? 'dis' : ''}" data-act="${a}" ${id ? `data-id="${id}"` : ''}><b>${l}</b>${tog ? `<i class="lb-tog ${t.partyClosed ? 'on' : ''}"><u></u></i>` : `<svg viewBox="0 0 24 24">${svg}</svg>`}</button>`;
    const go = q ? `<div class="lb-q ${q.found ? 'found' : ''}"><b>${q.found ? 'PARTIDA ENCONTRADA' : 'BUSCANDO PARTIDA'}</b><small id="lbqt">${esc(md.name)}</small>${q.found ? '' : '<button data-act="qcancel">CANCELAR</button>'}</div>`
      : `<button class="lb-go ${pen ? 'dis' : ''}" data-act="find"><b>BUSCAR PARTIDA</b><small>${esc(md.name)} · ${n} / ${md.ranked || md.tac ? 5 : 1}</small></button>`;
    return `<div class="lob">
      <div class="lb-bg"><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><i class="s5"></i><b class="lb-mark">ストライクス</b><u></u></div>
      <aside class="lb-left">
        <button class="lb-mode m-${md.id}" data-act="tab" data-id="play"><span class="lb-mi">${ico}</span><small>${kana}</small><b>${esc(md.name).toUpperCase()}</b><em>CAMBIAR MODO ›</em>${md.ranked ? `<span class="lb-mrk">${Rank.icon(Rank.placed() ? t.rank : null, 30, { still: true })}</span>` : ''}</button>
        <div class="lb-opts">${opts.map(opt).join('')}</div>
      </aside>
      <div class="lb-mid">${this.contracts()}
      <section class="lb-party">${this.slots().map((o, i) => this.card(o, i)).join('')}</section>
      <div class="lb-gow">${pen ? '<div class="lb-warn">Penalización de clasificatoria activa</div>' : ''}${go}</div></div>
      ${this.friendsRail()}
    </div>`;
  },
};
// la portada es la sala: sin escenario 3D (ni personaje ni estandarte)
{ const h0 = Menu.home; Menu.home = function () { return LOBBY.on ? LOBBY.html() : h0.apply(this, arguments); }; }
{ const sh = Stage.home; Stage.home = function () {
    if (LOBBY.on && typeof G !== 'undefined' && G.state === 'menu') { if (this.kind === 'home') this.leaveHome(); this.clear(); this.kind = ''; return; }
    return sh.apply(this, arguments);
  }; }
{ const r0 = Menu.render; Menu.render = function () {
    const r = r0.apply(this, arguments), home = this.tab === 'home' && LOBBY.on; $('menu').classList.toggle('lob2', home); if (home) this.stage3d = false; return r;
  }; }
{ const a0 = Menu.act; Menu.act = function (a, d, el) {
    const t = P.tac;
    if (a === 'lobct') { LOBBY.open = !LOBBY.open; const e = document.querySelector('.lb-daily'); if (e) e.classList.toggle('open', LOBBY.open); Snd.ui && Snd.ui(); return; }
    if (a === 'lobclose') { t.partyClosed = !t.partyClosed; Save.save(); HUD.toast(t.partyClosed ? 'Grupo cerrado: solo entra quien invites' : 'Grupo abierto: tus amigos pueden unirse'); this.render(); return; }
    if (a === 'lobleave') { if (!t.party.length) return; t.party = []; Save.save(); HUD.toast('Has dejado el grupo'); this.render(); return; }
    if (a === 'lobcode') { let s = 0; for (const ch of P.name + 'grp') s = (s * 31 + ch.charCodeAt(0)) >>> 0; const code = 'STX-' + (s % 46656).toString(36).toUpperCase().padStart(3, '0') + (s >> 16 & 1295).toString(36).toUpperCase().padStart(2, '0');
      try { navigator.clipboard && navigator.clipboard.writeText(code); } catch (e) { } HUD.toast('Código de grupo ' + code + ' (copiado)'); return; }
    return a0.apply(this, arguments);
  }; }
// la cola se pinta en el hueco del botón
{ const q0 = Menu.queueUI; Menu.queueUI = function () {
    if (!(LOBBY.on && this.tab === 'home' && G.state === 'menu')) return q0.apply(this, arguments);
    const e = $('lq'); if (e) e.classList.add('hidden'); const w = document.querySelector('.lb-gow'); if (!w) return;
    const has = !!w.querySelector('.lb-q:not(.wait)'); if (!!this.q !== has || (this.q && this.q.found && !w.querySelector('.found'))) { this.render(); return; }
    if (this.q && !this.q.found) { const t = Math.floor((performance.now() - this.q.t0) / 1000), s = document.getElementById('lbqt'); if (s) s.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · ${D.modes[P.sel.mode].name}`; }
  }; }
{ const st = document.createElement('style'); st.textContent = `
#menu.lob2 #lmain{position:fixed;inset:0;padding:0;overflow:hidden}
#menu.lob2 #lhead{z-index:5;background:linear-gradient(180deg,rgba(8,10,15,.92),rgba(8,10,15,.6));backdrop-filter:blur(6px);border-bottom:1px solid rgba(255,255,255,.06)}
#menu.lob2 #lhead .nv3{display:flex!important}
.lob{position:absolute;inset:0;font-family:var(--hd);color:var(--hueso);user-select:none}
.lb-bg{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 90% at 50% 40%,#1a2130 0%,#0e121a 55%,#080a0f 100%)}
.lb-bg i{position:absolute;display:block;transform-origin:center}
.lb-bg .s1{width:120vw;height:34vh;left:-10vw;top:52vh;transform:rotate(-18deg);background:linear-gradient(90deg,rgba(255,170,30,0),rgba(255,170,30,.16) 40%,rgba(255,120,20,.28) 70%,rgba(255,120,20,0));animation:lbS 14s ease-in-out infinite alternate}
.lb-bg .s2{width:46vw;height:120vh;right:-8vw;top:-10vh;transform:skewX(-24deg);background:linear-gradient(180deg,rgba(255,70,85,.18),rgba(255,70,85,.02));border-left:2px solid rgba(255,70,85,.35)}
.lb-bg .s3{width:22vw;height:120vh;left:6vw;top:-10vh;transform:skewX(-24deg);background:linear-gradient(180deg,rgba(40,210,200,.1),rgba(40,210,200,0));border-right:1px solid rgba(40,210,200,.25)}
.lb-bg .s4{width:60vw;height:9vh;left:30vw;top:14vh;transform:rotate(-18deg);background:rgba(255,70,85,.07)}
.lb-bg .s5{inset:0;background:repeating-linear-gradient(-66deg,rgba(255,255,255,.025) 0 2px,transparent 2px 22px)}
.lb-bg u{position:absolute;inset:0;background:radial-gradient(90% 70% at 50% 50%,transparent 55%,rgba(0,0,0,.55))}
.lb-mark{position:absolute;right:1.5vw;top:12vh;writing-mode:vertical-rl;font:400 13vh/1 var(--dp);letter-spacing:.06em;color:rgba(255,255,255,.035);pointer-events:none}
@keyframes lbS{to{transform:rotate(-16deg) translateY(-2vh)}}
.lb-left{position:absolute;left:2.2vw;top:11vh;width:min(330px,22vw);display:flex;flex-direction:column;gap:8px;animation:lbIn .5s ease both}
.lb-mode{position:relative;height:clamp(110px,17vh,170px);text-align:left;border:0;cursor:pointer;color:#fff;padding:14px 16px;background:linear-gradient(135deg,var(--rojo) 0%,#ff9d1f 55%,#e2671a 100%);clip-path:polygon(0 0,100% 0,100% 82%,calc(100% - 22px) 100%,0 100%);overflow:hidden;transition:filter .2s,transform .2s}
.lb-mode.m-comp{background:linear-gradient(135deg,var(--cian),#178a99 60%,#0f4f63)}.lb-mode.m-dm{background:linear-gradient(135deg,#ff5a4c,#b8213a)}.lb-mode.m-range{background:linear-gradient(135deg,#6c7a8f,#3a4352)}.lb-mode.m-rush,.lb-mode.m-duo{background:linear-gradient(135deg,#9b7bff,#4a2bb8)}
.lb-mode:hover{filter:brightness(1.08);transform:translateX(4px)}
.lb-mode:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 18px,rgba(255,255,255,.12) 18px 21px);opacity:.5}
.lb-mode .lb-mi{position:absolute;right:10px;bottom:10px;width:26%;opacity:.22;color:#111;transition:transform .3s,opacity .3s}.lb-mode:hover .lb-mi{transform:scale(1.08) rotate(-4deg);opacity:.32}.lb-mode.m-comp .lb-mi,.lb-mode.m-dm .lb-mi,.lb-mode.m-rush .lb-mi,.lb-mode.m-duo .lb-mi,.lb-mode.m-range .lb-mi{color:#fff}.lb-mode .lb-mi svg{width:100%;height:auto}
.lb-mode small{position:relative;z-index:1;display:block;font:700 11px var(--hd);letter-spacing:.3em;color:rgba(20,20,20,.7)}
.lb-mode b{position:relative;z-index:1;display:block;font:400 clamp(30px,4.6vh,46px)/1 var(--dp);letter-spacing:.04em;color:#141414;margin-top:4px}
.lb-mode em{position:absolute;z-index:1;left:16px;bottom:12px;font:700 11px var(--hd);font-style:normal;letter-spacing:.18em;color:#141414;background:rgba(255,255,255,.35);padding:3px 8px}
.lb-mode.m-comp b,.lb-mode.m-comp small,.lb-mode.m-comp em,.lb-mode.m-dm b,.lb-mode.m-dm em,.lb-mode.m-rush b,.lb-mode.m-duo b,.lb-mode.m-range b{color:#fff}
.lb-mrk{position:absolute;z-index:1;right:12px;top:12px}
.lb-opts{display:flex;flex-direction:column;gap:4px}
.lb-opt{display:flex;align-items:center;justify-content:space-between;height:38px;padding:0 12px;border:0;cursor:pointer;color:#cdd4dc;background:rgba(12,15,22,.78);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);font:700 12px var(--hd);letter-spacing:.14em;transition:background .15s,color .15s,transform .15s;backdrop-filter:blur(4px)}
.lb-opt svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}
.lb-opt:hover{background:rgba(255,70,85,.14);color:#fff;transform:translateX(4px)}.lb-opt.dis{opacity:.4;pointer-events:none}
.lb-tog{width:34px;height:16px;border-radius:9px;background:#39414d;position:relative;transition:background .2s}.lb-tog u{position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:var(--hueso);transition:left .2s}.lb-tog.on{background:var(--rojo)}.lb-tog.on u{left:20px;background:#141414}
.lb-mid{position:absolute;left:calc(2.2vw + min(330px,22vw) + 1.2vw);right:76px;top:0;bottom:0;pointer-events:none}.lb-mid>*{pointer-events:auto}
.lb-party{position:absolute;left:50%;top:15vh;transform:translateX(-50%);display:flex;align-items:flex-end;gap:clamp(8px,1.1vw,18px)}
.lb-slot{position:relative;width:clamp(120px,11.2vw,200px);height:clamp(300px,54vh,520px);animation:lbUp .55s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d)}
.lb-card{background:#0d1118;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 18px 40px rgba(0,0,0,.45);clip-path:polygon(0 12px,12px 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%);transition:transform .2s,box-shadow .2s}
.lb-card:hover{transform:translateY(-6px);box-shadow:0 0 0 1px var(--r),0 22px 46px rgba(0,0,0,.55)}
.lb-card.me{height:clamp(320px,58vh,560px);box-shadow:0 0 0 2px var(--rojo),0 0 40px rgba(255,70,85,.18),0 22px 50px rgba(0,0,0,.5)}
.lb-art{position:absolute;inset:0 0 34% 0;overflow:hidden}.lb-art svg{width:100%;height:100%;display:block}
.lb-art:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,17,24,0) 55%,#0d1118)}
.lb-lv{position:absolute;z-index:2;left:50%;top:10px;transform:translateX(-50%);min-width:44px;height:22px;padding:0 8px;display:flex;align-items:center;justify-content:center;background:rgba(10,12,18,.85);box-shadow:inset 0 0 0 1px var(--r);clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 50%,calc(100% - 8px) 100%,8px 100%,0 50%);font:700 13px var(--hd);color:#fff}
.lb-info{position:absolute;left:0;right:0;bottom:0;height:38%;display:flex;flex-direction:column;align-items:center;padding:0 10px;text-align:center}
.lb-ready{display:block;width:100%;font:700 12px var(--hd);font-style:normal;letter-spacing:.24em;color:var(--cian);border-top:2px solid var(--cian);padding-top:6px;box-shadow:0 -8px 18px -10px rgba(42,212,200,.7)}
.lb-card.me .lb-ready{color:var(--rojo);border-color:var(--rojo);box-shadow:0 -8px 18px -10px rgba(255,70,85,.7)}
.lb-info b{font:400 clamp(20px,2.6vh,28px)/1.05 var(--dp);letter-spacing:.05em;margin-top:8px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lb-info small{font:600 11px var(--hd);letter-spacing:.14em;color:var(--gris);text-transform:uppercase}
.lb-foot{margin-top:auto;margin-bottom:12px;display:flex;align-items:center;gap:12px}
.lb-sp{width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:var(--c);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);color:#111}.lb-sp svg{width:18px;height:18px}
.lb-rk svg{width:40px;height:40px;display:block}
.lb-corner{position:absolute;bottom:0;width:22px;height:22px;background:var(--r);opacity:.85}.lb-corner.l{left:0;clip-path:polygon(0 0,100% 100%,0 100%)}.lb-corner.r{right:0;clip-path:polygon(100% 0,100% 100%,0 100%)}
.lb-kick{position:absolute;z-index:3;right:8px;top:8px;width:24px;height:24px;border-radius:50%;border:0;background:var(--rojo);color:#fff;font-size:12px;cursor:pointer;opacity:0;transition:opacity .15s}.lb-card:hover .lb-kick{opacity:1}
.lb-empty{border:0;cursor:pointer;color:#7d8794;background:linear-gradient(180deg,rgba(14,18,26,.72),rgba(10,13,19,.5));backdrop-filter:blur(3px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);clip-path:polygon(0 12px,12px 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;transition:background .2s,color .2s}
.lb-empty:before{content:"";position:absolute;inset:10px;border:1px dashed rgba(255,255,255,.1);clip-path:inherit}
.lb-empty .lb-plus{width:46px;height:46px;display:flex;align-items:center;justify-content:center;font:300 30px/1 var(--bd);color:var(--rojo);box-shadow:inset 0 0 0 1px rgba(255,70,85,.5);transform:rotate(45deg);transition:transform .25s}.lb-empty .lb-plus i{font-style:normal;transform:rotate(-45deg);transition:transform .25s}.lb-empty:hover .lb-plus i{transform:rotate(-135deg)}
.lb-empty b{font:700 13px var(--hd);letter-spacing:.2em;margin-top:14px}.lb-empty small{font:600 10px var(--hd);letter-spacing:.14em;color:#5d6673}
.lb-empty:hover{background:rgba(255,70,85,.07);color:var(--hueso)}.lb-empty:hover .lb-plus{transform:rotate(135deg)}
.lb-daily{position:absolute;left:50%;top:7.6vh;transform:translateX(-50%);z-index:4;animation:lbIn .5s .1s ease both}
.lb-daily>button{display:flex;align-items:center;gap:16px;padding:6px 16px;border:0;cursor:pointer;color:var(--hueso);background:rgba(10,12,18,.8);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);backdrop-filter:blur(6px);transition:background .15s}
.lb-daily>button:hover{background:rgba(255,70,85,.12)}
.lb-daily>button span{display:flex;flex-direction:column;align-items:flex-end;text-align:right}.lb-daily>button span:last-of-type{align-items:flex-start;text-align:left}
.lb-daily small{font:700 10px var(--hd);letter-spacing:.18em;color:var(--gris)}.lb-daily>button b{font:700 15px var(--hd)}
.lb-dia{width:34px;height:34px;display:flex;align-items:center;justify-content:center;transform:rotate(45deg);box-shadow:inset 0 0 0 2px var(--rojo);font-style:normal}.lb-dia b{transform:rotate(-45deg);font:400 22px var(--dp);color:var(--rojo)}
.lb-bars{display:flex;flex-direction:column;gap:3px}.lb-bars u{display:block;width:20px;height:2px;background:var(--cian)}.lb-bars u:nth-child(2){width:14px}.lb-bars u:nth-child(3){width:17px}
.lb-ctl{display:none;margin-top:6px;width:min(440px,34vw);padding:10px 12px;background:rgba(10,12,18,.94);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 16px 40px rgba(0,0,0,.5)}.lb-daily.open .lb-ctl{display:block;animation:lbIn .2s ease both}
.lb-ctl h5{margin:6px 0;font:700 12px var(--hd);letter-spacing:.22em;color:var(--rojo)}.lb-ctl h5 small{color:#6d7784;letter-spacing:.1em;font-weight:600}
.lb-ct{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.05)}.lb-ct div{flex:1}.lb-ct b{display:block;font:600 12.5px var(--bd);color:#dfe5ec}.lb-ct i{display:block;height:3px;background:rgba(255,255,255,.08);margin-top:5px}.lb-ct i u{display:block;height:100%;background:var(--cian)}.lb-ct span{font:700 12px var(--hd);color:var(--gris)}.lb-ct.done b{color:#6d7784;text-decoration:line-through}.lb-ct.done span{color:var(--cian)}
.lb-gow{position:absolute;left:50%;bottom:5.5vh;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;animation:lbIn .5s .2s ease both}
.lb-go{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;text-align:center;text-indent:0;width:min(360px,26vw);height:64px;border:0;cursor:pointer;color:#141414;background:linear-gradient(100deg,var(--rojo),#ff9d1f);clip-path:polygon(14px 0,100% 0,calc(100% - 14px) 100%,0 100%);overflow:hidden;box-shadow:0 12px 30px rgba(255,170,30,.25);transition:filter .2s,transform .2s}
.lb-go b{display:block;font:400 36px/1 var(--dp);letter-spacing:.08em}.lb-go small{font:700 11px var(--hd);letter-spacing:.2em;color:rgba(20,20,20,.65)}
.lb-go:after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.45) 50%,transparent 70%);transform:translateX(-120%);transition:transform .6s}
.lb-go:hover{filter:brightness(1.06);transform:translateY(-2px)}.lb-go:hover:after{transform:translateX(120%)}.lb-go.dis{filter:grayscale(1) brightness(.6);pointer-events:none}
.lb-q{display:flex;align-items:center;gap:14px;padding:10px 18px;background:rgba(10,12,18,.9);box-shadow:inset 0 0 0 1px var(--rojo);min-width:min(360px,26vw)}.lb-q b{font:400 26px var(--dp);letter-spacing:.06em;color:var(--rojo)}.lb-q small{flex:1;font:700 12px var(--hd);letter-spacing:.14em;color:#c3cbd4}
.lb-q button{border:0;cursor:pointer;padding:6px 12px;background:#2a313c;color:var(--hueso);font:700 11px var(--hd);letter-spacing:.16em}.lb-q button:hover{background:var(--rojo)}.lb-q.found{box-shadow:inset 0 0 0 1px var(--cian)}.lb-q.found b{color:var(--cian)}
.lb-q:not(.found) b:after{content:"";display:inline-block;width:8px;height:8px;margin-left:10px;border-radius:50%;background:var(--rojo);animation:lbP 1s ease-in-out infinite}
.lb-warn{font:700 12px var(--hd);letter-spacing:.12em;color:#ff8a7a;background:rgba(40,10,10,.8);padding:4px 10px;box-shadow:inset 0 0 0 1px rgba(255,90,76,.5)}
.lb-rail{position:absolute;right:0;top:8vh;bottom:0;width:64px;display:flex;flex-direction:column;align-items:center;gap:8px;padding-top:10px;background:linear-gradient(90deg,rgba(8,10,15,0),rgba(8,10,15,.7));animation:lbIn .5s .15s ease both}
.lb-addf{width:44px;height:44px;border:0;cursor:pointer;background:rgba(255,255,255,.06);color:var(--hueso);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);transition:background .15s}.lb-addf:hover{background:rgba(255,70,85,.2)}.lb-addf svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8}
.lb-frs{display:flex;flex-direction:column;gap:6px;overflow-y:auto;scrollbar-width:none}
.lb-fr{position:relative;width:44px;height:44px;border:0;padding:0;cursor:pointer;background:none;flex:0 0 44px}
.lb-fr>span{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:var(--c);color:#111;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);transition:filter .15s}.lb-fr>span svg{width:24px;height:24px}
.lb-fr.off>span{filter:grayscale(1) brightness(.45)}.lb-fr>i{position:absolute;right:-2px;bottom:-2px;width:11px;height:11px;border-radius:50%;background:var(--cian);box-shadow:0 0 0 2px #0b0e14}.lb-fr.off>i{background:#4a525e}.lb-fr.inp>i{background:var(--rojo)}
.lb-fr>em{position:absolute;right:54px;top:50%;transform:translate(8px,-50%);opacity:0;pointer-events:none;white-space:nowrap;padding:6px 10px;background:rgba(10,12,18,.95);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);font-style:normal;text-align:right;transition:opacity .15s,transform .15s}
.lb-fr>em b{display:block;font:700 13px var(--hd);letter-spacing:.06em}.lb-fr>em small{font:600 11px var(--bd);color:var(--gris)}
.lb-fr:hover>em{opacity:1;transform:translate(0,-50%)}.lb-fr:hover>span{filter:brightness(1.15)}.lb-fr.off:hover>span{filter:grayscale(1) brightness(.6)}
.lb-frn{font:700 9px var(--hd);letter-spacing:.12em;color:#6d7784;writing-mode:vertical-rl;margin:6px 0 12px}
@keyframes lbIn{from{opacity:0;transform:translateY(8px)}}
.lb-party .lb-slot{animation-name:lbUp}@keyframes lbUp{from{opacity:0;transform:translateY(24px)}}
@keyframes lbP{50%{opacity:.2}}
@media (max-width:1100px){.lb-slot{width:clamp(96px,13vw,160px)}.lb-left{width:min(260px,24vw)}}
`; document.head.appendChild(st); }
