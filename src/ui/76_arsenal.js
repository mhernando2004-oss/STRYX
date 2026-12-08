/* ===== Fase 8 · ARSENAL por categorías y menú de compra (B) con el mismo estilo =====
   ARSENAL › ARMAS abre ahora una cuadrícula con todas las armas en siete columnas (Pistolas, Subfusiles, Escopetas,
   Fusiles, Francotiradores, Pesadas y Cuerpo a cuerpo). Cada casilla enseña el arma con el aspecto que llevas equipado,
   su nombre, ese aspecto (con el color de su rareza) y cuántos aspectos tienes de ella; al pasar el ratón se eleva y
   brilla. Al pulsar una se entra en su ficha: modelo 3D que se gira arrastrando, lista de aspectos (con una marca roja
   en el equipado), variantes de color de las colecciones que las tienen y barras de estadísticas. «‹ ARMAS» vuelve a la
   cuadrícula y las flechas pasan a la anterior o la siguiente.
   El menú de compra (B) usa las mismas casillas, cabeceras y marcas: columnas por categoría con su precio, escudos y
   habilidades del patrocinador; lo que no puedes pagar sale apagado. */
const ARS2 = {
  CATS: [['pi', 'PISTOLAS'], ['smg', 'SUBFUSILES'], ['sg', 'ESCOPETAS'], ['ar', 'FUSILES'], ['fr', 'FRANCOTIRADORES'], ['lmg', 'PESADAS'], ['melee', 'CUERPO A CUERPO']],
  OK: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  vista: 'grid', keep: false, _tab: '',
  cat(w) { if (w === 'knife') return 'melee'; const c = (D.weapons[w] || {}).cls; return c === 'mr' || c === 'sr' ? 'fr' : c; },
  orden() {
    const L = ARS.list(), out = [];
    for (const [k] of this.CATS) { if (k === 'melee') out.push('knife'); else out.push(...L.filter(w => this.cat(w) === k).sort((a, b) => (D.tacPrice[a] || 0) - (D.tacPrice[b] || 0))); }
    return out;
  },
  // miniatura grande con su propia clave (las del listado de aspectos son de 160 px y aquí se verían borrosas)
  img(w, skin, v) {
    if (w === 'knife') return Thumbs.img('kL|' + skin, () => Blade.make(skin), 'ag-th', 300, 128, { ry: -0.15 });
    return Thumbs.img('gL|' + w + '|' + skin + '|' + (v || 0), () => Skins.with({ id: skin, v: v || 0, charm: '' }, () => GUN.make(w, skin, false)), 'ag-th', 300, 128, { gun: 1 });
  },
  varDe(skin) { const s = Skins.set(skin); return s && s.variants ? Skins.variant(skin) : 0; },
  cuenta(w) { const sk = ARS.skins(w); return [sk.filter(s => ARS.own(w, s.id)).length, sk.length]; },
  // ---------- cuadrícula ----------
  tile(w) {
    const eq = ARS.eqOf(w), inf = ARS.info(w, eq), [own, tot] = this.cuenta(w), name = w === 'knife' ? 'Cuchillo' : D.weapons[w].name;
    return `<button class="ag-t" data-act="arsw" data-id="${w}" style="--r:${D.RARC[inf.rar || 0]}"><span class="ag-im">${this.img(w, eq, this.varDe(eq))}</span><span class="ag-tx"><b>${esc(name)}</b><small><i></i>${esc(inf.short)}</small></span><em>${own} / ${tot}</em></button>`;
  },
  grid() {
    const all = this.orden(); let own = 0, tot = 0; for (const w of all) { const [a, b] = this.cuenta(w); own += a; tot += b; }
    const cols = this.CATS.map(([k, n]) => { const ws = all.filter(w => this.cat(w) === k); return ws.length ? `<section class="ag-c"><h5>${n}<small>${ws.length}</small></h5>${ws.map(w => this.tile(w)).join('')}</section>` : ''; }).join('');
    return `<div class="ag"><header class="ag-hd"><div><small>ARSENAL</small><h2>ARMAS</h2><p>Elige un arma para verla en 3D con sus aspectos, sus variantes de color y sus estadísticas.</p></div><div class="ag-res"><b>${own}<small> / ${tot}</small></b><span>ASPECTOS DESBLOQUEADOS</span></div></header><div class="ag-cols">${cols}</div></div>`;
  },
  // ---------- ficha ----------
  detalle(h) {
    const w = ARS.wid, cat = (this.CATS.find(c => c[0] === this.cat(w)) || [])[1] || '';
    const nav = `<div class="ars-nav"><button class="ars-volver" data-act="arsgrid"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>ARMAS</button><div class="ars-cyc"><button data-act="arsprev" title="Arma anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><span>${esc(cat)}</span><button data-act="arsnext" title="Arma siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div></div>`;
    h = h.replace(/<div class="ars-wl">[\s\S]*?<\/div><h4>ASPECTOS/, nav + '<h4>ASPECTOS');
    return h.replace(/(<button class="ars-s [^"]*\beq\b[^"]*"[\s\S]*?)<\/button>/, `$1<i class="ars-ok">${this.OK}</i></button>`);
  },
  _r: null,
  rangos() {
    if (this._r) return this._r; const L = ARS.list().map(id => D.weapons[id]).filter(Boolean), R = f => { const v = L.map(f).filter(x => isFinite(x)); return [Math.min(...v), Math.max(...v)]; };
    return (this._r = { rpm: R(x => x.rpm), mag: R(x => x.mag), range: R(x => x.range), base: R(x => Math.max(0.01, x.base)), mob: R(x => x.mob || 1), reload: R(x => x.reload || 2), pen: R(x => x.pen || 1) });
  },
  stats(w) {
    if (w === 'knife') return '<div class="ars-blk ars-st"><h4>ESTADÍSTICAS</h4><p class="ars-gen">Arma cuerpo a cuerpo. Clic: ataque rápido · clic derecho: ataque fuerte.</p></div>';
    const x = D.weapons[w]; if (!x) return ''; const pel = x.pel || x.pellets || 1, R = this.rangos(), n = (v, r) => Math.max(0.06, Math.min(1, (v - r[0]) / ((r[1] - r[0]) || 1)));
    const pc = 1 - Math.log(Math.max(0.01, x.base) / R.base[0]) / (Math.log(R.base[1] / R.base[0]) || 1), px = pel > 1 ? `<small>×${pel}</small>` : '';
    const bar = (l, f, t) => `<div class="ars-b"><span>${l}</span><i><u style="width:${(Math.max(0.06, Math.min(1, f)) * 100).toFixed(0)}%"></u></i><b>${t}</b></div>`;
    return `<div class="ars-blk ars-st"><h4>ESTADÍSTICAS</h4><div class="ars-dz"><span><small>CABEZA</small><b>${Math.round(x.dmg * (x.head || 3))}${px}</b></span><span><small>CUERPO</small><b>${Math.round(x.dmg)}${px}</b></span><span><small>PIERNAS</small><b>${Math.round(x.dmg * (x.leg || 0.85))}${px}</b></span></div>
      ${bar('Cadencia', n(x.rpm, R.rpm), x.rpm + ' dpm')}${bar('Cargador', n(x.mag, R.mag), x.mag + ' balas')}${bar('Alcance', n(x.range, R.range), x.range + ' m')}${bar('Precisión', pc, pc > 0.66 ? 'Alta' : pc > 0.33 ? 'Media' : 'Baja')}${bar('Movilidad', n(x.mob || 1, R.mob), Math.round((x.mob || 1) * 100) + ' %')}${bar('Recarga', 1.06 - n(x.reload || 2, R.reload), (x.reload || 2).toFixed(1) + ' s')}${bar('Penetración', n(x.pen || 1, R.pen), (x.pen || 1) >= 1.5 ? 'Alta' : (x.pen || 1) >= 1 ? 'Media' : 'Baja')}
      <p class="ars-pr">${x.burst ? 'Ráfagas de ' + x.burst + ' · ' : ''}${x.auto ? 'Automática' : 'Semiautomática'}${D.tacPrice[w] !== undefined ? ' · ◈ ' + D.tacPrice[w].toLocaleString('es') + ' en partida' : ''}</p></div>`;
  },
  paso(d) { const L = this.orden(), i = L.indexOf(ARS.wid), w = L[((i < 0 ? 0 : i) + d + L.length) % L.length]; ARS.pick(w); Snd.ui(); ARS.refresh(); },
};
// los nombres de las columnas de la compra son los mismos que los del arsenal
for (const c of D.tacCats) if (/^ametralladoras$/i.test(c[0])) c[0] = 'Pesadas';

// ---------- el arsenal pasa por la cuadrícula ----------
{ const p0 = ARS.page.bind(ARS); ARS.page = function () { return ARS2.vista === 'grid' ? ARS2.grid() : ARS2.detalle(p0()); }; }
{ const s0 = ARS.stage.bind(ARS); ARS.stage = function (force) {
    if (ARS2.vista !== 'grid') return s0(force);
    if (this.wrap || Stage.kind === 'ars') Stage.clear(); this.wrap = null; this.model = null; this.key = ''; Stage.kind = 'ars';
  }; }
{ const sd = ARS.side.bind(ARS); ARS.side = function (w, cur) { return sd(w, cur).replace('</ul>', '</ul>' + ARS2.stats(w)); }; }
{ const o0 = ARS.open.bind(ARS); ARS.open = function () { ARS2.vista = 'detail'; ARS2.keep = true; return o0.apply(this, arguments); }; }
{ const r0 = Menu.render; Menu.render = function () {
    // al entrar en ARSENAL se empieza por la cuadrícula (salvo si se llega a un aspecto concreto desde la tienda)
    if (this.tab === 'arms' && ARS2._tab !== 'arms' && !ARS2.keep) ARS2.vista = 'grid'; ARS2.keep = false; ARS2._tab = this.tab;
    const r = r0.apply(this, arguments);
    if (this.tab === 'arms') { const g = ARS2.vista === 'grid'; $('menu').classList.toggle('see3d', !g); this.stage3d = !g; $('lmain').classList.toggle('ag-on', g); }
    else { const lm = $('lmain'); if (lm) lm.classList.remove('ag-on'); }
    return r;
  }; }
{ const a0 = Menu.act; Menu.act = function (a, d) {
    if (a === 'arsgrid') { ARS2.vista = 'grid'; ARS.inspT = -1; Snd.ui(); this.render(); return; }
    if (a === 'arsw') { ARS2.vista = 'detail'; ARS.pick(d.id); Snd.ui(); this.render(); return; }
    if (a === 'arsprev' || a === 'arsnext') { ARS2.paso(a === 'arsprev' ? -1 : 1); return; }
    return a0.apply(this, arguments);
  }; }
addEventListener('keydown', e => { if (typeof G === 'undefined' || G.state !== 'menu' || Menu.tab !== 'arms' || ARS2.vista === 'grid' || e.repeat || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); Menu.act('arsgrid', {}); } });

// ---------- menú de compra (B) con el mismo estilo ----------
{ const b0 = HUD.buyRender; HUD.buyRender = function () {
    const r = b0.apply(this, arguments), el = $('tbuy'); if (!el) return r;
    el.classList.add('v3');
    const t = el.querySelector('.b2h > div > b'); if (t && t.textContent === 'ARSENAL') t.textContent = 'COMPRA';
    for (const b of el.querySelectorAll('.bw2.own, .bab.own')) if (!b.querySelector('.bk-ok')) b.insertAdjacentHTML('beforeend', `<i class="bk-ok">${ARS2.OK}</i>`);
    return r;
  }; }

{ const st = document.createElement('style'); st.textContent = `
/* ---------- cuadrícula del arsenal ---------- */
#lmain.ag-on{overflow:auto}
.ag{max-width:1560px;margin:0 auto;padding:18px 30px 30px;display:flex;flex-direction:column;gap:18px}
.ag-hd{display:flex;align-items:flex-end;justify-content:space-between;gap:24px}
.ag-hd small{font:600 11px var(--f-sub);letter-spacing:.3em;color:var(--rojo)}.ag-hd h2{margin:2px 0 4px;font:400 56px/1 var(--f-tit);letter-spacing:.03em}
.ag-hd p{margin:0;font:400 13.5px var(--f-txt);color:var(--gris)}
.ag-res{text-align:right;white-space:nowrap}.ag-res b{font:400 42px/1 var(--f-tit);letter-spacing:.03em}.ag-res b small{font-size:24px;color:var(--gris)}.ag-res span{display:block;margin-top:2px;font:600 10.5px var(--f-sub);letter-spacing:.24em;color:var(--gris)}
.ag-cols{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:14px;align-items:start}
.ag-c h5{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 10px;padding-bottom:7px;border-bottom:1px solid var(--linea-2);font:600 12px var(--f-sub);letter-spacing:.22em;color:var(--hueso);white-space:nowrap}
.ag-c h5 small{font:500 11px var(--f-txt);color:var(--gris);letter-spacing:0}
.ag-t{position:relative;display:block;width:100%;margin:0 0 10px;padding:0;border:1px solid var(--linea);background:linear-gradient(180deg,rgba(236,232,225,.07),rgba(236,232,225,.02));color:var(--hueso);cursor:pointer;text-align:left;overflow:hidden;transition:transform var(--t-m) var(--ease),box-shadow var(--t-m),border-color var(--t-m),background var(--t-m);animation:agIn .4s var(--ease) both}
.ag-t:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--r);opacity:.9}
.ag-t:after{content:"";position:absolute;inset:0;background:radial-gradient(80% 70% at 50% 35%,rgba(255,70,85,.16),transparent 70%);opacity:0;transition:opacity var(--t-m);pointer-events:none}
.ag-t:hover{transform:translateY(-4px);border-color:rgba(255,70,85,.6);background:linear-gradient(180deg,rgba(236,232,225,.1),rgba(236,232,225,.03));box-shadow:0 14px 30px rgba(0,0,0,.45),0 0 0 1px rgba(255,70,85,.3),0 0 26px rgba(255,70,85,.2)}
.ag-t:hover:after{opacity:1}
.ag-im{display:block;aspect-ratio:300/128;padding:8px 12px 0;background:radial-gradient(58% 62% at 50% 58%,rgba(236,232,225,.11),transparent 72%)}
.ag-im img{display:block;width:100%;height:100%;object-fit:contain;filter:brightness(1.12) drop-shadow(0 6px 10px rgba(0,0,0,.5));transition:transform .35s var(--ease),opacity .25s}
.ag-t:hover .ag-im img{transform:scale(1.06) rotate(-2deg)}
.ag-tx{display:block;padding:4px 12px 10px 14px}
.ag-tx b{display:block;font:400 22px/1.15 var(--f-tit);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ag-tx small{display:flex;align-items:center;gap:7px;margin-top:4px;font:500 11.5px var(--f-txt);color:var(--gris);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ag-tx small i{width:7px;height:7px;flex:none;transform:rotate(45deg);background:var(--r)}
.ag-t em{position:absolute;right:9px;top:7px;font:600 10.5px var(--f-sub);font-style:normal;letter-spacing:.08em;color:var(--gris)}
@keyframes agIn{from{opacity:0;transform:translateY(8px)}}
@media (max-width:1300px){.ag-tx b{font-size:19px}.ag-cols{gap:10px}}
@media (max-height:820px){.ag{gap:12px;padding-top:12px}.ag-hd h2{font-size:44px}.ag-im{aspect-ratio:300/100;padding-top:4px}.ag-t{margin-bottom:8px}.ag-tx{padding-bottom:8px}}
/* ---------- ficha ---------- */
.ars-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}
.ars-volver{display:flex;align-items:center;gap:6px;height:34px;padding:0 14px 0 8px;border:1px solid var(--linea-2);background:rgba(236,232,225,.04);color:var(--hueso);font:600 13px var(--f-sub);letter-spacing:.2em;cursor:pointer;transition:border-color var(--t-r),background var(--t-r)}
.ars-volver svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4}.ars-volver:hover{border-color:var(--rojo);background:rgba(255,70,85,.12)}
.ars-cyc{display:flex;align-items:center;gap:6px}.ars-cyc span{font:600 11px var(--f-sub);letter-spacing:.2em;color:var(--gris);min-width:90px;text-align:center}
.ars-cyc button{width:30px;height:30px;display:grid;place-items:center;padding:0;border:1px solid var(--linea-2);background:none;color:var(--hueso);cursor:pointer;transition:border-color var(--t-r),color var(--t-r)}.ars-cyc button svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4}.ars-cyc button:hover{border-color:var(--rojo);color:var(--rojo)}
.ars-s{position:relative;transition:transform var(--t-r) var(--ease),box-shadow var(--t-r),border-color var(--t-r)!important}
.ars-s:hover{transform:translateX(3px);box-shadow:0 8px 20px rgba(0,0,0,.35),0 0 18px rgba(255,70,85,.16)}
.ars-s.eq{box-shadow:inset 0 0 0 1px var(--rojo)}
.ars-ok,.bk-ok{position:absolute;z-index:3;right:8px;top:8px;width:20px;height:20px;display:grid;place-items:center;background:var(--rojo);box-shadow:0 2px 8px rgba(0,0,0,.45)}
.ars-ok svg,.bk-ok svg{width:14px;height:14px;fill:none;stroke:#fff;stroke-width:3}
.ars-st .ars-dz{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 10px}
.ars-dz span{padding:6px 8px;background:rgba(236,232,225,.05);border:1px solid var(--linea)}.ars-dz small{display:block;font:600 9.5px var(--f-sub);letter-spacing:.2em;color:var(--gris)}.ars-dz b{font:400 24px/1.05 var(--f-tit);letter-spacing:.03em}.ars-dz b small{display:inline;font:500 11px var(--f-txt);letter-spacing:0;color:var(--gris);margin-left:3px}
.ars-b{display:grid;grid-template-columns:86px 1fr 66px;align-items:center;gap:8px;margin:5px 0}
.ars-b span{font:500 11.5px var(--f-txt);color:var(--gris)}.ars-b i{display:block;height:4px;background:rgba(236,232,225,.1);overflow:hidden}.ars-b u{display:block;height:100%;background:linear-gradient(90deg,var(--rojo),#ff8a94);transform-origin:left;animation:arsBar .6s var(--ease) both}
.ars-b b{font:600 11.5px var(--f-sub);letter-spacing:.06em;color:var(--hueso);text-align:right;white-space:nowrap}
.ars-pr{margin:8px 0 0;font:500 11.5px var(--f-txt);color:var(--gris)}
@keyframes arsBar{from{transform:scaleX(0)}}
/* ---------- menú de compra ---------- */
#tbuy.v3 .b2c h5,#tbuy.v3 .b2side h5{font:600 12px var(--f-sub)!important;letter-spacing:.22em!important;color:var(--hueso)!important;border-bottom:1px solid var(--linea-2);padding-bottom:7px;margin:0 0 10px!important}
#tbuy.v3 .bw2,#tbuy.v3 .bab{position:relative;clip-path:none!important;background:linear-gradient(180deg,rgba(236,232,225,.07),rgba(236,232,225,.02))!important;border:1px solid var(--linea)!important;transition:transform var(--t-m) var(--ease),box-shadow var(--t-m),border-color var(--t-m),background var(--t-m),opacity var(--t-m)}
#tbuy.v3 .bw2:before,#tbuy.v3 .bab:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--linea-2)}
#tbuy.v3 .bw2:hover,#tbuy.v3 .bab:hover{transform:translateY(-4px);border-color:rgba(255,70,85,.6)!important;background:linear-gradient(180deg,rgba(236,232,225,.1),rgba(236,232,225,.03))!important;box-shadow:0 14px 30px rgba(0,0,0,.45),0 0 0 1px rgba(255,70,85,.3),0 0 26px rgba(255,70,85,.2)}
#tbuy.v3 .bw2:hover:before,#tbuy.v3 .bab:hover:before{background:var(--rojo)}
#tbuy.v3 .bw2 .bi2 img{filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));transition:transform .3s var(--ease)}#tbuy.v3 .bw2:hover .bi2 img{transform:scale(1.06)}
#tbuy.v3 .bw2.own,#tbuy.v3 .bab.own{border-color:var(--rojo)!important;box-shadow:0 0 0 1px var(--rojo)}#tbuy.v3 .bw2.own:before,#tbuy.v3 .bab.own:before{background:var(--rojo)}
#tbuy.v3 .bw2 em,#tbuy.v3 .bab em{color:var(--hueso)!important}#tbuy.v3 .bw2.own em{color:#fff!important;background:var(--rojo)!important}
#tbuy.v3 .bw2.own .bk-ok{left:8px;right:auto}#tbuy.v3 .bab.own .bk-ok{top:6px;right:6px;width:18px;height:18px}
#tbuy.v3 .bw2.no,#tbuy.v3 .bab.no{opacity:.36;filter:grayscale(1)}#tbuy.v3 .bw2.no:hover,#tbuy.v3 .bab.no:hover{transform:none;box-shadow:none;border-color:var(--linea)!important}
#tbuy.v3 .bw2.no em,#tbuy.v3 .bab.no em{color:var(--rojo)!important}
`; document.head.appendChild(st); }
