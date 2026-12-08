/* ===== Fase 9: arsenal 3D, tienda con rotación diaria, llaveros y atuendos =====
   Arsenal (pestaña ARMAS): todas las armas y el cuchillo, sus aspectos ordenados por rareza, vista 3D que se gira arrastrando y se
   acerca con la rueda, previsualización de la inspección y del disparo, variantes, niveles de la Mítica (con su efecto de baja,
   finisher y brillo por bajas) y llavero por arma. Tienda (pestaña TIENDA): colección destacada que cambia cada 2 días con precio
   de lote, 4 aspectos al día, accesorios, atuendos de patrocinador y la caja de suministros. Todo con créditos del juego. */

// ---------- miniaturas 3D: se renderizan una vez, se guardan como imagen y se cargan poco a poco ----------
const Thumbs = {
  cache: {}, q: [], busy: false, sc: null, cam: null, BLANK: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  setup() {
    if (this.sc) return; const sc = this.sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xe6eeff, 0x2c3038, 0.95)); const k = new THREE.DirectionalLight(0xfff4e8, 1.35); k.position.set(-1.2, 2.2, 3); sc.add(k);
    const r = new THREE.DirectionalLight(0x8fc8ff, 0.8); r.position.set(2.5, 0.6, -2); sc.add(r); this.cam = new THREE.PerspectiveCamera(20, 2, 0.01, 60);
  },
  url(key, make, w, h, opt) { if (this.cache[key]) return this.cache[key]; if (!this.q.some(j => j.key === key)) this.q.push({ key, make, w: w || 256, h: h || 128, opt: opt || {} }); this.kick(); return this.BLANK; },
  img(key, make, cls, w, h, opt) { const u = this.url(key, make, w, h, opt); return `<img class="th ${cls || ''} ${u === this.BLANK ? '' : 'on'}" data-th="${esc(key)}" src="${u}" alt="" draggable="false">`; },
  kick() { if (this.busy) return; this.busy = true; requestAnimationFrame(() => this.pump()); },
  pump() {
    const t0 = performance.now();
    while (this.q.length && performance.now() - t0 < 14) {
      const j = this.q.shift(); let u = this.BLANK; try { u = this.render(j) || this.BLANK; } catch (e) { console.warn('miniatura', j.key, e); }
      this.cache[j.key] = u; document.querySelectorAll('img[data-th]').forEach(im => { if (im.dataset.th === j.key) { im.src = u; im.classList.add('on'); } });
    }
    this.busy = false; if (this.q.length) this.kick();
  },
  // gira el objeto para dejar el eje largo en horizontal, el medio en vertical y la cara plana hacia la cámara
  flat(o) {
    o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), V = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
    const ax = [['x', s.x], ['y', s.y], ['z', s.z]].sort((a, c) => c[1] - a[1]), eL = V[ax[0][0]].clone(), eM = V[ax[1][0]].clone(), eT = V[ax[2][0]].clone(); if (new THREE.Vector3().crossVectors(eL, eM).dot(eT) < 0) eT.negate();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(eL, eM, eT).invert());
  },
  render(j) {
    const r = Game.renderer; if (!r) return null; this.setup(); const o = j.make(); if (!o) return null; const opt = j.opt, root = new THREE.Group(), mid = new THREE.Group(); root.add(mid); mid.add(o);
    if (opt.gun) mid.rotation.y = Math.PI / 2; else if (opt.flat !== false) mid.quaternion.copy(this.flat(o)); root.rotation.set(opt.rx || 0.08, opt.ry !== undefined ? opt.ry : -0.28, opt.rz || 0); this.sc.add(root);
    root.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(root); const c = b.getCenter(new THREE.Vector3()); root.position.sub(c); root.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(root);
    const W = j.w * 2, H = j.h * 2, cam = this.cam, s = b.getSize(new THREE.Vector3()), t = Math.tan(cam.fov * Math.PI / 360), pad = opt.pad || 1.1; cam.aspect = W / H;
    const d = Math.max(s.y / 2 / t, s.x / 2 / (t * cam.aspect)) * pad + s.z / 2; cam.position.set(0, opt.cy || 0, d); cam.lookAt(0, opt.cy || 0, 0); cam.near = d / 50; cam.far = d * 4; cam.updateProjectionMatrix();
    const rt = new THREE.WebGLRenderTarget(W, H, { encoding: THREE.sRGBEncoding }), pt = r.getRenderTarget(), pc = r.getClearColor(new THREE.Color()), pa = r.getClearAlpha();
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(this.sc, cam); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px);
    r.setRenderTarget(pt); r.setClearColor(pc, pa); rt.dispose(); this.sc.remove(root); if (opt.done) opt.done(o);
    const big = document.createElement('canvas'); big.width = W; big.height = H; const bx = big.getContext('2d'), id = bx.createImageData(W, H);
    for (let y = 0; y < H; y++) id.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); bx.putImageData(id, 0, 0);
    const cv = document.createElement('canvas'); cv.width = j.w; cv.height = j.h; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, j.w, j.h); return cv.toDataURL('image/png');
  },
  gun(wid, skin, v, cls, w, h) { return this.img('g|' + wid + '|' + skin + '|' + (v || 0), () => Skins.with({ id: skin, v: v || 0, charm: '' }, () => GUN.make(wid, skin, false)), cls, w || 224, h || 112, { gun: 1 }); },
  knife(id, cls, w, h) { return this.img('k|' + id, () => Blade.make(id), cls, w || 224, h || 112, { ry: -0.15 }); },
  charm(id, cls, s) { return this.img('c|' + id, () => Skins.charm(id), cls, s || 96, s || 96, { flat: false, ry: 0.5, rx: 0.15, pad: 1.25 }); },
  outfit(aid, i, cls, w, h) {
    return this.img('o|' + aid + '|' + i, () => { const r = Rig.make({ _opr: 1, aid, team: 0, outfit: i, rim: null }); const t0 = G.now; G.now = 0; try { Rig.pose(r, { speed: 0, anim: 0, pitch: 0.05 }); } catch (e) { } G.now = t0; r.outer.userData._rig = r; return r.outer; },
      cls, w || 150, h || 220, { flat: false, ry: Math.PI + 0.38, rx: 0.02, pad: 1.04, done: o => { try { Rig.dispose(o.userData._rig); } catch (e) { } } });
  },
};
// vista previa: variante, llavero y nivel que se están mirando (sin equiparlos)
Skins.pv = null;
Skins.with = function (pv, f) { const o = this.pv; this.pv = pv; try { return f(); } finally { this.pv = o; } };
{ const vr = Skins.variant.bind(Skins), ch = Skins.charmOf.bind(Skins), lv = Skins.level.bind(Skins);
  Skins.variant = function (id) { const p = this.pv; if (p && p.id === id && p.v !== undefined) { const s = this.set(id); return s && s.variants ? Math.min(p.v, s.variants.length - 1) : 0; } return vr(id); };
  Skins.charmOf = function (wid) { const p = this.pv; if (p && p.charm !== undefined) return p.charm && D.charmById[p.charm] ? p.charm : null; return ch(wid); };
  Skins.level = function (id) { const p = this.pv; if (p && p.id === id && p.lv !== undefined) return p.lv; return lv(id); };
}

// ---------- tienda ----------
const dayNum = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
const Shop = {
  rng(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; },
  featured() { return D.skinSets[(Math.floor(dayNum() / 2) * 3 + 1) % D.skinSets.length]; },
  untilMidnight() { const d = new Date(), e = new Date(d); e.setHours(24, 0, 0, 0); return e - d; },
  featLeft() { return this.untilMidnight() + (dayNum() % 2 ? 0 : 864e5); },
  hm(ms) { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60); return h >= 24 ? Math.floor(h / 24) + ' d ' + (h % 24) + ' h' : h + ' h ' + (m % 60) + ' min'; },
  today() {
    const d = 'v1|' + dayNum(), st = SKS(); if (st.shop && st.shop.d === d) return st.shop;
    const R = this.rng('tienda|' + d), take = (pool, n, wt) => { const out = [], p = pool.slice(); while (out.length < n && p.length) { const tot = p.reduce((a, x) => a + (wt ? wt(x) : 1), 0); let r = R() * tot, i = 0; for (; i < p.length - 1; i++) { r -= wt ? wt(p[i]) : 1; if (r <= 0) break; } out.push(p.splice(i, 1)[0]); } return out; };
    const ws = Object.keys(D.tacPrice).filter(w => D.weapons[w]), pool = [];
    for (const s of D.skinSets) for (const w of s.w) pool.push({ k: 'skin', id: s.id + '_' + w, w, wt: [0, 40, 30, 16, 7][s.rar] });
    for (const id of ['neon', 'magma', 'vacio', 'aurora']) if (D.camos[id]) pool.push({ k: 'skin', id, w: ws[(R() * ws.length) | 0], wt: 22 });
    const offers = []; for (const it of take(pool, pool.length, x => x.wt)) { if (offers.length >= 4) break; if (offers.some(o => o.w === it.w || o.id === it.id)) continue; offers.push({ k: it.k, id: it.id, w: it.w }); }
    const acc = [...take(D.cards.filter(c => c.price), 2).map(c => ({ k: 'card', id: c.id })), ...take(D.sprays.filter(s => s.price), 2).map(s => ({ k: 'spray', id: s.id })), ...take(D.charms, 2).map(c => ({ k: 'charm', id: c.id }))];
    const outs = []; for (const a of D.agents) (D.outfitsBy[a.id] || []).forEach((o, i) => { if (i) outs.push({ k: 'outfit', id: o.id, aid: a.id, i }); });
    const outfits = []; for (const o of take(outs, outs.length)) { if (outfits.length >= 3) break; if (!outfits.some(x => x.aid === o.aid)) outfits.push(o); }
    st.shop = { d, offers, acc, outfits }; Save.save(); return st.shop;
  },
  find(k, id) { return k === 'knife' ? D.knives.find(x => x.id === id) : k === 'card' ? D.cards.find(x => x.id === id) : k === 'spray' ? D.sprays.find(x => x.id === id) : k === 'charm' ? D.charmById[id] : k === 'outfit' ? this.outfit(id) : D.camos[id]; },
  outfit(id) { const i = id.lastIndexOf('_'), aid = id.slice(0, i), L = D.outfitsBy[aid]; return L ? L[+id.slice(i + 1)] : null; },
  price(it) { const o = this.find(it.k, it.id); return (o && o.price) || 0; },
  rar(it) { const o = this.find(it.k, it.id) || {}; if (it.k === 'knife') return o.rar !== undefined ? o.rar : (D.camos[o.c] || {}).rar || 0; if (it.k === 'card' || it.k === 'spray') return o.rar !== undefined ? o.rar : o.price > 600 ? 3 : o.price > 350 ? 2 : 1; return o.rar || 0; },
  owns(it) { const t = P.tac.owned, s = SKS(); return it.k === 'skin' ? P.owned.camos.includes(it.id) : it.k === 'knife' ? t.knives.includes(it.id) : it.k === 'card' ? t.cards.includes(it.id) : it.k === 'spray' ? t.sprays.includes(it.id) : it.k === 'charm' ? s.charms.includes(it.id) : it.k === 'outfit' ? s.outfits.includes(it.id) : false; },
  give(it) { if (this.owns(it)) return; const t = P.tac.owned, s = SKS(); (it.k === 'skin' ? P.owned.camos : it.k === 'knife' ? t.knives : it.k === 'card' ? t.cards : it.k === 'spray' ? t.sprays : it.k === 'charm' ? s.charms : s.outfits).push(it.id); },
  name(it) {
    const o = this.find(it.k, it.id) || {};
    if (it.k === 'skin') { const c = D.camos[it.id]; return c.set ? c.name + ' · ' + D.weapons[c.w].name : c.name + ' (todas las armas)'; }
    if (it.k === 'knife') return 'Cuchillo ' + o.n; if (it.k === 'card') return 'Tarjeta ' + o.name; if (it.k === 'spray') return 'Grafiti ' + o.n; if (it.k === 'charm') return 'Llavero ' + o.n;
    if (it.k === 'outfit') { const a = D.agentById[it.id.slice(0, it.id.lastIndexOf('_'))]; return o.n + ' · ' + (a ? a.short || a.name : ''); } return '';
  },
  kind(it) { return { skin: 'Aspecto de arma', knife: 'Cuchillo', card: 'Tarjeta de jugador', spray: 'Grafiti', charm: 'Llavero', outfit: 'Atuendo' }[it.k]; },
  art(it, size) {
    const big = size === 'l', W = big ? 360 : 224, H = big ? 180 : 112;
    if (it.k === 'skin') { const c = D.camos[it.id]; return Thumbs.gun(c.w || it.w || 'kestrel', it.id, 0, '', W, H); }
    if (it.k === 'knife') return Thumbs.knife(it.id, '', W, H); if (it.k === 'charm') return Thumbs.charm(it.id, '', big ? 160 : 96);
    if (it.k === 'card') return `<span class="cardmini">${cardArt(D.cards.find(c => c.id === it.id))}</span>`; if (it.k === 'spray') return `<img class="spr" src="${Spray.url(it.id)}" alt="">`;
    if (it.k === 'outfit') { const o = this.outfit(it.id), aid = it.id.slice(0, it.id.lastIndexOf('_')); return Thumbs.outfit(aid, D.outfitsBy[aid].indexOf(o), '', big ? 180 : 120, big ? 264 : 176); } return '';
  },
  has(it) { const t = this.today(), f = this.featured(), same = a => a.k === it.k && a.id === it.id; return t.offers.some(same) || t.acc.some(same) || t.outfits.some(same) || f.items.some(same); },
  bundle(s) { const items = s.items.filter(it => !this.owns(it)), full = items.reduce((a, it) => a + this.price(it), 0); return { items, full, price: Math.round(full * 0.75 / 50) * 50 }; },
  pay(n) { if (P.credits < n) { HUD.toast('Te faltan ' + (n - P.credits).toLocaleString('es') + ' créditos'); Snd.deny(); return false; } P.credits -= n; return true; },
  buy(it) { if (this.owns(it) || !this.has(it)) return false; if (!this.pay(this.price(it))) return false; this.give(it); Save.save(); Snd.levelup(); HUD.toast(this.name(it) + ' ya es tuyo'); return true; },
  buyBundle(s) {
    const b = this.bundle(s); if (!b.items.length || !this.pay(b.price)) return false; b.items.forEach(it => this.give(it)); Save.save(); Snd.levelup();
    const rv = $('reveal'); rv.innerHTML = `<div class="rvb rvset" style="--r:${D.RARC[s.rar]};--c2:${s.c[2]}"><small>COLECCIÓN ${esc(s.n.toUpperCase())}</small><b>¡Todo tuyo!</b><div class="rvi">${s.items.map(it => `<span>${this.art(it)}<em>${esc(this.name(it))}</em></span>`).join('')}</div><button class="ghost" data-act="closerv">ACEPTAR</button></div>`; rv.classList.remove('hidden'); return true;
  },
  card(it, cls) {
    const own = this.owns(it), r = this.rar(it), ex = it.k === 'skin' ? D.camos[it.id] : null;
    return `<div class="shc ${cls || ''} ${own ? 'own' : ''}" style="--r:${D.RARC[r]}"><div class="shc-art">${this.art(it, cls === 'big' ? 'l' : '')}</div>
      <div class="shc-b"><small><i>${D.RAR[r]}</i>${this.kind(it)}${ex && ex.set ? ' · ' + esc(D.skinSetById[ex.set].n) : ''}</small><b>${esc(this.name(it))}</b></div>
      <div class="shc-a"><button class="ghost" data-act="shview" data-k="${it.k}" data-id="${it.id}" data-w="${it.w || ''}">VER</button><button class="buy" data-act="shbuy" data-k="${it.k}" data-id="${it.id}" data-w="${it.w || ''}" ${own ? 'disabled' : ''}>${own ? 'TUYO' : '◈ ' + this.price(it).toLocaleString('es')}</button></div></div>`;
  },
  page() {
    const t = this.today(), f = this.featured(), b = this.bundle(f), done = !b.items.length, hero = f.items.find(i => i.k === 'skin');
    return `<div class="page wide shop2">
      <div class="sh-head"><h2>TIENDA</h2><p>Todo se compra con <b>◈ créditos</b> que ganas jugando. Sin dinero real.</p></div>
      <section class="sh-feat" style="--c0:${f.c[0]};--c1:${f.c[1]};--c2:${f.c[2]};--r:${D.RARC[f.rar]}">
        <div class="shf-bg"><i>${f.kana}</i></div>
        <div class="shf-hero">${Thumbs.gun(hero.w, hero.id, 0, 'hero', 520, 260)}${Thumbs.knife(f.items.find(i => i.k === 'knife').id, 'kn', 260, 130)}</div>
        <div class="shf-info"><small>COLECCIÓN DESTACADA · CAMBIA EN ${this.hm(this.featLeft())}</small><span class="rar">${D.RAR[f.rar].toUpperCase()}</span><h3>${esc(f.n.toUpperCase())}</h3><p>${esc(f.theme)}</p>
          <div class="shf-items">${f.items.map(it => `<button class="shi ${this.owns(it) ? 'own' : ''}" data-act="shview" data-k="${it.k}" data-id="${it.id}" data-w="${it.w || ''}" title="${esc(this.name(it))}">${this.art(it)}<em>${this.owns(it) ? 'TUYO' : '◈ ' + this.price(it).toLocaleString('es')}</em></button>`).join('')}</div>
          <div class="shf-buy">${done ? '<span class="own">COLECCIÓN COMPLETA</span>' : `<s>◈ ${b.full.toLocaleString('es')}</s><button class="buy big" data-act="shbundle">COMPRAR LOTE · ◈ ${b.price.toLocaleString('es')}</button><small>−25 % comprando todo junto</small>`}</div>
        </div>
      </section>
      <h3 class="sh-h">OFERTAS DEL DÍA <small>se renuevan en ${this.hm(this.untilMidnight())}</small></h3>
      <div class="sh-day">${t.offers.map(it => this.card(it, 'big')).join('')}</div>
      <div class="sh-two"><div><h3 class="sh-h">ACCESORIOS</h3><div class="sh-acc">${t.acc.map(it => this.card(it, 'sm')).join('')}</div></div>
        <div><h3 class="sh-h">ATUENDOS DE PATROCINADOR</h3><div class="sh-out">${t.outfits.map(it => this.card(it, 'tall')).join('')}</div></div></div>
      <div class="crate"><div><b>CAJA DE SUMINISTROS</b><small>Un aspecto Común o Raro (para todas las armas) que aún no tengas.</small></div><button class="buy" data-act="crate">ABRIR · ◈ 400</button></div>
    </div>`;
  },
  // vista grande de un accesorio o atuendo (las armas y cuchillos se abren en el arsenal)
  preview(it) {
    const own = this.owns(it), can = this.has(it), r = this.rar(it), rv = $('reveal');
    rv.innerHTML = `<div class="rvb shpv" style="--r:${D.RARC[r]}"><small>${this.kind(it).toUpperCase()} · ${D.RAR[r].toUpperCase()}</small><b>${esc(this.name(it))}</b><div class="pvart">${this.art(it, 'l')}</div>
      <div class="pvbtn">${own ? '<span class="own">EN TU COLECCIÓN</span>' : can ? `<button class="buy" data-act="shbuy" data-k="${it.k}" data-id="${it.id}" data-close="1">COMPRAR · ◈ ${this.price(it).toLocaleString('es')}</button>` : '<span class="own">Hoy no está en la tienda</span>'}<button class="ghost" data-act="closerv">CERRAR</button></div></div>`;
    rv.classList.remove('hidden');
  },
};

// ---------- arsenal ----------
const ARS = {
  wid: null, sel: null, v: 0, ch: undefined, ty: 0, tp: 0.1, td: 1, yaw: 0, pitch: 0.1, dist: 1, inspT: -1, kick: 0, shots: [], model: null, wrap: null, key: '', rect: null, active: false, back: null, slashT: -1,
  GR: [['pi', 'PISTOLAS'], ['smg', 'SUBFUSILES'], ['sg', 'ESCOPETAS'], ['ar', 'FUSILES'], ['mr', 'TIRADOR'], ['sr', 'PRECISIÓN'], ['lmg', 'PESADAS']],
  list() { return Object.keys(D.tacPrice).filter(w => D.weapons[w]); },
  eqOf(w) { return w === 'knife' ? (P.tac.knife || 'base') : (P.weapons[w] || {}).camo || 'base'; },
  own(w, id) { return w === 'knife' ? id === 'base' || P.tac.owned.knives.includes(id) : !!(P.weapons[w] && Prog.camoOwned(w, id)); },
  info(w, id) { if (w === 'knife') { const k = D.knives.find(x => x.id === id) || D.knives[0], c = D.camos[k.c] || D.camos.base; return { id: k.id, name: 'Cuchillo ' + k.n, short: k.n, rar: k.rar !== undefined ? k.rar : c.rar, c: c.c, set: k.set ? D.skinSetById[k.set] : null, cm: c }; }
    const c = D.camos[id] || D.camos.base; return { id, name: c.name, short: c.name, rar: c.rar, c: c.c, set: c.set ? D.skinSetById[c.set] : null, cm: c }; },
  skins(w) {
    const ids = w === 'knife' ? D.knives.map(k => k.id) : Object.keys(D.camos).filter(id => camoFor(w, id));
    return ids.map(id => this.info(w, id)).sort((a, b) => (b.rar - a.rar) || ((b.set ? 1 : 0) - (a.set ? 1 : 0)) || (a.id === 'base' ? -1 : b.id === 'base' ? 1 : a.name.localeCompare(b.name)));
  },
  item(w, id) { return w === 'knife' ? { k: 'knife', id } : { k: 'skin', id, w }; },
  open(w, id, opt) { this.wid = w || this.wid; this.sel = id || this.eqOf(this.wid); this.v = 0; this.ch = opt && opt.charm !== undefined ? opt.charm : undefined; this.back = opt && opt.back || null; this.reset(); if (Menu.tab !== 'arms') Menu.go('arms'); else this.refresh(); },
  pick(w) { this.wid = w; this.sel = this.eqOf(w); this.v = this.sel && Skins.set(this.sel) ? Skins.variant(this.sel) : 0; this.ch = undefined; this.inspT = -1; this.reset(); },
  reset() { this.ty = 0; this.tp = 0.1; this.td = 1; },
  // ---------- página ----------
  page() {
    if (!this.wid || (this.wid !== 'knife' && !D.weapons[this.wid])) this.pick(Menu.wsel && D.weapons[Menu.wsel] ? Menu.wsel : 'kestrel');
    const w = this.wid, kn = w === 'knife', W = kn ? null : D.weapons[w], sk = this.skins(w); if (!sk.some(s => s.id === this.sel)) this.sel = this.eqOf(w);
    const cur = this.info(w, this.sel), eq = this.eqOf(w), owned = sk.filter(s => this.own(w, s.id)).length;
    const wb = id => { const e = this.info(id, this.eqOf(id)); return `<button class="ars-w ${id === w ? 'sel' : ''}" data-act="arsw" data-id="${id}" style="--r:${D.RARC[e.rar]}">${id === 'knife' ? '<span class="kni"></span>' : Icons.img(id)}<small>${id === 'knife' ? 'Cuchillo' : esc(D.weapons[id].name)}</small></button>`; };
    const groups = this.GR.map(([c, n]) => { const ids = this.list().filter(id => D.weapons[id].cls === c); return ids.length ? `<div class="ars-g"><h5>${n}</h5><div>${ids.map(wb).join('')}</div></div>` : ''; }).join('') + `<div class="ars-g"><h5>CUERPO A CUERPO</h5><div>${wb('knife')}</div></div>`;
    const rows = sk.map(s => { const o = this.own(w, s.id); return `<button class="ars-s ${s.id === this.sel ? 'sel' : ''} ${o ? '' : 'lock'} ${s.id === eq ? 'eq' : ''}" data-act="arss" data-id="${s.id}" style="--r:${D.RARC[s.rar]}">
      <span class="ars-th">${kn ? Thumbs.knife(s.id, '', 160, 80) : Thumbs.gun(w, s.id, s.set ? (this.own(w, s.id) ? Skins.variant(s.id) : 0) : 0, '', 160, 80)}</span><b>${esc(s.short)}</b><small>${D.RAR[s.rar]}${s.id === eq ? ' · EQUIPADO' : o ? '' : ' · BLOQUEADO'}</small></button>`; }).join('');
    const pw = P.weapons[w] || {}, stats = kn ? 'Arma cuerpo a cuerpo · Clic: rápido · Clic derecho: fuerte' : `${D.CLS[W.cls]} · ◈ ${(D.tacPrice[w] || 0).toLocaleString('es')} en partida · ${pw.kills || 0} bajas`;
    return `<div class="ars">
      <aside class="ars-l"><div class="ars-wl">${groups}</div><h4>ASPECTOS <small>${owned} / ${sk.length}</small></h4><div class="ars-sl">${rows}</div></aside>
      <section class="ars-v"><header>${this.back ? '<button class="ars-back" data-act="arsback">‹ VOLVER A LA TIENDA</button>' : ''}<small>${kn ? 'CUCHILLO' : esc(D.CLS[W.cls].toUpperCase())}</small><b>${kn ? 'CUCHILLO' : esc(W.name.toUpperCase())}</b><em>${stats}</em></header>
        <div class="ars-drag" id="arsdrag" title="Arrastra para girar · rueda para acercar · doble clic para centrar"></div>
        <footer><button data-act="arsinsp"><kbd>Y</kbd>INSPECCIONAR</button><button data-act="arsfire"><kbd>F</kbd>${kn ? 'ATACAR' : 'DISPARAR'}</button><button data-act="arsreset">CENTRAR VISTA</button><span>Arrastra para girar · rueda para acercar</span></footer></section>
      <aside class="ars-r" style="--r:${D.RARC[cur.rar]};--c2:${cur.c[2]}">${this.side(w, cur)}</aside>
    </div>`;
  },
  side(w, cur) {
    const s = cur.set, own = this.own(w, cur.id), kn = w === 'knife', feats = s && kn ? [{ holo: 'Hoja holográfica', chrome: 'Acero pulido', ink: 'Tinta animada', marea: 'Agua en movimiento', dragon: 'Escamas de neón', cenit: 'Energía reactiva' }[s.mat] || 'Colores y calcomanías', 'Filo de luz de la colección', 'Parte de la colección'] : s ? Skins.feats(s) : ['Colores y calcomanías'].concat(cur.cm.glow ? ['Brillo de neón'] : [], cur.cm.anim ? ['Color animado'] : [], cur.cm.shiny ? ['Acabado metálico'] : []);
    let h = `<div class="ars-rar"><i>${D.RARK[cur.rar]}</i>${D.RAR[cur.rar].toUpperCase()}</div><h3>${esc(cur.name)}</h3>`;
    h += s ? `<div class="ars-set"><small>COLECCIÓN</small><b>${esc(s.n.toUpperCase())}</b><span>${s.kana}</span><p>${esc(s.theme)}</p></div>` : `<p class="ars-gen">${cur.id === 'base' ? 'El acabado de fábrica.' : 'Pintura para todas las armas.'}</p>`;
    h += `<ul class="ars-ft">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
    if (s && s.variants && !kn) { const lv = Skins.level(cur.id), lockV = s.mythic && lv < 5;
      h += `<div class="ars-blk"><h4>VARIANTES${lockV ? ' <small>nivel 5</small>' : ''}</h4><div class="ars-var">${s.variants.map((vv, i) => `<button class="${i === this.v ? 'sel' : ''} ${lockV && i ? 'lk' : ''}" data-act="arsvar" data-id="${i}" title="${esc(vv.n)}" style="--a:${vv.c[0]};--b:${vv.c[1]};--c:${vv.c[2]}"><i></i><small>${esc(vv.n)}</small></button>`).join('')}</div></div>`; }
    if (s && s.mythic && !kn) { const lv = Skins.level(cur.id);
      h += `<div class="ars-blk"><h4>NIVELES <small>${lv} / ${s.levels.length}</small></h4><div class="ars-lv">${s.levels.map((L, i) => `<div class="${i < lv ? 'ok' : ''} ${i === lv ? 'nx' : ''}"><b>${i + 1}</b><span>${esc(L.n)}</span>${i < lv ? '<i>✓</i>' : i === lv && own ? `<button class="buy" data-act="arslv">◈ ${L.cost.toLocaleString('es')}</button>` : `<em>◈ ${L.cost.toLocaleString('es')}</em>`}</div>`).join('')}</div>
        <div class="ars-pv"><button class="ghost" data-act="arskill">VER EFECTO DE BAJA</button><button class="ghost" data-act="arsfin">VER FINISHER</button></div>
        <label class="ars-heat"><span>Bajas en la ronda</span><input type="range" min="0" max="5" step="1" value="${Skins.previewHeat || 0}" data-arsheat="1"><output>${Skins.previewHeat || 0}</output></label></div>`; }
    if (!kn) { const mine = D.charms.filter(c => Skins.ownsCharm(c.id)), cc = this.ch !== undefined ? this.ch : (Skins.charmOf(w) || '');
      h += `<div class="ars-blk"><h4>LLAVERO</h4><div class="ars-ch"><button class="${!cc ? 'sel' : ''}" data-act="arsch" data-id="" title="Sin llavero">✕</button>${mine.map(c => `<button class="${cc === c.id ? 'sel' : ''}" data-act="arsch" data-id="${c.id}" title="${esc(c.n)}" style="--r:${D.RARC[c.rar]}">${Thumbs.charm(c.id, '', 64)}</button>`).join('')}</div>${mine.length ? '' : '<small class="note">Consigue llaveros en la tienda o con las colecciones.</small>'}</div>`; }
    h += `<div class="ars-act">${this.action(w, cur, own)}</div>`; return h;
  },
  action(w, cur, own) {
    const eq = this.eqOf(w) === cur.id, s = cur.set, vOk = !s || !s.variants || !s.mythic || Skins.level(cur.id) >= 5 || this.v === 0, sameV = !s || !s.variants || (SKS().var[cur.id] || 0) === this.v;
    if (own) return eq && sameV ? '<button class="ars-eq on" disabled>EQUIPADO</button>' : `<button class="ars-eq" data-act="arseq" ${vOk ? '' : 'disabled'}>${vOk ? 'EQUIPAR' : 'VARIANTE BLOQUEADA'}</button>`;
    const it = this.item(w, cur.id), c = cur.cm;
    if (Shop.has(it)) return `<button class="ars-eq buy" data-act="arsbuy">COMPRAR · ◈ ${Shop.price(it).toLocaleString('es')}</button><small class="note">Está en la tienda de hoy.</small>`;
    if (w !== 'knife' && c.need) return `<div class="ars-lock"><b>${(P.weapons[w] || {}).kills || 0} / ${c.need}</b> bajas con esta arma para desbloquearlo</div>`;
    if (c.pass) return '<div class="ars-lock">Recompensa del <b>pase de batalla</b></div>';
    return `<div class="ars-lock">${s ? 'De la colección <b>' + esc(s.n) + '</b>. ' : ''}Aparece en la tienda: vuelve otro día.</div>`;
  },
  refresh() { if (Menu.tab !== 'arms' || G.state !== 'menu') return; const sl = document.querySelector('.ars-sl'), st = sl ? sl.scrollTop : 0, wl = document.querySelector('.ars-wl'), wt = wl ? wl.scrollTop : 0; $('lmain').innerHTML = this.page(); this.mount(); const s2 = document.querySelector('.ars-sl'); if (s2) s2.scrollTop = st; const w2 = document.querySelector('.ars-wl'); if (w2) w2.scrollTop = wt; this.stage(); Menu.credits(); },
  mount() {
    const d = $('arsdrag'); if (!d) return; this.measure();
    d.onpointerdown = e => { d.setPointerCapture(e.pointerId); this.drag = { x: e.clientX, y: e.clientY }; d.classList.add('on'); };
    d.onpointermove = e => { if (!this.drag) return; this.ty += (e.clientX - this.drag.x) * 0.011; this.tp = clamp(this.tp + (e.clientY - this.drag.y) * 0.006, -0.75, 0.75); this.drag = { x: e.clientX, y: e.clientY }; };
    d.onpointerup = d.onpointercancel = () => { this.drag = null; d.classList.remove('on'); };
    d.onwheel = e => { e.preventDefault(); this.td = clamp(this.td * (1 + e.deltaY * 0.0012), 0.42, 1.5); };
    d.ondblclick = () => this.reset();
    const hs = document.querySelector('[data-arsheat]'); if (hs) hs.oninput = () => { Skins.previewHeat = +hs.value; hs.nextElementSibling.textContent = hs.value; };
  },
  measure() { const v = document.querySelector('.ars-v'); this.rect = v ? v.getBoundingClientRect() : null; },
  // ---------- escenario 3D ----------
  stage(force) {
    const key = [this.wid, this.sel, this.v, this.ch].join('|'); if (!force && key === this.key && this.wrap && this.wrap.parent === Stage.holder) return; this.key = key;
    Stage.clear(); if (Stage.kind === 'home') Stage.leaveHome(); Stage.kind = 'ars'; let m;
    Skins.with({ id: this.sel, v: this.v, charm: this.ch }, () => { m = this.wid === 'knife' ? Blade.make(this.sel) : GUN.make(this.wid, this.sel, false); });
    const orient = new THREE.Group(), wrap = new THREE.Group(); if (this.wid === 'knife') orient.quaternion.copy(Thumbs.flat(m)); else orient.rotation.y = Math.PI / 2; orient.add(m); wrap.add(orient);
    wrap.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(wrap), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    orient.position.sub(c); m.userData.base = m.position.clone(); m.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.measure(); wrap.scale.setScalar(this.target() / Math.max(s.x, 0.05)); Stage.holder.add(wrap); Stage.holder.position.set(0, 1.18, 0); this.model = m; this.wrap = wrap; this.orient = orient;
  },
  target() {
    const r = this.rect || { width: innerWidth * 0.45, height: innerHeight * 0.6 }, upp = 2 * 4.6 * Math.tan(17 * Math.PI / 180) / innerHeight;
    const k = this.wid === 'knife' ? 0.44 : D.weapons[this.wid].cls === 'pi' ? 0.46 : D.weapons[this.wid].cls === 'smg' ? 0.66 : 0.82; return Math.min(r.width * k, r.height * 1.5) * upp;
  },
  update(t) {
    const S = Stage, cam = S.cam, now = performance.now() / 1000, dt = Math.min(0.05, now - (this._t || now)); this._t = now; if (!this.wrap) return;
    const k = Math.min(1, dt * 9); this.yaw += (this.ty - this.yaw) * k; this.pitch += (this.tp - this.pitch) * k; this.dist += (this.td - this.dist) * k;
    const idle = this.drag || this.inspT >= 0 ? 0 : Math.sin(t * 0.55) * 0.07; S.holder.rotation.set(this.pitch, this.yaw + idle, 0); S.holder.position.y = 1.18 + Math.sin(t * 1.1) * 0.012;
    cam.fov = 34; cam.near = 0.1; cam.far = 40; const d = 4.6 * this.dist; cam.position.set(0, 1.18 + 0.1 * this.dist, d); cam.lookAt(0, 1.18, 0); cam.aspect = innerWidth / innerHeight;
    const r = this.rect; if (r && r.width > 0) cam.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (r.left + r.width / 2), innerHeight / 2 - (r.top + r.height / 2), innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    this.anim(dt);
  },
  anim(dt) {
    const m = this.model; if (!m || !m.userData.base) return; const u = m.userData, Pt = u.parts || {}; m.position.copy(u.base); m.rotation.set(0, 0, 0);
    for (const n in Pt) { Pt[n].position.copy(Pt[n].userData.rest); Pt[n].rotation.set(0, 0, 0); }
    const kn = this.wid === 'knife', T = kn ? 2.6 : 2.4;
    if (this.inspT >= 0) { this.inspT += dt; if (this.inspT > T) this.inspT = -1; else this.insp(m, this.inspT, kn); }
    while (this.shots.length && this.shots[0] <= performance.now()) { this.shots.shift(); this.shot(); }
    if (this.kick > 0) { const e = this.kick; m.position.z += 0.045 * e; m.rotation.x += 0.16 * e * e; if (Pt.slide) Pt.slide.position.z += 0.03 * e; if (Pt.handle && !u.boltAction) Pt.handle.position.z += 0.04 * e; this.kick = Math.max(0, e - dt * 9); }
    if (this.slashT >= 0) { this.slashT += dt; const x = clamp(this.slashT / 0.42, 0, 1), sw = Math.sin(Math.PI * x); m.rotation.z += -1.7 * sw * (x < 0.5 ? 1 : 1 - (x - 0.5) * 0.6); m.position.y += 0.03 * sw; if (x >= 1) this.slashT = -1; }
  },
  // inspección en el escenario: la de la clase (cargador, corredera, bomba, cerrojo) + la propia del aspecto
  insp(m, t, kn) {
    const e = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, bell = (a, b) => Math.sin(Math.PI * e(a, b)), u = m.userData, Pt = u.parts || {};
    if (kn) { m.rotation.y += Math.PI * 2 * e(0.4, 1.1); m.rotation.z += 0.5 * bell(1.2, 2.4); m.rotation.x += Math.PI * 2 * e(1.4, 2.0); return; }
    const cls = D.weapons[this.wid].cls; m.rotation.z += 0.45 * bell(0.1, 2.3); m.rotation.y -= 0.25 * bell(0.2, 2.2);
    if (cls === 'pi') { m.rotation.x += Math.PI * 2 * e(0.9, 1.5); if (Pt.slide) Pt.slide.position.z += 0.02 * bell(1.7, 2.1); }
    else if (cls === 'smg' || cls === 'ar' || cls === 'lmg') { if (Pt.mag) Pt.mag.position.y -= 0.03 * bell(0.8, 1.6); if (Pt.handle) Pt.handle.position.z += 0.04 * bell(1.5, 1.9); }
    else if (cls === 'sg') { if (Pt.pump) Pt.pump.position.z += 0.06 * bell(1.1, 1.6); }
    else if (Pt.handle) { if (u.boltAction) Pt.handle.rotation.z = 1.1 * bell(1.0, 1.7); else Pt.handle.position.z += 0.04 * bell(1.0, 1.5); }
    const s = Skins.set(this.sel); if (s && s.insp) Skins.inspPose(m, t, s.insp);
  },
  fire() {
    if (this.wid === 'knife') { this.slashT = 0; Snd.noise(0.16, 2600, 700, 0.12, 0, 'bandpass'); return; }
    const W = D.weapons[this.wid], n = ['ar', 'smg', 'lmg'].includes(W.cls) ? 4 : 1, gap = W.cls === 'smg' ? 75 : W.cls === 'lmg' ? 95 : 105, t0 = performance.now(); this.inspT = -1;
    for (let i = 0; i < n; i++) this.shots.push(t0 + i * gap);
  },
  shot() {
    const m = this.model; if (!m) return; const W = D.weapons[this.wid], s = Skins.set(this.sel), fx = s && s.fx && Skins.with({ id: this.sel, lv: 5 }, () => Skins.fxOn(this.sel)) ? s.fx : null; this.kick = 1;
    m.updateMatrixWorld(true); const u = m.userData, o = m.localToWorld(new THREE.Vector3(0, u.muzzleY || 0.02, (u.muzzleZ || -0.4) - 0.02)), f = new THREE.Vector3(0, 0, -1).transformDirection(m.matrixWorld), sc = m.getWorldScale(new THREE.Vector3()).x;
    if (fx) { Skins.flash(m, fx); Skins.sound(fx); } else { const c = new THREE.Color(2.2, 1.5, 0.6); Skins.spawn(Stage.scene, 'glow', c, o.x, o.y, o.z, 0.12 * sc, 0.07, 0, 0, 0, 2); Skins.spawn(Stage.scene, 'star', c, o.x, o.y, o.z, 0.08 * sc, 0.06, 0, 0, 0, 1.8); }
    const tc = fx ? LC(Skins.cols(this.sel)[2]).multiplyScalar(2.2) : new THREE.Color(2, 1.6, 0.8); for (let i = 0; i < 3; i++) Skins.spawn(Stage.scene, 'glow', tc, o.x + f.x * i * 0.06, o.y + f.y * i * 0.06, o.z + f.z * i * 0.06, 0.03 * sc, 0.12, f.x * 14, f.y * 14, f.z * 14, 0.6);
    Snd.shot(W.cls, 0, 0);
  },
  fxAt(kind) {
    const s = Skins.set(this.sel); if (!s) return; const col = Skins.with({ id: this.sel, v: this.v }, () => Skins.cols(this.sel)[2]);
    if (kind === 'kill') Skins.killFx(0, 0.25, -1.2, col, false, Stage.scene, 0.55); else Skins.finisher(0, 0, -1.6, col, Stage.scene, 0.32);
  },
};
// ---------- menú: pestañas ARMAS y TIENDA, LLAVEROS y ATUENDOS en la taquilla ----------
Menu.shopRefresh = function () { const l = $('lmain'), y = l.scrollTop; l.innerHTML = Shop.page(); if (typeof Revista !== 'undefined') Revista.kana(l); l.scrollTop = y; };
Menu.credits = function () { const c = document.querySelector('#ltop .crd'); if (c) c.textContent = '◈ ' + P.credits.toLocaleString('es'); };
{ const sw = Stage.weapon.bind(Stage); Stage.weapon = function (wid) { if (Menu.tab === 'arms') return; return sw(wid); }; }
{ const su = Stage.update; Stage.update = function (t) { const r = su.apply(this, arguments); if (this.kind === 'ars') ARS.update(t); return r; }; }
{ const rz = Stage.resize.bind(Stage); Stage.resize = function () { const r = rz(); if (this.kind === 'ars') ARS.measure(); return r; }; }
{ const r0 = Menu.render; Menu.render = function () {
    const r = r0.apply(this, arguments);
    if (this.tab === 'arms') { ARS.active = true; $('lmain').innerHTML = ARS.page(); ARS.mount(); ARS.stage(true); if (typeof Revista !== 'undefined') Revista.kana($('lmain')); }
    else { if (ARS.active) { ARS.active = false; ARS.key = ''; ARS.wrap = null; Skins.previewHeat = 0; if (Stage.kind === 'ars') { Stage.clear(); Stage.kind = ''; } Stage.cam.clearViewOffset(); Stage.resize(); }
      if (this.tab === 'shop') { $('lmain').innerHTML = Shop.page(); if (typeof Revista !== 'undefined') Revista.kana($('lmain')); } }
    return r;
  };
}
{ const cl = Menu.coll; Menu.coll = function () {
    const mine = [['charms', 'LLAVEROS'], ['outfits', 'ATUENDOS']], extra = mine.map(([id, n]) => `<button class="${this.csub === id ? 'sel' : ''}" data-act="csub" data-id="${id}">${n}</button>`).join('');
    if (this.csub === 'charms' || this.csub === 'outfits') { const keep = this.csub; this.csub = 'knife'; let h = cl.apply(this, arguments); this.csub = keep; h = h.replace(/(<div class="seg sub">[\s\S]*?)<\/div>/, (a, b) => b.replace(/ class="sel"/g, ' class=""').replace(/class="sel" /g, 'class="" ') + extra + '</div>');
      return h.replace(/(<div class="seg sub">[\s\S]*?<\/div>)[\s\S]*<\/div>$/, (a, seg) => seg + (keep === 'charms' ? Menu.charmsPage() : Menu.outfitsPage()) + '</div>'); }
    return cl.apply(this, arguments).replace(/(<div class="seg sub">[\s\S]*?)<\/div>/, (a, b) => b + extra + '</div>');
  };
}
Menu.charmsPage = function () {
  return `<p class="note">Los llaveros cuelgan del lado izquierdo del arma y se balancean al moverte. Equípalos desde el arsenal (pestaña ARMAS), uno por arma.</p><div class="chgrid">${D.charms.map(c => { const own = Skins.ownsCharm(c.id), on = Object.keys(SKS().charm).filter(w => SKS().charm[w] === c.id).map(w => D.weapons[w] ? D.weapons[w].name : '').filter(Boolean), it = { k: 'charm', id: c.id };
    return `<button class="chc ${own ? '' : 'lock'}" style="--r:${D.RARC[c.rar]}" data-act="${own ? 'arsopen' : 'shview'}" data-k="charm" data-id="${c.id}">${Thumbs.charm(c.id, '', 120)}<b>${esc(c.n)}</b><small>${own ? (on.length ? 'En ' + esc(on.join(', ')) : 'Sin equipar') : Shop.has(it) ? '◈ ' + c.price + ' · en la tienda hoy' : D.RAR[c.rar] + ' · aparece en la tienda'}</small></button>`; }).join('')}</div>`;
};
Menu.outfitsPage = function () {
  return `<p class="note">Cada patrocinador tiene tres atuendos: el de siempre, uno Raro y uno Épico. Los compañeros y rivales llevan atuendos al azar.</p>${D.agents.map(a => `<div class="ofrow" style="--c:${hex6(a.col)}"><div class="ofsp">${spLogo(a)}<b>${esc(a.name)}</b></div><div class="ofl">${(D.outfitsBy[a.id] || []).map((o, i) => { const own = Skins.ownsOutfit(a.id, i), on = Skins.outfitOf(a.id) === i, it = { k: 'outfit', id: o.id };
    return `<button class="ofc ${on ? 'sel' : ''} ${own ? '' : 'lock'}" style="--r:${D.RARC[o.rar]}" data-act="${own ? 'outfit' : 'shview'}" data-k="outfit" data-id="${o.id}">${Thumbs.outfit(a.id, i, '', 110, 160)}<b>${esc(o.n)}</b><small>${on ? 'EQUIPADO' : own ? D.RAR[o.rar] : Shop.has(it) ? '◈ ' + o.price + ' · en la tienda hoy' : '◈ ' + o.price + ' · aparece en la tienda'}</small></button>`; }).join('')}</div></div>`).join('')}`;
};
{ const act = Menu.act; Menu.act = function (a, d, el) {
    const id = d.id, it = d.k ? (d.k === 'skin' ? { k: 'skin', id, w: d.w || (D.camos[id] && D.camos[id].w) } : { k: d.k, id }) : null;
    switch (a) {
      case 'arsw': ARS.pick(id); Snd.ui(); ARS.refresh(); return;
      case 'arss': ARS.sel = id; { const s = Skins.set(id); ARS.v = s && s.variants && ARS.own(ARS.wid, id) ? Skins.variant(id) : 0; } ARS.inspT = -1; Snd.ui(); ARS.refresh(); return;
      case 'arsvar': ARS.v = +id; Snd.ui(); ARS.refresh(); return;
      case 'arsch': ARS.ch = id; SKS().charm[ARS.wid] = id || undefined; if (!id) delete SKS().charm[ARS.wid]; Save.save(); Snd.ui(); ARS.ch = undefined; ARS.refresh(); return;
      case 'arsinsp': ARS.inspT = 0; ARS.kick = 0; Snd.ui(); return;
      case 'arsfire': ARS.fire(); return;
      case 'arsreset': ARS.reset(); return;
      case 'arskill': ARS.fxAt('kill'); return;
      case 'arsfin': ARS.fxAt('fin'); return;
      case 'arsback': { const b = ARS.back; ARS.back = null; Menu.go(b || 'shop'); Snd.ui(); return; }
      case 'arsopen': ARS.open(ARS.wid && ARS.wid !== 'knife' ? ARS.wid : 'kestrel', null); return;
      case 'arseq': { const w = ARS.wid, sid = ARS.sel; if (!ARS.own(w, sid)) { Snd.deny(); return; } if (w === 'knife') { P.tac.knife = sid; VM.handKey = null; } else { P.weapons[w].camo = sid; const s = Skins.set(sid); if (s && s.variants) SKS().var[sid] = ARS.v; } Save.save(); Snd.ok(); ARS.refresh(); return; }
      case 'arsbuy': { const ok = Shop.buy(ARS.item(ARS.wid, ARS.sel)); if (ok) { const w = ARS.wid; if (w === 'knife') { P.tac.knife = ARS.sel; VM.handKey = null; } else P.weapons[w].camo = ARS.sel; Save.save(); } ARS.refresh(); return; }
      case 'arslv': { const sid = ARS.sel, s = Skins.set(sid), lv = Skins.level(sid), L = s && s.levels && s.levels[lv]; if (!L || !ARS.own(ARS.wid, sid) || !Shop.pay(L.cost)) { ARS.refresh(); return; } SKS().lv[sid] = lv + 1; Save.save(); Snd.levelup(); HUD.toast('Nivel ' + (lv + 1) + ' desbloqueado: ' + L.n); ARS.refresh(); return; }
      case 'shbuy': if (Shop.buy(it)) { if (d.close) $('reveal').classList.add('hidden'); } Menu.credits(); if (Menu.tab === 'shop') Menu.shopRefresh(); else if (Menu.tab === 'coll') this.render(); return;
      case 'shbundle': Shop.buyBundle(Shop.featured()); Menu.credits(); Menu.shopRefresh(); return;
      case 'shview': Snd.ui(); if (it.k === 'skin') { const c = D.camos[id]; ARS.open(c.w || it.w || 'kestrel', id, { back: Menu.tab }); return; } if (it.k === 'knife') { ARS.open('knife', id, { back: Menu.tab }); return; }
        if (it.k === 'charm' && Skins.ownsCharm(id)) { ARS.open('kestrel', null, { charm: id, back: Menu.tab }); return; } Shop.preview(it); return;
      case 'outfit': { const o = Shop.outfit(id); if (!o) return; const aid = id.slice(0, id.lastIndexOf('_')), i = D.outfitsBy[aid].indexOf(o); if (!Skins.ownsOutfit(aid, i)) { Snd.deny(); return; } SKS().outfit[aid] = i; Save.save(); Snd.ok(); this.render(); return; }
      case 'crate': { // solo aspectos para todas las armas (Común y Rara); las colecciones se compran en la tienda
        const pool = Object.keys(D.camos).filter(k => { const c = D.camos[k]; return !c.set && !c.knifeOnly && k !== 'base' && (c.price || c.need) && !P.owned.camos.includes(k); });
        if (!pool.length) { Snd.deny(); HUD.toast('Ya tienes todos los aspectos de la caja'); return; } if (!Shop.pay(400)) return;
        const pick = pool[(Math.random() * pool.length) | 0], c = D.camos[pick]; P.owned.camos.push(pick); Save.save(); Menu.credits();
        const rv = $('reveal'); rv.innerHTML = `<div class="rvb" style="--r:${D.RARC[c.rar]}"><small>CAJA DE SUMINISTROS</small><b>${esc(c.name)}</b><em>${D.RAR[c.rar]} · Aspecto para todas las armas</em><div class="pvart">${Thumbs.gun('kestrel', pick, 0, '', 360, 180)}</div><button class="ghost" data-act="closerv">ACEPTAR</button></div>`; rv.classList.remove('hidden'); Snd.levelup(); return;
      }
    }
    return act.apply(this, arguments);
  };
}
// teclas del arsenal: Y inspecciona y F dispara
addEventListener('keydown', e => { if (G.state !== 'menu' || Menu.tab !== 'arms' || e.repeat || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.code === 'KeyY') Menu.act('arsinsp', {}); if (e.code === 'KeyF') Menu.act('arsfire', {}); });
addEventListener('resize', () => { if (ARS.active) ARS.measure(); });

// ---------- estilo ----------
{ const st = document.createElement('style'); st.textContent = `
#lmain.pg-arms{overflow:hidden}
.ars{position:absolute;inset:0;display:grid;grid-template-columns:330px 1fr 360px;gap:0;pointer-events:none}
.ars>*{pointer-events:auto}
.ars-l,.ars-r{background:linear-gradient(180deg,rgba(12,14,20,.94),rgba(9,11,16,.9));border-right:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;min-height:0;backdrop-filter:blur(6px)}
.ars-r{border-right:0;border-left:1px solid rgba(255,255,255,.07);padding:22px 22px 18px;overflow:auto;scrollbar-width:thin;position:relative}
.ars-r:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--r);box-shadow:0 0 18px var(--r)}
.ars-wl{padding:12px 12px 6px;max-height:44%;overflow:auto;scrollbar-width:thin;flex:none}
.ars-g h5{font:600 11px var(--hd);letter-spacing:.16em;color:#7d8794;margin:6px 2px 4px}
.ars-g>div{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
.ars-w{position:relative;height:48px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);color:#cfd6de;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;transition:background .15s,border-color .15s;overflow:hidden}
.ars-w:after{content:"";position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--r);opacity:.55}
.ars-w .wi{height:22px;max-width:86%;object-fit:contain;filter:brightness(.92)}
.ars-w small{font:600 10.5px var(--hd);letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:94%}
.ars-w:hover{background:rgba(255,255,255,.08)}.ars-w.sel{background:rgba(255,70,85,.14);border-color:var(--rojo);color:#fff}
.ars-w .kni{width:34px;height:20px;background:linear-gradient(100deg,transparent 40%,#cfd6de 41%,#cfd6de 70%,transparent 71%),linear-gradient(90deg,#666 0 30%,transparent 30%);clip-path:polygon(0 40%,30% 35%,100% 20%,85% 60%,30% 65%,0 70%)}
.ars-l h4{font:700 15px var(--dp);letter-spacing:.08em;color:var(--hueso);padding:10px 14px 6px;border-top:1px solid rgba(255,255,255,.06);display:flex;justify-content:space-between;align-items:baseline}
.ars-l h4 small{font:600 12px var(--hd);color:var(--gris)}
.ars-sl{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;padding:0 10px 12px;display:flex;flex-direction:column;gap:4px}
.ars-s{position:relative;display:grid;grid-template-columns:96px 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;text-align:left;padding:4px 10px 4px 4px;min-height:54px;background:linear-gradient(90deg,color-mix(in srgb,var(--r) 16%,transparent),rgba(255,255,255,.02) 60%);border:1px solid rgba(255,255,255,.05);border-left:3px solid var(--r);color:var(--hueso);cursor:pointer;transition:transform .12s,background .15s}
.ars-s .ars-th{grid-row:1/3;width:96px;height:48px;display:flex;align-items:center;justify-content:center}
.ars-s .ars-th img{width:96px;height:48px;object-fit:contain}
.ars-s b{font:700 15px var(--hd);letter-spacing:.03em;align-self:end}.ars-s small{font:600 10.5px var(--hd);letter-spacing:.08em;color:var(--gris);align-self:start;text-transform:uppercase}
.ars-s:hover{transform:translateX(3px);background:linear-gradient(90deg,color-mix(in srgb,var(--r) 28%,transparent),rgba(255,255,255,.04) 70%)}
.ars-s.sel{outline:1px solid var(--rojo);background:linear-gradient(90deg,color-mix(in srgb,var(--r) 34%,transparent),rgba(255,70,85,.08) 80%)}
.ars-s.eq small{color:var(--rojo)}.ars-s.lock{opacity:.85}.ars-s.lock .ars-th img{filter:saturate(.6) brightness(.85)}.ars-s.lock b{color:#b9c1ca}
.ars-v{position:relative;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none}
.ars-v>header{padding:22px 30px 0;display:flex;flex-direction:column;gap:2px;pointer-events:none;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.ars-v>header small{font:600 12px var(--hd);letter-spacing:.22em;color:var(--rojo)}.ars-v>header b{font:400 56px/0.95 var(--dp);letter-spacing:.03em;color:#fff}.ars-v>header em{font:500 13px var(--hd);letter-spacing:.06em;color:#aab4c0;font-style:normal}
.ars-back{pointer-events:auto;align-self:flex-start;margin-bottom:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18);color:#fff;font:700 12px var(--hd);letter-spacing:.12em;padding:6px 12px;cursor:pointer}
.ars-drag{position:absolute;inset:110px 0 70px;pointer-events:auto;cursor:grab;touch-action:none}.ars-drag.on{cursor:grabbing}
.ars-v>footer{display:flex;gap:8px;align-items:center;justify-content:center;padding:0 20px 18px;pointer-events:auto;position:relative;z-index:2}
.ars-v>footer button{background:rgba(10,12,18,.78);border:1px solid rgba(255,255,255,.16);color:var(--hueso);font:700 13px var(--hd);letter-spacing:.12em;padding:9px 16px;cursor:pointer;display:flex;align-items:center;gap:8px;transition:background .15s,border-color .15s}
.ars-v>footer button:hover{background:rgba(255,70,85,.16);border-color:var(--rojo)}.ars-v>footer kbd{font:700 11px var(--hd);background:var(--rojo);color:#111;padding:1px 6px}
.ars-v>footer span{font:500 12px var(--hd);color:#7d8794;letter-spacing:.06em;margin-left:8px}
.ars-rar{display:inline-flex;align-items:center;gap:8px;font:700 12px var(--hd);letter-spacing:.2em;color:var(--r);border:1px solid var(--r);padding:3px 10px 3px 6px;background:color-mix(in srgb,var(--r) 12%,transparent)}
.ars-rar i{font:900 10px var(--jp);font-style:normal;background:var(--r);color:#111;padding:1px 5px;letter-spacing:0}
.ars-r h3{font:400 40px/1 var(--dp);letter-spacing:.03em;margin:12px 0 10px;color:#fff}
.ars-set{border-left:3px solid var(--c2);padding:6px 0 6px 12px;margin-bottom:12px;background:linear-gradient(90deg,color-mix(in srgb,var(--c2) 10%,transparent),transparent)}
.ars-set small{display:block;font:600 10px var(--hd);letter-spacing:.2em;color:#7d8794}.ars-set b{font:700 18px var(--hd);letter-spacing:.06em}.ars-set span{font:900 12px var(--jp);color:var(--c2);margin-left:8px}.ars-set p{font:400 13px/1.4 var(--bd);color:#aab4c0;margin-top:4px}
.ars-gen{font:400 13px var(--bd);color:#aab4c0;margin-bottom:12px}
.ars-ft{list-style:none;display:flex;flex-wrap:wrap;gap:5px;margin-bottom:14px}.ars-ft li{font:600 11.5px var(--hd);letter-spacing:.06em;padding:4px 9px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:#d6dde4}
.ars-ft li:before{content:"◆ ";color:var(--r);font-size:9px}
.ars-blk{margin-bottom:14px}.ars-blk h4{font:700 13px var(--hd);letter-spacing:.18em;color:var(--gris);margin-bottom:7px}.ars-blk h4 small{color:var(--rojo);letter-spacing:.06em;margin-left:6px}
.ars-var{display:flex;gap:6px;flex-wrap:wrap}.ars-var button{width:62px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);padding:5px 4px 4px;cursor:pointer;color:#cfd6de;display:flex;flex-direction:column;align-items:center;gap:4px;transition:border-color .15s}
.ars-var i{width:38px;height:38px;border-radius:50%;background:conic-gradient(var(--c) 0 25%,var(--a) 25% 75%,var(--b) 75%);box-shadow:inset 0 0 0 2px rgba(0,0,0,.4)}
.ars-var small{font:600 10px var(--hd);letter-spacing:.04em}.ars-var button.sel{border-color:var(--rojo);background:rgba(255,70,85,.12)}.ars-var button.lk i{filter:grayscale(.5) brightness(.7)}.ars-var button.lk small:after{content:" 🔒"}
.ars-lv{display:flex;flex-direction:column;gap:3px}.ars-lv>div{display:grid;grid-template-columns:24px 1fr auto;align-items:center;gap:8px;padding:5px 8px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);font:600 13px var(--hd);color:var(--gris)}
.ars-lv b{font:400 18px var(--dp);color:#5d6774;text-align:center}.ars-lv .ok{color:var(--hueso);border-color:color-mix(in srgb,var(--r) 45%,transparent)}.ars-lv .ok b{color:var(--r)}.ars-lv .ok i{color:var(--r);font-style:normal}
.ars-lv .nx{border-color:var(--rojo)}.ars-lv em{font-style:normal;color:#6d7784}.ars-lv .buy{padding:3px 10px;font-size:12px}
.ars-pv{display:flex;gap:6px;margin:8px 0}.ars-pv button{flex:1;font-size:11.5px;padding:7px 6px}
.ars-heat{display:grid;grid-template-columns:auto 1fr 18px;gap:8px;align-items:center;font:600 12px var(--hd);letter-spacing:.06em;color:#aab4c0}.ars-heat input{accent-color:var(--r)}
.ars-ch{display:flex;flex-wrap:wrap;gap:5px}.ars-ch button{width:52px;height:52px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-bottom:2px solid var(--r,#555);cursor:pointer;color:var(--gris);font-size:16px;display:flex;align-items:center;justify-content:center}
.ars-ch button img{width:46px;height:46px;object-fit:contain}.ars-ch button.sel{border-color:var(--rojo);background:rgba(255,70,85,.12)}
.ars-act{margin-top:auto;padding-top:8px;position:sticky;bottom:-18px;background:linear-gradient(180deg,transparent,rgba(9,11,16,.96) 30%);padding-bottom:4px}
.ars-eq{width:100%;padding:14px;font:400 24px var(--dp);letter-spacing:.08em;background:var(--rojo);color:#141414;border:0;cursor:pointer;clip-path:polygon(0 0,100% 0,100% 70%,96% 100%,0 100%);transition:filter .15s,transform .1s}
.ars-eq:hover{filter:brightness(1.12)}.ars-eq:active{transform:scale(.99)}.ars-eq.on{background:rgba(255,255,255,.08);color:var(--gris);cursor:default}.ars-eq:disabled:not(.on){background:#3a3f47;color:var(--gris);cursor:not-allowed}
.ars-eq.buy{background:linear-gradient(90deg,var(--rojo),#ffdd6b)}
.ars-lock{font:500 13px/1.45 var(--bd);color:#aab4c0;padding:12px 14px;border:1px dashed rgba(255,255,255,.16);background:rgba(255,255,255,.03)}.ars-lock b{color:#fff}
.ars-act .note{display:block;margin-top:6px;color:var(--gris);font-size:12px}
img.th{opacity:0;transition:opacity .25s}img.th.on{opacity:1}
/* tienda */
.shop2 .sh-head{display:flex;align-items:baseline;gap:18px;margin-bottom:10px}.shop2 .sh-head p{color:var(--gris);font-size:13px}
.sh-feat{position:relative;display:grid;grid-template-columns:1.15fr 1fr;min-height:300px;overflow:hidden;border:1px solid color-mix(in srgb,var(--r) 50%,transparent);background:radial-gradient(120% 140% at 15% 50%,color-mix(in srgb,var(--c0) 55%,var(--fondo)),var(--fondo) 70%);margin-bottom:22px}
.sh-feat:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 22px,rgba(255,255,255,.025) 22px 23px);pointer-events:none}
.shf-bg{position:absolute;left:0;top:0;bottom:0;width:60%;overflow:hidden;pointer-events:none}.shf-bg i{position:absolute;left:-10px;top:50%;transform:translateY(-50%);font:900 150px/1 var(--jp);font-style:normal;color:var(--c2);opacity:.09;white-space:nowrap;letter-spacing:-.04em}
.shf-hero{position:relative;display:flex;align-items:center;justify-content:center}.shf-hero .hero{width:min(520px,95%);filter:drop-shadow(0 18px 24px rgba(0,0,0,.55));animation:shfl 6s ease-in-out infinite}
.shf-hero .kn{position:absolute;left:8%;bottom:14px;width:200px;transform:rotate(-12deg);filter:drop-shadow(0 8px 10px rgba(0,0,0,.6))}
@keyframes shfl{50%{transform:translateY(-6px) rotate(-1deg)}}
.shf-info{position:relative;padding:22px 26px 20px;display:flex;flex-direction:column;gap:6px;background:linear-gradient(90deg,transparent,rgba(8,10,14,.75) 18%)}
.shf-info>small{font:600 11px var(--hd);letter-spacing:.2em;color:var(--rojo)}.shf-info .rar{align-self:flex-start;font:700 11px var(--hd);letter-spacing:.2em;color:#111;background:var(--r);padding:2px 8px}
.shf-info h3{font:400 54px/.95 var(--dp);letter-spacing:.03em;color:#fff}.shf-info p{font:400 13.5px/1.45 var(--bd);color:#c3cbd4;max-width:440px}
.shf-items{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.shi{width:84px;height:84px;position:relative;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);cursor:pointer;transition:transform .15s,border-color .15s;overflow:hidden}
.shi:hover{transform:translateY(-3px);border-color:var(--c2)}.shi img{max-width:78px;max-height:56px;object-fit:contain}.shi .cardmini svg{width:34px;height:56px}
.shi em{position:absolute;left:0;right:0;bottom:0;font:700 11px var(--hd);font-style:normal;background:rgba(0,0,0,.6);color:var(--rojo);padding:2px 0}.shi.own em{color:var(--gris)}
.shf-buy{margin-top:auto;display:flex;align-items:center;gap:12px;flex-wrap:wrap}.shf-buy s{color:#7d8794;font:600 16px var(--hd)}.shf-buy small{color:var(--gris);font:600 12px var(--hd);letter-spacing:.06em;width:100%}
.shop2 .buy.big{font:400 22px var(--dp);letter-spacing:.08em;padding:10px 22px}.shf-buy .own,.pvbtn .own{font:700 14px var(--hd);letter-spacing:.14em;color:var(--gris)}
.sh-h{font:700 15px var(--hd)!important;letter-spacing:.2em;color:var(--hueso);margin:4px 0 10px!important;display:flex;align-items:baseline;gap:10px}.sh-h small{font:600 12px var(--hd);color:var(--gris);letter-spacing:.08em}
.sh-day{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:22px}
.shc{position:relative;display:flex;flex-direction:column;background:linear-gradient(180deg,color-mix(in srgb,var(--r) 14%,#11141b),#0d1015);border:1px solid rgba(255,255,255,.07);border-top:3px solid var(--r);transition:transform .18s,box-shadow .18s;overflow:hidden}
.shc:hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(0,0,0,.45),0 0 0 1px color-mix(in srgb,var(--r) 60%,transparent)}
.shc-art{height:130px;display:flex;align-items:center;justify-content:center;background:radial-gradient(70% 80% at 50% 55%,color-mix(in srgb,var(--r) 22%,transparent),transparent)}.shc-art img{max-width:92%;max-height:120px;object-fit:contain;transition:transform .25s}.shc:hover .shc-art img{transform:scale(1.06) rotate(-2deg)}
.shc-art .cardmini svg{width:60px;height:110px}.shc-art img.spr{max-height:100px}
.shc-b{padding:6px 12px 2px;flex:1}.shc-b small{display:block;font:600 10.5px var(--hd);letter-spacing:.1em;color:var(--gris);text-transform:uppercase}.shc-b small i{font-style:normal;color:var(--r);margin-right:6px}.shc-b b{font:700 16px/1.15 var(--hd);letter-spacing:.02em}
.shc-a{display:flex;gap:6px;padding:8px 12px 12px}.shc-a .ghost{flex:none;padding:7px 12px}.shc-a .buy{flex:1}.shc.own{opacity:.75}
.sh-two{display:grid;grid-template-columns:1.25fr 1fr;gap:18px;margin-bottom:18px}.sh-acc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sh-out{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.shc.sm .shc-art{height:96px}.shc.sm .shc-art img{max-height:86px}.shc.sm .shc-art .cardmini svg{width:46px;height:84px}.shc.tall .shc-art{height:176px}.shc.tall .shc-art img{max-height:172px}
.shc.sm .shc-b b,.shc.tall .shc-b b{font-size:14px}
.rvb.shpv{min-width:380px}.rvb .pvart{display:flex;justify-content:center;margin:12px 0}.rvb .pvart img{max-width:360px;max-height:280px}.rvb .pvart .cardmini svg{width:120px;height:220px}.pvbtn{display:flex;gap:10px;justify-content:center;align-items:center}
.rvset .rvi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.rvset .rvi span{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px}.rvset .rvi img{max-width:140px;max-height:70px}.rvset .rvi em{font-style:normal;color:#c3cbd4}.rvset .cardmini svg{width:36px;height:66px}
/* taquilla: llaveros y atuendos */
.chgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.chc,.ofc{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px;background:linear-gradient(180deg,color-mix(in srgb,var(--r) 12%,#11141b),#0d1015);border:1px solid rgba(255,255,255,.07);border-bottom:2px solid var(--r);color:var(--hueso);cursor:pointer;transition:transform .15s}
.chc:hover,.ofc:hover{transform:translateY(-3px)}.chc img{width:110px;height:110px;object-fit:contain}.chc b,.ofc b{font:700 15px var(--hd)}.chc small,.ofc small{font:600 11px var(--hd);color:var(--gris);text-align:center}.chc.lock,.ofc.lock{opacity:.6}
.ofrow{display:grid;grid-template-columns:170px 1fr;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.06)}.ofsp{display:flex;flex-direction:column;gap:4px;border-left:3px solid var(--c);padding-left:10px}.ofsp svg{width:34px;height:34px}.ofsp b{font:700 16px var(--hd)}
.ofl{display:flex;gap:8px}.ofc{width:140px}.ofc img{width:110px;height:160px;object-fit:contain}.ofc.sel{outline:2px solid var(--rojo)}
@media (max-width:1180px){.ars{grid-template-columns:280px 1fr 300px}.ars-v>header b{font-size:42px}.sh-day{grid-template-columns:1fr 1fr}.sh-two{grid-template-columns:1fr}.sh-feat{grid-template-columns:1fr}}
`; document.head.appendChild(st); }
