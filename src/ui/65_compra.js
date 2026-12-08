/* ===== Fase 6: pantalla de compra =====
   Encima de la tienda por columnas: arriba lo que llevas equipado; a la derecha la ficha del objeto que señalas
   (daño por zona, cadencia, cargador, recarga, movilidad y penetración) con lo que te quedaría tras comprarlo o lo que
   te falta. Las armas que no puedes pagar salen apagadas y las equipadas, marcadas. */
const BUY6 = {
  sel: null,
  CLS: { pi: 'Pistola', smg: 'Subfusil', sg: 'Escopeta', ar: 'Fusil de asalto', mr: 'Fusil de tirador', sr: 'Francotirador', lmg: 'Ametralladora' },
  bar(l, v, max, txt) { return `<div class="dt-r"><span>${l}</span><i><u style="width:${Math.min(100, v / max * 100).toFixed(0)}%"></u></i><b>${txt}</b></div>`; },
  detail(kind, id) {
    const p = Pl, dm = Match.mode.dm;
    if (kind === 'w') {
      const w = D.weapons[id]; if (!w) return ''; const own = dm ? (P.tac.dmGun === id || P.tac.dmSide === id) : (p.prim === id || p.sec === id), pr = dm ? 0 : Tac.price(id), left = p.cr - pr;
      const head = Math.round(w.dmg * (w.head || 3)), body = Math.round(w.dmg), leg = Math.round(w.dmg * (w.leg || 0.85));
      const st = own ? `<em class="own">EQUIPADA · clic para venderla${pr ? ' (+◈ ' + pr + ')' : ''}</em>` : left >= 0 ? `<em>Te quedarían <b>◈ ${left.toLocaleString('es')}</b></em>` : `<em class="no">Te faltan <b>◈ ${(-left).toLocaleString('es')}</b></em>`;
      return `<div class="dt-h"><small>${esc(this.CLS[w.cls] || '')}</small><b>${esc(w.name)}</b><span class="dt-p">${pr ? '◈ ' + pr : 'GRATIS'}</span></div><div class="dt-i">${Icons.img(id) || ''}</div>
        <div class="dt-z"><span><small>CABEZA</small><b>${head}</b></span><span><small>CUERPO</small><b>${body}</b></span><span><small>PIERNAS</small><b>${leg}</b></span></div>
        ${this.bar('Cadencia', w.rpm, 1100, w.rpm + ' dpm')}${this.bar('Cargador', w.mag, 100, w.mag + ' balas')}${this.bar('Recarga', 4 - (w.reload || 2), 3.2, (w.reload || 2).toFixed(1) + ' s')}${this.bar('Movilidad', w.mob || 1, 1.1, Math.round((w.mob || 1) * 100) + ' %')}${this.bar('Penetración', w.pen || 1, 2.5, (w.pen || 1) >= 1.5 ? 'Alta' : (w.pen || 1) >= 1 ? 'Media' : 'Baja')}
        ${st}`;
    }
    if (kind === 'a') { const a = D.armor[id]; if (!a) return ''; const left = p.cr - a.price, own = (p.armor || 0) >= a.v; return `<div class="dt-h"><small>ESCUDO</small><b>${esc(a.name)}</b><span class="dt-p">◈ ${a.price}</span></div><div class="dt-i ab">${abIcon('shield')}</div><p class="dt-d">Absorbe parte del daño del cuerpo hasta gastar ${a.v} puntos de escudo. No protege del cuchillo.</p>${own ? '<em class="own">YA LO LLEVAS</em>' : left >= 0 ? `<em>Te quedarían <b>◈ ${left.toLocaleString('es')}</b></em>` : `<em class="no">Te faltan <b>◈ ${(-left).toLocaleString('es')}</b></em>`}`; }
    if (kind === 'ab') { const ag = D.agentById[p.agent], ab = ag && ag.ab.find(x => x.key === id); if (!ab) return ''; const n = p.ch[ab.key] || 0, left = p.cr - (ab.cost || 0); return `<div class="dt-h"><small>HABILIDAD · TECLA ${ab.key}</small><b>${esc(ab.name)}</b><span class="dt-p">${ab.cost ? '◈ ' + ab.cost : 'GRATIS'}</span></div><div class="dt-i ab">${abIcon(ab.kind)}</div><p class="dt-d">${esc(ab.desc || '')}</p><div class="dt-c">Cargas <b>${n} / ${ab.max}</b></div>${n >= ab.max ? '<em class="own">CARGAS COMPLETAS</em>' : !ab.cost ? '<em>Se recarga sola</em>' : left >= 0 ? `<em>Te quedarían <b>◈ ${left.toLocaleString('es')}</b></em>` : `<em class="no">Te faltan <b>◈ ${(-left).toLocaleString('es')}</b></em>`}`; }
    return '';
  },
  loadout() {
    const p = Pl, w = id => id ? `<span class="lo-w">${Icons.img(id) || ''}<b>${esc(D.weapons[id].name)}</b></span>` : '<span class="lo-w none">—</span>';
    const ar = Object.values(D.armor).filter(a => (p.armor || 0) >= a.v).pop();
    return `<div class="b2lo"><small>LLEVAS</small>${w(p.prim)}${w(p.sec)}<span class="lo-a ${p.armor > 0 ? '' : 'none'}">${abIcon('shield')}<b>${p.armor > 0 ? (ar ? ar.name : 'Escudo') + ' · ' + Math.ceil(p.armor) : 'Sin escudo'}</b></span></div>`;
  },
};
{ const r0 = HUD.buyRender; HUD.buyRender = function () {
    const r = r0.apply(this, arguments); const el = $('tbuy'); if (!el) return r;
    const side = el.querySelector('.b2side'), head = el.querySelector('.b2h');
    if (head && !Match.mode.dm) head.insertAdjacentHTML('beforeend', BUY6.loadout());
    const det = `<div class="b2det" id="b2det">${BUY6.sel ? BUY6.detail(BUY6.sel[0], BUY6.sel[1]) : '<p class="dt-e">Pasa el ratón por un arma, un escudo o una habilidad para ver su ficha.</p>'}</div>`;
    const body = el.querySelector('.b2body'); if (body) body.insertAdjacentHTML('beforeend', det);
    if (!el._b6) { el._b6 = 1; el.addEventListener('mouseover', e => { const b = e.target.closest('[data-buy]'); if (!b || !['w', 'a', 'ab'].includes(b.dataset.buy)) return; const k = [b.dataset.buy, b.dataset.id]; if (BUY6.sel && BUY6.sel[0] === k[0] && BUY6.sel[1] === k[1]) return; BUY6.sel = k; const d = $('b2det'); if (d) d.innerHTML = BUY6.detail(k[0], k[1]); }); }
    void side; return r;
  }; }
{ const bm = HUD.buyMenu; HUD.buyMenu = function (open) { if (open) BUY6.sel = null; return bm.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `
#tbuy.v2 .b2body{display:grid!important;grid-template-columns:1fr 300px 290px;gap:22px;align-items:start}
#tbuy.v2 .b2det{position:relative;padding:16px 16px 14px;background:linear-gradient(180deg,rgba(18,22,32,.96),rgba(12,15,22,.96));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);min-height:420px;font-family:var(--hd);color:var(--hueso)}
#tbuy.v2 .b2det:before{content:"";position:absolute;left:0;top:0;right:0;height:3px;background:linear-gradient(90deg,var(--rojo),var(--cian))}
.b2det .dt-e{font:600 13px var(--bd);color:var(--gris);margin-top:30px;text-align:center;line-height:1.5}
.b2det .dt-h{display:grid;grid-template-columns:1fr auto;align-items:end}.b2det .dt-h small{grid-column:1/3;font:700 10px var(--hd);letter-spacing:.22em;color:var(--rojo)}.b2det .dt-h b{font:400 30px/1 var(--dp);letter-spacing:.04em}.b2det .dt-p{font:700 18px var(--hd);color:var(--rojo)}
.b2det .dt-i{height:84px;display:flex;align-items:center;justify-content:center;margin:8px 0;background:repeating-linear-gradient(-45deg,rgba(255,255,255,.025) 0 8px,transparent 8px 16px)}.b2det .dt-i img{max-height:70px;max-width:92%;filter:drop-shadow(0 2px 4px #000)}.b2det .dt-i.ab svg{width:54px;height:54px;color:var(--hueso)}
.b2det .dt-z{display:flex;gap:6px;margin-bottom:10px}.b2det .dt-z span{flex:1;padding:6px 8px;background:rgba(255,255,255,.04);box-shadow:inset 0 -2px 0 rgba(255,70,85,.6)}.b2det .dt-z span:first-child{box-shadow:inset 0 -2px 0 #ff5a4c}.b2det .dt-z small{display:block;font:700 9px var(--hd);letter-spacing:.16em;color:var(--gris)}.b2det .dt-z b{font:400 26px var(--dp)}
.b2det .dt-r{display:grid;grid-template-columns:86px 1fr 70px;align-items:center;gap:8px;margin:6px 0;font:600 12px var(--bd);color:#aab3bf}.b2det .dt-r i{height:4px;background:rgba(255,255,255,.08)}.b2det .dt-r u{display:block;height:100%;background:var(--cian)}.b2det .dt-r b{text-align:right;font:700 12px var(--hd);color:var(--hueso)}
.b2det em{display:block;margin-top:12px;padding:8px 10px;font:700 12px var(--hd);font-style:normal;letter-spacing:.08em;background:rgba(42,212,200,.1);color:#9ff0e8}.b2det em b{color:#fff}.b2det em.no{background:rgba(255,74,61,.12);color:#ff9d92}.b2det em.own{background:rgba(255,70,85,.12);color:var(--rojo)}
.b2det .dt-d{font:500 12.5px/1.5 var(--bd);color:#c3cbd4;margin:4px 0 8px}.b2det .dt-c{font:600 12px var(--bd);color:var(--gris)}.b2det .dt-c b{color:#fff}
#tbuy.v2 .b2h{position:relative}.b2lo{position:absolute;left:50%;top:8px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;font-family:var(--hd)}
.b2lo small{font:700 10px var(--hd);letter-spacing:.22em;color:var(--gris);margin-right:4px}.b2lo>span{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.b2lo img{height:24px;filter:drop-shadow(0 1px 2px #000)}.b2lo b{font:700 13px var(--hd);letter-spacing:.06em;color:var(--hueso)}.b2lo .none{opacity:.4}.b2lo .lo-a svg{width:20px;height:20px;color:#7fd0ff}
#tbuy.v2 .b2c h5{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px!important;letter-spacing:.1em!important}
@media (max-width:1400px){#tbuy.v2 .b2body{grid-template-columns:1fr 270px 250px}.b2lo b{display:none}}
`; document.head.appendChild(st); }
