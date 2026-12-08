/* ===== Campo de tiro (fase 6) · interfaz: zona en la que estás, aviso de F, marcador de cada prueba con cuenta atrás,
   tarjeta de resultados con récord, panel de ajustes (K) y números de daño con la zona del impacto (cabeza, torso, piernas) ===== */
const RGUI = {
  open: false, el: null, last: {},
  css: `
#rg{position:absolute;inset:0;pointer-events:none;font-family:var(--bd,"Rajdhani",system-ui,sans-serif);color:var(--paper,var(--hueso));z-index:4}
#rgzone{position:absolute;left:50%;top:72px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:var(--ink,var(--fondo-2));padding:5px 16px 5px 10px;box-shadow:4px 4px 0 rgba(8,13,19,.55);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);white-space:nowrap}
#rgzone b{font:400 22px/1 var(--dp,Impact);letter-spacing:.08em;color:var(--yel,var(--rojo))}#rgzone span{font-weight:600;font-size:14px;letter-spacing:.04em}#rgzone em{font-style:normal;font:400 15px var(--dp,Impact);letter-spacing:.1em;color:var(--pnk,#ff4fa3)}
#rgprompt{position:absolute;left:50%;top:56%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;opacity:0;transition:opacity .12s}#rgprompt.on{opacity:1}
#rgprompt kbd{font:400 24px/1 var(--dp,Impact);background:var(--yel,var(--rojo));color:var(--ink,var(--fondo-2));padding:4px 10px 2px;box-shadow:inset 0 0 0 2px var(--ink,var(--fondo-2)),3px 3px 0 var(--ink,var(--fondo-2))}
#rgprompt span{font:400 22px/1 var(--dp,Impact);letter-spacing:.08em;-webkit-text-stroke:4px var(--ink,var(--fondo-2));paint-order:stroke fill;text-shadow:3px 3px 0 var(--ink,var(--fondo-2))}
#rgdrill{position:absolute;left:50%;top:70px;transform:translateX(-50%);min-width:300px;text-align:center;background:var(--ink,var(--fondo-2));border-bottom:4px solid var(--yel,var(--rojo));padding:6px 22px 8px;box-shadow:6px 6px 0 rgba(8,13,19,.55);display:none}
#rgdrill.on{display:block}#rgdrill small{display:block;font:400 17px var(--dp,Impact);letter-spacing:.16em;color:var(--pnk,#ff4fa3)}#rgdrill b{display:inline-block;font:400 52px/1 var(--dp,Impact);letter-spacing:.04em;color:var(--paper,var(--hueso))}
#rgdrill i{display:inline-block;font:400 34px/1 var(--dp,Impact);color:var(--yel,var(--rojo));margin-left:18px;font-style:normal;vertical-align:6px}#rgdrill i.low{color:var(--red,var(--rojo))}#rgdrill em{display:block;font-style:normal;font-weight:600;font-size:14px;letter-spacing:.06em;color:var(--mut,var(--gris))}
#rgcount{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:400 140px/1 var(--dp,Impact);color:var(--yel,var(--rojo));-webkit-text-stroke:8px var(--ink,var(--fondo-2));paint-order:stroke fill;text-shadow:8px 8px 0 var(--ink,var(--fondo-2));display:none}
#rgcount.on{display:block;animation:rgpop .35s both}@keyframes rgpop{0%{transform:translate(-50%,-50%) scale(1.6);opacity:0}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}
#rgres{position:absolute;left:2.4vw;top:300px;width:min(360px,34vw);background:var(--paper,var(--hueso));color:var(--ink,var(--fondo-2));box-shadow:inset 0 0 0 4px var(--ink,var(--fondo-2)),9px 9px 0 rgba(8,13,19,.6);padding:16px 20px 14px;display:none;transform:rotate(-1.2deg)}
#rgres.on{display:block;animation:rgin .3s both}@keyframes rgin{0%{transform:translateX(-40px) rotate(-1.2deg);opacity:0}100%{transform:none rotate(-1.2deg);opacity:1}}
#rgres h4{font:400 40px/1 var(--dp,Impact);letter-spacing:.04em;margin:0}#rgres.win h4{color:#1f8a3a}#rgres.loss h4{color:var(--red,var(--rojo))}#rgres p{margin:2px 0 10px;font-weight:700;letter-spacing:.06em;font-size:14px;text-transform:uppercase;color:#5b4f6b}
#rgres table{width:100%;border-collapse:collapse}#rgres td{padding:4px 0;border-top:2px dashed rgba(15,25,35,.18);font-weight:700;font-size:16px}#rgres td:last-child{text-align:right;font:400 22px var(--dp,Impact)}
#rgres .rgRec{position:absolute;right:-10px;top:-14px;background:var(--red,var(--rojo));color:var(--paper,var(--hueso));font:400 22px/1 var(--dp,Impact);padding:6px 12px 4px;transform:rotate(6deg);box-shadow:3px 3px 0 var(--ink,var(--fondo-2))}
#rgpanel{position:fixed;inset:0;display:none;place-items:center;background:rgba(8,13,19,.55);pointer-events:auto;z-index:30}#rgpanel.on{display:grid}
#rgpanel .rgP{width:min(980px,94vw);max-height:90vh;overflow:auto;background:var(--panel,rgba(17,24,35,.95));border:3px solid var(--ink,var(--fondo-2));box-shadow:inset 0 0 0 2px rgba(236,232,225,.08),12px 12px 0 rgba(8,13,19,.6);padding:18px 24px 20px}
#rgpanel .rgH{display:flex;align-items:center;gap:14px;border-bottom:3px solid var(--yel,var(--rojo));padding-bottom:10px;margin-bottom:12px}#rgpanel .rgH b{font:400 44px/1 var(--dp,Impact);letter-spacing:.05em}#rgpanel .rgH .rgK{font:900 16px var(--jp,sans-serif);color:var(--pnk,#ff4fa3);letter-spacing:.14em}
#rgpanel .rgH button{margin-left:auto;font:400 20px var(--dp,Impact);letter-spacing:.1em;background:var(--paper,var(--hueso));color:var(--ink,var(--fondo-2));padding:6px 14px;box-shadow:inset 0 0 0 2px var(--ink,var(--fondo-2))}#rgpanel .rgH button:hover{background:var(--red,var(--rojo));color:var(--paper,var(--hueso))}
#rgpanel .rgG{display:grid;grid-template-columns:1fr 1fr;gap:12px 22px}#rgpanel h5{font:600 14px var(--hd,sans-serif);letter-spacing:.2em;color:var(--yel,var(--rojo));margin:4px 0 6px;text-transform:uppercase}
#rgpanel .rgR{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid rgba(236,232,225,.1);font-weight:600;font-size:15px}
#rgpanel .rgT{font:400 18px var(--dp,Impact);letter-spacing:.1em;min-width:64px;padding:4px 10px;background:rgba(236,232,225,.08);box-shadow:inset 0 0 0 2px rgba(236,232,225,.25);color:var(--paper,var(--hueso))}#rgpanel .rgT.on{background:var(--yel,var(--rojo));color:var(--ink,var(--fondo-2));box-shadow:inset 0 0 0 2px var(--ink,var(--fondo-2))}
#rgpanel input[type=range]{width:150px;accent-color:var(--rojo)}#rgpanel output{font:400 18px var(--dp,Impact);min-width:44px;text-align:right;color:var(--yel,var(--rojo))}
#rgpanel .rgS{display:flex;gap:6px;flex-wrap:wrap}#rgpanel .rgS button,#rgpanel .rgB{font:400 18px var(--dp,Impact);letter-spacing:.08em;padding:6px 12px;background:rgba(236,232,225,.07);box-shadow:inset 0 0 0 2px rgba(236,232,225,.2);color:var(--paper,var(--hueso))}
#rgpanel .rgS button.rgOn{background:var(--yel,var(--rojo));color:var(--ink,var(--fondo-2))}#rgpanel .rgS button:hover,#rgpanel .rgB:hover{background:rgba(255,70,85,.25)}#rgpanel .rgB.go{background:var(--org,var(--rojo-2));color:var(--ink,var(--fondo-2))}#rgpanel .rgB.x{background:var(--red,var(--rojo))}
#rgpanel .rgTP{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#rgpanel .rgTP button{text-align:left;padding:8px 10px}#rgpanel .rgTP small{display:block;font:900 11px var(--jp,sans-serif);color:var(--pnk,#ff4fa3);letter-spacing:.12em}
#rgpanel table{width:100%;border-collapse:collapse;font-size:14px}#rgpanel th{font:600 12px var(--hd,sans-serif);letter-spacing:.16em;color:var(--mut,var(--gris));text-align:left;padding:3px 0}#rgpanel td{padding:4px 0;border-top:1px solid rgba(236,232,225,.1);font-weight:600}#rgpanel td b{font:400 18px var(--dp,Impact);color:var(--yel,var(--rojo));font-weight:400}
#rgpanel .rgN{font-size:12.5px;color:var(--mut,var(--gris));margin-top:10px}
#dnums .dn i{display:block;font:400 13px/1 var(--dp,Impact);letter-spacing:.14em;font-style:normal;margin-top:-2px;-webkit-text-stroke:2px var(--ink,var(--fondo-2));paint-order:stroke fill}
#dnums .dn.zh{color:#ff4fa3!important}#dnums .dn.zh i{color:#ffd0e8}#dnums .dn.zt{color:var(--rojo)}#dnums .dn.zl{color:var(--cian)}#dnums .dn.kl i{color:var(--paper,var(--hueso))}
`,
  init() {
    if (this.el) return; const hud = $('hud'); if (!hud) return;
    const st = document.createElement('style'); st.id = 'rgcss'; st.textContent = this.css; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'rg';
    el.innerHTML = '<div id="rgzone"></div><div id="rgprompt"><kbd>F</kbd><span></span></div><div id="rgdrill"></div><div id="rgcount"></div><div id="rgres"></div>';
    hud.appendChild(el);
    const pn = this.pn = document.createElement('div'); pn.id = 'rgpanel'; document.body.appendChild(pn);
    pn.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target === pn) this.panel(false); return; } this.act(b.dataset.a, b.dataset.v); });
    pn.addEventListener('input', e => { const t = e.target; if (t.dataset.set === 'botSpeed') { RG.opt.botSpeed = +t.value; RG.save(); const o = t.parentNode.querySelector('output'); if (o) o.textContent = '×' + (+t.value).toFixed(1).replace('.', ','); } });
  },
  reset() { this.init(); this.panel(false); this.last = {}; if (this.el) { this.el.style.display = ''; $('rgres').className = ''; } },
  hideAll() { if (this.el && this.el.style.display !== 'none') this.el.style.display = 'none'; if (this.open) this.panel(false); },
  set(id, html) { if (this.last[id] !== html) { this.last[id] = html; $(id).innerHTML = html; } },
  cls(id, c) { const k = id + '#c'; if (this.last[k] !== c) { this.last[k] = c; $(id).className = c; } },
  // ---------- cada fotograma ----------
  update() {
    if (!this.el) return; if (this.el.style.display === 'none') this.el.style.display = '';
    const d = RG.drill, now = G.now, z = Match.map.callout(Pl.pos.x, Pl.pos.z) || 'Campo de tiro', o = RG.opt, R = RG.rec;
    // aviso de F
    const pr = RG.prompt(); if (pr) $('rgprompt').querySelector('span').textContent = pr; this.cls('rgprompt', pr ? 'on' : '');
    // cuenta atrás de las pruebas
    if (d && d.phase === 'count') { const n = Math.ceil(d.t0 - now); this.set('rgcount', n > 0 ? String(n) : '¡YA!'); if (this.last.cn !== n) { this.last.cn = n; this.cls('rgcount', ''); void $('rgcount').offsetWidth; this.cls('rgcount', 'on'); if (n > 0) Snd.tick(); } }
    else { this.cls('rgcount', ''); this.last.cn = null; }
    // marcador de la prueba en curso o, si no hay, la zona
    if (d) {
      let h = '';
      if (d.kind === 'prec') { const left = d.phase === 'count' ? d.time : Math.max(0, d.time - (now - d.t0)), shots = Math.max(1, P.stats.shots - d.shots0); h = `<small>PRECISIÓN · ${RG.DIFF[d.diff]}</small><b>${String(d.kills).padStart(2, '0')} / ${d.need}</b><i class="${left < 6 ? 'low' : ''}">${RG.fmt(left)}</i><em>${d.phase === 'count' ? 'prepárate' : 'precisión ' + Math.round(Math.min(1, d.hitShots / shots) * 100) + ' % · cabeza ' + d.head}</em>`; }
      else if (d.kind === 'refl') { const avg = d.react.length ? Math.round(d.react.reduce((a, b) => a + b, 0) / d.react.length * 1000) : 0; h = `<small>REFLEJOS · ${RG.DIFF[d.diff]}</small><b>${d.hits} / ${d.n}</b><i>${d.i}/${d.n}</i><em>${d.phase === 'count' ? 'mira a la galería' : 'reacción media ' + (avg ? avg + ' ms' : '—') + ' · fallos ' + d.miss}</em>`; }
      else { const atk = d.kind === 'atk', c = Tac.core, alive = RG.bots().filter(b => b.alive && b.prac).length;
        const t = d.phase === 'count' ? 0 : d.planted ? Math.max(0, Tac.t) : atk ? Math.max(0, d.limit - now) : 0;
        const goal = d.phase === 'count' ? 'prepárate' : d.planted ? (atk ? 'aguanta hasta que explote' : 'desactívalo: F junto al núcleo') : atk ? (c.holder === Pl ? 'planta en A (F o clic con el núcleo en la mano: 4)' : 'recoge el núcleo') : 'no dejes que planten';
        h = `<small>${atk ? 'ATAQUE' : 'DEFENSA'} · ${RG.DIFF[d.diff]}</small><b>${alive} ${alive === 1 ? 'BOT' : 'BOTS'}</b>${t ? `<i class="${t < 8 ? 'low' : ''}">${RG.fmt(t)}</i>` : ''}<em>${goal}</em>`; }
      this.set('rgdrill', h); this.cls('rgdrill', 'on'); $('rgzone').style.display = 'none';
    } else if (RG.pk.run) {
      const t = now - RG.pk.t0; this.set('rgdrill', `<small>PARKOUR</small><b>${RG.fmt(t)}</b><i>${RG.pk.cp}/4</i><em>récord ${R.pk ? RG.fmt(R.pk) : '—'} · no toques el suelo</em>`); this.cls('rgdrill', 'on'); $('rgzone').style.display = 'none';
    } else {
      this.cls('rgdrill', ''); $('rgzone').style.display = '';
      const g = RG.gs, n = z.toLowerCase(); let info = '';
      if (n === 'galería') info = g.hit ? `${g.hit} impactos · ${Math.round(g.head / g.hit * 100)} % cabeza · ${g.down} derribos · móviles ×${o.botSpeed.toFixed(1).replace('.', ',')}` : 'dianas a 10, 20, 30 y 50 m · fijas y móviles';
      else if (n === 'armería') info = 'mira un arma y pulsa F · escudos a la izquierda';
      else if (n === 'arena' || n === 'balcón' || n === 'sitio b') info = `bots disparan: ${o.fire ? 'SÍ' : 'NO'} · velocidad ×${o.botSpeed.toFixed(1).replace('.', ',')} · hitboxes: ${o.hitbox ? 'SÍ' : 'NO'}`;
      else if (n === 'retroceso') info = 'marcas a 5, 10 y 15 m · apunta a la cruz roja';
      else if (n === 'parkour') info = RG.pk.armed ? 'sube los escalones para empezar' : `récord ${R.pk ? RG.fmt(R.pk) : '—'} · empieza en la SALIDA`;
      else info = 'consolas de ataque y defensa junto a la puerta';
      this.set('rgzone', `<b>${esc(z.toUpperCase())}</b><span>${info}</span><em>K · AJUSTES</em>`);
    }
    // resultados
    const r = RG.result;
    if (r && now - r.t < 7) { this.set('rgres', `${r.rec ? '<div class="rgRec">¡RÉCORD!</div>' : ''}<h4>${esc(r.title)}</h4><p>${esc(r.sub)}</p><table>${r.rows.map(q => `<tr><td>${esc(String(q[0]))}</td><td>${esc(String(q[1]))}</td></tr>`).join('')}</table>`); this.cls('rgres', 'on ' + (r.win ? 'win' : 'loss')); }
    else this.cls('rgres', '');
  },
  // ---------- panel de ajustes (K) ----------
  panel(open) {
    this.init(); if (!this.pn) return; if (open && !(RG.on && Tac.on && Tac.mode.range && G.state === 'playing')) return;
    if (this.open === open) { if (open) this.render(); return; } this.open = open; G.uiOpen = open; this.pn.classList.toggle('on', open);
    if (open) { this.render(); Input.keys = {}; Input.lmb = Input.rmb = false; if (Game.locked()) document.exitPointerLock(); Snd.ui(); }
    else if (G.state === 'playing' && !G.noLock) Game.lock();
  },
  render() {
    const o = RG.opt, R = RG.rec, d = RG.drill, tg = (k, lab, sub) => `<div class="rgR"><span>${lab}${sub ? `<br><small style="color:var(--mut,var(--gris));font-weight:500">${sub}</small>` : ''}</span><button class="rgT ${o[k] ? 'on' : ''}" data-a="tg" data-v="${k}">${o[k] ? 'SÍ' : 'NO'}</button></div>`;
    const recs = [0, 1, 2].map(i => { const p = R.prec[i], f = R.refl[i]; return `<tr><td>${RG.DIFF[i]}</td><td>${p ? `<b>${p.s}</b> · ${p.k} bajas · ${p.a} %` : '—'}</td><td>${f ? `<b>${f.s}</b> · ${f.r} ms` : '—'}</td><td>${R.atk[i] || 0} / ${R.def[i] || 0}</td></tr>`; }).join('');
    this.pn.innerHTML = `<div class="rgP"><div class="rgH"><b>AJUSTES DEL CAMPO</b><span class="rgK">トレーニング</span><button data-a="close">✕ CERRAR (K)</button></div>
      <div class="rgG"><div>
        <h5>Bots</h5>
        <div class="rgR"><span>Velocidad de los bots y dianas móviles</span><span><input type="range" min="0.5" max="2" step="0.1" value="${o.botSpeed}" data-set="botSpeed"> <output>×${o.botSpeed.toFixed(1).replace('.', ',')}</output></span></div>
        ${tg('fire', 'Los bots de la arena disparan', 'te devuelven los disparos si te ven')}
        ${tg('hitbox', 'Mostrar hitboxes', 'cabeza rosa · torso amarillo · piernas cian')}
        <h5>Armas y habilidades</h5>
        ${tg('infAmmo', 'Munición infinita', 'el cargador no se vacía nunca')}
        ${tg('nocd', 'Habilidades sin enfriamiento', 'las cargas ya son ilimitadas en el campo')}
        <h5>Dificultad de las pruebas</h5>
        <div class="rgS">${RG.DIFF.map((n, i) => `<button class="${o.diff === i ? 'rgOn' : ''}" data-a="diff" data-v="${i}" ${d ? 'disabled' : ''}>${n}</button>`).join('')}</div>
      </div><div>
        <h5>Teletransporte</h5>
        <div class="rgTP">${RG.TP.map(t => `<button class="rgB" data-a="tp" data-v="${t.id}">${t.n.toUpperCase()}<small>${t.k}</small></button>`).join('')}</div>
        <h5>Pruebas</h5>
        <div class="rgS">${d ? `<button class="rgB x" data-a="cancel">CANCELAR LA PRUEBA</button>` : ['prec:PRECISIÓN', 'refl:REFLEJOS', 'atk:ATAQUE', 'def:DEFENSA', 'pk:PARKOUR'].map(s => { const [k, n] = s.split(':'); return `<button class="rgB go" data-a="drill" data-v="${k}">${n}</button>`; }).join('')}</div>
        <h5>Récords</h5>
        <table><tr><th>Nivel</th><th>Precisión</th><th>Reflejos</th><th>Ataque / defensa</th></tr>${recs}<tr><td>Parkour</td><td colspan="3">${R.pk ? `<b>${RG.fmt(R.pk)}</b>` : '—'}</td></tr></table>
        <p class="rgN">Armería: mira un arma de la pared y pulsa F. Consolas: F en cada zona. Los récords se guardan en este navegador.</p>
      </div></div></div>`;
  },
  act(a, v) {
    const o = RG.opt;
    if (a === 'close') return this.panel(false);
    if (a === 'tg') { o[v] = !o[v]; RG.save(); Snd.ui(); return this.render(); }
    if (a === 'diff') { if (RG.drill) return Snd.deny(); o.diff = +v; RG.save(); RG.screensAll(); Snd.ui(); return this.render(); }
    if (a === 'tp') { this.panel(false); return RG.tp(v); }
    if (a === 'cancel') { RG.drillEnd('cancel'); return this.render(); }
    if (a === 'drill') { this.panel(false); if (v === 'prec') RG.precStart(); else if (v === 'refl') RG.reflStart(); else if (v === 'pk') RG.tp('parkour'); else RG.siteStart(v); }
  },
};
// con el panel abierto, K y Esc lo cierran y el resto de teclas no mueven al jugador
addEventListener('keydown', e => {
  if (!RGUI.open) return; if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape' && e.code !== 'KeyK') return;
  e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyK') { e.preventDefault(); RGUI.panel(false); }
}, true);
// números de daño con la zona (solo en el campo de tiro)
{
  const dn = HUD.dmgNum; HUD.dmgNum = function (x, y, z, n, head, kill, info) {
    const r = dn.apply(this, arguments);
    if (Tac.on && Tac.mode && Tac.mode.range && info) { const it = this.nums[this.nums.length - 1]; if (it && it.e) { it.e.classList.add(info.head ? 'zh' : info.leg ? 'zl' : 'zt'); it.e.insertAdjacentHTML('beforeend', '<i>' + (info.head ? 'CABEZA' : info.leg ? 'PIERNAS' : 'TORSO') + '</i>'); } }
    return r;
  };
  // en el campo no salen medallas, puntos ni registro de bajas: solo los números de daño y el marcador de impacto
  for (const k of ['pop', 'medal', 'feed']) { const f = HUD[k]; HUD[k] = function () { if (Tac.on && Tac.mode && Tac.mode.range) return; return f.apply(this, arguments); }; }
  const hu = HUD.update; HUD.update = function (dt) { const r = hu.apply(this, arguments); if (RG.on && Tac.on && Tac.mode && Tac.mode.range && G.state === 'playing') RGUI.update(dt); else if (RGUI.el) RGUI.hideAll(); return r; };
}
