/* ===== TIENDA y PASE DE BATALLA a la vista (dic 2026) =====
   Los dos pasan a la barra de arriba (antes eran subpestañas de ARSENAL y CARRERA y no se encontraban).
   TIENDA: arriba un DESTACADO grande con tres colecciones que se turnan solas (pestañas debajo, con cuenta atrás),
   el arte de sus armas en diagonal sobre los colores de la colección, el precio del lote y las piezas sueltas; debajo
   las OFERTAS del día en tarjetas con el color de su rareza y su cuenta atrás, accesorios, atuendos y la caja.
   PASE: diez capítulos de cinco niveles. Arriba los capítulos, en el centro la recompensa elegida en grande, abajo la
   tira con los cinco niveles del capítulo (el quinto es la recompensa del capítulo) y a la derecha tu progreso y los
   desafíos del día. Recompensas nuevas: aspectos, tarjetas, títulos, grafitis, llaveros, atuendos y cuchillos. */

// ---------- recompensas del pase (10 capítulos × 5 niveles) ----------
[
  { id: 'temporada', n: 'De temporada', req: ['pase', 10] },
  { id: 'veterano_nk', n: 'Veterano de Neo-Kaigan', req: ['pase', 30] },
  { id: 'leyenda_t', n: 'Leyenda de la temporada', req: ['pase', 48] },
].forEach(x => { if (!D.titles.some(t => t.id === x.id)) D.titles.push(x); });
D.pass = [
  ['cr', 150], ['spray', 'estrella'], ['cr', 200], ['charm', 'dado'], ['camo', 'tigre'],
  ['cr', 200], ['card', 'ceniza'], ['spray', 'ojo'], ['cr', 250], ['title', 'temporada'],
  ['cr', 250], ['camo', 'digital'], ['charm', 'gato'], ['cr', 250], ['outfit', 'marea_1'],
  ['spray', 'llama'], ['cr', 300], ['card', 'cobalto'], ['cr', 300], ['outfit', 'vertex_1'],
  ['spray', 'diana'], ['cr', 300], ['charm', 'tuerca'], ['cr', 300], ['camo', 'cobalto'],
  ['card', 'halo'], ['cr', 350], ['spray', 'corona'], ['cr', 350], ['title', 'veterano_nk'],
  ['cr', 350], ['outfit', 'ferro_1'], ['charm', 'bala'], ['cr', 400], ['camo', 'fantasma'],
  ['spray', 's_tuerca'], ['cr', 400], ['card', 'neokaigan'], ['cr', 400], ['outfit', 'lince_1'],
  ['charm', 'cubo'], ['cr', 450], ['spray', 's_prisma'], ['cr', 450], ['outfit', 'halo_2'],
  ['card', 'tormenta'], ['cr', 500], ['title', 'leyenda_t'], ['cr', 500], ['knife', 'aurora'],
].map(([t, v]) => t === 'cr' ? { t, n: v } : { t, id: v });

const PASE = {
  sel: null, _hk: '',
  TIPO: { cr: 'Créditos', camo: 'Aspecto para todas las armas', spray: 'Grafiti', charm: 'Llavero', card: 'Tarjeta de jugador', title: 'Título', outfit: 'Atuendo de patrocinador', knife: 'Cuchillo' },
  valida(r) {
    if (!r) return false; if (r.t === 'cr') return true;
    return r.t === 'camo' ? !!D.camos[r.id] : r.t === 'spray' ? D.sprays.some(s => s.id === r.id) : r.t === 'charm' ? !!(D.charmById || {})[r.id] : r.t === 'card' ? !!Cards.byId[r.id]
      : r.t === 'title' ? D.titles.some(x => x.id === r.id) : r.t === 'outfit' ? !!(typeof Shop !== 'undefined' && Shop.outfit(r.id)) : r.t === 'knife' ? D.knives.some(k => k.id === r.id) : false;
  },
  nombre(r) {
    if (!this.valida(r)) return '—';
    if (r.t === 'cr') return '◈ ' + r.n.toLocaleString('es'); if (r.t === 'camo') return D.camos[r.id].name; if (r.t === 'spray') return D.sprays.find(s => s.id === r.id).n;
    if (r.t === 'charm') return D.charmById[r.id].n; if (r.t === 'card') return Cards.byId[r.id].name; if (r.t === 'title') return D.titles.find(x => x.id === r.id).n;
    if (r.t === 'outfit') { const o = Shop.outfit(r.id), a = D.agentById[r.id.slice(0, r.id.lastIndexOf('_'))]; return o.n + (a ? ' · ' + (a.short || a.name) : ''); }
    if (r.t === 'knife') return 'Cuchillo ' + D.knives.find(k => k.id === r.id).n; return '—';
  },
  rar(r) {
    if (!this.valida(r) || r.t === 'cr') return 0; if (r.t === 'camo') return D.camos[r.id].rar || 0; if (r.t === 'card') return Cards.byId[r.id].rar || 0; if (r.t === 'title') return 2;
    if (r.t === 'charm') return D.charmById[r.id].rar || 0; if (r.t === 'outfit') return Shop.outfit(r.id).rar || 0; if (r.t === 'knife') return Shop.rar({ k: 'knife', id: r.id }); return 1;
  },
  // entrega una recompensa (también sirve para las de niveles ya pasados)
  dar(r) {
    if (!this.valida(r)) return ''; const t = P.tac.owned, s = SKS();
    if (r.t === 'cr') { P.credits += r.n; return '◈ ' + r.n; }
    if (r.t === 'camo' && !P.owned.camos.includes(r.id)) P.owned.camos.push(r.id);
    if (r.t === 'spray' && !t.sprays.includes(r.id)) t.sprays.push(r.id);
    if (r.t === 'charm' && !s.charms.includes(r.id)) s.charms.push(r.id);
    if (r.t === 'card' && !t.cards.includes(r.id)) t.cards.push(r.id);
    if (r.t === 'outfit' && !s.outfits.includes(r.id)) s.outfits.push(r.id);
    if (r.t === 'knife' && !t.knives.includes(r.id)) t.knives.push(r.id);
    return this.TIPO[r.t] + ' ' + this.nombre(r);
  },
  // ---------- arte ----------
  big(r) {
    if (!this.valida(r)) return '';
    if (r.t === 'cr') return `<span class="pbp-cr"><i></i><b>${r.n.toLocaleString('es')}</b><small>CRÉDITOS</small></span>`;
    if (r.t === 'camo') return Thumbs.img('gP|kestrel|' + r.id, () => Skins.with({ id: r.id, v: 0, charm: '' }, () => GUN.make('kestrel', r.id, false)), 'pbp-im', 860, 360, { gun: 1 });
    if (r.t === 'knife') return Thumbs.img('kP|' + r.id, () => Blade.make(r.id), 'pbp-im', 760, 320, { ry: -0.15 });
    if (r.t === 'charm') return Thumbs.img('cP|' + r.id, () => Skins.charm(r.id), 'pbp-im sq', 300, 300, { flat: false, ry: 0.5, rx: 0.15, pad: 1.25 });
    if (r.t === 'outfit') { const o = Shop.outfit(r.id), aid = r.id.slice(0, r.id.lastIndexOf('_')), i = D.outfitsBy[aid].indexOf(o); return this.traje(aid, i, 'pbp-im tall', 300, 440); }
    if (r.t === 'spray') return `<img class="pbp-im xspr" src="${Spray.url(r.id)}" alt="">`;
    if (r.t === 'card') return `<span class="pbp-card">${TJ.alta(Object.assign(TJ.yo(), { cd: r.id }), { anim: true })}</span>`;
    if (r.t === 'title') return `<span class="pbp-title"><small>TÍTULO</small><b>${esc(this.nombre(r))}</b></span>`;
    return '';
  },
  small(r) {
    if (!this.valida(r)) return '';
    if (r.t === 'cr') return '<span class="pbp-sc"><i></i></span>';
    if (r.t === 'camo') return Thumbs.gun('kestrel', r.id, 0, '', 160, 80);
    if (r.t === 'knife') return Thumbs.knife(r.id, '', 160, 80);
    if (r.t === 'charm') return Thumbs.charm(r.id, '', 72);
    if (r.t === 'outfit') { const o = Shop.outfit(r.id), aid = r.id.slice(0, r.id.lastIndexOf('_')); return Thumbs.outfit(aid, D.outfitsBy[aid].indexOf(o), '', 120, 176); }
    if (r.t === 'spray') return `<img class="xspr" src="${Spray.url(r.id)}" alt="">`;
    if (r.t === 'card') { const c = Cards.byId[r.id]; return `<span class="pbp-sca">${TJ.arte(c)}</span>`; }
    if (r.t === 'title') return `<span class="pbp-st"><i>TÍTULO</i>${esc(this.nombre(r))}</span>`;
    return '';
  },
  traje(aid, i, cls, w, h) {
    return Thumbs.img('oP|' + aid + '|' + i, () => { const r = Rig.make({ _opr: 1, aid, team: 0, outfit: i, rim: null }); const t0 = G.now; G.now = 0; try { Rig.pose(r, { speed: 0, anim: 0, pitch: 0.05 }); } catch (e) { } G.now = t0; r.outer.userData._rig = r; return r.outer; },
      cls, w, h, { flat: false, ry: Math.PI + 0.38, rx: 0.02, pad: 1.04, done: o => { try { Rig.dispose(o.userData._rig); } catch (e) { } } });
  },
  // ---------- página ----------
  actual() { return Math.min(P.pass.tier, D.pass.length - 1); },
  ficha(i) {
    const r = D.pass[i], got = i < P.pass.tier, cur = i === P.pass.tier, rar = this.rar(r);
    const st = got ? '<em class="ok">CONSEGUIDO</em>' : cur ? '<em class="nx">SIGUIENTE</em>' : `<em>NIVEL ${i + 1}</em>`;
    return `<div class="pbp-prev" style="--r:${D.RARC[rar]}"><div class="pbp-art ty-${r.t}">${this.big(r)}</div>
      <div class="pbp-name"><small>${esc(this.TIPO[r.t] || '')}${r.t !== 'cr' ? ' · ' + D.RAR[rar] : ''}</small><b>${esc(this.nombre(r))}</b>${st}</div></div>`;
  },
  pagina() {
    const n = D.pass.length, caps = Math.ceil(n / 5), tier = P.pass.tier; if (this.sel === null || this.sel >= n) this.sel = this.actual();
    const sel = this.sel, cap = Math.floor(sel / 5), into = P.pass.xp - tier * D.PASS_XP, done = tier >= n;
    const capB = c => { const a = c * 5, b = Math.min(n, a + 5), ok = tier >= b, on = tier >= a && tier < b; return `<button class="${c === cap ? 'act' : ''} ${ok ? 'ok' : ''} ${on ? 'on' : ''}" data-act="pscap" data-id="${c}" title="Capítulo ${c + 1}">${c + 1}</button>`; };
    const tile = i => { const r = D.pass[i], got = i < tier, rar = this.rar(r), last = i % 5 === 4;
      return `<button class="pbp-t ${got ? 'got' : ''} ${i === sel ? 'act' : ''} ${i === tier ? 'cur' : ''} ${last ? 'cap' : ''} t-${r.t}" data-act="pstier" data-id="${i}" data-psh="${i}" style="--r:${D.RARC[rar]}"><span class="pbp-ti">${this.small(r)}</span><small>NIVEL ${i + 1}</small>${got ? '<i class="pbp-ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>' : `<i class="pbp-lk">${TJ.CANDADO}</i>`}${last ? '<em>CAPÍTULO</em>' : ''}</button>`; };
    const tiles = []; for (let i = cap * 5; i < Math.min(n, cap * 5 + 5); i++) tiles.push(tile(i));
    const daily = P.daily.list.map(k => { const d = D.challenges.find(x => x.id === k.id); return d ? `<div class="pbp-d ${k.done ? 'done' : ''}"><b>${esc(d.text)}</b><i><u style="width:${Math.min(100, k.prog / d.n * 100).toFixed(0)}%"></u></i><span>${k.done ? '✓' : Math.min(k.prog, d.n) + ' / ' + d.n}</span><small>+${d.xp} XP</small></div>` : ''; }).join('');
    return `<div class="pbp">
      <div class="pbp-h"><small>PASE DE BATALLA</small><h2>NEO-KAIGAN <i>:</i> TEMPORADA ${P.tac.season}</h2><nav class="pbp-caps">${Array.from({ length: caps }, (_, c) => capB(c)).join('')}</nav></div>
      <div class="pbp-main"><section class="pbp-c" id="psprev">${this.ficha(sel)}</section>
        <aside class="pbp-side"><div class="pbp-prog"><small>TU PROGRESO</small><b>NIVEL ${tier} <span>/ ${n}</span></b>${done ? '<em class="ok">¡Pase completado!</em>' : `<i class="pbp-bar"><u style="width:${(into / D.PASS_XP * 100).toFixed(1)}%"></u></i><em>${into.toLocaleString('es')} / ${D.PASS_XP.toLocaleString('es')} XP para el nivel ${tier + 1}</em>`}<p>Ganas XP del pase al terminar cada partida y con los desafíos. Es gratis para todos.</p></div>
          <div class="pbp-des"><small>DESAFÍOS DE HOY</small>${daily}</div></aside></div>
      <div class="pbp-strip"><button class="pbp-arr" data-act="pscap" data-id="${Math.max(0, cap - 1)}" ${cap ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div class="pbp-ts">${tiles.join('')}</div><button class="pbp-arr" data-act="pscap" data-id="${Math.min(caps - 1, cap + 1)}" ${cap < caps - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
    </div>`;
  },
  vista(i) { const el = $('psprev'); if (el) el.innerHTML = this.ficha(i); },
};
// el pase entrega los tipos nuevos (y el nombre de cada recompensa en los resultados)
Prog.passAdd = function (n) {
  const got = []; P.pass.xp += Math.round(n * 0.5);
  while (P.pass.tier < D.pass.length && P.pass.xp >= (P.pass.tier + 1) * D.PASS_XP) { const r = D.pass[P.pass.tier]; P.pass.tier++; const g = PASE.dar(r); if (g) got.push(g); }
  return got;
};
Prog.passRewardName = function (r) { return PASE.nombre(r); };
{ const p0 = TJ.progTitulo.bind(TJ); TJ.progTitulo = function (x) { if (x && x.req && x.req[0] === 'pase') return { v: Math.min(P.pass.tier, x.req[1]), n: x.req[1] }; return p0(x); }; }
{ const ok0 = Menu.titleOk; Menu.titleOk = function (x) { if (x && x.req && x.req[0] === 'pase') return P.pass.tier >= x.req[1]; return ok0.apply(this, arguments); }; }
{ const rq0 = Menu.titleReq; Menu.titleReq = function (x) { if (x && x.req && x.req[0] === 'pase') return 'Nivel ' + x.req[1] + ' del pase'; return rq0.apply(this, arguments); }; }
Menu.progPage = function () { return PASE.pagina(); };

// ---------- tienda ----------
const TND = {
  idx: 0, t0: 0, hover: false, ROT: 9000,
  sets() { const n = D.skinSets.length, b = (Math.floor(dayNum() / 2) * 3 + 1) % n, out = []; for (let k = 0; out.length < Math.min(3, n) && k < n; k++) { const s = D.skinSets[(b + k * 2) % n]; if (!out.includes(s)) out.push(s); } return out; },
  reloj(ms) { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = v => String(v).padStart(2, '0'); return (d ? d + ':' : '') + p(h) + ':' + p(m) + ':' + p(x); },
  art(it, sz) { return Shop.art(it, sz).replace('class="spr"', 'class="xspr"'); },
  arma(w, id, cls, W, H) { return Thumbs.img('gH|' + w + '|' + id, () => Skins.with({ id, v: 0, charm: '' }, () => GUN.make(w, id, false)), cls, W, H, { gun: 1 }); },
  cuchillo(id, cls, W, H) { return Thumbs.img('kH|' + id, () => Blade.make(id), cls, W, H, { ry: -0.15 }); },
  heroe() {
    const L = this.sets(), s = L[this.idx % L.length], b = Shop.bundle(s), done = !b.items.length, ws = s.items.filter(i => i.k === 'skin'), kn = s.items.find(i => i.k === 'knife');
    const piezas = s.items.map(it => `<button class="tnd-pz ${Shop.owns(it) ? 'own' : ''}" data-act="shview" data-k="${it.k}" data-id="${it.id}" data-w="${it.w || ''}" title="${esc(Shop.name(it))}" style="--r:${D.RARC[Shop.rar(it)]}">${this.art(it)}<em>${Shop.owns(it) ? 'TUYO' : '◈ ' + Shop.price(it).toLocaleString('es')}</em></button>`).join('');
    return `<div class="tnd-bg" style="--c0:${s.c[0]};--c1:${s.c[1]};--c2:${s.c[2]}"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i><span class="tnd-kana">${s.kana}</span></div>
      <div class="tnd-art">${ws[0] ? `<span class="w1">${this.arma(ws[0].w, ws[0].id, '', 760, 320)}</span>` : ''}${ws[1] ? `<span class="w2">${this.arma(ws[1].w, ws[1].id, '', 680, 290)}</span>` : ''}${ws[2] ? `<span class="w3">${this.arma(ws[2].w, ws[2].id, '', 560, 240)}</span>` : ''}${kn ? `<span class="kn">${this.cuchillo(kn.id, '', 420, 180)}</span>` : ''}</div>
      <div class="tnd-info"><div class="tnd-lab"><b>DESTACADO</b><i></i><span class="tnd-t" data-t="dest">${this.reloj(Shop.featLeft())}</span></div>
        <h2>${esc(s.n.toUpperCase())} <small>// T${P.tac.season}</small></h2><em class="tnd-tipo">COLECCIÓN · ${D.RAR[s.rar].toUpperCase()}</em>
        <p>${esc(s.theme)} Puedes comprar las piezas sueltas o el lote completo.</p>
        <div class="tnd-buy">${done ? '<span class="tnd-own">COLECCIÓN COMPLETA</span>' : `<button class="tnd-price" data-act="tndlote" data-id="${s.id}"><i></i>${b.price.toLocaleString('es')}</button><div><s>◈ ${b.full.toLocaleString('es')}</s><small>−25 % EL LOTE</small></div>`}</div>
        <div class="tnd-pzs">${piezas}</div></div>`;
  },
  tabs() { const L = this.sets(); return L.map((s, i) => `<button class="${i === this.idx % L.length ? 'act' : ''}" data-act="tndset" data-id="${i}"><b>${esc(s.n.toUpperCase())}</b><i><u></u></i></button>`).join(''); },
  oferta(it, cls) {
    const own = Shop.owns(it), r = Shop.rar(it), sk = it.k === 'skin', c = sk ? D.camos[it.id] : null, w = sk ? c.w || it.w || 'kestrel' : null;
    const art = sk ? this.arma(w, it.id, '', 460, 200) : it.k === 'knife' ? this.cuchillo(it.id, '', 420, 180) : this.art(it, cls === 'tall' ? 'l' : '');
    const name = sk ? (c.set ? c.name + ' ' + D.weapons[w].name : c.name) : Shop.name(it);
    return `<button class="tnd-o ${cls || ''} ${own ? 'own' : ''}" data-act="shview" data-k="${it.k}" data-id="${it.id}" data-w="${it.w || ''}" style="--r:${D.RARC[r]}"><span class="tnd-oart">${art}</span>
      <span class="tnd-op">${own ? 'TUYO' : `<i></i>${Shop.price(it).toLocaleString('es')}`}</span><span class="tnd-rk" title="${D.RAR[r]}"></span><b>${esc(name.toUpperCase())}</b><small>${esc(Shop.kind(it))}${sk && !c.set ? ' · todas las armas' : ''}</small></button>`;
  },
  pagina() {
    const t = Shop.today();
    return `<div class="tnd"><section class="tnd-hero" id="tndhero">${this.heroe()}</section><div class="tnd-tabs" id="tndtabs">${this.tabs()}</div>
      <div class="tnd-h"><b>OFERTAS</b><i></i><span class="tnd-t" data-t="dia">${this.reloj(Shop.untilMidnight())}</span></div>
      <div class="tnd-of">${t.offers.map(it => this.oferta(it)).join('')}</div>
      <div class="tnd-row"><section><div class="tnd-h"><b>ACCESORIOS</b></div><div class="tnd-acc">${t.acc.map(it => this.oferta(it, 'sm')).join('')}</div></section>
        <section><div class="tnd-h"><b>ATUENDOS</b></div><div class="tnd-out">${t.outfits.map(it => this.oferta(it, 'tall')).join('')}</div></section></div>
      <div class="tnd-caja"><div><b>CAJA DE SUMINISTROS</b><small>Un aspecto Común o Raro (para todas las armas) que aún no tengas.</small></div><button data-act="crate"><i></i>400</button></div>
      <p class="tnd-nota">Todo se compra con ◈ créditos que ganas jugando. Sin dinero real.</p></div>`;
  },
  ir(i) {
    const L = this.sets(); this.idx = ((i % L.length) + L.length) % L.length; this.t0 = performance.now();
    const h = $('tndhero'), tb = $('tndtabs'); if (!h || !tb) return; h.classList.remove('in'); void h.offsetWidth; h.innerHTML = this.heroe(); h.classList.add('in'); tb.innerHTML = this.tabs();
  },
};
// el destacado tiene tres colecciones: todas se pueden comprar
{ const h0 = Shop.has.bind(Shop); Shop.has = function (it) { return h0(it) || TND.sets().some(s => s.items.some(a => a.k === it.k && a.id === it.id)); }; }
Shop.page = function () { return TND.pagina(); };
Menu.shopRefresh = function () { const l = $('lmain'), y = l ? l.scrollTop : 0; Menu.render(); const l2 = $('lmain'); if (l2) l2.scrollTop = y; };
Menu.credits = function () { const c = document.querySelector('.t3cr'); if (c) c.lastChild.textContent = P.credits.toLocaleString('es'); };

// ---------- barra de arriba: TIENDA y PASE a la vista ----------
{ const N = MENU3.NAV, arms = N.find(n => n.id === 'arms'), prof = N.find(n => n.id === 'prof');
  if (arms) arms.tabs = arms.tabs.filter(t => t !== 'shop'); if (prof) prof.tabs = prof.tabs.filter(t => t !== 'prog');
  if (MENU3.SUB.arms) MENU3.SUB.arms = MENU3.SUB.arms.filter(s => s[0] !== 'shop'); if (MENU3.SUB.prof) MENU3.SUB.prof = MENU3.SUB.prof.filter(s => s[0] !== 'prog');
  if (!N.some(n => n.id === 'shop')) N.splice(N.indexOf(arms) + 1, 0, { id: 'shop', n: 'TIENDA', tabs: ['shop'] });
  const play = N.find(n => n.play); if (!N.some(n => n.id === 'prog')) N.splice(N.indexOf(play) + 1, 0, { id: 'prog', n: 'PASE', tabs: ['prog'] }); }

// ---------- acciones ----------
{ const a0 = Menu.act; Menu.act = function (a, d) {
    if (a === 'tndset') { TND.ir(+d.id); Snd.ui(); return; }
    if (a === 'tndlote') { const s = D.skinSetById[d.id]; if (s && Shop.buyBundle(s)) { Menu.shopRefresh(); } return; }
    if (a === 'shbundle') { if (Shop.buyBundle(TND.sets()[TND.idx % TND.sets().length])) Menu.shopRefresh(); return; }
    if (a === 'pscap') { PASE.sel = Math.min(D.pass.length - 1, (+d.id) * 5 + (P.pass.tier >= (+d.id) * 5 && P.pass.tier < (+d.id) * 5 + 5 ? P.pass.tier - (+d.id) * 5 : 0)); Snd.ui(); this.render(); return; }
    if (a === 'pstier') { PASE.sel = +d.id; Snd.ui(); this.render(); return; }
    return a0.apply(this, arguments);
  }; }
{ const r0 = Menu.render; Menu.render = function () { if (this.tab !== 'prog') PASE.sel = null; if (this.tab === 'shop' && TND._tab !== 'shop') TND.t0 = performance.now(); TND._tab = this.tab; return r0.apply(this, arguments); }; }
// el pase muestra en grande el nivel que señalas
document.addEventListener('mouseover', e => {
  if (typeof Menu === 'undefined' || G.state !== 'menu') return;
  if (Menu.tab === 'prog') { const t = e.target && e.target.closest ? e.target.closest('[data-psh]') : null, k = t ? t.dataset.psh : ''; if (k === PASE._hk) return; PASE._hk = k; PASE.vista(k ? +k : PASE.sel); }
  if (Menu.tab === 'shop') { const h = e.target && e.target.closest ? e.target.closest('#tndhero') : null; TND.hover = !!h; }
});
// relojes y destacado que se turna solo
setInterval(() => {
  if (typeof Menu === 'undefined' || Menu.tab !== 'shop' || G.state !== 'menu' || typeof document === 'undefined' || !document.querySelector) return;
  for (const el of document.querySelectorAll('.tnd-t')) el.textContent = TND.reloj(el.dataset.t === 'dest' ? Shop.featLeft() : Shop.untilMidnight());
  if (TND.hover) TND.t0 += 1000; else if (performance.now() - TND.t0 > TND.ROT) TND.ir(TND.idx + 1);
}, 1000);

{ const st = document.createElement('style'); st.textContent = `
/* barra de arriba con siete secciones */
@media (max-width:1680px){.t3nav{gap:clamp(2px,.5vw,10px)}.t3nav button{padding:0 clamp(8px,.9vw,16px);letter-spacing:.12em}.t3nav button.play{padding:0 clamp(18px,2vw,36px)}}
@media (max-width:1440px){.t3logo{min-width:0}.t3logo b{font-size:26px}.t3nav button{font-size:clamp(16px,1.3vw,20px);letter-spacing:.1em}.t3nav button.play{font-size:clamp(20px,1.6vw,26px);margin:9px 6px}.t3right{min-width:0;gap:10px}}
/* ---------- TIENDA ---------- */
.tnd{max-width:1520px;margin:0 auto;padding:16px 30px 40px;display:flex;flex-direction:column;gap:14px}
.tnd-hero{position:relative;height:clamp(330px,47vh,470px);overflow:hidden;border:1px solid var(--linea-2);background:var(--fondo)}
.tnd-hero.in .tnd-art,.tnd-hero.in .tnd-info{animation:tndIn .55s var(--ease) both}.tnd-hero.in .tnd-art{animation-delay:.05s}
@keyframes tndIn{from{opacity:0;transform:translateX(26px)}}
.tnd-bg{position:absolute;inset:0;overflow:hidden;background:linear-gradient(120deg,color-mix(in srgb,var(--c1) 85%,#000) 0%,color-mix(in srgb,var(--c0) 55%,var(--c1)) 55%,color-mix(in srgb,var(--c2) 45%,var(--c1)) 100%)}
.tnd-bg i{position:absolute;display:block;transform:skewX(-24deg)}
.tnd-bg .b1{left:42%;top:-10%;width:22%;height:130%;background:linear-gradient(180deg,color-mix(in srgb,var(--c2) 55%,transparent),transparent);opacity:.55}
.tnd-bg .b2{left:62%;top:-10%;width:8%;height:130%;background:color-mix(in srgb,var(--c0) 70%,transparent);opacity:.45}
.tnd-bg .b3{left:74%;top:-10%;width:30%;height:130%;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--c2) 35%,transparent));opacity:.6}
.tnd-bg .b4{left:0;top:0;width:58%;height:100%;transform:none;background:linear-gradient(90deg,rgba(15,25,35,.92),rgba(15,25,35,.7) 60%,transparent)}
.tnd-bg:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(-66deg,rgba(255,255,255,.035) 0 2px,transparent 2px 18px),linear-gradient(0deg,rgba(15,25,35,.75),transparent 35%)}
.tnd-kana{position:absolute;right:2%;bottom:-4%;font:400 clamp(70px,11vh,120px)/1 var(--f-tit);letter-spacing:.06em;color:rgba(255,255,255,.07);white-space:nowrap}
.tnd-art{position:absolute;left:36%;right:-2%;top:0;bottom:0;pointer-events:none}
.tnd-art span{position:absolute;display:block}.tnd-art img{width:100%;height:auto;filter:drop-shadow(0 18px 26px rgba(0,0,0,.55))}
.tnd-art .w1{left:8%;top:9%;width:72%;transform:rotate(-9deg)}.tnd-art .w2{left:24%;top:38%;width:64%;transform:rotate(-9deg)}.tnd-art .w3{left:3%;top:58%;width:50%;transform:rotate(-9deg)}.tnd-art .kn{left:62%;top:62%;width:34%;transform:rotate(-24deg)}
.tnd-info{position:absolute;left:0;top:0;bottom:0;width:min(560px,44%);padding:24px 30px;display:flex;flex-direction:column;gap:8px}
.tnd-lab{display:flex;align-items:center;gap:12px;font:600 12px var(--f-sub);letter-spacing:.24em}.tnd-lab b{color:var(--hueso)}.tnd-lab i{width:1px;height:14px;background:var(--linea-2)}.tnd-lab .tnd-t{color:var(--cian);font-variant-numeric:tabular-nums}
.tnd-info h2{margin:4px 0 0;font:400 clamp(44px,6vh,64px)/.95 var(--f-tit);letter-spacing:.03em;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.4)}.tnd-info h2 small{font-size:.5em;color:rgba(255,255,255,.6);letter-spacing:.12em}
.tnd-tipo{font:600 12px var(--f-sub);font-style:normal;letter-spacing:.24em;color:rgba(236,232,225,.7)}
.tnd-info p{margin:2px 0 0;max-width:420px;font:400 13.5px/1.5 var(--f-txt);color:rgba(236,232,225,.82)}
.tnd-buy{display:flex;align-items:center;gap:14px;margin-top:auto}
.tnd-price{display:flex;align-items:center;gap:10px;height:48px;padding:0 22px;border:1px solid rgba(255,255,255,.3);background:rgba(15,25,35,.55);backdrop-filter:blur(6px);color:#fff;font:400 28px/1 var(--f-tit);letter-spacing:.06em;cursor:pointer;transition:background var(--t-r),border-color var(--t-r),transform var(--t-r)}
.tnd-price:hover{background:var(--rojo);border-color:var(--rojo);transform:translateY(-2px)}
.tnd-price i,.tnd-op i,.tnd-caja button i{display:inline-block;width:.6em;height:.6em;transform:rotate(45deg);border:2px solid currentColor;margin-right:2px}
.tnd-buy s{display:block;font:500 13px var(--f-txt);color:rgba(236,232,225,.55)}.tnd-buy small{font:600 11px var(--f-sub);letter-spacing:.18em;color:var(--cian)}
.tnd-own{font:600 14px var(--f-sub);letter-spacing:.2em;color:var(--cian)}
.tnd-pzs{display:flex;gap:6px;flex-wrap:wrap}
.tnd-pz{position:relative;width:64px;height:54px;padding:2px;border:1px solid rgba(255,255,255,.16);background:rgba(15,25,35,.6);cursor:pointer;overflow:hidden;transition:transform var(--t-r) var(--ease),border-color var(--t-r)}
.tnd-pz:before{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--r)}
.tnd-pz:hover{transform:translateY(-3px);border-color:var(--rojo)}.tnd-pz img,.tnd-pz .cardmini,.tnd-pz .cardmini svg{max-width:100%;max-height:34px;display:block;margin:0 auto}.tnd-pz .cardmini{height:34px;aspect-ratio:5/8}
.tnd-pz em{position:absolute;left:0;right:0;bottom:2px;font:600 9px var(--f-sub);font-style:normal;letter-spacing:.06em;text-align:center;color:var(--hueso)}.tnd-pz.own{opacity:.55}
.tnd-tabs{display:flex;gap:4px;margin-top:-6px}
.tnd-tabs button{flex:1;position:relative;height:42px;border:0;background:rgba(236,232,225,.04);color:var(--gris);font:600 12px var(--f-sub);letter-spacing:.22em;cursor:pointer;transition:color var(--t-r),background var(--t-r)}
.tnd-tabs button:hover{color:var(--hueso);background:rgba(236,232,225,.07)}.tnd-tabs button.act{color:var(--hueso);background:rgba(236,232,225,.08)}
.tnd-tabs button i{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(236,232,225,.12)}.tnd-tabs button.act u{display:block;height:100%;background:var(--cian);transform-origin:left;animation:tndBar 9s linear both}
#tndhero:hover~.tnd-tabs button.act u{animation-play-state:paused}
@keyframes tndBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.tnd-h{display:flex!important;align-items:center;gap:12px;margin-top:10px;font:600 13px var(--f-sub);letter-spacing:.24em}.tnd-h b{color:var(--hueso)}.tnd-h i{width:1px;height:14px;background:var(--linea-2)}.tnd-h .tnd-t{color:var(--cian);font-variant-numeric:tabular-nums}
.tnd-of{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tnd-o{position:relative;display:block;height:170px;padding:0;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:linear-gradient(150deg,color-mix(in srgb,var(--r) 58%,#0F1923) 0%,color-mix(in srgb,var(--r) 22%,#0F1923) 55%,#111823 100%);color:#fff;cursor:pointer;text-align:left;transition:transform var(--t-m) var(--ease),box-shadow var(--t-m),border-color var(--t-m)}
.tnd-o:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(-66deg,rgba(255,255,255,.04) 0 2px,transparent 2px 16px)}
.tnd-o:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.45);box-shadow:0 16px 34px rgba(0,0,0,.5),0 0 26px color-mix(in srgb,var(--r) 45%,transparent)}
.tnd-oart{position:absolute;left:6%;right:6%;top:10%;bottom:30%;display:flex;align-items:center;justify-content:center}.tnd-oart img{max-width:100%;max-height:100%;filter:drop-shadow(0 10px 14px rgba(0,0,0,.5));transition:transform .35s var(--ease)}
.tnd-o:hover .tnd-oart img{transform:scale(1.06) rotate(-3deg)}
.tnd-op{position:absolute;right:10px;top:9px;display:flex;align-items:center;gap:6px;padding:4px 8px;background:rgba(15,25,35,.55);font:400 19px/1 var(--f-tit);letter-spacing:.06em}
.tnd-rk{position:absolute;right:12px;top:42px;width:12px;height:12px;transform:rotate(45deg);background:var(--r);box-shadow:0 0 10px var(--r)}
.tnd-o b{position:absolute;left:14px;right:14px;bottom:24px;font:400 22px/1 var(--f-tit);letter-spacing:.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tnd-o small{position:absolute;left:14px;bottom:9px;font:500 11px var(--f-txt);color:rgba(236,232,225,.7)}
.tnd-o.own{filter:saturate(.6)}.tnd-o.own .tnd-op{background:var(--cian);color:#0F1923;font-size:14px;letter-spacing:.2em}
.tnd-row{display:grid;grid-template-columns:1.25fr 1fr;gap:22px}
.tnd-acc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.tnd-out{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.tnd-o.sm{height:140px}.tnd-o.sm .tnd-oart{top:8%;bottom:34%}.tnd-o.sm .tnd-oart .cardmini{display:block;height:100%;aspect-ratio:5/8}.tnd-o.sm .tnd-oart .cardmini svg{width:100%;height:100%}.tnd-o.sm .tnd-oart img.xspr{height:100%;width:auto}
.tnd-o.sm b,.tnd-o.tall b{font-size:17px}
.tnd-o.tall{height:240px}.tnd-o.tall .tnd-oart{top:4%;bottom:24%}
.tnd-caja{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:6px;padding:16px 20px;border:1px solid var(--linea-2);background:linear-gradient(90deg,rgba(255,70,85,.14),rgba(236,232,225,.03))}
.tnd-caja b{display:block;font:400 26px/1 var(--f-tit);letter-spacing:.05em}.tnd-caja small{font:400 13px var(--f-txt);color:var(--gris)}
.tnd-caja button{display:flex;align-items:center;gap:8px;height:44px;padding:0 22px;border:0;background:var(--rojo);color:#fff;font:400 24px/1 var(--f-tit);letter-spacing:.06em;cursor:pointer;transition:filter var(--t-r),transform var(--t-r)}.tnd-caja button:hover{filter:brightness(1.1);transform:translateY(-2px)}
.tnd-nota{margin:0;font:400 12px var(--f-txt);color:var(--gris);text-align:center}
@media (max-width:1300px){.tnd-of{grid-template-columns:repeat(2,minmax(0,1fr))}.tnd-row{grid-template-columns:1fr}}
/* ---------- PASE ---------- */
.pbp{max-width:1520px;margin:0 auto;padding:14px 30px 30px;display:flex;flex-direction:column;gap:10px;min-height:calc(100vh / var(--uiz,1) - 110px)}
.pbp-h{display:flex;flex-direction:column;align-items:center;text-align:center}.pbp-h small{font:600 11px var(--f-sub);letter-spacing:.34em;color:var(--rojo)}
.pbp-h h2{margin:2px 0 8px;font:400 clamp(38px,5.4vh,56px)/1 var(--f-tit);letter-spacing:.08em;color:#e9f3c8;text-shadow:0 0 22px rgba(222,255,140,.18)}.pbp-h h2 i{font-style:normal;color:var(--rojo)}
.pbp-caps{display:inline-flex;align-items:center;gap:2px;padding:0 10px;border-bottom:1px solid var(--linea-2)}
.pbp-caps button{position:relative;display:grid;place-items:center;padding:0;width:46px;height:34px;border:0;background:none;text-align:center;color:var(--gris);font:600 13px var(--f-sub);cursor:pointer;transition:color var(--t-r)}
.pbp-caps button:hover{color:var(--hueso)}.pbp-caps button.ok{color:var(--cian)}.pbp-caps button.on:after{content:"";position:absolute;left:50%;bottom:4px;width:4px;height:4px;transform:translateX(-50%) rotate(45deg);background:var(--rojo)}
.pbp-caps button.act{color:#0F1923!important;background:#e9f3c8!important}
.pbp-main{flex:1;display:grid;grid-template-columns:1fr 330px;gap:24px;min-height:0}
.pbp-c{position:relative;display:flex;align-items:center;justify-content:center;min-height:clamp(280px,44vh,460px)}
.pbp-prev{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;animation:pbpIn .35s var(--ease) both}
@keyframes pbpIn{from{opacity:0;transform:translateY(10px)}}
.pbp-prev:before{content:"";position:absolute;left:10%;right:10%;top:6%;bottom:22%;background:radial-gradient(50% 55% at 50% 55%,color-mix(in srgb,var(--r) 30%,transparent),transparent 75%);pointer-events:none}
.pbp-art{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:clamp(200px,34vh,360px)}
.pbp-im{max-width:min(820px,92%);max-height:100%;filter:drop-shadow(0 22px 30px rgba(0,0,0,.55))}.pbp-im.tall{height:100%;width:auto}.pbp-im.sq{height:82%;width:auto}.pbp-im.xspr{height:78%;width:auto}
.pbp-card{display:block;height:100%;aspect-ratio:268/640}.pbp-card .tj{height:100%;width:auto;aspect-ratio:268/640}
.pbp-title{display:flex;flex-direction:column;align-items:center;gap:6px;padding:28px 46px;border:1px solid rgba(233,243,200,.4);background:linear-gradient(180deg,rgba(233,243,200,.08),rgba(233,243,200,.02))}.pbp-title small{font:600 11px var(--f-sub);letter-spacing:.3em;color:var(--gris)}.pbp-title b{font:400 46px/1 var(--f-tit);letter-spacing:.06em;color:#e9f3c8}
.pbp-cr{display:flex;flex-direction:column;align-items:center}.pbp-cr i{width:110px;height:110px;transform:rotate(45deg);border:8px solid var(--rojo);box-shadow:0 0 40px rgba(255,70,85,.35),inset 0 0 30px rgba(255,70,85,.25)}.pbp-cr b{margin-top:34px;font:400 64px/1 var(--f-tit);letter-spacing:.04em}.pbp-cr small{font:600 12px var(--f-sub);letter-spacing:.3em;color:var(--gris)}
.pbp-name{position:relative;text-align:center}.pbp-name small{display:block;font:600 11px var(--f-sub);letter-spacing:.24em;color:var(--gris)}.pbp-name b{display:block;font:400 clamp(34px,4.6vh,48px)/1.05 var(--f-tit);letter-spacing:.05em;text-transform:uppercase;color:#fff}
.pbp-name em{display:inline-block;margin-top:6px;padding:3px 10px;font:600 11px var(--f-sub);font-style:normal;letter-spacing:.2em;color:var(--gris);border:1px solid var(--linea-2)}.pbp-name em.ok{color:#0F1923;background:var(--cian);border-color:var(--cian)}.pbp-name em.nx{color:#fff;background:var(--rojo);border-color:var(--rojo)}
.pbp-side{display:flex;flex-direction:column;gap:12px}
.pbp-prog,.pbp-des{padding:16px 18px;border:1px solid var(--linea-2);background:rgba(236,232,225,.04)}
.pbp-prog small,.pbp-des>small{display:block;font:600 11px var(--f-sub);letter-spacing:.24em;color:var(--gris)}.pbp-prog b{display:block;margin:4px 0 8px;font:400 40px/1 var(--f-tit);letter-spacing:.04em}.pbp-prog b span{font-size:22px;color:var(--gris)}
.pbp-bar{display:block;height:6px;background:rgba(236,232,225,.1)}.pbp-bar u{display:block;height:100%;background:linear-gradient(90deg,var(--cian),#9ff3e6)}.pbp-prog em{display:block;margin-top:6px;font:500 12px var(--f-txt);font-style:normal;color:var(--hueso)}.pbp-prog em.ok{color:var(--cian)}
.pbp-prog p{margin:8px 0 0;font:400 12px/1.45 var(--f-txt);color:var(--gris)}
.pbp-d{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin-top:10px}.pbp-d b{font:500 13px var(--f-txt)}.pbp-d i{grid-column:1/3;height:3px;background:rgba(236,232,225,.1)}.pbp-d u{display:block;height:100%;background:var(--rojo)}.pbp-d span{grid-row:1;grid-column:2;font:600 12px var(--f-sub);color:var(--gris)}.pbp-d small{font:500 11px var(--f-txt);color:var(--gris)}.pbp-d.done b{color:var(--cian)}.pbp-d.done u{background:var(--cian)}
.pbp-strip{display:flex;align-items:stretch;justify-content:center;gap:10px;padding-top:6px;border-top:1px solid var(--linea)}
.pbp-arr{width:40px;border:1px solid var(--linea-2);background:none;color:var(--hueso);cursor:pointer;display:grid;place-items:center;transition:border-color var(--t-r),color var(--t-r)}.pbp-arr svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4}.pbp-arr:hover:not([disabled]){border-color:var(--rojo);color:var(--rojo)}.pbp-arr[disabled]{opacity:.3;cursor:default}
.pbp-ts{display:flex;gap:10px}
.pbp-t{position:relative;width:124px;height:118px;padding:0;border:1px solid var(--linea-2);background:linear-gradient(180deg,rgba(236,232,225,.07),rgba(236,232,225,.02));color:var(--hueso);cursor:pointer;overflow:hidden;transition:transform var(--t-m) var(--ease),border-color var(--t-m),box-shadow var(--t-m)}
.pbp-t:before{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--r)}
.pbp-t:hover{transform:translateY(-4px);border-color:rgba(233,243,200,.6);box-shadow:0 12px 26px rgba(0,0,0,.45),0 0 18px rgba(233,243,200,.12)}
.pbp-t.act{border-color:#e9f3c8;box-shadow:0 0 0 1px #e9f3c8,0 12px 26px rgba(0,0,0,.45)}
.pbp-t.cap{width:150px;background:linear-gradient(180deg,rgba(233,243,200,.12),rgba(236,232,225,.03))}
.pbp-ti{position:absolute;left:8px;right:8px;top:8px;bottom:30px;display:flex;align-items:center;justify-content:center}.pbp-ti img{max-width:100%;max-height:100%}.pbp-ti img.xspr{height:100%;width:auto}
.pbp-sc i{display:block;width:30px;height:30px;transform:rotate(45deg);border:4px solid var(--rojo)}.pbp-st{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 8px;border:1px solid rgba(233,243,200,.35);font:400 17px/1.05 var(--f-tit);letter-spacing:.04em;text-align:center;color:#e9f3c8}.pbp-st i{font:600 8.5px var(--f-sub);font-style:normal;letter-spacing:.2em;color:var(--gris)}
.pbp-sca{position:relative;display:block;height:100%;aspect-ratio:3/4;overflow:hidden}.pbp-sca .tj-art{position:absolute;inset:0;background-size:cover}.pbp-sca .tj-art svg{width:100%;height:100%}
.pbp-t small{position:absolute;left:9px;bottom:9px;font:600 10.5px var(--f-sub);letter-spacing:.14em;color:var(--gris)}.pbp-t em{position:absolute;right:8px;bottom:9px;font:600 9px var(--f-sub);font-style:normal;letter-spacing:.14em;color:#e9f3c8}
.pbp-ok,.pbp-lk{position:absolute;right:6px;top:6px;width:20px;height:20px;display:grid;place-items:center}.pbp-ok{background:var(--cian)}.pbp-ok svg{width:14px;height:14px;fill:none;stroke:#0F1923;stroke-width:3}
.pbp-lk{background:rgba(15,25,35,.85)}.pbp-lk svg{width:12px;height:12px;fill:none;stroke:var(--gris);stroke-width:2}
.pbp-t.got{opacity:.7}.pbp-t.cur{border-color:var(--rojo)}.pbp-t.cur small{color:var(--rojo)}
@media (max-height:820px){.pbp-t{height:100px;width:108px}.pbp-t.cap{width:132px}.pbp-art{height:clamp(170px,30vh,300px)}}
@media (max-width:1300px){.pbp-main{grid-template-columns:1fr 280px}.pbp-t{width:104px}.pbp-t.cap{width:126px}}
`; document.head.appendChild(st); }
