/* ===== Menú principal: barra superior de pestañas, personaje en el centro sobre la ciudad, contratos a la derecha,
   modo y botón COMPETIR abajo a la izquierda, novedades abajo a la derecha ===== */
const NAV2 = [['spons', 'PATROCINADORES'], ['coll', 'TAQUILLA'], ['arms', 'ARMAS'], ['home', 'JUGAR'], ['prof', 'CARRERA'], ['prog', 'PASE DE BATALLA'], ['shop', 'TIENDA']];
D.weekly = [{ id: 'w1', text: 'Consigue 150 bajas', n: 150, k: 'kills', cr: 2000 }, { id: 'w2', text: 'Gana 10 partidas', n: 10, k: 'wins', cr: 2000 }, { id: 'w3', text: 'Juega 25 partidas', n: 25, k: 'matches', cr: 2000 }];
// pintura de la ciudad (cómic): cielo, rascacielos en capas con neblina, palmeras, carteles y calle
const City = {
  url: null,
  paint() {
    if (this.url) return this.url; const W = 1920, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    let sd = 1234; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const sky = x.createLinearGradient(0, 0, 0, H * 0.75); sky.addColorStop(0, '#6f93b8'); sky.addColorStop(0.55, '#a9c0d2'); sky.addColorStop(1, '#e9dcc4'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    // nubes
    for (let i = 0; i < 26; i++) { const cx = R() * W, cy = 60 + R() * 300, r = 50 + R() * 110; x.fillStyle = `rgba(255,255,255,${0.1 + R() * 0.18})`; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * r * 0.55, cy + Math.sin(k) * 10, r * (0.6 + R() * 0.4), r * 0.32, 0, 0, 7); x.fill(); } }
    const ink = '#1f2630';
    const tower = (bx, bw, bh, col, win, haze, detail) => {
      const gy = H * 0.78, top = gy - bh; x.fillStyle = col; x.fillRect(bx, top, bw, bh);
      // remates
      if (detail > 0.66) { x.fillRect(bx + bw * 0.2, top - bh * 0.08, bw * 0.6, bh * 0.08); x.fillRect(bx + bw * 0.46, top - bh * 0.2, bw * 0.08, bh * 0.12); }
      else if (detail > 0.33) { x.beginPath(); x.moveTo(bx, top); x.lineTo(bx + bw / 2, top - bw * 0.35); x.lineTo(bx + bw, top); x.fill(); }
      // ventanas en franjas
      x.fillStyle = win; const fw = 5 + (bw / 14 | 0), fh = 7; for (let yy = top + 10; yy < gy - 10; yy += fh + 6) for (let xx = bx + 6; xx < bx + bw - fw - 4; xx += fw + 5) if (R() > 0.12) x.fillRect(xx, yy, fw, fh);
      x.fillStyle = `rgba(255,255,255,${0.08})`; x.fillRect(bx, top, bw * 0.18, bh);
      x.fillStyle = haze; x.fillRect(bx, top - bh * 0.25, bw, bh * 1.25);
      x.strokeStyle = ink; x.globalAlpha = 0.25; x.lineWidth = 2; x.strokeRect(bx, top, bw, bh); x.globalAlpha = 1;
    };
    // capa lejana, media y cercana
    for (let i = 0; i < 34; i++) { const bw = 50 + R() * 90; tower(R() * W, bw, 220 + R() * 420, '#97abbe', 'rgba(220,235,245,.35)', 'rgba(200,214,226,.35)', R()); }
    for (let i = 0; i < 22; i++) { const bw = 80 + R() * 120; tower(R() * W, bw, 180 + R() * 360, '#6f8599', 'rgba(210,230,245,.4)', 'rgba(190,205,218,.18)', R()); }
    // carteles con colores de patrocinadores
    const ads = [['#ff4d3d', 'ZÉNIT'], ['#2fa8ff', 'MAREA'], ['#ffd23a', 'LINCE'], ['#35d0c0', 'KÓBALT']];
    for (let i = 0; i < 4; i++) { const ax = 160 + i * 440 + R() * 80, ay = 380 + R() * 120; x.fillStyle = '#26303a'; x.fillRect(ax - 6, ay - 6, 172, 82); x.fillStyle = ads[i][0]; x.fillRect(ax, ay, 160, 70); x.fillStyle = '#fff'; x.font = 'italic 900 40px "Barlow Condensed", Arial Narrow, Arial'; x.fillText(ads[i][1], ax + 12, ay + 50); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(ax, ay + 52, 160, 18); }
    for (let i = 0; i < 10; i++) { const bw = 140 + R() * 160, side = i < 5 ? R() * W * 0.28 : W * 0.72 + R() * W * 0.28; tower(side, bw, 300 + R() * 360, '#465868', 'rgba(255,226,170,.35)', 'rgba(170,186,200,.06)', R()); }
    // palmeras
    const palm = (px, py, s) => { x.strokeStyle = '#2c3630'; x.lineWidth = 9 * s; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 20 * s, py - 160 * s, px + 6 * s, py - 300 * s); x.stroke(); x.fillStyle = '#34503e'; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.beginPath(); x.moveTo(px + 6 * s, py - 300 * s); x.quadraticCurveTo(px + 6 * s + Math.cos(a) * 70 * s, py - 320 * s + Math.sin(a) * 30 * s - 30 * s, px + 6 * s + Math.cos(a) * 120 * s, py - 280 * s + Math.abs(Math.sin(a)) * 40 * s); x.lineTo(px + 6 * s + Math.cos(a) * 60 * s, py - 296 * s); x.fill(); } };
    palm(120, H * 0.82, 1.1); palm(330, H * 0.8, 0.8); palm(1650, H * 0.82, 1.05); palm(1830, H * 0.8, 0.85);
    // calle y aceras
    const g = x.createLinearGradient(0, H * 0.76, 0, H); g.addColorStop(0, '#7d8790'); g.addColorStop(1, '#3a4048'); x.fillStyle = g; x.fillRect(0, H * 0.76, W, H * 0.24);
    x.fillStyle = '#9aa3ab'; x.fillRect(0, H * 0.76, W, 16); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 6; x.setLineDash([60, 50]); x.beginPath(); x.moveTo(0, H * 0.9); x.lineTo(W, H * 0.9); x.stroke(); x.setLineDash([]);
    // neblina de suelo y viñeta
    const fog = x.createLinearGradient(0, H * 0.5, 0, H * 0.8); fog.addColorStop(0, 'rgba(233,220,196,0)'); fog.addColorStop(1, 'rgba(233,220,196,.35)'); x.fillStyle = fog; x.fillRect(0, H * 0.5, W, H * 0.3);
    return (this.url = cv);
  },
};
// escenario del inicio: personaje sobre una caja con la ciudad detrás
Object.assign(Stage, {
  home() {
    this.clear(); if (!this.homeSet) {
      const s = this.homeSet = new THREE.Group(), crate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.9), Toon.mat({ map: Paint.tex('panel'), color: LC(0x6b7682) })); crate.position.set(0, 0.25, 0.05); crate.castShadow = crate.receiveShadow = true;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 0.92), Toon.mat({ color: LC(0xd9822b) })); strap.position.set(0, 0.36, 0.05); const lid = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.05, 0.94), Toon.mat({ color: LC(0x3a424c) })); lid.position.set(0, 0.5, 0.05);
      s.add(crate, strap, lid); this.scene.add(s);
      const tex = new THREE.CanvasTexture(City.paint()); tex.encoding = THREE.sRGBEncoding; this.cityTex = tex;
      this.homeLight = new THREE.DirectionalLight(0xfff0dc, 1.35); this.homeLight.position.set(2.5, 5, 4); this.homeLight.castShadow = true; this.homeLight.shadow.mapSize.set(1024, 1024); this.scene.add(this.homeLight);
    }
    this.homeSet.visible = true; this.scene.background = this.cityTex; this.scene.fog = null; this.scene.children.forEach(o => { if (o.userData.lobbyDeco === undefined) o.userData.lobbyDeco = o !== this.homeSet && o !== this.holder && o !== this.homeLight && !o.isHemisphereLight; if (o.userData.lobbyDeco) o.visible = false; });
    const r = this.rig = Rig.make(Rig.palFor(P.operator)); const c = P.classes[P.activeClass], wid = (P.weapons[c.primary] && Prog.unlocked(c.primary)) ? c.primary : 'kestrel';
    r.gun = Models.weapon(wid, P.weapons[wid].camo); r.gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.holder.add(r.gun);
    r.outer.position.set(0, 0.52, 0.05); this.holder.add(r.outer); this.holder.position.set(0, 0, 0); this.kind = 'home';
    this.cam.clearViewOffset(); this.cam.fov = 28; this.cam.position.set(0.0, 1.62, 5.3); this.cam.lookAt(0, 1.38, 0); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix();
  },
  leaveHome() { if (this.homeSet) this.homeSet.visible = false; this.scene.background = new THREE.Color(0x0a0d11); this.scene.fog = new THREE.Fog(0x0a0d11, 5, 16); this.scene.children.forEach(o => { if (o.userData.lobbyDeco) o.visible = true; }); this.cam.fov = 34; this.cam.position.set(0, 1.3, 6.1); this.cam.lookAt(0, 0.98, 0); this.resize(); },
});
{ const up = Stage.update; Stage.update = function (t) { if (this.kind === 'home' && this.rig) { G.now = t; Rig.pose(this.rig, { speed: 0, anim: 0, pitch: Math.sin(t * 0.6) * 0.04 }); this.holder.rotation.y = Math.PI + 0.32 + Math.sin(t * 0.25) * 0.06; return; } return up.call(this, t); }; }
{ const rs = Stage.resize; Stage.resize = function () { if (this.kind === 'home') { this.cam.aspect = innerWidth / innerHeight; this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); return; } return rs.call(this); }; }
Object.assign(Menu, {
  weekly() {
    const w = P.tac.week, wk = Math.floor(Date.now() / 6048e5);
    if (!w || w.n !== wk) P.tac.week = { n: wk, base: { kills: P.stats.kills, wins: P.stats.wins, matches: P.stats.matches }, done: {} };
    const W = P.tac.week; return D.weekly.map(c => { const v = Math.min(c.n, (P.stats[c.k] || 0) - (W.base[c.k] || 0)); if (v >= c.n && !W.done[c.id]) { W.done[c.id] = 1; P.credits += c.cr; Save.save(); } return { c, v, done: v >= c.n }; });
  },
  home() {
    const md = D.modes[P.sel.mode] || D.modes.unrated, pen = P.tac.penaltyUntil > Date.now() && md.ranked, t = P.tac, title = (D.titles.find(x => x.id === t.title) || D.titles[0]).n;
    const daily = P.daily.list.map(k => { const d = D.challenges.find(x => x.id === k.id); return d ? `<div class="ct ${k.done ? 'done' : ''}"><div><b>${esc(d.text)}</b><i><u style="width:${Math.min(100, k.prog / d.n * 100)}%"></u></i></div><span>${k.done ? '✓' : k.prog + ' / ' + d.n}</span><em>+${d.cr} ◈</em></div>` : ''; }).join('');
    const week = this.weekly().map(o => `<div class="ct ${o.done ? 'done' : ''}"><div><b>${esc(o.c.text)}</b><i><u style="width:${o.v / o.c.n * 100}%"></u></i></div><span>${o.done ? '✓' : o.v + ' / ' + o.c.n}</span><em>+${o.c.cr} ◈</em></div>`).join('');
    const party = P.tac.party.map(id => this.friend(id));
    const ag = D.agentById[t.agent] || D.agents[0];
    return `<div class="home2">
      <div class="h2name"><b>${esc(P.name)}</b><small>${esc(title.toUpperCase())} · NIVEL ${Prog.level().l}</small><span class="h2sp" style="--c:${hex6(ag.col)}">${spLogo(ag)}${esc(ag.name)}</span></div>
      <aside class="h2ct"><section><h4>CONTRATOS DIARIOS</h4>${daily}</section><section><h4>CONTRATOS SEMANALES</h4>${week}</section></aside>
      <div class="h2pl">
        <div class="h2party">${party.map(f => `<span class="pm" title="${esc(f.n)}">${esc(f.n.slice(0, 2).toUpperCase())}<button data-act="kick" data-id="${f.id}">✕</button></span>`).join('')}${party.length < 4 ? `<button class="pm add" data-act="friends">+</button>` : ''}<small>${party.length + 1}/5 EN EL GRUPO</small></div>
        <button class="h2mode" data-act="tab" data-id="play"><span class="h2art m-${md.id}"></span><b>${esc(md.name.toUpperCase())}</b><small>CAMBIAR MODO ›</small></button>
        <button class="h2go ${this.q ? 'on' : ''}" data-act="${this.q ? 'qcancel' : 'find'}" ${pen ? 'disabled' : ''}>${this.q ? 'CANCELAR' : pen ? 'PENALIZACIÓN' : md.ranked ? 'COMPETIR' : md.id === 'range' ? 'ENTRAR' : 'JUGAR'}</button>
      </div>
      <a class="h2news" data-act="tab" data-id="spons"><div class="h2nart" style="--c:${hex6(D.agents[4].col)}">${spLogo(D.agents[4])}</div><div><small>NOVEDADES · TEMPORADA ${t.season}</small><b>Nuevo patrocinador: ${esc(D.agents[4].name)}</b><em>Cura a tu equipo y aguanta el sitio</em></div></a>
    </div>`;
  },
  render() {
    Prog.refreshDaily(); const m = $('menu'); m.classList.add('v2');
    const tabs = NAV2.map(([id, n]) => `<button class="${this.tab === id ? 'sel' : ''} ${id === 'home' ? 'play' : ''}" data-act="tab" data-id="${id}">${n}</button>`).join('');
    $('lhead').innerHTML = `<div class="lg3"><svg viewBox="0 0 40 40"><path d="M6 6h28l-8 10h-12l-4 6h20L22 34H6l8-10h10l4-6H10z"/></svg></div><nav class="nv3">${tabs}</nav><div id="ltop"></div>`;
    const lv = Prog.level(), fr = this.friends().filter(f => f.on).length;
    $('ltop').innerHTML = `<button class="frb" data-act="friends" title="Amigos"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-7 7-7s7 3 7 7M16 4.5a3.5 3.5 0 0 1 0 7M18 13c2.5 1 4 3.5 4 7"/></svg><small>${fr}</small></button><span class="lv">${lv.l}</span><span class="crd">◈ ${P.credits.toLocaleString('es')}</span><button class="gear ${this.tab === 'set' ? 'sel' : ''}" data-act="tab" data-id="set" title="Ajustes"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg></button>`;
    if (this.tab === 'arms') this.csub = 'arm'; else if (this.tab === 'coll' && this.csub === 'arm') this.csub = 'knife';
    const pg = { home: () => this.home(), play: () => this.play(), prog: () => this.progPage(), prof: () => this.career(), coll: () => this.coll(), arms: () => this.coll(), prac: () => this.prac(), shop: () => this.shop(), set: () => this.settings(), spons: () => this.spons() }[this.tab] || (() => this.home());
    $('lmain').className = 'pg-' + this.tab; $('lmain').innerHTML = pg();
    const home = this.tab === 'home'; m.classList.toggle('home', home);
    $('lsoc').classList.toggle('hidden', !this.socOpen); $('lchat').classList.toggle('hidden', !this.socOpen); if (this.socOpen) { this.social(); this.chat(); }
    this.queueUI(); if (this.tab === 'set') this.crossPrev();
    const arm = this.tab === 'arms'; this.stage3d = arm || home; m.classList.toggle('see3d', arm);
    if (arm) { if (Stage.kind === 'home') Stage.leaveHome(); Stage.weapon(this.wsel); Stage.resize(); } else if (home) Stage.home(); else if (Stage.kind === 'home') { Stage.leaveHome(); Stage.clear(); Stage.kind = ''; }
    this.anim = performance.now();
  },
  // CARRERA: rangos + perfil
  career() { return `<div class="page wide">${Rank.page()}</div>` + this.prof(); },
});
{ const act = Menu.act; Menu.act = function (a, d, el) {
  if (a === 'friends') { this.socOpen = !this.socOpen; Snd.ui(); this.render(); return; }
  return act.call(this, a, d, el); }; }
