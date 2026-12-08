/* ===== HUD de combate al estilo de los tácticos actuales =====
   Arriba: retrato (cara del patrocinador) de cada jugador con su barra de vida, aliados a la izquierda y rivales a la
   derecha, y en el centro el reloj entre los dos marcadores con lados en ángulo. Durante la fase de compra, recuadro
   con esquinas: ronda y bando, FASE DE COMPRA y "pulsa B para comprar".
   Abajo: vida con su escudo a la izquierda, las habilidades (icono, barra trapezoidal que se llena de verde azulado
   cuando hay carga, tecla debajo y la definitiva con sus rombos de puntos) y la munición a la derecha, unidos por
   líneas finas. A la derecha de la pantalla, la lista de armas que llevas (número, icono, nombre y aspecto) con la
   activa resaltada; se enciende al cambiar y luego se queda tenue. Las caras salen del arte de los patrocinadores. */
const AGIMG = {
  cara: id => `assets/agentes/${id}_cara.webp`, arte: id => `assets/agentes/${id}_arte.webp`, poster: id => `assets/agentes/${id}_poster.webp`,
  ok: { zenit: 1, marea: 1, vertex: 1, kobalt: 1, halo: 1, ascua: 1, lince: 1, ferro: 1 },
  // punto de enfoque (x %, y %) de cada personaje en cada imagen: la cara queda entera y con aire por encima en cualquier marco
  F: {
    cara: { zenit: [52, 42], marea: [50, 40], vertex: [50, 42], kobalt: [50, 40], halo: [50, 38], ascua: [50, 40], lince: [50, 40], ferro: [50, 42] },
    arte: { zenit: [50, 21], marea: [50, 18], vertex: [45, 19], kobalt: [45, 15], halo: [48, 13], ascua: [53, 16], lince: [51, 18], ferro: [48, 19] },
    poster: { zenit: [57, 20], marea: [40, 22], vertex: [39, 28], kobalt: [42, 30], halo: [55, 24], ascua: [48, 26], lince: [56, 30], ferro: [34, 26] },
  },
  pos(k, id) { const f = (this.F[k] || {})[id] || [50, 40]; return f[0] + '% ' + f[1] + '%'; },
  face(id, cls) { return `<span class="fimg ${cls || ''}"><img src="${this.cara(id)}" alt="" draggable="false" style="object-position:${this.pos('cara', id)}"></span>`; },
  art(id) { return `<img src="${this.arte(id)}" alt="" draggable="false" style="object-position:${this.pos('arte', id)}">`; },
};
// los retratos de todo el juego pasan a ser las caras del arte nuevo
{ const a0 = agentArt; agentArt = function (a, big) { if (!a || !AGIMG.ok[a.id]) return a0.apply(this, arguments); return big ? `<span class="agart face big" style="--c:${hex6(a.col)}">${AGIMG.art(a.id)}</span>` : `<span class="agart face" style="--c:${hex6(a.col)}">${AGIMG.face(a.id, 'in')}</span>`; }; }
const HV = {
  el: null, last: {}, swapT: 0,
  build() {
    let h = $('hv'); if (!h) { h = document.createElement('div'); h.id = 'hv'; $('hud').appendChild(h); }
    const mine = G.soldiers.filter(s => s.team === Pl.team), th = G.soldiers.filter(s => s.team !== Pl.team);
    const port = (s, en) => { const a = D.agentById[s.agent] || D.agents[0]; return `<div class="ht-p ${en ? 'en' : 'al'}${s.isPlayer ? ' me' : ''}" id="hvp${s.id}" style="--c:${hex6(a.col)}">${AGIMG.face(a.id)}<i class="hv-hp"><u></u></i><s></s></div>`; };
    const ag = D.agentById[Pl.agent] || D.agents[0];
    const abs = ag.ab.map(ab => ab.key === 'X'
      ? `<div class="hv-ab ult" id="hva${ab.key}"><div class="hv-ai">${abIcon(ab.kind)}</div><div class="hv-up">${Array.from({ length: ab.pts || 6 }, () => '<i></i>').join('')}</div><kbd>${ab.key}</kbd></div>`
      : `<div class="hv-ab" id="hva${ab.key}"><div class="hv-ai">${abIcon(ab.kind)}<b class="hv-cd"></b></div><div class="hv-dots"></div><div class="hv-bar"><u></u></div><kbd>${ab.key}</kbd></div>`).join('');
    h.style.setProperty('--sc', hex6(ag.col));
    h.innerHTML = `
      <div class="ht"><div class="ht-tm al">${mine.map(s => port(s, 0)).join('')}</div>
        <div class="ht-c"><div class="ht-sc al" id="hts0"><b id="hvs0">0</b><small>ALIADOS</small></div><div class="ht-mid"><i class="hv-core"></i><b id="hvt">0:00</b><small id="hvph"></small></div><div class="ht-sc en" id="hts1"><b id="hvs1">0</b><small>RIVALES</small></div></div>
        <div class="ht-tm en">${th.map(s => port(s, 1)).join('')}</div></div>
      <div class="hv-buy" id="hvbuy"><em class="c1"></em><em class="c2"></em><em class="c3"></em><em class="c4"></em><small id="hvbr"></small><b>FASE DE COMPRA</b><span>PULSA <kbd>B</kbd> PARA COMPRAR · <i id="hvbc"></i></span></div>
      <div class="hv-bot"><div class="hv-hpb"><svg class="hv-wg" viewBox="0 0 250 64" preserveAspectRatio="none"><defs><linearGradient id="hvgfl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".9"/></linearGradient></defs><path d="M0 58 H186 L204 40 H262" stroke="url(#hvgfl)"/><path d="M178 16 H230 L240 6"/></svg><span class="hv-sh"><svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/></svg><b id="hvar">0</b></span><b id="hvhp">100</b></div>
        <div class="hv-abs">${abs}</div>
        <div class="hv-amb"><svg class="hv-wg r" viewBox="0 0 250 64" preserveAspectRatio="none"><defs><linearGradient id="hvgfr" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".9"/></linearGradient></defs><path d="M0 58 H186 L204 40 H262" stroke="url(#hvgfr)"/><path d="M178 16 H230 L240 6"/></svg><b id="hvam">0</b><span id="hvrs">0</span></div></div>
      <div class="hv-wl" id="hvwl"></div>`;
    this.el = h; this.last = {}; this.wkey = '';
  },
  txt(id, v) { if (this.last[id] !== v) { this.last[id] = v; const e = $(id); if (e) e.textContent = v; } },
  weapons() {
    const p = Pl, rows = [], skin = id => { const c = P.weapons[id] && P.weapons[id].camo, k = c && D.camos[c]; return k ? k.name : ''; };
    p.slots.forEach((sl, i) => { if (sl && sl.wid) rows.push({ n: i + 1, icon: Icons.img(sl.wid) || '', name: D.weapons[sl.wid].name, sk: skin(sl.wid), on: p.hand === 'gun' && p.cur === i }); });
    const kn = D.knives && D.knives.find ? (D.knives.find(k => k.id === P.tac.knife) || {}) : {};
    rows.push({ n: 3, icon: HUDT.KNIFE, name: 'CUCHILLO', sk: kn.name || '', on: p.hand === 'knife' });
    if (Tac.core && Tac.core.holder === p) rows.push({ n: 4, icon: HUDT.CORE, name: D.CORE.toUpperCase(), sk: '', on: p.hand === 'core', core: 1 });
    return rows;
  },
  update(dt) {
    if (!G.tacish || !Tac.on || !this.el) return; const p = Pl, m = Tac.mode, ph = Tac.phase, t = Math.max(0, Tac.t);
    // marcador y reloj
    const s0 = Match.scores[p.team], s1 = Match.scores[1 - p.team];
    for (const [i, v] of [[0, s0], [1, s1]]) { const k = 'sc' + i; if (this.last[k] !== undefined && v > this.last[k]) { const e = $('hts' + i); if (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } } this.last[k] = v; }
    this.txt('hvs0', '' + s0); this.txt('hvs1', '' + s1);
    this.txt('hvt', ph === 'planted' ? '' : m.range ? '∞' : Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'));
    this.txt('hvph', ph === 'planted' ? D.CORE.toUpperCase() + ' PLANTADO' : m.range ? 'CAMPO DE TIRO' : 'RONDA ' + Tac.round + (ph === 'buy' ? ' · COMPRA' : ''));
    this.el.classList.toggle('planted', ph === 'planted'); this.el.classList.toggle('low', ph === 'live' && t < 10 && !m.range);
    // retratos: vida, muerto, definitiva lista
    for (const s of G.soldiers) {
      const e = $('hvp' + s.id); if (!e) continue; const st = (s.alive ? Math.ceil(Math.max(0, s.hp) / 5) : -1) + (s.ult >= ((Abil.def(s, 'X') || {}).pts || 99) ? 'u' : '');
      if (e._s !== st) { e._s = st; e.classList.toggle('dead', !s.alive); e.classList.toggle('ult', st.endsWith && st.endsWith('u') && s.team === p.team); e.querySelector('u').style.width = (s.alive ? clamp(s.hp, 0, 100) : 0) + '%'; }
    }
    // cartel de fase de compra
    const bo = ph === 'buy' && p.alive && !m.range && !HUD.buyOpen && !IGM.open; this.el.classList.toggle('buyon', bo);
    if (bo) { this.txt('hvbr', 'RONDA ' + Tac.round + ' · ' + (Tac.side(p.team) === 'atk' ? 'ATACANTES' : 'DEFENSORES')); this.txt('hvbc', '◈ ' + p.cr); }
    // vida, escudo y munición
    this.txt('hvhp', '' + Math.max(0, Math.ceil(p.hp))); this.txt('hvar', '' + Math.ceil(p.armor || 0)); this.el.classList.toggle('noar', !(p.armor > 0)); this.el.classList.toggle('lowhp', p.hp < 35);
    const sl = p.slot && p.slot(), gun = p.hand === 'gun' || !p.hand;
    this.txt('hvam', gun && sl ? '' + sl.ammo : ''); this.txt('hvrs', gun && sl ? '' + sl.reserve : ''); this.el.classList.toggle('noam', !gun);
    this.el.classList.toggle('lowam', gun && sl && sl.st && sl.ammo <= sl.st.mag * 0.25);
    // habilidades
    const ag = D.agentById[p.agent];
    for (const ab of ag.ab) {
      const e = $('hva' + ab.key); if (!e) continue;
      if (ab.key === 'X') { const n = m.range ? ab.pts : p.ult || 0, k = 'u' + n; if (e._k !== k) { e._k = k; e.querySelectorAll('.hv-up i').forEach((d, i) => d.classList.toggle('f', i < n)); e.classList.toggle('rdy', n >= ab.pts); } continue; }
      const n = m.range ? ab.max : p.ch[ab.key] || 0, cl = Abil.cdLeft(p, ab.key), cd = Abil.cd(ab) * (m.range ? 0.25 : 1), rg = ab.key === 'E' && p.eRegenAt ? clamp(1 - (p.eRegenAt - G.now) / Abil.regen(ab), 0, 1) : 0;
      const fill = cl > 0 ? 1 - cl / cd : n > 0 ? 1 : rg, k = n + '|' + Math.ceil(cl) + '|' + Math.round(fill * 40);
      if (e._k !== k) { e._k = k; e.classList.toggle('rdy', n > 0 && !(cl > 0)); e.classList.toggle('cool', cl > 0); e.querySelector('.hv-bar u').style.width = (fill * 100).toFixed(0) + '%'; e.querySelector('.hv-cd').textContent = cl > 0 ? Math.ceil(cl) : '';
        e.querySelector('.hv-dots').innerHTML = ab.max > 1 ? Array.from({ length: ab.max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('') : ''; }
    }
    // lista de armas (derecha)
    const rows = this.weapons(), wk = rows.map(r => r.n + r.name + r.on).join('|');
    if (wk !== this.wkey) { const first = !this.wkey; this.wkey = wk; $('hvwl').innerHTML = rows.map(r => `<div class="hv-w ${r.on ? 'on' : ''} ${r.core ? 'core' : ''}"><div class="hv-wt"><b>${esc(r.name)}</b>${r.sk ? `<small>${esc(r.sk)}</small>` : ''}</div><div class="hv-wi">${r.icon}</div><kbd>${r.n}</kbd></div>`).join(''); if (!first) this.swapT = 2.2; }
    if (this.swapT > 0) this.swapT -= dt; $('hvwl').classList.toggle('lit', this.swapT > 0 || HUD.buyOpen);
  },
};
{ const s0 = HUD.tacSetup; HUD.tacSetup = function () { const r = s0.apply(this, arguments); document.body.classList.toggle('hvon', !!Tac.on); document.body.classList.toggle('hvblur', (P.settings.quality | 0) >= 2); if (Tac.on) HV.build(); return r; }; }
{ const u0 = HUD.update; HUD.update = function (dt) { const r = u0.apply(this, arguments); try { HV.update(dt); } catch (e) { console.warn('hv', e); } return r; }; }
// el cartel antiguo de inicio de ronda no se muestra en la fase de compra (ya está el recuadro nuevo)
{ const r0 = HUD.tacRound; HUD.tacRound = function () { const r = r0.apply(this, arguments); if (Tac.on && Tac.phase === 'buy' && !Tac.mode.range) $('tround').classList.add('hidden'); return r; }; }
{ const st = document.createElement('style'); st.textContent = `
body.hvon #tbar,body.hvon #thp,body.hvon #ammo,body.hvon #ammo.knife,body.hvon #ammo.core,body.hvon #tabs2,body.hvon #tcr,body.hvon #tcore{display:none!important}
#hv{position:absolute;inset:0;pointer-events:none;font-family:var(--hd);color:#f2f4f6}
/* ---- barra superior (marcador) ---- */
#hv{--al:var(--cian);--en:#c3d2e6;--rad:4px;--gl:linear-gradient(180deg,rgba(10,22,42,.78),rgba(6,13,26,.64))}
.ht{position:absolute;left:50%;top:clamp(6px,1.1vh,14px);transform:translateX(-50%);display:flex;align-items:flex-start;gap:.7em;font-size:clamp(11px,1.3vh,16px)}
.ht-tm{display:flex;gap:.3em;padding-top:.2em}.ht-tm.al{flex-direction:row-reverse}
.ht-p{position:relative;width:2.9em}
.ht-p .fimg{width:2.9em;height:2.9em;border-radius:var(--rad);background:var(--gl);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),inset 0 -2px 0 var(--al);transition:filter .3s,opacity .3s}
.ht-p.en .fimg{box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),inset 0 -2px 0 var(--en)}
.ht-p.me .fimg{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.75),inset 0 -2px 0 var(--al)}
.ht-p .hv-hp{display:block;height:3px;margin-top:3px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}.ht-p .hv-hp u{display:block;height:100%;width:100%;background:var(--cian);transition:width .25s}.ht-p.en .hv-hp u{background:#c3d2e6}
.ht-p.dead .fimg{filter:grayscale(1) brightness(.4);opacity:.6}.ht-p.dead .hv-hp{opacity:0}
.ht-p.dead s{position:absolute;left:0;top:0;width:2.9em;height:2.9em;border-radius:var(--rad);background:linear-gradient(135deg,transparent calc(50% - 1px),rgba(220,235,255,.85) calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px))}
.ht-c{display:flex;align-items:stretch;background:var(--gl);border:1px solid rgba(63,208,255,.26);border-radius:var(--rad);box-shadow:0 4px 18px rgba(0,0,0,.35);overflow:hidden}
body.hvblur .ht-c,body.hvblur .ht-p .fimg,body.hvblur .hv-hpb,body.hvblur .hv-amb,body.hvblur .hv-box{-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.ht-sc{position:relative;width:3.7em;border-color:var(--bd);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.25em 0 .35em}
.ht-sc:after{content:"";position:absolute;left:.5em;right:.5em;bottom:0;height:2px;border-radius:2px;background:var(--al)}.ht-sc.en:after{background:var(--en)}
.ht-sc b{font:700 2.05em/1 var(--hd);color:var(--al);font-variant-numeric:tabular-nums}.ht-sc.en b{color:var(--en)}
.ht-sc small{font:700 .52em var(--hd);letter-spacing:.2em;color:rgba(255,255,255,.42);margin-top:.15em}
.ht-sc.pop b{animation:htPop .55s cubic-bezier(.2,1.6,.4,1)}@keyframes htPop{35%{transform:scale(1.45);text-shadow:0 0 14px currentColor}}
.ht-mid{position:relative;min-width:6.6em;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.2em .9em .3em;border-left:1px solid rgba(255,255,255,.07);border-right:1px solid rgba(255,255,255,.07)}
.ht-mid b{font:700 2.55em/1 var(--hd);letter-spacing:.02em;font-variant-numeric:tabular-nums;color:#f4f6f8}
.ht-mid small{font:700 .62em var(--hd);letter-spacing:.24em;color:rgba(255,255,255,.55);margin-top:.15em;white-space:nowrap}
#hv.low .ht-mid b{color:var(--cian);text-shadow:0 0 14px rgba(63,208,255,.7);animation:htLow 1s ease-in-out infinite}@keyframes htLow{50%{opacity:.35}}
#hv.planted .ht-mid{background:rgba(20,70,140,.45)}#hv.planted .ht-mid small{color:#9fdcff}#hv.planted #hvt{display:none}
.hv-core{display:none;width:1.7em;height:1.7em;background:var(--cian);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);animation:hvPl 1s ease-in-out infinite}#hv.planted .hv-core{display:block}@keyframes hvPl{50%{opacity:.4}}
.fimg{display:block;overflow:hidden;position:relative}.fimg img{width:100%;height:100%;object-fit:cover;display:block}
/* ---- recuadro de fase de compra ---- */
.hv-buy{position:absolute;left:50%;top:21%;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;padding:14px 46px 12px;background:linear-gradient(180deg,rgba(20,26,34,.55),rgba(20,26,34,.35))}
#hv.buyon .hv-buy{display:flex;animation:hvIn .35s ease both}@keyframes hvIn{from{opacity:0;transform:translate(-50%,-8px)}}
.hv-buy em{position:absolute;width:12px;height:12px;border:2px solid rgba(255,255,255,.85)}.hv-buy .c1{left:0;top:0;border-right:0;border-bottom:0}.hv-buy .c2{right:0;top:0;border-left:0;border-bottom:0}.hv-buy .c3{left:0;bottom:0;border-right:0;border-top:0}.hv-buy .c4{right:0;bottom:0;border-left:0;border-top:0}
.hv-buy small{font:600 11px var(--hd);letter-spacing:.34em;color:rgba(255,255,255,.6)}
.hv-buy b{font:700 52px/1.05 var(--hd);letter-spacing:.02em;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.35)}
.hv-buy span{display:flex;align-items:center;gap:8px;font:600 12px var(--hd);letter-spacing:.28em;color:rgba(255,255,255,.85)}.hv-buy kbd{display:inline-block;padding:1px 7px;border:1.5px solid rgba(255,255,255,.85);font:700 12px var(--hd);letter-spacing:0}.hv-buy span i{font-style:normal;color:var(--cian);letter-spacing:.1em}
/* ---- barra inferior (vida, habilidades y munición unidas por líneas) en amarillo ---- */
#hv{--y:var(--rojo);--yl:rgba(255,70,85,.7)}
.hv-bot{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:flex-end;gap:14px}
.hv-hpb,.hv-amb{position:relative;display:flex;align-items:center;gap:10px;height:60px;width:240px;padding:0 0 8px}.hv-hpb{justify-content:flex-start;padding-left:34px}.hv-amb{justify-content:flex-end;padding-right:34px}
.hv-wg{position:absolute;left:0;top:0;width:100%;height:100%;fill:none;stroke:var(--yl);stroke-width:1.5;overflow:visible;filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}.hv-wg.r{transform:scaleX(-1)}
.hv-hpb>b{font:600 44px/1 var(--hd);text-shadow:0 2px 8px rgba(0,0,0,.45)}#hv.lowhp .hv-hpb>b{color:#ff6a5c}
.hv-sh{display:flex;align-items:center;gap:3px;opacity:.95}.hv-sh svg{width:22px;height:22px;fill:rgba(255,70,85,.12);stroke:var(--y);stroke-width:1.6}.hv-sh b{font:600 16px var(--hd)}#hv.noar .hv-sh{opacity:.35}
.hv-ln{position:absolute;bottom:4px;height:1.5px;width:150px;background:rgba(255,255,255,.55)}
.hv-ln.l{right:-10px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.6))}.hv-ln.l:after,.hv-ln.r:after{content:"";position:absolute;top:-10px;width:14px;height:1.5px;background:rgba(255,255,255,.6)}
.hv-ln.l:before{content:"";position:absolute;left:-26px;bottom:0;width:30px;height:1.5px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.4));transform-origin:right;transform:rotate(-20deg)}
.hv-ln.r{left:-10px;background:linear-gradient(270deg,transparent,rgba(255,255,255,.6))}
.hv-amb>b{font:600 40px/1 var(--hd);text-shadow:0 2px 8px rgba(0,0,0,.45)}.hv-amb>span{font:600 20px var(--hd);color:rgba(255,255,255,.6);align-self:flex-end;margin-bottom:10px}#hv.lowam .hv-amb>b{color:#ff6a5c}#hv.noam .hv-amb>b,#hv.noam .hv-amb>span{visibility:hidden}
.hv-abs{display:flex;gap:10px;align-items:flex-end}
.hv-ab{position:relative;width:62px;display:flex;flex-direction:column;align-items:center}
.hv-ai{position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center}.hv-ai svg{width:34px;height:34px;fill:none;stroke:#fff;stroke-width:1.4;opacity:.38;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6));transition:opacity .2s}
.hv-ab.rdy .hv-ai svg,.hv-ab.ult.rdy .hv-ai svg{opacity:1}
.hv-cd{position:absolute;font:700 17px var(--hd);text-shadow:0 1px 3px #000}
.hv-dots{display:flex;gap:3px;height:6px;margin:2px 0 2px}.hv-dots i{width:5px;height:5px;transform:rotate(45deg);border:1px solid var(--yl)}.hv-dots i.f{background:var(--y);border-color:var(--y)}
.hv-bar{position:relative;width:60px;height:9px;background:rgba(255,220,120,.22);clip-path:polygon(0 0,100% 0,88% 100%,12% 100%);overflow:hidden}.hv-bar u{position:absolute;left:0;top:0;bottom:0;background:rgba(255,255,255,.55)}
.hv-ab.rdy .hv-bar u{background:var(--y);box-shadow:0 0 10px rgba(255,70,85,.75)}
.hv-ab kbd{margin-top:4px;font:700 10px var(--hd);color:var(--y)}
.hv-ab.ult{width:70px}.hv-up{display:flex;gap:2px;height:13px;align-items:center;margin-top:2px}.hv-up i{width:7px;height:7px;transform:rotate(45deg);border:1px solid rgba(255,255,255,.7)}.hv-up i.f{background:#fff}
.hv-ab.ult.rdy .hv-ai svg{stroke:#ffe27a;filter:drop-shadow(0 0 6px rgba(255,226,122,.8))}.hv-ab.ult.rdy .hv-up i{background:#ffe27a;border-color:#ffe27a}

/* geometría: los números a cada lado sin que las líneas los crucen; líneas blancas y visibles */
.hv-hpb,.hv-amb{height:64px!important;width:250px!important;padding:0 0 12px!important;display:flex!important;align-items:flex-end!important;gap:10px!important}
.hv-hpb{justify-content:flex-end!important;padding-right:84px!important}.hv-amb{justify-content:flex-start!important;padding-left:84px!important}
.hv-hpb>b,.hv-amb>b{line-height:.9!important}.hv-hpb .hv-sh{margin-bottom:6px}.hv-amb>span{margin:0 0 4px!important;align-self:flex-end!important}
.hv-wg{stroke:#fff!important;stroke-width:2!important;stroke-linejoin:round;filter:drop-shadow(0 0 1px rgba(0,0,0,.9)) drop-shadow(0 1px 3px rgba(0,0,0,.6))!important}
.hv-wg path{fill:none}
.hv-sh svg{stroke:#fff!important;fill:rgba(255,255,255,.12)!important}
.hv-ab kbd{color:#fff!important}
#tabs2 .ab.cast,.hv-ab.cast{animation:abCast .45s cubic-bezier(.2,.8,.2,1)}
/* ---- lista de armas ---- */
.hv-wl{position:absolute;right:clamp(12px,1.6vw,32px);bottom:clamp(18px,3.2vh,36px);font-size:clamp(11px,1.3vh,16px);display:flex;flex-direction:column;gap:.7em;align-items:flex-end;opacity:.5;transition:opacity .25s}
.hv-wl.lit{opacity:1}
.hv-w{display:flex;align-items:center;gap:12px;opacity:.55;transition:opacity .2s}.hv-w.on{opacity:1}
.hv-wt{display:flex;flex-direction:column;align-items:flex-end}.hv-wt b{font:700 14px var(--hd);letter-spacing:.1em;text-transform:uppercase}.hv-wt small{font:600 10px var(--hd);letter-spacing:.14em;color:rgba(255,255,255,.6);text-transform:uppercase}
.hv-w.on .hv-wt b{color:#fff}.hv-w:not(.on) .hv-wt{opacity:0;transition:opacity .2s}.hv-wl.lit .hv-w .hv-wt{opacity:1}
.hv-wi{width:96px;height:34px;display:flex;align-items:center;justify-content:flex-end}.hv-wi img{max-height:30px;max-width:96px;filter:brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0,0,0,.6))}.hv-wi svg{max-width:96px;max-height:32px;color:#fff}
.hv-w.core .hv-wi svg{color:var(--rojo)}
.hv-w kbd{width:16px;font:700 11px var(--hd);color:rgba(255,255,255,.75);text-align:center}
.hv-w.on kbd{color:var(--rojo)}.hv-w.on .hv-wi img{filter:brightness(0) invert(1) drop-shadow(0 0 5px rgba(255,70,85,.7))}
/* retratos de todo el juego: caras del arte nuevo */
.agart.face{display:inline-block;overflow:hidden;background:var(--c)}.agart.face img{width:100%;height:100%;object-fit:cover;display:block}
`; document.head.appendChild(st); }
{ const u0 = Abil.use; Abil.use = function (s, key) { const ok = u0.apply(this, arguments); if (ok && s && s.isPlayer) { const e = $('hva' + key); if (e) { e.classList.remove('cast'); void e.offsetWidth; e.classList.add('cast'); } } return ok; }; }
// ---------- patrocinadores: el arte nuevo de cada personaje en la galería y en la ficha ----------
{ const c0 = SPX.card.bind(SPX); SPX.card = function (a, i) { const h = c0(a, i); if (!AGIMG.ok[a.id]) return h; return h.replace(/<div class="ch">[\s\S]*?<\/div><div class="sweep">/, `<div class="ch art">${AGIMG.art(a.id)}</div><div class="sweep">`); }; }
{ const d0 = SPX.detail; SPX.detail = function (id) { const h = d0.apply(this, arguments), a = D.agentById[id] || D.agents[0]; if (!AGIMG.ok[a.id]) return h; const an = SPX._an !== a.id ? ' anim' : ''; SPX._an = a.id;
    return h.replace('<div class="spx-drag" id="spxdrag"></div>', `<div class="spx-pst${an}"><img class="bg" src="${AGIMG.poster(a.id)}" alt=""><img class="fg" src="${AGIMG.arte(a.id)}" alt="" draggable="false" style="object-position:${AGIMG.pos('arte', a.id)}"></div>`).replace('<aside class="spx-info">', `<aside class="spx-info${an}">`)
      .replace(/<h4>HABILIDADES<\/h4>[\s\S]*?(?=<h4>ATUENDOS<\/h4>)/, `<h4>HABILIDADES</h4>${ABC.block(a)}`); }; }
{ const s0 = SPX.stage; SPX.stage = function (id) { const a = D.agentById[id] || D.agents[0]; if (!AGIMG.ok[a.id]) return s0.apply(this, arguments); Stage.clear(); if (Stage.kind === 'home') Stage.leaveHome(); Stage.kind = 'sp'; Stage.rig = null; this.key = null; Stage.scene.background = this.bgTex(a); Stage.scene.fog = null; Stage.scene.children.forEach(o => { if (o !== Stage.holder && !o.isLight && o.visible && !(o.parent === Stage.scene && o.type === 'Object3D')) { o.userData.spHid = 1; o.visible = false; } }); }; }
{ const st = document.createElement('style'); st.textContent = `
.spx-card .ch.art{position:absolute!important;inset:0!important;width:auto!important;height:auto!important;transform:none!important;overflow:hidden;margin:0!important}.spx-card .ch.art img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block;transition:transform .5s cubic-bezier(.2,.8,.2,1),filter .3s}
.spx-card:hover .ch.art img{transform:scale(1.05)}.spx-card.lock .ch.art img{filter:grayscale(.85) brightness(.55)}
.spx-card .ch.art:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(5,6,10,.92))}
.spx-big{position:absolute;left:50%;top:0;bottom:0;transform:translateX(-50%);aspect-ratio:0.36;max-width:46%;animation:spBig .5s cubic-bezier(.2,.8,.2,1) both}
.spx-big img{width:100%;height:100%;object-fit:cover;object-position:50% 10%;display:block;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent),linear-gradient(180deg,#000 80%,transparent);-webkit-mask-composite:source-in;mask-composite:intersect}
@keyframes spBig{from{opacity:0;transform:translate(-50%,16px)}}
`; document.head.appendChild(st); }
// ---------- selección de patrocinador: arte grande en el centro, equipo a la izquierda y fila de caras abajo ----------
{ const r0 = AgentSel.render; AgentSel.render = function (light) {
    Spons.st(); if (!this.sel || !D.agentById[this.sel]) this.sel = P.tac.agent;
    const a = D.agentById[this.sel] || D.agents[0]; if (!AGIMG.ok[a.id]) return r0.apply(this, arguments);
    const el = $('agsel'), md = D.modes[P.sel.mode], own = Spons.owned(a.id);
    const mates = Array.from({ length: this.half }, (_, i) => { const ag = D.agentById[this.ro.agents[i] || (i === 0 ? this.sel : null)], lk = i === 0 ? this.locked : !!this.ro.agents[i]; return `<div class="as-m ${lk ? 'lk' : ''} ${i === 0 ? 'me' : ''}" style="--c:${ag ? hex6(ag.col) : '#333'}"><span class="as-mf">${ag ? AGIMG.face(ag.id) : '<i>?</i>'}</span><div><b>${esc(this.ro.names[i])}</b><small>${ag ? esc(ag.short) + (lk ? ' · LISTO' : '') : 'Eligiendo…'}</small></div></div>`; }).join('');
    el.classList.add('spmode', 'asv');
    if (light && this._built && this._bs === this.sel + '|' + this.locked) { el.querySelector('.as-t').textContent = Math.max(0, Math.ceil(this.t)); el.querySelector('.as-team').innerHTML = mates; return; }
    this._built = true; this._bs = this.sel + '|' + this.locked;
    const tiles = D.agents.map(x => { const o = Spons.owned(x.id); return `<button class="as-tile ${x.id === this.sel ? 'sel' : ''} ${o ? '' : 'lock'}" data-act="agent" data-id="${x.id}" style="--c:${hex6(x.col)}" title="${esc(x.name)}">${AGIMG.face(x.id)}${o ? '' : '<em>◈ ' + x.price + '</em>'}</button>`; }).join('');
    el.innerHTML = `<div class="as-bg" style="--c:${hex6(a.col)};--c2:${hex6(a.col2)}"></div><div class="as-art">${AGIMG.art(a.id)}</div>
      <div class="as-top"><small>${esc(md.name.toUpperCase())} · ELIGE PATROCINADOR</small><b class="as-t">${Math.max(0, Math.ceil(this.t))}</b></div>
      <div class="as-team">${mates}</div>
      <div class="as-info" style="--c:${hex6(a.col)}"><small>${esc(SPX.KANA[a.id] || '')}</small><h1>${esc(a.short)}</h1><b>${esc(a.slogan)}</b><p>${esc(SPX.LORE[a.id] || a.sub || '')}</p>
        ${ABC.block(a, 1)}</div>
      <div class="as-pick"><div class="as-tiles">${tiles}</div><button class="lockin as-lock ${this.locked ? 'done' : ''}" data-act="lockin" ${own ? '' : 'disabled'}>${this.locked ? 'LISTO' : own ? 'CONFIRMAR' : 'BLOQUEADO'}</button></div>`;
  }; }
{ const st = document.createElement('style'); st.textContent = `
#agsel.asv{background:#07080c}
.as-bg{position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 45%,color-mix(in srgb,var(--c) 45%,transparent),transparent 70%),linear-gradient(180deg,#0b0d14,#06070b);transition:background .4s}
.as-bg:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(-66deg,rgba(255,255,255,.025) 0 2px,transparent 2px 22px)}
.as-art{position:absolute;left:50%;top:0;bottom:0;transform:translateX(-50%);height:100%;aspect-ratio:.36;animation:asIn .45s cubic-bezier(.2,.8,.2,1) both}
.as-art img{width:100%;height:100%;object-fit:cover;object-position:50% 8%;-webkit-mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent);mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent)}
@keyframes asIn{from{opacity:0;transform:translate(-50%,14px)}}
.as-top{position:absolute;left:50%;top:14px;transform:translateX(-50%);text-align:center;font-family:var(--hd);z-index:2}.as-top small{display:block;font:700 12px var(--hd);letter-spacing:.3em;color:rgba(255,255,255,.7)}.as-top b{font:600 44px/1 var(--hd);color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.5)}
.as-team{position:absolute;left:28px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:8px;z-index:2}
.as-m{display:flex;align-items:center;gap:10px;width:250px;padding:6px 10px 6px 6px;background:rgba(10,12,18,.7);box-shadow:inset 3px 0 0 rgba(255,255,255,.15);font-family:var(--hd);color:var(--hueso)}
.as-m.lk{box-shadow:inset 3px 0 0 var(--c)}.as-m.me{background:rgba(20,24,34,.85)}
.as-mf{width:46px;height:46px;overflow:hidden;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center}.as-mf img{width:100%;height:100%;object-fit:cover}.as-mf i{font:700 22px var(--hd);font-style:normal;color:#5d6673}
.as-m b{display:block;font:700 15px var(--hd);letter-spacing:.04em}.as-m small{font:600 11px var(--hd);letter-spacing:.12em;color:var(--gris);text-transform:uppercase}.as-m.lk small{color:var(--c)}
.as-info{position:absolute;right:48px;top:18%;width:min(380px,28vw);font-family:var(--hd);color:#fff;z-index:2}
.as-info small{font:700 13px var(--hd);letter-spacing:.3em;color:var(--c)}.as-info h1{margin:2px 0;font:400 clamp(56px,8vw,96px)/.95 var(--dp);letter-spacing:.03em;text-shadow:0 4px 24px rgba(0,0,0,.5)}.as-info>b{display:block;font:700 15px var(--hd);letter-spacing:.3em;color:var(--c)}
.as-info p{font:500 13.5px/1.5 var(--bd);color:#c3cbd4;margin:12px 0 18px}
.as-abs{display:flex;flex-direction:column;gap:8px}.as-ab{display:flex;align-items:center;gap:10px;padding:8px 10px;background:rgba(10,12,18,.65);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.as-ab svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.5}.as-ab kbd{font:700 11px var(--hd);padding:1px 6px;background:rgba(255,255,255,.12)}.as-ab span{font:700 14px var(--hd);letter-spacing:.08em;text-transform:uppercase}
.as-pick{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:12px;z-index:3}
.as-tiles{display:flex;gap:6px}
.as-tile{position:relative;width:68px;height:68px;border:0;padding:0;cursor:pointer;background:#111;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15);transition:transform .15s,box-shadow .15s}
.as-tile img{width:100%;height:100%;object-fit:cover;display:block;transition:filter .2s}.as-tile:hover{transform:translateY(-4px)}.as-tile.sel{box-shadow:0 0 0 2px #fff,0 0 18px color-mix(in srgb,var(--c) 70%,transparent)}
.as-tile.lock img{filter:grayscale(1) brightness(.4)}.as-tile em{position:absolute;left:0;right:0;bottom:0;font:700 9px var(--hd);font-style:normal;color:var(--rojo);background:rgba(0,0,0,.7);text-align:center;padding:1px 0}
.as-tile:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--c);opacity:.8}
#agsel.asv .as-lock{position:static!important;transform:none!important;width:360px;height:54px;font:700 22px var(--hd)!important;letter-spacing:.3em}
`; document.head.appendChild(st); }
