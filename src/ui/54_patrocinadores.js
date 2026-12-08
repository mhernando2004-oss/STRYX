/* ===== Paso 2.5: pestaña PATROCINADORES (remodelada) =====
   Galería: ocho tarjetas altas en fila, cada una con el arte de su marca (degradado de sus colores, motivo propio, logo de
   agua y katakana) y el personaje renderizado en 3D con el atuendo elegido. Al pasar el ratón la tarjeta se abre, sube, brilla
   y enseña el lema y las habilidades; al hacer clic se abre la ficha. Ficha: el personaje en 3D (gira arrastrando) delante de un
   fondo con el arte de la marca, nivel de patrocinio con la siguiente recompensa, habilidades con su arte, coste y tecla, los
   tres atuendos (se previsualizan en el modelo) y el botón de respaldo o de desbloqueo. */
const SPX = {
  KANA: { zenit: 'ゼニト', marea: 'マレア', vertex: 'ヴェルテクス', kobalt: 'コバルト', halo: 'ハロ', ascua: 'アスクア', lince: 'リンセ', ferro: 'フェッロ' },
  LORE: {
    zenit: 'La corporación que levantó las torres de Neo-Kaigan. Paga a quien no se detiene: granadas, adrenalina y cegadoras para abrir el camino.',
    marea: 'Logística y movilidad del puerto. Sus agentes llegan antes que nadie: impulsos, señuelos y cortinas de agua.',
    vertex: 'Fabricante de armas de precisión. Patrocina a los tiradores que deciden la ronda con el primer disparo.',
    kobalt: 'Defensa y blindaje. Muros desplegables, escudos y control de zona para quien aguanta el sitio.',
    halo: 'Cadena de clínicas de la ciudad. Curación de equipo, revivir y estimulantes: nadie se queda en el suelo.',
    ascua: 'Química industrial y pirotecnia. Fuego en área para negar zonas y sacar a la gente de las esquinas.',
    lince: 'Óptica y vigilancia. Radares, drones y marcas que revelan al enemigo a través de las paredes.',
    ferro: 'Acero y energía de los astilleros. Habilidades de choque y aturdimiento que no fallan.',
  },
  // motivo de cada marca (se repite en grande en el fondo)
  MOTIF: {
    zenit: c => `<path d="M0 300 L120 140 L190 220 L300 60 L420 240 L480 180 L600 300Z" fill="${c}" opacity=".16"/><path d="M300 60 L330 100 L300 92 L270 100Z" fill="#fff" opacity=".2"/>`,
    marea: c => Array.from({ length: 7 }, (_, i) => `<path d="M-20 ${70 + i * 34} q 50 -26 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0" fill="none" stroke="${c}" stroke-width="6" opacity="${0.08 + i * 0.02}"/>`).join(''),
    vertex: c => `<circle cx="300" cy="150" r="120" fill="none" stroke="${c}" stroke-width="5" opacity=".18"/><circle cx="300" cy="150" r="70" fill="none" stroke="${c}" stroke-width="3" opacity=".22"/><path d="M300 0V300M150 150H450" stroke="${c}" stroke-width="3" opacity=".2"/>`,
    kobalt: c => Array.from({ length: 12 }, (_, i) => { const x = (i % 4) * 150 + (Math.floor(i / 4) % 2) * 75, y = Math.floor(i / 4) * 110 + 20; return `<path d="M${x} ${y + 30}l52-30 52 30v60l-52 30-52-30z" fill="none" stroke="${c}" stroke-width="5" opacity=".14"/>`; }).join(''),
    halo: c => `<circle cx="300" cy="150" r="130" fill="none" stroke="${c}" stroke-width="10" opacity=".14"/><path d="M270 60h60v60h60v60h-60v60h-60v-60h-60v-60h60z" fill="${c}" opacity=".12"/>`,
    ascua: c => Array.from({ length: 6 }, (_, i) => `<path d="M${40 + i * 100} 300 q -40 -80 10 -150 q 10 60 40 70 q -10 -70 30 -120 q 30 120 -10 200z" fill="${c}" opacity="${0.08 + (i % 3) * 0.04}"/>`).join(''),
    lince: c => `<path d="M60 150 Q300 -10 540 150 Q300 310 60 150Z" fill="none" stroke="${c}" stroke-width="6" opacity=".18"/><circle cx="300" cy="150" r="60" fill="${c}" opacity=".14"/><path d="M300 100 l12 50 -12 50 -12 -50z" fill="#000" opacity=".25"/>`,
    ferro: c => `<path d="M330 0 L200 160 H290 L240 300 L420 110 H320 L400 0Z" fill="${c}" opacity=".14"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M${i * 70 - 20} 300 L${i * 70 + 40} 0" stroke="${c}" stroke-width="2" opacity=".08"/>`).join(''),
  },
  art(a, w, h) { // fondo de la marca en SVG (tarjetas y ficha)
    const c = hex6(a.col), c2 = hex6(a.col2), m = (this.MOTIF[a.id] || this.MOTIF.zenit)(c);
    return `<svg class="spxart" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" width="${w || '100%'}" height="${h || '100%'}"><defs><radialGradient id="sg${a.id}" cx=".5" cy=".62" r=".7"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="#07080c"/></radialGradient></defs>
      <rect width="600" height="300" fill="url(#sg${a.id})"/>${m}<text x="300" y="215" text-anchor="middle" font-family="'Noto Sans JP',sans-serif" font-weight="900" font-size="120" fill="#fff" opacity=".06">${this.KANA[a.id] || ''}</text></svg>`;
  },
  // --- galería ---
  card(a, i) {
    const own = Spons.owned(a.id), act = P.tac.agent === a.id, L = Spons.lv(a.id), of = Skins.outfitOf(a.id);
    return `<button class="spx-card ${own ? '' : 'lock'} ${act ? 'act' : ''}" data-act="spxopen" data-id="${a.id}" style="--c:${hex6(a.col)};--c2:${hex6(a.col2)};--i:${i}">
      <div class="bg">${this.art(a)}</div><div class="wm">${spLogo(a)}</div>
      <div class="ch">${Thumbs.outfit(a.id, of, '', 300, 440)}</div><div class="sweep"></div>
      <div class="top"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="spx-lg">${spLogo(a)}</span>${act ? '<span class="tag">RESPALDO</span>' : own ? '' : `<span class="tag lk">◈ ${a.price}</span>`}</div>
      <div class="bot"><i class="kn">${this.KANA[a.id] || ''}</i><b>${esc(a.short)}</b><small>${esc(a.slogan)}</small>
        <div class="more"><span class="abs">${a.ab.map(ab => `<i title="${esc(ab.name)}">${abIcon(ab.kind)}</i>`).join('')}</span><em>${own ? 'NIVEL ' + L.l : 'BLOQUEADO'}</em></div></div></button>`;
  },
  gallery() {
    const s = Spons.st(), a = D.agentById[P.tac.agent] || D.agents[0];
    return `<div class="spx"><header class="spx-h"><div><small>${s.owned.length} / ${D.agents.length} DESBLOQUEADOS · RESPALDO ACTUAL: <b style="color:${hex6(a.col)}">${esc(a.name.toUpperCase())}</b></small><h2>PATROCINADORES</h2></div><p>Las marcas de Neo-Kaigan pagan tu equipo. Cada una te da tres habilidades, tres atuendos y recompensas por nivel.</p></header>
      <div class="spx-row">${D.agents.map((x, i) => this.card(x, i)).join('')}</div></div>`;
  },
  // --- ficha ---
  detail(id) {
    const a = D.agentById[id] || D.agents[0], c = hex6(a.col), own = Spons.owned(a.id), act = P.tac.agent === a.id, L = Spons.lv(a.id), outs = D.outfitsBy[a.id] || [], pv = this.pvOut !== undefined ? this.pvOut : Skins.outfitOf(a.id), cur = outs[pv] || outs[0];
    const idx = D.agents.indexOf(a), prev = D.agents[(idx + D.agents.length - 1) % D.agents.length], next = D.agents[(idx + 1) % D.agents.length];
    const ob = cur ? (Skins.ownsOutfit(a.id, pv) ? (Skins.outfitOf(a.id) === pv ? '<span class="spx-oeq">ATUENDO EQUIPADO</span>' : `<button class="ghost" data-act="spxeq" data-id="${a.id}" data-i="${pv}">EQUIPAR ATUENDO</button>`) : Shop.has({ k: 'outfit', id: cur.id }) ? `<button class="buy" data-act="shbuy" data-k="outfit" data-id="${cur.id}">COMPRAR · ◈ ${cur.price}</button>` : `<span class="spx-oeq lk">◈ ${cur.price} · aparece en la tienda</span>`) : '';
    return `<div class="spx-d" style="--c:${c};--c2:${hex6(a.col2)}">
      <section class="spx-stage"><button class="spx-back" data-act="spxback">‹ TODOS</button><div class="spx-drag" id="spxdrag"></div>
        <div class="spx-nav"><button data-act="spxopen" data-id="${prev.id}">‹ ${esc(prev.short)}</button><button data-act="spxopen" data-id="${next.id}">${esc(next.short)} ›</button></div></section>
      <aside class="spx-info"><div class="spx-hd"><span class="spx-lg">${spLogo(a)}</span><div><small>${String(idx + 1).padStart(2, '0')} · ${this.KANA[a.id] || ''}</small><h2>${esc(a.name.toUpperCase())}</h2><b>${esc(a.slogan)}</b><em>${esc(a.sub)}</em></div></div>
        <div class="spx-act">${own ? `<button class="spx-main ${act ? 'on' : ''}" data-act="spact" data-id="${a.id}" ${act ? 'disabled' : ''}>${act ? 'RESPALDO ACTIVO' : 'ELEGIR COMO RESPALDO'}</button>` : `<button class="spx-main buy" data-act="spbuy" data-id="${a.id}" ${P.credits < a.price ? 'disabled' : ''}>DESBLOQUEAR · ◈ ${a.price.toLocaleString('es')}</button>`}</div>
        <p class="spx-lore">${esc(this.LORE[a.id] || '')}</p>
        <div class="spx-lv"><div><b>NIVEL ${L.l}</b><span>${L.into.toLocaleString('es')} / ${L.need.toLocaleString('es')} XP</span></div><i><u style="width:${(L.into / L.need * 100).toFixed(1)}%"></u></i><small>Siguiente: <b>${Spons.reward(L.l + 1)}</b> · se gana XP jugando con este respaldo</small></div>
        <h4>HABILIDADES</h4><div class="spx-abl">${a.ab.map(ab => `<div class="spx-ab"><div class="spx-art">${abArt(ab.kind, c)}</div><div><b>${esc(ab.name.toUpperCase())} <kbd>${ab.key}</kbd>${ab.cost ? `<span class="spx-pr">◈ ${ab.cost}</span>` : '<span class="spx-pr fr">GRATIS</span>'}</b><small>${esc(ab.desc)}</small></div></div>`).join('')}</div>
        <h4>ATUENDOS</h4><div class="spx-ofs">${outs.map((o, i) => `<button class="spx-of ${i === pv ? 'sel' : ''} ${Skins.ownsOutfit(a.id, i) ? '' : 'lk'}" data-act="spxof" data-id="${a.id}" data-i="${i}" style="--r:${D.RARC[o.rar]}">${Thumbs.outfit(a.id, i, '', 110, 160)}<b>${esc(o.n)}</b><small>${D.RAR[o.rar]}${Skins.outfitOf(a.id) === i ? ' · PUESTO' : Skins.ownsOutfit(a.id, i) ? '' : ' · ◈ ' + o.price}</small></button>`).join('')}</div><div class="spx-ofb">${ob}</div>
</aside></div>`;
  },
  // --- personaje en 3D para la ficha ---
  bgTex(a) {
    this._bg = this._bg || {}; if (this._bg[a.id]) return this._bg[a.id]; const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 600; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    x.fillStyle = '#07080c'; x.fillRect(0, 0, 1200, 600); const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, 1200, 600); t.needsUpdate = true; };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(this.art(a, 1200, 600).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); return (this._bg[a.id] = t);
  },
  stage(id, force) {
    const a = D.agentById[id] || D.agents[0], of = this.pvOut !== undefined ? this.pvOut : Skins.outfitOf(a.id), key = a.id + '|' + of; if (!force && key === this.key && Stage.kind === 'sp' && Stage.rig) return; this.key = key;
    Stage.clear(); if (Stage.kind === 'home') Stage.leaveHome(); Stage.kind = 'sp'; this.yaw = this.yaw || 0;
    const r = Stage.rig = Rig.make({ _opr: 1, aid: a.id, team: 0, outfit: of, rim: '#' + new THREE.Color(ESTILO.pal.equipo.aliado).getHexString() }); const wid = (P.weapons[P.classes[P.activeClass].primary] ? P.classes[P.activeClass].primary : 'kestrel');
    try { Rig.setGun(r, wid, (P.weapons[wid] || {}).camo); } catch (e) { }
    r.outer.traverse(o => { if (o.isMesh) o.castShadow = true; }); Stage.holder.add(r.outer); Stage.holder.position.set(0, 0, 0); Stage.scene.background = this.bgTex(a); Stage.scene.fog = null;
    Stage.scene.children.forEach(o => { if (o !== Stage.holder && !o.isLight && o.visible && !(o.parent === Stage.scene && o.type === 'Object3D')) { o.userData.spHid = 1; o.visible = false; } });
  },
  update(t) {
    const S = Stage, r = S.rig, c = S.cam; if (!r) return; G.now = t; try { Rig.pose(r, { speed: 0, anim: 0, pitch: Math.sin(t * 0.6) * 0.04 }); } catch (e) { }
    this.yaw += ((this.ty || 0) - this.yaw) * 0.12; S.holder.rotation.y = Math.PI + 0.35 + this.yaw + (this.drag ? 0 : Math.sin(t * 0.4) * 0.08);
    c.fov = 30; c.near = 0.1; c.far = 60; c.position.set(0, 1.05, 4.9); c.lookAt(0, 0.98, 0); c.aspect = innerWidth / innerHeight;
    const st = document.querySelector('.spx-stage'), b = st ? st.getBoundingClientRect() : null; if (b && b.width) c.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (b.left + b.width / 2), innerHeight / 2 - (b.top + b.height / 2) - b.height * 0.02, innerWidth, innerHeight); c.updateProjectionMatrix();
  },
  mount() {
    const d = $('spxdrag'); if (!d) return;
    d.onpointerdown = e => { d.setPointerCapture(e.pointerId); this.drag = e.clientX; }; d.onpointermove = e => { if (this.drag === null || this.drag === undefined) return; this.ty = (this.ty || 0) + (e.clientX - this.drag) * 0.01; this.drag = e.clientX; };
    d.onpointerup = d.onpointercancel = () => { this.drag = null; };
  },
  leave() { Stage.scene.children.forEach(o => { if (o.userData.spHid) { o.visible = true; delete o.userData.spHid; } }); if (Stage.kind === 'sp') { Stage.clear(); Stage.kind = ''; Stage.scene.background = new THREE.Color(0x0a0d11); Stage.scene.fog = new THREE.Fog(0x0a0d11, 5, 16); Stage.cam.clearViewOffset(); Stage.cam.fov = 34; Stage.resize(); } this.key = ''; },
};
Menu.spons = function () { Spons.st(); return this.spView ? SPX.detail(this.spView) : SPX.gallery(); };
{ const r0 = Menu.render; Menu.render = function () {
    const r = r0.apply(this, arguments);
    if (this.tab === 'spons' && this.spView) { this.stage3d = true; $('menu').classList.add('see3d'); SPX.stage(this.spView); SPX.mount(); }
    else if (Stage.kind === 'sp') SPX.leave();
    if (this.tab !== 'spons') { this.spView = null; SPX.pvOut = undefined; }
    return r;
  }; }
{ const su = Stage.update; Stage.update = function (t) { const r = su.apply(this, arguments); if (this.kind === 'sp') SPX.update(t); return r; }; }
{ const act = Menu.act; Menu.act = function (a, d) {
    if (a === 'spxopen') { this.spView = d.id; SPX.pvOut = undefined; SPX.ty = 0; Snd.ui(); this.render(); return; }
    if (a === 'spxback') { this.spView = null; SPX.pvOut = undefined; Snd.ui(); this.render(); return; }
    if (a === 'spxof') { SPX.pvOut = +d.i; Snd.ui(); this.render(); return; }
    if (a === 'spxeq') { if (Skins.ownsOutfit(d.id, +d.i)) { SKS().outfit[d.id] = +d.i; Save.save(); Snd.ok(); } this.render(); return; }
    if (a === 'spsel') { this.spView = d.id; Snd.ui(); this.render(); return; }
    return act.apply(this, arguments);
  }; }
{ const st = document.createElement('style'); st.textContent = `
#lmain.pg-spons{overflow:hidden}
.spx{position:absolute;inset:0;display:flex;flex-direction:column;padding:16px 28px 22px}
.spx-h{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:12px}.spx-h small{font:600 12px var(--hd);letter-spacing:.2em;color:var(--gris)}.spx-h h2{font:400 52px/1 var(--dp);letter-spacing:.04em;color:#fff;margin:2px 0 0}
.spx-h p{max-width:420px;font:500 13.5px/1.4 var(--bd);color:var(--gris);text-align:right}
.spx-row{flex:1;min-height:0;display:flex;gap:8px}
.spx-card{position:relative;flex:1 1 0;min-width:0;overflow:hidden;border:1px solid rgba(255,255,255,.08);background:var(--fondo);cursor:pointer;padding:0;text-align:left;color:#fff;transition:flex-grow .45s cubic-bezier(.2,.8,.2,1),transform .3s,box-shadow .3s,border-color .3s;animation:spxin .5s both;animation-delay:calc(var(--i) * 55ms)}
@keyframes spxin{from{opacity:0;transform:translateY(24px)}}
.spx-card .bg,.spx-card .bg svg{position:absolute;inset:0;width:100%;height:100%;transition:transform .6s,filter .4s}.spx-card .wm{position:absolute;left:50%;top:34%;width:150%;transform:translate(-50%,-50%);color:var(--c);opacity:.12;transition:transform .6s,opacity .4s}.spx-card .wm svg{width:100%;height:auto}
.spx-card .ch{position:absolute;left:50%;bottom:0;height:86%;transform:translateX(-50%);transition:transform .45s,filter .4s;filter:drop-shadow(0 14px 18px rgba(0,0,0,.6)) saturate(.92) brightness(.9)}.spx-card .ch img{height:100%;width:auto}
.spx-card .sweep{position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.22) 45%,transparent 60%);transform:translateX(-120%);pointer-events:none}
.spx-card .top{position:absolute;left:10px;right:10px;top:10px;display:flex;align-items:center;gap:8px}.spx-card .no{font:400 18px var(--dp);color:rgba(255,255,255,.6)}.spx-card .spx-lg{width:26px;height:26px;color:var(--c)}.spx-card .spx-lg svg{width:100%;height:100%}
.spx-card .tag{margin-left:auto;font:700 10.5px var(--hd);letter-spacing:.12em;background:var(--c);color:#111;padding:2px 7px}.spx-card .tag.lk{background:rgba(0,0,0,.6);color:var(--rojo);border:1px solid rgba(255,70,85,.5)}
.spx-card .bot{position:absolute;left:0;right:0;bottom:0;padding:40px 12px 12px;background:linear-gradient(180deg,transparent,rgba(5,6,9,.92) 45%)}.spx-card .kn{display:block;font:900 11px var(--jp);font-style:normal;color:var(--c);letter-spacing:.1em}
.spx-card .bot b{display:block;font:400 34px/1 var(--dp);letter-spacing:.04em;white-space:nowrap}.spx-card .bot small{display:block;font:700 11px var(--hd);letter-spacing:.18em;color:var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spx-card .more{display:flex;align-items:center;justify-content:space-between;max-height:0;opacity:0;overflow:hidden;transition:max-height .35s,opacity .35s,margin .35s}.spx-card .abs{display:flex;gap:4px}.spx-card .abs i{width:28px;height:28px;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15)}.spx-card .abs svg{width:18px;height:18px}
.spx-card .more em{font:700 11px var(--hd);letter-spacing:.12em;font-style:normal;color:#c3cbd4}
.spx-card:hover,.spx-card:focus-visible{flex-grow:1.9;transform:translateY(-6px);border-color:var(--c);box-shadow:0 18px 40px rgba(0,0,0,.55),0 0 0 1px var(--c),0 0 28px color-mix(in srgb,var(--c) 35%,transparent)}
.spx-card:hover .bg svg{transform:scale(1.08)}.spx-card:hover .wm{transform:translate(-46%,-52%) rotate(-6deg);opacity:.22}.spx-card:hover .ch{transform:translateX(-50%) scale(1.06);filter:drop-shadow(0 18px 22px rgba(0,0,0,.6)) saturate(1.1) brightness(1.05)}
.spx-card:hover .sweep{animation:spxsw .8s ease}@keyframes spxsw{to{transform:translateX(120%)}}.spx-card:hover .more{max-height:40px;opacity:1;margin-top:8px}
.spx-card.lock .ch{filter:grayscale(.7) brightness(.55)}.spx-card.lock:hover .ch{filter:grayscale(.3) brightness(.8)}.spx-card.act{border-color:var(--c)}.spx-card.act:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--c);box-shadow:0 0 14px var(--c)}
.spx-d{position:absolute;inset:0;display:grid;grid-template-columns:1fr 470px;pointer-events:none}.spx-d>*{pointer-events:auto}
.spx-stage{position:relative;pointer-events:none}.spx-drag{position:absolute;inset:60px 0 60px;pointer-events:auto;cursor:grab}.spx-back{position:absolute;left:24px;top:18px;z-index:2;pointer-events:auto;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.2);color:#fff;font:700 13px var(--hd);letter-spacing:.14em;padding:8px 14px;cursor:pointer}
.spx-nav{position:absolute;left:24px;right:24px;bottom:20px;display:flex;justify-content:space-between;pointer-events:auto}.spx-nav button{background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18);color:var(--hueso);font:700 13px var(--hd);letter-spacing:.12em;padding:8px 16px;cursor:pointer;transition:border-color .15s,background .15s}.spx-nav button:hover{border-color:var(--c);background:color-mix(in srgb,var(--c) 18%,rgba(0,0,0,.5))}
.spx-info{position:relative;overflow:auto;scrollbar-width:thin;padding:22px 26px 24px;background:linear-gradient(180deg,rgba(10,12,17,.96),rgba(8,9,13,.94));border-left:1px solid rgba(255,255,255,.08);animation:spxside .4s cubic-bezier(.2,.8,.2,1)}
@keyframes spxside{from{transform:translateX(40px);opacity:0}}.spx-info:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--c);box-shadow:0 0 18px var(--c)}
.spx-info .spx-hd{display:flex;gap:14px;align-items:center}.spx-info .spx-hd .spx-lg{width:64px;height:64px;flex:none;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 18%,var(--fondo));border:1px solid var(--c);color:var(--c)}.spx-info .spx-hd .spx-lg svg{width:42px;height:42px}
.spx-info .spx-hd small{font:900 11px var(--jp);color:var(--c);letter-spacing:.14em}.spx-info h2{font:400 40px/1 var(--dp);letter-spacing:.03em;color:#fff;margin:2px 0}.spx-info .spx-hd b{display:block;font:700 13px var(--hd);letter-spacing:.2em;color:var(--c)}.spx-info .spx-hd em{font:500 12.5px var(--hd);font-style:normal;color:var(--gris)}
.spx-info .spx-lore{font:400 13.5px/1.5 var(--bd);color:#c3cbd4;margin:14px 0}
.spx-info .spx-lv{padding:10px 12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07)}.spx-info .spx-lv>div{display:flex;justify-content:space-between;font:700 13px var(--hd);letter-spacing:.08em}.spx-info .spx-lv i{display:block;height:6px;background:rgba(255,255,255,.08);margin:7px 0}.spx-info .spx-lv u{display:block;height:100%;background:var(--c);box-shadow:0 0 10px var(--c)}.spx-info .spx-lv small{font:500 12px var(--hd);color:var(--gris)}.spx-info .spx-lv small b{color:#fff}
.spx-info h4{font:700 13px var(--hd);letter-spacing:.22em;color:var(--gris);margin:16px 0 8px}
.spx-info .spx-abl{display:flex;flex-direction:column;gap:6px}.spx-info .spx-ab{display:grid;grid-template-columns:52px 1fr;gap:12px;align-items:center;padding:6px 10px 6px 6px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);transition:background .2s,border-color .2s}.spx-info .spx-ab:hover{background:color-mix(in srgb,var(--c) 10%,transparent);border-color:color-mix(in srgb,var(--c) 45%,transparent)}
.spx-info .spx-ab .spx-art{width:52px;height:52px}.spx-info .spx-ab .spx-art svg{width:100%;height:100%}.spx-info .spx-ab b{display:flex;align-items:center;gap:6px;font:700 14px var(--hd);letter-spacing:.05em}.spx-info .spx-ab kbd{font:700 11px var(--hd);background:#2a2f38;padding:1px 6px}.spx-info .spx-ab .spx-pr{margin-left:auto;color:var(--rojo);font:700 12px var(--hd)}.spx-info .spx-ab .spx-pr.fr{color:#5fe08a}.spx-info .spx-ab small{font:400 12.5px/1.35 var(--bd);color:#aab4c0}
.spx-info .spx-ofs{display:flex;gap:8px}.spx-info .spx-of{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px 8px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-bottom:2px solid var(--r);color:var(--hueso);cursor:pointer;transition:transform .15s,border-color .15s}
.spx-info .spx-of:hover{transform:translateY(-3px)}.spx-info .spx-of.sel{border-color:var(--rojo);background:rgba(255,70,85,.08)}.spx-info .spx-of img{width:84px;height:122px;object-fit:contain}.spx-info .spx-of b{font:700 13px var(--hd)}.spx-info .spx-of small{font:600 10.5px var(--hd);color:var(--gris);letter-spacing:.06em}.spx-info .spx-of.lk img{filter:saturate(.5) brightness(.8)}
.spx-info .spx-ofb{display:flex;justify-content:center;margin:8px 0 2px;min-height:32px}.spx-info .spx-oeq{font:700 12px var(--hd);letter-spacing:.14em;color:var(--gris);align-self:center}.spx-info .spx-oeq.lk{color:var(--rojo)}
.spx-info .spx-act{margin:14px 0 4px}
.spx-main{width:100%;padding:13px;font:400 24px var(--dp);letter-spacing:.1em;background:var(--c);color:#0b0b0b;border:0;cursor:pointer;clip-path:polygon(0 0,100% 0,100% 70%,96% 100%,0 100%);transition:filter .15s}.spx-main:hover{filter:brightness(1.1)}.spx-main.on{background:rgba(255,255,255,.08);color:var(--gris);cursor:default}.spx-main.buy{background:var(--rojo)}.spx-main:disabled:not(.on){opacity:.5;cursor:not-allowed}
@media (max-width:1100px){.spx-d{grid-template-columns:1fr 380px}.spx-h p{display:none}}
`; document.head.appendChild(st); }
