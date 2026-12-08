/* ===== Menú de partida (Esc) y ajustes =====
   La partida nunca se pausa. Esc abre una ventana encima del juego (reanudar, ajustes, abandonar) mientras todo sigue
   en marcha. Si el ratón no está capturado al entrar o al volver de otra ventana, solo aparece "Haz clic para jugar".
   Los ajustes van por pestañas (General, Controles, Mira, Vídeo, Audio) con una fila por opción y su botón de
   restablecer; la misma pantalla se usa en el menú principal. */
const IGM = {
  open: false, view: 'menu', tab: 'general', everLocked: false, prompt: false, _pend: false,
  DEF: { sens: 1, adsSens: 1, fov: 90, vol: 0.6, quality: 2, dynres: 1, showFps: 0, shadows: -1, post: -1, rscale: 1, fullscreen: 0, inkW: 1, lockKeys: true, muteBg: 0 },
  XDEF: { col: '#d9f74a', th: 2, len: 6, gap: 4, out: 1, dot: 0, inner: 1, alpha: 1 },
  TABS: [['general', 'GENERAL'], ['controles', 'CONTROLES'], ['mira', 'MIRA'], ['video', 'VÍDEO'], ['audio', 'AUDIO']],
  el() { let e = $('igm'); if (!e) { e = document.createElement('div'); e.id = 'igm'; document.body.appendChild(e); e.addEventListener('input', ev => { if (ev.target.dataset && /^x\./.test(ev.target.dataset.set || '')) this.cross(); this.marks(); }); } return e; },
  inGame() { return G.state === 'playing' || G.state === 'countdown' || G.state === 'paused'; },
  show(view) {
    if (!this.inGame()) return; this.open = true; this.view = view || 'menu'; G.uiOpen = true;
    Input.keys = {}; Input.lmb = Input.rmb = false; HUD.scoreboard(false); if (HUD.buyOpen) HUD.buyMenu(false); G.uiOpen = true;
    if (Game.locked()) document.exitPointerLock();
    this.setPrompt(false); this.render(); this.el().classList.add('on'); Snd.ui && Snd.ui();
  },
  hide(relock) {
    this.open = false; G.uiOpen = !!HUD.buyOpen; this.el().classList.remove('on');
    if (relock && !G.noLock) Game.lock();
    setTimeout(() => { if (!this.open && this.inGame() && !Game.locked() && !G.noLock) this.setPrompt(true); }, 250);
  },
  setPrompt(on) {
    on = on && this.inGame() && !this.open; if (this.prompt === on) return; this.prompt = on;
    let p = $('igp'); if (!p) { p = document.createElement('div'); p.id = 'igp'; p.innerHTML = '<i></i><b>HAZ CLIC PARA JUGAR</b><small>Esc: menú de partida</small>'; document.body.appendChild(p); }
    p.classList.toggle('on', on);
  },
  // ---------- vista: menú de partida ----------
  menuHTML() {
    const m = Match.mode, tac = Tac.on && !m.range, sc = tac ? `<span class="ig-sc"><b>${Match.scores[Pl.team]}</b><i>—</i><b>${Match.scores[1 - Pl.team]}</b></span>` : '';
    const cls = m.id === 'zom' || G.tacish ? '' : `<h4>CLASE <small>se aplica al reaparecer</small></h4><div class="ig-seg">${P.classes.map((k, i) => `<button class="${i === P.activeClass ? 'sel' : ''}" data-act="cls" data-id="${i}">${esc(k.name)}</button>`).join('')}</div>`;
    const quit = this.view === 'quit'
      ? `<div class="ig-q"><b>¿ABANDONAR LA PARTIDA?</b>${m.ranked ? '<p class="warn">Es competitiva: pierdes 30 RR y no podrás buscar Competitivo durante 5 minutos.</p>' : NM.role === 'host' ? '<p>Eres el líder: la partida se acabará para tu grupo.</p>' : '<p>Volverás al menú principal.</p>'}<div><button class="ig-b red" data-act="igquitok">SÍ, ABANDONAR</button><button class="ig-b" data-act="igview" data-id="menu">CANCELAR</button></div></div>`
      : `<button class="ig-b main" data-act="igresume"><em></em>REANUDAR</button><button class="ig-b" data-act="igview" data-id="set"><em></em>AJUSTES</button><button class="ig-b" data-act="igview" data-id="quit"><em></em>ABANDONAR PARTIDA</button>`;
    return `<div class="ig-menu"><div class="ig-top"><span class="ig-logo">S</span><div><small>PARTIDA EN CURSO</small><b>${esc(m.name)}</b><em>${esc(Match.map.name)}${tac ? ' · Ronda ' + Tac.round : ''}</em></div>${sc}</div>
      <div class="ig-btns">${quit}</div>${this.view === 'quit' ? '' : cls}
      <p class="ig-hint"><kbd>Esc</kbd> volver al juego · la partida sigue en marcha mientras miras este menú</p></div>`;
  },
  // ---------- vista: ajustes ----------
  row(lab, ctrl, k, x, note) {
    const ch = k ? this.changed(k, x) : false;
    return `<div class="ig-row"><span class="ig-l">${lab}${note ? `<small>${note}</small>` : ''}</span><div class="ig-c">${ctrl}</div>${k ? `<button class="ig-rs ${ch ? 'on' : ''}" data-act="igreset" data-k="${k}" ${x ? 'data-x="1"' : ''} title="Restablecer"></button>` : '<span class="ig-rs none"></span>'}</div>`;
  },
  changed(k, x) { const v = x ? P.tac.cross[k] : P.settings[k], d = x ? this.XDEF[k] : this.DEF[k]; return k === 'lockKeys' ? (v === false) : (v === undefined ? false : v !== d); },
  sl(k, min, max, step, fmt, x) { const v = x ? P.tac.cross[k] : (P.settings[k] === undefined ? this.DEF[k] : P.settings[k]); return `<div class="ig-sl"><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-set="${x ? 'x.' : ''}${k}"><output>${fmt(v)}</output></div>`; },
  seg(opts, cur, act, k) { return `<div class="ig-seg">${opts.map(([v, n, extra]) => `<button class="${cur === v ? 'sel' : ''}" data-act="${act}" ${k ? `data-k="${k}" data-v="${v}"` : `data-id="${v}"`}>${extra || ''}${n}</button>`).join('')}</div>`; },
  tog(on, act, id) { return `<button class="ig-tog ${on ? 'on' : ''}" data-act="${act}" ${id ? `data-id="${id}"` : ''}><i></i><span>${on ? 'SÍ' : 'NO'}</span></button>`; },
  keys() {
    const K = [['Moverse', 'W A S D'], ['Saltar', 'Espacio'], ['Agacharse / deslizarse', 'Ctrl'], ['Andar en silencio', 'Shift / Alt'], ['Disparar', 'Clic izquierdo'], ['Apuntar', 'Clic derecho'], ['Recargar', 'R'], ['Arma principal · secundaria', '1 · 2'], ['Cuchillo · núcleo', '3 · 4'], ['Habilidades', 'C · Q · E'], ['Definitiva', 'X'], ['Comprar', 'B'], ['Usar, recoger, plantar o desactivar', 'F'], ['Soltar arma', 'G'], ['Grafiti', 'T'], ['Inspeccionar arma', 'Y'], ['Mapa', 'M'], ['Marcador', 'Tab'], ['Menú de partida', 'Esc']];
    return K.map(([a, b]) => this.row(a, `<span class="ig-key">${b.split(' · ').map(x => `<kbd>${esc(x)}</kbd>`).join('<i>·</i>')}</span>`)).join('');
  },
  body() {
    const st = P.settings, x = P.tac.cross, pct = v => Math.round(v * 100) + ' %', f2 = v => (+v).toFixed(2);
    switch (this.tab) {
      case 'controles': return `<h4>RATÓN</h4>${this.row('Sensibilidad', this.sl('sens', 0.2, 3, 0.05, f2), 'sens')}${this.row('Sensibilidad al apuntar', this.sl('adsSens', 0.3, 2, 0.05, f2), 'adsSens', 0, 'Multiplica la sensibilidad con la mira')}<h4>TECLAS</h4>${this.keys()}`;
      case 'mira': {
        const cols = ['#d9f74a', '#ffffff', '#4dffb8', '#00e5ff', '#ff4af0', '#ffde3b', '#ff4a3d'];
        return `<div class="ig-xp"><div id="xprev2"></div><small>VISTA PREVIA</small></div><h4>MIRA PRINCIPAL</h4>
          ${this.row('Color', `<div class="ig-sw">${cols.map(c => `<button style="--c:${c}" class="${x.col === c ? 'sel' : ''}" data-act="xcol" data-id="${c}"></button>`).join('')}<label class="ig-cp"><input type="color" value="${x.col}" data-set="x.col">OTRO</label></div>`, 'col', 1)}
          ${this.row('Grosor', this.sl('th', 1, 6, 1, v => v, 1), 'th', 1)}${this.row('Longitud', this.sl('len', 0, 16, 1, v => v, 1), 'len', 1)}${this.row('Separación', this.sl('gap', 0, 14, 1, v => v, 1), 'gap', 1)}${this.row('Opacidad', this.sl('alpha', 0.2, 1, 0.05, f2, 1), 'alpha', 1)}
          ${this.row('Contorno', this.tog(x.out, 'xtog', 'out'), 'out', 1)}${this.row('Punto central', this.tog(x.dot, 'xtog', 'dot'), 'dot', 1)}${this.row('Líneas', this.tog(x.inner, 'xtog', 'inner'), 'inner', 1)}`;
      }
      case 'video': {
        const ink = st.inkW === undefined ? 1 : st.inkW;
        return `<h4>GRÁFICOS</h4>${this.row('Calidad gráfica', this.seg([[0, 'Baja'], [1, 'Media'], [2, 'Alta'], [3, 'Ultra']], st.quality, 'quality'), 'quality', 0, ['Baja: sin sombras ni posprocesado (Chromebooks y portátiles básicos)', 'Media: sombras fijas del mapa, ACES y bloom suave (gráficas integradas)', 'Alta: sombras dinámicas en dos cascadas, oclusión ambiental y filtrado ×8', 'Ultra: cascadas a 4096, oclusión ambiental fina, supermuestreo ×2 y filtrado máximo'][st.quality | 0] || '')}
          ${this.row('Sombras del sol', this.seg([[-1, 'Según calidad'], [1, 'Fijas'], [2, 'Dinámicas'], [0, 'No']], st.shadows === undefined ? -1 : st.shadows, 'opt', 'shadows'), 'shadows')}
          ${this.row('Posprocesado', this.seg([[-1, 'Según calidad'], [1, 'Sí'], [0, 'No']], st.post === undefined ? -1 : st.post, 'opt', 'post'), 'post', 0, 'Brillo, viñeta y color')}
          ${this.row('Contorno de tinta', this.seg([[1.4, 'Grueso'], [1, 'Normal'], [0.7, 'Fino'], [0, 'No']], ink, 'opt', 'inkW'), 'inkW')}
          ${this.row('Resolución dinámica', this.tog(st.dynres, 'dynres'), 'dynres', 0, 'Baja la resolución interna antes de quitar efectos')}
          ${this.row('Escala de resolución', this.sl('rscale', 0.5, 1, 0.05, pct), 'rscale')}
          <h4>PANTALLA</h4>${this.row('Campo de visión', this.sl('fov', 70, 110, 1, v => v + '°'), 'fov')}
          ${this.row('Pantalla completa', `<button class="ig-b sm" data-act="fullscreen">${document.fullscreenElement ? 'SALIR' : 'ACTIVAR'}</button>`)}
          ${this.row('Pantalla completa al entrar en partida', this.tog(st.fullscreen, 'fsplay'), 'fullscreen')}
          <h4>RENDIMIENTO</h4>${this.row('Prueba de rendimiento', BENCH.ctrl(), null, 0, 'Mide 20 s mientras juegas y te recomienda la calidad')}
          <p class="ig-note">GPU detectada: ${esc(Game.gpu || 'desconocida')}</p>`;
      }
      case 'audio': return `<h4>SONIDO</h4>${this.row('Volumen general', this.sl('vol', 0, 1, 0.05, pct), 'vol')}${this.row('Silenciar con el juego en segundo plano', this.tog(st.muteBg, 'igmute'), 'muteBg', 0, 'Al cambiar de ventana o de pestaña')}`;
      default: return `<h4>PARTIDA</h4>${this.row('Color del contorno de enemigos', this.seg(Object.entries(D.outlines).map(([k, c]) => [k, k[0].toUpperCase() + k.slice(1), `<i class="dot" style="background:${c}"></i>`]), P.tac.outline, 'outline'), 'outline')}
          ${this.row('Contador de FPS', this.tog(st.showFps, 'showfps'), 'showFps')}
          <h4>NAVEGADOR</h4>${this.row('Bloquear Ctrl+W y otros atajos en partida', this.tog(st.lockKeys !== false, 'lockkeys'), 'lockKeys', 0, 'Pasa a pantalla completa al entrar y pide confirmación antes de cerrar')}`;
    }
  },
  setHTML(inMenu) {
    return `<div class="ig-set ${inMenu ? 'lobby' : ''}"><div class="ig-head">${inMenu ? '<span class="ig-ttl">AJUSTES</span>' : '<button class="ig-back" data-act="igview" data-id="menu">‹ VOLVER</button>'}
      <nav>${this.TABS.map(([k, n]) => `<button class="${this.tab === k ? 'sel' : ''}" data-act="igtab" data-id="${k}">${n}<i></i></button>`).join('')}</nav>
      ${inMenu ? '<span></span>' : '<button class="ig-x" data-act="igresume" title="Volver al juego">✕</button>'}</div>
      <div class="ig-body">${this.body()}</div></div>`;
  },
  render() {
    const e = this.el(); if (!this.open) return;
    e.innerHTML = `<div class="ig-bg"></div>${this.view === 'set' ? this.setHTML() : this.menuHTML()}`;
    if (this.view === 'set' && this.tab === 'mira') this.cross();
  },
  cross() { const p = $('xprev2'); if (p) HUD.buildCross(p, P.tac.cross); const h = $('xh2'); if (h && Tac.on) HUD.buildCross(h, P.tac.cross); },
  marks() { document.querySelectorAll('.ig-rs[data-k]').forEach(b => b.classList.toggle('on', this.changed(b.dataset.k, !!b.dataset.x))); },
  reset(k, x) {
    if (x) P.tac.cross[k] = this.XDEF[k];
    else if (k === 'outline') P.tac.outline = 'rojo';
    else { P.settings[k] = this.DEF[k]; if (k === 'vol') Snd.vol(P.settings.vol); if (['quality', 'shadows', 'post', 'inkW', 'rscale', 'dynres'].includes(k)) Game.applyQuality(); }
    Save.save(); this.cross(); Snd.ui && Snd.ui();
  },
  refresh() { if (this.open) this.render(); else if (G.state === 'menu' && Menu.tab === 'set') Menu.render(); },
};
// El menú principal usa la misma pantalla de ajustes
Menu.settings = function () { return `<div class="page wide igs-page">${IGM.setHTML(true)}</div>`; };
Menu.crossPrev = function () { IGM.cross(); };
{ const r0 = Menu.render; Menu.render = function () { const r = r0.apply(this, arguments); if (this.tab === 'set') setTimeout(() => IGM.cross(), 0); return r; }; }
{ const a0 = Menu.act; Menu.act = function (a, d) {
    switch (a) {
      case 'igresume': IGM.hide(true); return;
      case 'igview': IGM.view = d.id; IGM.render(); Snd.ui(); return;
      case 'igquitok': IGM.hide(); Game.quit(); return;
      case 'igtab': IGM.tab = d.id; Snd.ui(); return IGM.refresh();
      case 'igreset': IGM.reset(d.k, !!d.x); return IGM.refresh();
      case 'igbench': if (!IGM.inGame()) { HUD.toast('Entra en una partida (o en el campo de tiro) y lánzala desde Esc → Ajustes → Vídeo'); Snd.deny(); return; } IGM.hide(true); BENCH.start(); return;
      case 'igmute': P.settings.muteBg = P.settings.muteBg ? 0 : 1; Save.save(); Snd.ui(); return IGM.refresh();
      case 'resume': IGM.hide(true); return;
    }
    const r = a0.apply(this, arguments);
    if (IGM.open && ['quality', 'opt', 'dynres', 'showfps', 'fsplay', 'lockkeys', 'fullscreen', 'xcol', 'xtog', 'outline', 'cls'].includes(a)) { if (a === 'showfps' && !P.settings.showFps) $('fps').classList.add('hidden'); IGM.render(); }
    if (a === 'fullscreen') setTimeout(() => IGM.refresh(), 300);
    return r;
  }; }
// la partida ya no se pausa nunca
Game.pause = function () {
  if (!IGM.inGame() || IGM.open || IGM._pend) return;
  // al perder el ratón: si fue con Esc dentro del juego, menú; si fue al entrar o al cambiar de ventana, el aviso de clic
  IGM._pend = true; setTimeout(() => { IGM._pend = false; if (IGM.open || Game.locked() || !IGM.inGame()) return; if (IGM.everLocked && document.hasFocus() && !IGM.blurred) IGM.show('menu'); else IGM.setPrompt(true); }, 90);
};
Game.unpause = function () { if (G.state === 'paused') G.state = this.prev || 'playing'; IGM.hide(); };
Game.resume = function () { IGM.hide(true); };
Game.pauseUI = function () { IGM.render(); };
document.addEventListener('pointerlockchange', () => { if (Game.locked()) { IGM.everLocked = true; IGM.setPrompt(false); if (IGM.open) { IGM.open = false; G.uiOpen = !!HUD.buyOpen; IGM.el().classList.remove('on'); } } });
addEventListener('blur', () => { IGM.blurred = true; if (P.settings.muteBg) Snd.vol(0); });
addEventListener('focus', () => { IGM.blurred = false; Snd.vol(P.settings.vol); });
document.addEventListener('visibilitychange', () => { if (document.hidden && P.settings.muteBg) Snd.vol(0); else if (!document.hidden) Snd.vol(P.settings.vol); });
// Esc: abre o cierra el menú (antes que el resto de teclas del juego); con el menú abierto el juego no recibe teclas
addEventListener('keydown', e => {
  if (!IGM.inGame()) return; const k = e.code, inp = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  if (IGM.open) {
    if (k === 'Escape') { e.preventDefault(); if (IGM.view !== 'menu') { IGM.view = 'menu'; IGM.render(); } else IGM.hide(true); }
    if (!inp) e.stopImmediatePropagation(); return;
  }
  if (k === 'Escape' && !inp) { if (HUD.buyOpen) return; e.preventDefault(); e.stopImmediatePropagation(); IGM.show('menu'); }
}, true);
{ const d0 = Game.deploy.bind(Game); Game.deploy = function () { IGM.open = false; IGM.el().classList.remove('on'); G.uiOpen = false; IGM.everLocked = false; const r = d0.apply(this, arguments); setTimeout(() => { if (IGM.inGame() && !Game.locked() && !G.noLock && !IGM.open) IGM.setPrompt(true); }, 700); return r; }; }
{ const s0 = Menu.show; Menu.show = function () { IGM.open = false; IGM.el().classList.remove('on'); IGM.setPrompt(false); G.uiOpen = false; return s0.apply(this, arguments); }; }
{ const oe = Game.onMatchEnd; Game.onMatchEnd = function () { IGM.open = false; IGM.el().classList.remove('on'); IGM.setPrompt(false); return oe.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `
#igm{position:fixed;inset:0;z-index:45;display:none;font-family:var(--hd);color:var(--hueso)}#igm.on{display:block}
#igm .ig-bg{position:absolute;inset:0;background:radial-gradient(120% 90% at 30% 50%,rgba(14,19,28,.72),rgba(6,8,12,.88))}
.ig-menu{position:absolute;left:8vw;top:50%;transform:translateY(-50%);width:min(440px,86vw);animation:igIn .22s ease both}
.ig-top{display:flex;align-items:center;gap:14px;padding-bottom:16px;margin-bottom:18px;border-bottom:1px solid rgba(255,255,255,.1)}
.ig-logo{width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:var(--rojo);color:#141414;font:400 30px var(--dp);clip-path:polygon(18% 0,100% 0,82% 100%,0 100%)}
.ig-top small{display:block;font:700 10px var(--hd);letter-spacing:.24em;color:var(--rojo)}.ig-top b{display:block;font:400 30px/1 var(--dp);letter-spacing:.04em}.ig-top em{font:600 12px var(--bd);font-style:normal;color:var(--gris)}
.ig-sc{margin-left:auto;display:flex;align-items:center;gap:8px;font:400 34px var(--dp)}.ig-sc b:first-child{color:var(--cian)}.ig-sc b:last-child{color:#ff5a4c}.ig-sc i{color:#5d6673;font-style:normal;font-size:20px}
.ig-btns{display:flex;flex-direction:column;gap:4px}
.ig-b{position:relative;display:flex;align-items:center;gap:14px;height:54px;padding:0 18px;border:0;cursor:pointer;text-align:left;color:#cdd4dc;background:transparent;font:400 28px var(--dp);letter-spacing:.06em;transition:background .15s,color .15s,padding .15s}
.ig-b em{width:9px;height:9px;transform:rotate(45deg);box-shadow:inset 0 0 0 1.5px currentColor;transition:background .15s}
.ig-b:hover{background:linear-gradient(90deg,rgba(255,70,85,.16),rgba(255,70,85,0));color:#fff;padding-left:24px}.ig-b:hover em{background:var(--rojo);box-shadow:none}
.ig-b.main{color:var(--rojo)}.ig-b.red{color:#ff6a5c;background:rgba(255,74,61,.12)}.ig-b.red:hover{background:rgba(255,74,61,.25)}
.ig-b.sm{height:32px;font:700 12px var(--hd);letter-spacing:.16em;padding:0 16px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}.ig-b.sm:hover{padding:0 16px;background:rgba(255,70,85,.18)}
.ig-q{padding:14px 18px;background:rgba(255,74,61,.06);box-shadow:inset 3px 0 0 #ff5a4c}.ig-q>b{font:400 26px var(--dp);letter-spacing:.05em}.ig-q p{font:600 13px var(--bd);color:#c3cbd4;margin:6px 0 12px}.ig-q p.warn{color:#ff8a7a}.ig-q div{display:flex;gap:8px}.ig-q .ig-b{height:42px;font-size:20px}
.ig-menu h4{margin:20px 0 8px;font:700 11px var(--hd);letter-spacing:.22em;color:var(--gris)}.ig-menu h4 small{letter-spacing:.08em;color:#5d6673;font-weight:600}
.ig-hint{margin-top:22px;font:600 12px var(--bd);color:#6d7784}.ig-hint kbd,.ig-key kbd{display:inline-block;padding:2px 7px;border-radius:3px;background:rgba(255,255,255,.08);box-shadow:inset 0 -2px 0 rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.14);font:700 11px var(--hd);color:var(--hueso);letter-spacing:.06em}
.ig-set{position:absolute;inset:5vh 6vw;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(13,18,27,.94),rgba(9,12,18,.96));box-shadow:0 0 0 1px rgba(255,255,255,.08),0 30px 80px rgba(0,0,0,.6);animation:igIn .22s ease both;overflow:hidden}
.ig-set:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,var(--rojo),#ff9d1f 40%,var(--cian))}
.ig-head{display:grid;grid-template-columns:160px 1fr 160px;align-items:center;padding:14px 18px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.ig-head nav{display:flex;justify-content:center;gap:clamp(14px,3vw,46px)}
.ig-head nav button{position:relative;padding:10px 4px 18px;border:0;background:none;cursor:pointer;color:var(--gris);font:700 14px var(--hd);letter-spacing:.16em;transition:color .15s}
.ig-head nav button i{position:absolute;left:50%;bottom:-5px;width:9px;height:9px;transform:translateX(-50%) rotate(45deg);background:#0d121b;box-shadow:inset 0 0 0 1.5px #4a525e;transition:background .15s,box-shadow .15s}
.ig-head nav button:hover{color:var(--hueso)}.ig-head nav button.sel{color:var(--rojo)}.ig-head nav button.sel i{background:var(--rojo);box-shadow:none}
.ig-back,.ig-x{justify-self:start;border:0;background:none;cursor:pointer;color:var(--gris);font:700 12px var(--hd);letter-spacing:.16em;padding:8px 10px}.ig-x{justify-self:end;font-size:18px}.ig-back:hover,.ig-x:hover{color:#fff}
.ig-ttl{font:400 28px var(--dp);letter-spacing:.06em;color:#fff}
.ig-body{flex:1;overflow-y:auto;padding:8px 0 24px;scrollbar-width:thin;scrollbar-color:#39414d transparent}
.ig-body h4{margin:22px 0 6px;padding:0 28px;font:700 11px var(--hd);letter-spacing:.24em;color:var(--rojo)}
.ig-row{display:grid;grid-template-columns:minmax(220px,38%) 1fr 44px;align-items:center;min-height:46px;padding:6px 18px 6px 28px;border-top:1px solid rgba(255,255,255,.04);transition:background .12s}
.ig-row:nth-of-type(odd){background:rgba(255,255,255,.022)}.ig-row:hover{background:rgba(255,70,85,.05)}
.ig-l{font:600 14px var(--bd);color:#dfe5ec}.ig-l small{display:block;font:500 11.5px var(--bd);color:#6d7784;margin-top:1px}
.ig-c{display:flex;align-items:center;min-width:0}
.ig-rs{justify-self:end;width:14px;height:14px;transform:rotate(45deg);border:0;padding:0;cursor:default;background:transparent;box-shadow:inset 0 0 0 1.5px #39414d}.ig-rs.on{cursor:pointer;background:var(--cian);box-shadow:none}.ig-rs.on:hover{background:var(--rojo)}.ig-rs.none{box-shadow:none}
.ig-sl{display:flex;align-items:center;gap:14px;width:100%;max-width:560px}.ig-sl output{min-width:54px;text-align:right;font:700 13px var(--hd);color:var(--hueso)}
.ig-sl input{flex:1;-webkit-appearance:none;appearance:none;height:3px;border-radius:2px;background:var(--hueso);outline:none;cursor:pointer}
.ig-sl input::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(255,70,85,.35);transition:box-shadow .15s}.ig-sl input:hover::-webkit-slider-thumb{box-shadow:0 0 0 5px rgba(255,70,85,.45)}
.ig-sl input::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#fff}
.ig-seg{display:flex;flex-wrap:wrap;gap:4px}.ig-seg button{height:32px;padding:0 14px;border:0;cursor:pointer;color:#aab3bf;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font:700 12px var(--hd);letter-spacing:.1em;transition:background .12s,color .12s;display:flex;align-items:center;gap:6px}
.ig-seg button:hover{color:#fff;background:rgba(255,255,255,.1)}.ig-seg button.sel{color:#141414!important;background:var(--rojo)!important;box-shadow:none!important;opacity:1!important;filter:none!important}.ig-seg .dot{width:10px;height:10px;border-radius:50%;display:inline-block}
.ig-tog{display:flex;align-items:center;gap:10px;border:0;background:none;cursor:pointer;color:var(--gris);font:700 12px var(--hd);letter-spacing:.14em;padding:4px 0}
.ig-tog i{width:18px;height:18px;transform:rotate(45deg);box-shadow:inset 0 0 0 1.5px #6d7784;position:relative;transition:background .15s}.ig-tog.on i{background:var(--cian);box-shadow:none}.ig-tog.on i:after{content:"";position:absolute;left:5px;top:3px;width:5px;height:9px;border:solid #071013;border-width:0 2px 2px 0;transform:rotate(-45deg) translate(-1px,1px)}.ig-tog.on{color:var(--hueso)}
.ig-sw{display:flex;align-items:center;gap:6px}.ig-sw button{width:20px;height:20px;margin:0 3px;border:0;padding:0;cursor:pointer;transform:rotate(45deg);background:var(--c)!important;transition:transform .15s}.ig-sw button:hover{transform:rotate(45deg) scale(1.15)}.ig-sw button.sel{box-shadow:0 0 0 2px #0d121b,0 0 0 4px #fff!important;transform:rotate(45deg) scale(1.1)}
.ig-cp{display:flex;align-items:center;gap:6px;margin-left:8px;font:700 11px var(--hd);letter-spacing:.14em;color:var(--gris);cursor:pointer}.ig-cp input{width:26px;height:26px;border:0;padding:0;background:none;cursor:pointer}
.ig-xp{margin:14px 28px 0;height:120px;position:relative;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(45deg,#2b3340 0 14px,#323b49 14px 28px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}.ig-xp small{position:absolute;left:10px;top:8px;font:700 10px var(--hd);letter-spacing:.2em;color:var(--gris)}#xprev2{position:relative;width:0;height:0;transform:scale(2)}#xprev2 i{position:absolute;left:0;top:0;display:block}
.ig-key{display:flex;align-items:center;gap:6px}.ig-key i{color:#5d6673;font-style:normal}
.ig-note{padding:10px 28px;font:500 12px var(--bd);color:#6d7784}
.igs-page{padding:0!important}.igs-page .ig-set.lobby{position:relative;inset:auto;height:calc(100vh - 120px);margin:10px auto 0;max-width:1200px}
#igp{position:fixed;z-index:44;left:50%;top:64%;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:center;gap:4px;padding:14px 26px;background:rgba(8,10,15,.72);box-shadow:inset 0 0 0 1px rgba(255,70,85,.5);pointer-events:none}
#igp.on{display:flex;animation:igIn .2s ease both}#igp b{font:400 26px var(--dp);letter-spacing:.08em;color:var(--rojo)}#igp small{font:700 11px var(--hd);letter-spacing:.16em;color:var(--gris)}#igp i{width:10px;height:10px;transform:rotate(45deg);background:var(--rojo);animation:igP 1s ease-in-out infinite}
@keyframes igIn{from{opacity:0;transform:translateY(calc(-50% + 10px))}}.ig-set{animation-name:igIn2}@keyframes igIn2{from{opacity:0;transform:scale(.985)}}#igp.on{animation-name:igIn3}@keyframes igIn3{from{opacity:0}}
@keyframes igP{50%{opacity:.25}}
`; document.head.appendChild(st); }

/* ===== Prueba de rendimiento =====
   20 s de juego normal: fotogramas por segundo de media, el 1 % más lento y el tiempo por fotograma, con la calidad,
   la resolución y la GPU. Al acabar recomienda subir, bajar o mantener la calidad (60 fps estables es el objetivo). */
const BENCH = {
  on: false, T: 20, ft: [],
  ctrl() { const b = P.settings.bench; return `<div class="ig-bn"><button class="ig-b sm" data-act="igbench">${this.on ? 'MIDIENDO…' : 'MEDIR 20 s'}</button>${b ? `<span><b>${b.avg}</b> FPS de media · <b>${b.low}</b> en el 1 % peor · ${['Baja', 'Media', 'Alta', 'Ultra'][b.q]}</span>` : '<span>Sin medir todavía</span>'}</div>`; },
  start() { this.on = true; this.ft = []; this.t = 0; this.t0 = this.lt = performance.now(); this.el = this.el || (() => { const d = document.createElement('div'); d.id = 'bench'; document.body.appendChild(d); return d; })(); this.el.className = 'on'; this.tick(0); },
  frame(dt) {
    if (!this.on) return; if (!IGM.inGame()) { this.on = false; this.el.className = ''; return; }
    const n = performance.now(); this.ft.push((n - this.lt) / 1000); this.lt = n; this.t = (n - this.t0) / 1000; this.tick(); if (this.t >= this.T) this.finish();
  },
  tick() { this.el.innerHTML = `<small>PRUEBA DE RENDIMIENTO</small><b>${Math.max(0, Math.ceil(this.T - this.t))} s</b><i><u style="width:${Math.min(100, this.t / this.T * 100)}%"></u></i><em>Juega con normalidad</em>`; },
  finish() {
    this.on = false; const f = this.ft.slice(Math.min(30, this.ft.length >> 2)).filter(x => x > 0).sort((a, b) => a - b); if (f.length < 5) { this.el.className = ''; return; }
    const avg = Math.round(f.length / f.reduce((a, x) => a + x, 0)), worst = f.slice(Math.floor(f.length * 0.99)), low = Math.round(worst.length / worst.reduce((a, x) => a + x, 0)), ms = (1000 / avg).toFixed(1), q = P.settings.quality;
    let rec = 'Va fluido: mantén esta calidad.', up = 0;
    if ((avg < 55 || low < 35) && q > 0) { rec = 'Por debajo de 60 fps: baja a calidad ' + ['Baja', 'Media', 'Alta', 'Ultra'][q - 1] + '.'; up = -1; }
    else if (avg < 55 && q === 0) rec = 'Ya estás en Baja: prueba a bajar la escala de resolución.';
    else if (avg >= 100 && low >= 60 && q < 3) { rec = 'Te sobra rendimiento: puedes subir a ' + ['Baja', 'Media', 'Alta', 'Ultra'][q + 1] + '.'; up = 1; }
    P.settings.bench = { avg, low, q, t: Date.now() }; Save.save();
    this.el.className = 'on done'; this.el.innerHTML = `<small>RESULTADO · ${['BAJA', 'MEDIA', 'ALTA', 'ULTRA'][q]} · ${Math.round(innerWidth * Game.renderer.getPixelRatio())}×${Math.round(innerHeight * Game.renderer.getPixelRatio())}</small>
      <div class="bn-n"><span><b>${avg}</b>FPS MEDIA</span><span><b>${low}</b>1 % PEOR</span><span><b>${ms}</b>MS/FOTOGRAMA</span></div><p>${rec}</p>
      <div class="bn-b">${up ? `<button data-act="benchq" data-id="${q + up}">${up > 0 ? 'SUBIR' : 'BAJAR'} CALIDAD</button>` : ''}<button data-act="benchx">CERRAR</button></div>`;
    if (!G.noLock && Game.locked()) document.exitPointerLock();
  },
};
{ const r0 = Game.render; Game.render = function (dt) { BENCH.frame(dt); return r0.apply(this, arguments); }; }
{ const a0 = Menu.act; Menu.act = function (a, d) {
    if (a === 'benchq') { P.settings.quality = +d.id; Game.applyQuality(); Save.save(); HUD.toast('Calidad ' + ['Baja', 'Media', 'Alta', 'Ultra'][+d.id]); BENCH.el.className = ''; Snd.ok(); if (!G.noLock) Game.lock(); return; }
    if (a === 'benchx') { BENCH.el.className = ''; if (!G.noLock) Game.lock(); return; }
    return a0.apply(this, arguments);
  }; }
{ const st = document.createElement('style'); st.textContent = `
#bench{position:fixed;z-index:46;right:24px;top:110px;width:250px;padding:12px 14px;background:rgba(10,12,18,.9);box-shadow:inset 0 0 0 1px rgba(255,70,85,.5);font-family:var(--hd);color:var(--hueso);display:none}#bench.on{display:block}
#bench small{display:block;font:700 10px var(--hd);letter-spacing:.2em;color:var(--rojo)}#bench>b{font:400 34px var(--dp)}#bench i{display:block;height:3px;background:rgba(255,255,255,.1);margin:4px 0 6px}#bench i u{display:block;height:100%;background:var(--rojo)}#bench em{font:600 11px var(--bd);font-style:normal;color:var(--gris)}
#bench.done{width:340px;top:50%;right:50%;transform:translate(50%,-50%);padding:18px 20px}.bn-n{display:flex;gap:10px;margin:12px 0}.bn-n span{flex:1;display:flex;flex-direction:column;font:700 10px var(--hd);letter-spacing:.14em;color:var(--gris)}.bn-n b{font:400 38px/1 var(--dp);color:#fff}
#bench p{font:600 13px var(--bd);color:#c3cbd4;margin:0 0 12px}.bn-b{display:flex;gap:8px}.bn-b button{flex:1;height:34px;border:0;cursor:pointer;font:700 12px var(--hd);letter-spacing:.16em;background:#2a313c;color:var(--hueso)}.bn-b button[data-act=benchq]{background:var(--rojo);color:#141414}
.ig-bn{display:flex;align-items:center;gap:14px}.ig-bn span{font:600 12.5px var(--bd);color:var(--gris)}.ig-bn b{color:#fff}
`; document.head.appendChild(st); }
