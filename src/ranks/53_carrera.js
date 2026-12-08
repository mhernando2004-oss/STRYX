/* ===== Paso 2.4: pestaña CARRERA =====
   Cabecera con el rango actual (insignia grande, nombre, máximo de la temporada) y la barra de RR. Después de cada
   competitiva, al abrir CARRERA la barra se anima desde los puntos de antes hasta los de ahora: sube en verde con +RR o baja
   en rojo con −RR, el número cuenta y, si cambias de división o de rango, la barra se llena (o se vacía), la insignia cambia con
   un golpe y sigue desde el otro extremo. Botón VER RANGOS: pantalla con todos los rangos, sus tres divisiones, sus insignias,
   cuántos RR hacen falta, las reglas y la tabla de Quásar. */
const Car = {
  // guarda el último cambio de rango para poder animarlo en CARRERA
  remember(rr) {
    if (!rr) return; const t = P.tac;
    if (rr.placed) t.lastRR = { placed: 1, after: Object.assign({}, rr.rank), at: Date.now(), seen: 0 };
    else if (rr.before && rr.after) t.lastRR = { d: rr.d !== undefined ? rr.d : Rank.score(rr.after) - Rank.score(rr.before), before: Object.assign({}, rr.before), after: Object.assign({}, rr.after), res: rr.res || 'aban', at: Date.now(), seen: 0 };
    Save.save();
  },
  sg(n) { return (n >= 0 ? '+' : '−') + Math.abs(n); },
  hero() {
    const t = P.tac, ok = Rank.placed(), me = t.rank, top = me.tier >= D.RANK_TOP, lr = t.lastRR, R = ok ? D.ranks[Math.min(me.tier, D.RANK_TOP)] : null;
    const pips = Array.from({ length: D.RANK_PLACE }, (_, i) => { const v = (t.placeRes || [])[i]; return `<i class="${v === 'W' ? 'w' : v === 'L' ? 'l' : ''}"></i>`; }).join('');
    const hist = (t.history || []).filter(h => h.rr !== null && h.rr !== undefined).slice(0, 6).map(h => `<span class="${h.rr >= 0 ? 'up' : 'dn'}" title="${esc(h.map + ' · ' + h.score)}">${this.sg(h.rr)}</span>`).join('');
    // si hay un cambio sin ver, la barra empieza en los puntos de antes (la animación la lleva a los de ahora)
    const show = lr && !lr.seen && lr.before ? lr.before : me, pct = r => r.tier >= D.RANK_TOP ? 100 : clamp(r.rr, 0, 100);
    return `<section class="car-hero" style="--c:${R ? R.c : '#9aa4b1'}">
      <div class="car-ic" id="carico">${Rank.icon(ok ? show : null, 168)}</div>
      <div class="car-main"><small>RANGO COMPETITIVO · TEMPORADA ${t.season}</small><b id="carname">${esc(ok ? D.rankName(show) : 'Sin clasificar')}</b>
        ${ok ? `<div class="car-bar"><i class="cbar"><s id="carghost"></s><u id="carbar" style="width:${pct(show)}%"></u></i><span id="carrr">${show.rr} RR${show.tier >= D.RANK_TOP ? '' : ' / 100'}</span><em id="cardelta"></em></div>`
        : `<div class="car-place"><span>Partidas de clasificación <b>${t.placed} / ${D.RANK_PLACE}</b></span><span class="rk7pips">${pips}</span></div>`}
        <div class="car-meta"><span>Máximo de la temporada <b>${ok ? esc(D.rankName(t.peak)) : '—'}</b></span>${hist ? `<span class="car-hist">Últimas competitivas ${hist}</span>` : ''}</div>
        <div class="car-btns"><button class="car-cta" data-act="ranks">VER RANGOS</button>${lr && lr.before ? '<button class="ghost" data-act="rrreplay">VER ÚLTIMO CAMBIO</button>' : ''}</div></div>
      <div class="car-next">${ok ? (top ? `<small>TABLA DE QUÁSAR</small><b>${me.rr} RR</b><em>Sin tope: cada victoria te sube en la tabla</em>` : `<small>SIGUIENTE</small><div>${Rank.icon(me.div < 2 ? { tier: me.tier, div: me.div + 1, rr: 0 } : { tier: me.tier + 1, div: 0, rr: 0 }, 64, { still: true })}</div><b>${esc(D.rankName(me.div < 2 ? { tier: me.tier, div: me.div + 1 } : { tier: me.tier + 1, div: 0 }))}</b><em>Te faltan ${100 - me.rr} RR</em>`) : `<small>TU RANGO</small><b>Aparece tras ${D.RANK_PLACE} partidas</b>`}</div>
    </section>`;
  },
  // animación de la barra: desde los puntos de antes a los de ahora (con cambio de división si toca)
  animate(lr, replay) {
    const bar = $('carbar'), gh = $('carghost'), num = $('carrr'), dl = $('cardelta'); if (!bar || !lr || !lr.before) return; this._tok = (this._tok || 0) + 1; const tok = this._tok;
    const b = lr.before, a = lr.after, up = lr.d >= 0, ch = b.tier !== a.tier || b.div !== a.div, topR = r => r.tier >= D.RANK_TOP, pct = (r, v) => topR(r) ? 100 : clamp(v, 0, 100);
    const setRank = r => { const ic = $('carico'), nm = $('carname'); if (ic) { ic.innerHTML = Rank.icon(r, 168); ic.classList.remove('pop', 'sink'); void ic.offsetWidth; ic.classList.add(up ? 'pop' : 'sink'); } if (nm) nm.textContent = D.rankName(r); const hero = document.querySelector('.car-hero'); if (hero) hero.style.setProperty('--c', D.ranks[Math.min(r.tier, D.RANK_TOP)].c); };
    const tween = (from, to, ms, r, done) => { const t0 = performance.now(), lo = Math.min(from, to), hi = Math.max(from, to); let last = from;
      gh.className = up ? 'up' : 'dn'; gh.style.left = pct(r, lo) + '%'; gh.style.width = (pct(r, hi) - pct(r, lo)) + '%';
      const step = now => { if (tok !== this._tok) return; const k = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - k, 3), v = Math.round(from + (to - from) * e); bar.style.width = pct(r, v) + '%';
        if (v !== last) { last = v; num.textContent = v + ' RR' + (topR(r) ? '' : ' / 100'); if (v % 3 === 0) Snd.tone(up ? 900 + v * 4 : 700 - v * 2, up ? 940 + v * 4 : 680 - v * 2, 0.03, 0.025, 'triangle'); }
        if (k < 1) requestAnimationFrame(step); else done && done(); };
      requestAnimationFrame(step); };
    bar.style.transition = 'none'; bar.style.width = pct(b, b.rr) + '%'; num.textContent = b.rr + ' RR' + (topR(b) ? '' : ' / 100'); dl.textContent = ''; dl.className = ''; gh.style.width = '0';
    if (replay) setRank(b);
    setTimeout(() => {
      if (tok !== this._tok) return; dl.textContent = this.sg(lr.d) + ' RR'; dl.className = up ? 'up on' : 'dn on';
      if (!ch) tween(b.rr, a.rr, 1100, b, () => this.done(lr));
      else tween(b.rr, up ? (topR(b) ? b.rr : 100) : 0, 700, b, () => { if (tok !== this._tok) return; setRank(a); if (up) Snd.levelup(); else Snd.deny();
        setTimeout(() => { if (tok !== this._tok) return; tween(up ? 0 : 100, a.rr, 900, a, () => this.done(lr)); }, 380); });
    }, replay ? 250 : 650);
  },
  done(lr) { lr.seen = 1; Save.save(); },
  // pantalla de todos los rangos: insignias de las tres divisiones, RR acumulados, reglas y tabla
  all() {
    const t = P.tac, ok = Rank.placed(), me = t.rank;
    const rows = D.ranks.map((R, i) => { const top = i === D.RANK_TOP, cur = ok && Math.min(me.tier, D.RANK_TOP) === i;
      const divs = top ? `<div class="rkd one ${cur ? 'cur' : ''}">${Rank.icon({ tier: i, div: 0, rr: 0 }, 86)}<small>Sin divisiones</small><em>${i * 300} RR o más</em></div>`
        : [0, 1, 2].map(d => `<div class="rkd ${cur && me.div === d ? 'cur' : ''}">${Rank.icon({ tier: i, div: d, rr: 0 }, 70, { still: !(cur && me.div === d) })}<small>${esc(R.n)} ${d + 1}</small><em>${i * 300 + d * 100} RR</em></div>`).join('');
      return `<div class="rkrow ${cur ? 'cur' : ''} ${top ? 'top' : ''}" style="--c:${R.c}"><div class="rkn"><b>${esc(R.n.toUpperCase())}</b><i>${R.k}</i><small>${esc(R.m)}</small>${cur ? '<span class="tu">TÚ</span>' : ''}</div><div class="rkds">${divs}</div></div>`; }).join('');
    const bd = Rank.board(), lg = ok && me.tier >= D.RANK_TOP, board = bd.slice(0, 10).map((e, i) => `<tr><td>${i + 1}</td><td>${esc(e.n)}</td><td>${e.rr} RR</td></tr>`).join('');
    return `<div class="rkall-in"><header><div><small>TEMPORADA ${t.season}</small><h2>RANGOS</h2></div><button class="ghost" data-act="rkclose">✕ CERRAR</button></header>
      <div class="rkall-body"><div class="rkrows">${rows}</div>
        <aside><h3>CÓMO SE SUBE</h3><ul class="rk7rules"><li><b>${D.RANK_PLACE} partidas de clasificación</b> para tu primer rango.</li><li><b>Victoria:</b> +8 a +32 RR · <b>Derrota:</b> −5 a −30 RR.</li><li><b>Rendimiento:</b> hasta ±7 RR, sin cambiar el signo.</li><li><b>100 RR</b> por división, 3 divisiones por rango.</li><li>En <b>Quásar</b> el RR no tiene tope.</li><li>Abandonar: −30 RR y 5 min de sanción.</li></ul>
          <h3>QUÁSAR · TOP 100</h3><table class="lb">${board}${lg ? `<tr class="me"><td>${Math.max(1, bd.filter(e => e.rr > me.rr).length + 1)}</td><td>${esc(P.name)}</td><td>${me.rr} RR</td></tr>` : ''}</table></aside></div></div>`;
  },
  open() { let el = $('rkall'); if (!el) { el = document.createElement('div'); el.id = 'rkall'; document.body.appendChild(el); el.addEventListener('click', e => { if (e.target === el) this.close(); }); }
    el.innerHTML = this.all(); el.classList.add('on'); const c = el.querySelector('.rkrow.cur'); if (c) setTimeout(() => c.scrollIntoView({ block: 'center' }), 60); },
  close() { const el = $('rkall'); if (el) el.classList.remove('on'); },
};
// se guarda el cambio de rango de cada competitiva (y el de abandonar) para animarlo después en CARRERA
{ const me = Rank.matchEnd.bind(Rank); Rank.matchEnd = function (m) { const r = me(m); try { Car.remember(r); } catch (e) { } return r; };
  const ab = Rank.abandon.bind(Rank); Rank.abandon = function () { const r = ab(); try { if (r) Car.remember(Object.assign({ d: -30, res: 'aban' }, r)); } catch (e) { } return r; }; }
Menu.career = function () { const pb = Rank.profBox; let h; Rank.profBox = () => ''; try { h = this.prof(); } finally { Rank.profBox = pb; } return `<div class="page wide car2">${Car.hero()}</div>` + h; };
{ const r0 = Menu.render; Menu.render = function () { const r = r0.apply(this, arguments); if (this.tab === 'prof') { const lr = P.tac.lastRR; if (lr && lr.before && !lr.seen) Car.animate(lr); } else Car.close(); return r; }; }
{ const act = Menu.act; Menu.act = function (a, d) {
    if (a === 'ranks') { Snd.ui(); Car.open(); return; } if (a === 'rkclose') { Snd.ui(); Car.close(); return; }
    if (a === 'rrreplay') { Snd.ui(); const lr = P.tac.lastRR; if (lr) Car.animate(lr, true); return; }
    return act.apply(this, arguments);
  }; }
addEventListener('keydown', e => { if (e.code === 'Escape' && $('rkall') && $('rkall').classList.contains('on')) Car.close(); });
{ const st = document.createElement('style'); st.textContent = `
.car2{padding-top:18px!important}
.car-hero{position:relative;display:grid;grid-template-columns:200px 1fr 220px;gap:26px;align-items:center;padding:22px 28px;background:radial-gradient(90% 140% at 10% 50%,color-mix(in srgb,var(--c) 22%,#0e1118),#0c0e14 70%);border:1px solid color-mix(in srgb,var(--c) 40%,transparent);overflow:hidden}
.car-hero:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(120deg,transparent 0 26px,rgba(255,255,255,.02) 26px 27px);pointer-events:none}
.car-ic{display:grid;place-items:center;filter:drop-shadow(0 12px 22px rgba(0,0,0,.55))}.car-ic.pop{animation:carpop .7s cubic-bezier(.2,1.6,.4,1)}.car-ic.sink{animation:carsink .8s ease}
@keyframes carpop{0%{transform:scale(.6) rotate(-8deg);filter:brightness(2.2)}100%{transform:none}}@keyframes carsink{0%{transform:translateY(-10px)}45%{transform:translateY(8px);filter:grayscale(1) brightness(.7)}100%{transform:none}}
.car-main{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0}.car-main>small{font:600 12px var(--hd);letter-spacing:.24em;color:var(--gris)}
.car-main>b{font:400 64px/.95 var(--dp);letter-spacing:.03em;color:#fff;text-shadow:0 0 24px color-mix(in srgb,var(--c) 45%,transparent)}
.car-bar{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:12px;margin-top:4px}
.cbar{position:relative;display:block;height:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);overflow:hidden}
.cbar u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 70%,#fff),var(--c));box-shadow:0 0 14px var(--c);transition:width .25s}
.cbar s{position:absolute;top:0;bottom:0;width:0;transition:none}.cbar s.up{background:#5fe08a;box-shadow:0 0 12px #5fe08a}.cbar s.dn{background:repeating-linear-gradient(45deg,var(--rojo) 0 6px,#b8261d 6px 12px);opacity:.85}
.car-bar span{font:700 15px var(--hd);letter-spacing:.08em;color:var(--hueso);min-width:94px;text-align:right}
.car-bar em{font:400 30px var(--dp);font-style:normal;letter-spacing:.04em;opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s}.car-bar em.on{opacity:1;transform:none}.car-bar em.up{color:#5fe08a}.car-bar em.dn{color:#ff6b5e}
.car-place{display:flex;gap:16px;align-items:center;font:600 14px var(--hd);color:#c3cbd4}.car-place b{color:#fff}
.car-meta{display:flex;flex-wrap:wrap;gap:6px 22px;font:500 13px var(--hd);letter-spacing:.04em;color:var(--gris)}.car-meta b{color:#fff}
.car-hist{display:flex;gap:5px;align-items:center}.car-hist span{font:700 12px var(--hd);padding:2px 7px;border:1px solid}.car-hist .up{color:#5fe08a;border-color:rgba(95,224,138,.4);background:rgba(95,224,138,.08)}.car-hist .dn{color:#ff6b5e;border-color:rgba(255,107,94,.4);background:rgba(255,107,94,.08)}
.car-btns{display:flex;gap:10px;margin-top:8px}.car-cta{font:400 22px var(--dp);letter-spacing:.1em;padding:9px 24px;background:var(--rojo);color:#141414;border:0;cursor:pointer;clip-path:polygon(0 0,100% 0,100% 70%,94% 100%,0 100%);transition:filter .15s}.car-cta:hover{filter:brightness(1.12)}
.car-next{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px;border-left:1px solid rgba(255,255,255,.08);text-align:center}.car-next small{font:600 11px var(--hd);letter-spacing:.24em;color:var(--gris)}.car-next b{font:400 26px var(--dp);letter-spacing:.04em;color:#fff}.car-next em{font:500 12.5px var(--hd);font-style:normal;color:var(--gris)}
#rkall{position:fixed;inset:0;z-index:70;display:none;background:rgba(6,8,12,.88);backdrop-filter:blur(6px)}#rkall.on{display:block;animation:rkin .25s ease}@keyframes rkin{from{opacity:0}}
.rkall-in{position:absolute;inset:4vh 4vw;display:flex;flex-direction:column;background:linear-gradient(180deg,#10131b,var(--fondo));border:1px solid rgba(255,255,255,.1)}
.rkall-in header{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;border-bottom:1px solid rgba(255,255,255,.08)}.rkall-in header small{font:600 11px var(--hd);letter-spacing:.24em;color:var(--rojo)}.rkall-in h2{font:400 42px/1 var(--dp);letter-spacing:.06em;color:#fff;margin:0}
.rkall-body{flex:1;min-height:0;display:grid;grid-template-columns:1fr 330px;gap:0}
.rkrows{overflow:auto;scrollbar-width:thin;padding:10px 18px 18px;display:flex;flex-direction:column;gap:6px}
.rkrow{display:grid;grid-template-columns:200px 1fr;align-items:center;gap:14px;padding:8px 14px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(255,255,255,.02) 50%);border:1px solid rgba(255,255,255,.06);border-left:4px solid var(--c)}
.rkrow.cur{border-color:var(--rojo);background:linear-gradient(90deg,color-mix(in srgb,var(--c) 26%,transparent),rgba(255,70,85,.06) 60%)}.rkrow.top{background:linear-gradient(90deg,rgba(90,43,217,.35),rgba(143,233,255,.08) 70%)}
.rkn{position:relative;display:flex;flex-direction:column;gap:1px}.rkn b{font:400 30px/1 var(--dp);letter-spacing:.05em;color:var(--c)}.rkn i{font:900 11px var(--jp);font-style:normal;color:#ff4fa3;letter-spacing:.12em}.rkn small{font:500 12px var(--bd);color:var(--gris);line-height:1.25}
.rkn .tu{position:absolute;right:0;top:0;font:400 15px var(--dp);background:var(--rojo);color:#111;padding:1px 8px}
.rkds{display:flex;gap:10px}.rkd{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 10px;min-width:104px;border:1px solid transparent;transition:transform .15s,background .15s}.rkd:hover{transform:translateY(-3px);background:rgba(255,255,255,.04)}
.rkd small{font:700 13px var(--hd);letter-spacing:.06em;color:var(--hueso)}.rkd em{font:500 11px var(--hd);font-style:normal;color:#7d8794}.rkd.cur{border-color:var(--rojo);background:rgba(255,70,85,.1)}.rkd.one{min-width:200px}
.rkall-body aside{overflow:auto;padding:16px 22px;border-left:1px solid rgba(255,255,255,.08)}.rkall-body aside h3{font:700 14px var(--hd);letter-spacing:.2em;color:var(--gris);margin:6px 0 10px}.rkall-body .rk7rules{font-size:13.5px;margin-bottom:16px}
`; document.head.appendChild(st); }
