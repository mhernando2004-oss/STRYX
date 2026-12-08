/* ===== Render, bucle principal, entrada y estados ===== */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, vig: { value: 0.32 }, hurt: { value: 0 }, sat: { value: 1.1 }, con: { value: 1.06 }, time: { value: 0 }, ca: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform float vig, hurt, sat, con, time, ca; varying vec2 vUv;',
    'vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }',
    'void main(){',
    '  vec2 d = vUv - 0.5; float r2 = dot(d, d);',
    '  vec2 off = d * ca * r2;',
    '  vec3 c = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);',
    '  c = toSRGB(c);',
    '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat); c = (c - 0.5) * con + 0.5;',
    '  c *= mix(1.0, 1.0 - vig * 1.6, smoothstep(0.08, 0.55, r2));',
    '  c = mix(c, c * vec3(1.25, 0.35, 0.3), hurt * smoothstep(0.05, 0.45, r2));',
    '  c += (hash(vUv * 731.0) - 0.5) * 0.018;',
    '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
    '}'].join('\n'),
};
const Game = {
  dyn: { scale: 1, ema: 16.7, t: 0, cool: 0 }, fn: 0, fpsT: 0, fpsN: 0,
  renderer: null, cam: null, canvas: null, last: 0, cd: 0, cdN: 0, tip: '', lockFails: 0, lockT: 0, composer: null, passes: null, fps: 60,
  init() {
    Save.load(); G.diff = P.settings.diff;
    const cv = this.canvas = $('c');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.autoClear = false; r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.physicallyCorrectLights = false;
    G.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 700);
    G.hemi = new THREE.HemisphereLight(0xffffff, 0x6a707a, 0.7); G.scene.add(G.hemi); G.fill = new THREE.DirectionalLight(0x9fc0ff, 0.22); G.scene.add(G.fill);
    const sun = G.sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; G.scene.add(sun); G.scene.add(sun.target);
    // perfiles antiguos: calidad alta + resolución dinámica, salvo en renderizado por software
    let soft = false; try { const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); soft = /swiftshader|llvmpipe|software|basic render/i.test(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''); } catch (e) { }
    if (!P.settings.v2) { P.settings.v2 = 1; P.settings.dynres = 1; P.settings.quality = 2; }
    // detección automática de calidad la primera vez: integradas y Chromebooks en media/baja, dedicadas en alta
    let gpu = ''; try { const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { }
    this.gpu = gpu;
    if (!P.settings.autoQ) { P.settings.autoQ = 1; P.settings.quality = soft ? 0 : /nvidia|geforce|rtx|gtx|radeon rx|radeon pro|apple m[1-9]/i.test(gpu) ? 2 : /mali|adreno|powervr|chromebook|celeron|pentium|hd graphics [2-5]/i.test(gpu) ? 0 : 1; }
    if (soft && !P.settings.softChecked) { P.settings.softChecked = 1; P.settings.quality = Math.min(P.settings.quality, 1); } Save.save();
    r.shadowMap.autoUpdate = false;
    Models.init(); FX.init(G.scene); Combat.init(G.scene); Abil.init(G.scene); VM.init(); Ink.squeeze(VM.cam); Stage.init(); HUD.init(); Menu.init();
    this.applyQuality(); this.bind(); G.state = 'loading';
    const bar = $('ldbar'), pc = $('ldpc'); $('ldtip').textContent = D.tips[(Math.random() * D.tips.length) | 0];
    Promise.all([Assets.load(p => { bar.style.width = (p * 100).toFixed(0) + '%'; pc.textContent = Math.round(p * 100) + ' %'; }), Hands.load()]).then(() => {
      if (Assets.ready) Icons.make(this.renderer); else HUD.toast('No se han podido cargar los modelos 3D: se usa la versión ligera.');
      $('loading').classList.add('out'); setTimeout(() => $('loading').classList.add('hidden'), 600); Menu.show(); setTimeout(() => World.preload(), 300);
    });
    if (window.matchMedia && matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches) $('touch').classList.remove('hidden');
    requestAnimationFrame(t => this.frame(t));
  },
  // búfer con profundidad para el trazo de tinta (siempre); brillo de neón solo con posprocesado (calidad alta)
  buildComposer() {
    const r = this.renderer, w = innerWidth, h = innerHeight, pr = r.getPixelRatio(), W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr));
    Ink.setup(r, W, H, this.ssFactor() * this.dyn.scale); Ink.mat.uniforms.aa.value = 1;
    // brillo (bloom) a media resolución de la imagen supermuestreada: luces, neones y cielo con halo
    const PQ = ESTILO.post[Math.min(3, P.settings.quality | 0)], B = ESTILO.bloom; Ink.apply(P.settings.quality | 0, this.postOn());
    if (this.postOn() && ESTILO.on('bloom', PQ.bloom) && THREE.UnrealBloomPass) { const bw = Math.round(Ink.w * 0.5), bh = Math.round(Ink.h * 0.5); if (!this.bloom) this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(bw, bh), B.fuerza, B.radio, B.umbral); this.bloom.setSize(bw, bh); } else if (this.bloom) { this.bloom.dispose && this.bloom.dispose(); this.bloom = null; }
    this.composer = null;
  },
  // sombras del sol y posprocesado solo en calidad alta (o si se activan a mano); en media y baja, sombras de mancha bajo los personajes
  // sombras: 0 sin sombras, 1 fijas (el escenario se proyecta una vez al cargar el mapa: casi gratis), 2 dinámicas (también personajes)
  shadowMode() { const v = P.settings.shadows; return v === -1 || v === undefined ? [0, 1, 2, 2][P.settings.quality] : v; },
  shadowsOn() { return this.shadowMode() > 0; },
  postOn() { const v = P.settings.post; return v === -1 || v === undefined ? P.settings.quality >= 1 : !!v; },
  applyQuality() {
    const q = P.settings.quality, r = this.renderer;
    r.setPixelRatio(this.basePR());
    const mode = this.shadowMode(), on = mode > 0, sm = q >= 2 ? 4096 : 2048, type = THREE.PCFSoftShadowMap; if (Bots._blobM) Bots._blobM.visible = mode < 2; G.blobs = mode < 2; this.shadowDirty = true;
    if (r.shadowMap.enabled !== on || r.shadowMap.type !== type || (G.sun.shadow.mapSize.x !== sm && on)) {
      r.shadowMap.enabled = on; r.shadowMap.type = type; G.sun.castShadow = on; if (on) { G.sun.shadow.mapSize.set(sm, sm); if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; } }
      for (const sc of [G.scene, Stage.scene, VM.scene]) sc.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    }
    this.resize();
  },
  // zoom al apuntar (como en los tácticos actuales): poco en pistolas y subfusiles, algo más en fusiles, mucho en miras telescópicas
  adsZoom(st) { if (st.zoom) return st.zoom; if (st.scope) return st.adsFov <= 20 ? 3.6 : 2.4; return { pi: 1.1, smg: 1.15, sg: 1.1, ar: 1.25, lmg: 1.25, mr: 1.4, sr: 3.6 }[st.cls] || 1.2; },
  basePR() { const d = window.devicePixelRatio || 1; return [0.75, 1, Math.min(d, 1.5), Math.min(d, 2)][P.settings.quality] * (P.settings.rscale || 1); },
  // supermuestreo según calidad: Alta ≈ 1,5× y Ultra ≈ 2× píxeles por píxel de pantalla (menos si la pantalla ya es retina)
  ssFactor() { const q = P.settings.quality; if (q < 1) return 1; const pr = this.basePR(), want = q >= 3 ? 2 : q === 2 ? 1.5 : 1.25; return Math.max(1, Math.min(2, want / pr)); },
  // resolución dinámica: si el equipo no llega a los FPS se baja un poco la resolución interna, sin quitar efectos
  setScale(s) { this.dyn.scale = s; this.buildComposer(); },
  dynUpdate(dt) {
    const d = this.dyn; d.ema += (dt * 1000 - d.ema) * 0.05; d.t += dt; d.cool -= dt;
    if (!P.settings.dynres) { if (d.scale !== 1) this.setScale(1); return; }
    if (d.ema > 21 && d.t > 1.2 && d.scale > 0.75) { this.setScale(Math.max(0.75, Math.round((d.scale - 0.05) * 20) / 20)); /* no baja de 0,75: por debajo el arma se veía borrosa */ d.t = 0; d.cool = 8; d.ema = 16.7; }
    else if (d.ema < 17.6 && d.t > 4 && d.cool <= 0 && d.scale < 1) { this.setScale(Math.min(1, Math.round((d.scale + 0.1) * 10) / 10)); d.t = 0; }
  },
  // compila de antemano todos los shaders de la partida para que no haya tirones al primer disparo o explosión
  warm() {
    const r = this.renderer, objs = [].concat(FX.tracers, FX.smoke, FX.booms, FX.flashes, Combat.nades.map(n => n.mesh), VM.flash ? [VM.flash] : [], VM.knife ? [VM.knife] : []), prev = objs.map(o => o.visible);
    objs.forEach(o => { o.visible = true; }); G.soldiers.forEach(s => { if (s.mesh) s.mesh.userData.wv = s.mesh.visible, s.mesh.visible = true; });
    // subir ya a la GPU todas las texturas del mapa (si no, se suben al verlas por primera vez y dan tirones al girar)
    try { const seen = new Set(); G.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'metalnessMap']) { const t = m[k]; if (t && !seen.has(t) && t.image) { seen.add(t); r.initTexture(t); } } }); } catch (e) { }
    const tmp = Abil.warmObjs(), ims = Object.values(FX.pk).map(p => p.im).concat([FX.decalIM]), imv = ims.map(m => m.visible); ims.forEach(m => { m.visible = true; });
    try { r.compile(G.scene, this.cam); r.compile(VM.scene, VM.cam); } catch (e) { }
    ims.forEach((m, i) => { m.visible = imv[i]; }); for (const m of tmp) { Abil.group.remove(m); m.material.dispose(); }
    objs.forEach((o, i) => { o.visible = prev[i]; }); G.soldiers.forEach(s => { if (s.mesh && s.mesh.userData.wv !== undefined) s.mesh.visible = s.mesh.userData.wv; });
    r.shadowMap.needsUpdate = true;
  },
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.cam.aspect = VM.cam.aspect = w / h; VM.cam.fov = 2 * Math.atan(Math.tan((typeof VMFIT !== 'undefined' ? VMFIT.FOV / 2 : 26) * Math.PI / 180) * (16 / 9) / Math.min(w / h, 16 / 9)) * 180 / Math.PI; this.cam.updateProjectionMatrix(); VM.cam.updateProjectionMatrix(); Stage.resize(); this.buildComposer(); },
  locked() { return document.pointerLockElement === this.canvas; },
  lock() {
    if (G.noLock || this.locked()) return;
    const fail = () => { const n = performance.now(); if (n - (this.lastFail || -9999) > 1500) { this.lockFails++; this.lastFail = n; } if (this.lockFails >= 3) { G.noLock = true; HUD.toast('No se puede capturar el ratón aquí: mueve el ratón sobre el juego para apuntar.'); if (G.state === 'paused') this.resume(); } };
    try { if (!this.canvas.requestPointerLock) { this.lockFails = 3; fail(); return; } 
      // entrada en bruto del ratón (sin aceleración del sistema) si el navegador la admite; si no, la normal
      let p = null; try { p = this.canvas.requestPointerLock({ unadjustedMovement: true }); } catch (e) { p = null; }
      if (p && p.catch) p.catch(() => { try { const q = this.canvas.requestPointerLock(); if (q && q.catch) q.catch(fail); } catch (e) { fail(); } }); else if (!p && !this.locked()) { /* navegadores sin promesa */ } } catch (e) { fail(); }
  },
  bind() {
    const active = () => G.state === 'playing' || G.state === 'countdown';
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => this.resize(), 120); });
    document.addEventListener('pointerlockchange', () => { if (this.locked()) { this.lockFails = 0; if (G.state === 'paused') this.unpause(); } else if (active() && !G.noLock && !G.uiOpen) this.pause(); });
    // filtro de saltos: algunos navegadores con el ratón capturado envían de vez en cuando un movimiento enorme falso que hacía "saltar" la cámara al girar
    const mm = [0, 0, 0]; let mi = 0;
    document.addEventListener('mousemove', e => {
      if (!(active() && (this.locked() || G.noLock))) return; const dx = e.movementX || 0, dy = e.movementY || 0, m = Math.hypot(dx, dy), avg = (mm[0] + mm[1] + mm[2]) / 3;
      if (m > 180 && m > avg * 6 + 120) { mm[mi = (mi + 1) % 3] = avg; return; }
      mm[mi = (mi + 1) % 3] = m; Pl.look(dx, dy);
    });
    this.canvas.addEventListener('mousedown', e => { if (!active()) return; if (G.uiOpen) return; if (!this.locked() && !G.noLock) { this.lock(); return; } if (Tac.on && !Pl.alive && (e.button === 0 || e.button === 2)) { if (e.button === 0) Tac.specNext(); else Tac.spec3p = !Tac.spec3p; return; } if (e.button === 0) { Input.lmb = true; Input.lmbP = true; } else if (e.button === 2) Input.rmb = true; e.preventDefault(); });
    addEventListener('mouseup', e => { if (e.button === 0) Input.lmb = false; else if (e.button === 2) Input.rmb = false; });
    addEventListener('contextmenu', e => { if (G.state !== 'menu') e.preventDefault(); });
    addEventListener('wheel', e => { if (G.state === 'playing') Pl.swap(); }, { passive: true });
    addEventListener('blur', () => { Input.keys = {}; Input.lmb = Input.rmb = false; });
    addEventListener('keydown', e => {
      if (e.target && e.target.tagName === 'INPUT') return;
      const k = e.code;
      if (k === 'Escape' && G.uiOpen) { HUD.buyMenu(false); return; }
      if (k === 'KeyB' && G.uiOpen && G.state === 'playing') { HUD.buyMenu(false); return; }
      if (k === 'Escape') { if (G.noLock) { if (G.state === 'playing') this.pause(); else if (G.state === 'paused') this.resume(); } return; }
      if (!active()) return;
      if (['Tab', 'Space', 'KeyQ', 'KeyF', 'KeyG', 'KeyR', 'KeyC', 'KeyT', 'KeyE', 'KeyB', 'KeyX', 'KeyY', 'ControlLeft', 'AltLeft', 'AltRight'].includes(k) || k.startsWith('Digit')) e.preventDefault();
      if (e.repeat) return; Input.keys[k] = true;
      if (k === 'Tab') HUD.scoreboard(true);
      if (k === 'KeyP') { if (this.locked()) document.exitPointerLock(); else this.pause(); return; }
      if (G.state !== 'playing') return;
      if (G.tacish && this.tacKey(k)) return;
      if (k === 'Space') Input.jumpP = true;
      else if (k === 'KeyC' || k === 'ControlLeft') Pl.slide(); else if (k === 'KeyR') Pl.reload(); else if (k === 'Digit1') Pl.swap(0); else if (k === 'Digit2') Pl.swap(1); else if (k === 'KeyQ') Pl.swap();
      else if (k === 'KeyG') Pl.nade(); else if (k === 'KeyT') Pl.tac(); else if (k === 'KeyF' || k === 'KeyV') Pl.melee(); else if (k === 'KeyE') Match.buy();
      else if (k === 'Digit3') Pl.useStreak('radar'); else if (k === 'Digit4') Pl.useStreak('air'); else if (k === 'Digit5') Pl.useStreak('swarm');
    });
    addEventListener('keyup', e => { Input.keys[e.code] = false; if (e.code === 'Tab') HUD.scoreboard(false); });
  },
  // teclas del modo táctico
  tacKey(k) {
    if (!Pl.alive) { if (k === 'Space' && Tac.on) { Tac.specNext(); return true; } return k !== 'Tab'; }
    switch (k) {
      case 'Space': Input.jumpP = true; return true;
      case 'ControlLeft': case 'ControlRight': return true;
      case 'ShiftLeft': case 'ShiftRight': case 'AltLeft': case 'AltRight': return true;
      case 'KeyC': case 'KeyQ': case 'KeyE': case 'KeyX': if (Tac.on) HAB.press(Pl, k.slice(3)); return true; // mantener: parábola; soltar: lanzar
      case 'KeyB': HUD.buyMenu(!HUD.buyOpen); return true;
      case 'KeyG': if (Tac.on) { if (Pl.hand === 'core') Tac.dropCore(Pl); else Tac.dropWeapon(Pl); } return true;
      case 'KeyF': { if (Tac.on) { const d = Tac.nearDrop(Pl); if (d) { Tac.pickup(Pl, d); return true; } } return true; }
      case 'KeyV': Pl.melee(); return true;
      case 'KeyT': HUD.spray(); return true;
      case 'KeyY': VM.inspect(); return true;
      case 'KeyM': HUD.toggleBig(); return true;
      case 'KeyR': Pl.reload(); return true;
      case 'Digit1': Pl.swap(0); return true;
      case 'Digit2': Pl.swap(1); return true;
      case 'Digit3': Pl.setHand(Pl.hand === 'knife' ? 'gun' : 'knife'); return true;
      case 'Digit4': if (Tac.on && Tac.core.holder === Pl) Pl.setHand(Pl.hand === 'core' ? 'gun' : 'core'); else Snd.deny(); return true;
    }
    return k.startsWith('Digit');
  },
  deploy() {
    Snd.init(); G.diff = P.settings.diff; const mode = D.modes[P.sel.mode] ? P.sel.mode : 'unrated', md = D.modes[mode];
    const tacMap = md.tac || md.dm || md.range; let map = this.nextMap || P.sel.map; this.nextMap = null;
    if (md.range) { map = 'campo'; Tac.roster = { names: [P.name], agents: [P.tac.agent] }; }
    else if (tacMap) { if (!D.tacMaps[map] || map === 'campo') map = D.tacMapIds[(Math.random() * D.tacMapIds.length) | 0]; }
    else if (map === 'random' || !D.maps[map]) { const ks = Object.keys(D.maps); map = ks[(Math.random() * ks.length) | 0]; }
    if (md.ranked) G.diff = D.rankDiff(P.tac.placed < 5 ? 1 : P.tac.rank.tier);
    Input.keys = {}; Input.lmb = Input.rmb = Input.lmbP = Input.jumpP = false; HUD.buyMenu(false);
    Match.start(mode, map);
    Menu.hide(); $('results').classList.add('hidden'); $('pause').classList.add('hidden'); HUD.show(true);
    this.warm(); this.shadowDirty = true; this.dyn.ema = 16.7; this.dyn.t = 0;
    document.body.classList.add('play'); document.body.classList.toggle('tacmode', G.tacish); G.state = Tac.on ? 'playing' : 'countdown'; if (Tac.on) { this.lock(); this.lockT = 0.6; return; } this.cd = 3.4; this.cdN = 0; this.tip = D.tips[(Math.random() * D.tips.length) | 0]; this.lockT = 0.6; this.lock();
  },
  pauseUI() {
    $('pause').innerHTML = `<div class="pw"><h2>PAUSA</h2><p>${esc(Match.mode.name)} · ${esc(Match.map.name)}</p><button class="cta" data-act="resume">CONTINUAR</button>
      ${Match.mode.id === 'zom' || G.tacish ? '' : `<h3>CLASE (se aplica al reaparecer)</h3><div class="seg">${P.classes.map((k, i) => `<button class="${i === P.activeClass ? 'sel' : ''}" data-act="cls" data-id="${i}">${esc(k.name)}</button>`).join('')}</div>`}
      <label class="sl"><span>Sensibilidad</span><input type="range" min="0.2" max="3" step="0.05" value="${P.settings.sens}" data-set="sens"><output>${P.settings.sens.toFixed(2)}</output></label>
      <label class="sl"><span>Campo de visión</span><input type="range" min="70" max="110" step="1" value="${P.settings.fov}" data-set="fov"><output>${P.settings.fov}°</output></label>
      <label class="sl"><span>Volumen</span><input type="range" min="0" max="1" step="0.05" value="${P.settings.vol}" data-set="vol"><output>${Math.round(P.settings.vol * 100)} %</output></label>
      <div class="seg">${['Calidad baja', 'Media', 'Alta', 'Ultra'].map((n, i) => `<button class="${P.settings.quality === i ? 'sel' : ''}" data-act="quality" data-id="${i}">${n}</button>`).join('')}</div>
      <button class="ghost" data-act="quit">ABANDONAR PARTIDA</button>${Match.mode.ranked ? '<p class="note warn">Si abandonas una partida competitiva pierdes 30 RR y no podrás buscar Competitivo durante 5 minutos.</p>' : ''}</div>`;
  },
  pause() { if (G.state !== 'playing' && G.state !== 'countdown') return; this.prev = G.state; G.state = 'paused'; Input.keys = {}; Input.lmb = Input.rmb = false; this.pauseUI(); $('pause').classList.remove('hidden'); HUD.scoreboard(false); },
  unpause() { if (G.state !== 'paused') return; G.state = this.prev || 'playing'; $('pause').classList.add('hidden'); },
  resume() { if (G.noLock) this.unpause(); else if (this.locked()) this.unpause(); else this.lock(); },
  quit() { const r = Match.abandon(); if (this.locked()) document.exitPointerLock(); HUD.buyMenu(false); Menu.tab = 'home'; Menu.show(); if (r) HUD.toast('Abandono: −30 RR y 5 minutos sin poder jugar Competitivo'); },
  onMatchEnd(r) {
    G.state = 'ended'; Input.keys = {}; Input.lmb = Input.rmb = false; if (this.locked()) document.exitPointerLock();
    HUD.show(false); $('pause').classList.add('hidden'); Menu.results(r); if (r.res === 'win') Snd.streak();
  },
  step(dt) {
    G.now += dt; Pl.update(dt);
    for (let i = 1; i < G.soldiers.length; i++) Bots.update(G.soldiers[i], dt);
    Combat.update(dt); Abil.update(dt); FX.update(dt); if (!Match.over) Match.update(dt);
  },
  frame(ts) {
    requestAnimationFrame(t => this.frame(t));
    const dt = Math.min(0.05, (ts - this.last) / 1000 || 0.016); this.last = ts; const r = this.renderer, t = ts / 1000;
    this.fps += (1 / Math.max(dt, 0.001) - this.fps) * 0.05;
    Models.tick(t);
    if (G.state === 'loading') { r.setRenderTarget(null); r.clear(); return; }
    if (G.state === 'menu') { r.setRenderTarget(null); r.clear(); if (Menu.stage3d) { Stage.update(t); r.shadowMap.needsUpdate = true; if (Ink.mat) { const u = Ink.mat.uniforms; u.hurt.value = 0; u.ca.value = 0; u.ink.value = (P.settings.ink === 0 || ESTILO.grosor() === 0) ? 0 : 1; Ink.render(r, Stage.scene, Stage.cam, VM.scene, VM.cam, false, Stage.kind === 'home' || Stage.kind === 'ars' || Stage.kind === 'sp' ? this.bloom : null, dt); } else r.render(Stage.scene, Stage.cam); } return; }
    if (G.state === 'countdown') {
      this.cd -= dt; const n = Math.ceil(this.cd);
      if (n !== this.cdN) { this.cdN = n; if (n > 0) { HUD.countdown(Math.min(n, 3), this.tip); Snd.tick(); } }
      if (this.cd <= 0) { HUD.countdown(null); G.state = 'playing'; Snd.go(); }
    }
    if (G.state === 'playing') { if (!G.noLock && !G.uiOpen && !this.locked() && (this.lockT -= dt) <= 0) this.pause(); this.step(dt); this.dynUpdate(dt); } // la partida nunca se detiene: sin ratón capturado sale el aviso o el menú de partida
    if (P.settings.showFps) { this.fpsN++; if ((this.fpsT += dt) >= 0.5) { const f = $('fps'); f.classList.remove('hidden'); f.textContent = Math.round(this.fpsN / this.fpsT) + ' FPS' + (this.dyn.scale < 1 ? ' · ' + Math.round(this.dyn.scale * 100) + ' %' : ''); this.fpsN = 0; this.fpsT = 0; } } else $('fps').classList.add('hidden');
    this.render(dt);
  },
  // cámara del espectador: suave, con la inclinación hacia donde apunta el compañero; primera o tercera persona
  specCam(sp, c, dt) {
    const S = this.spc || (this.spc = {}), t = sp.vis && sp.target && sp.target.alive ? sp.target : null;
    if (S.who !== sp) { S.who = sp; S.yaw = sp.yaw; S.pitch = 0; S.x = sp.pos.x; S.y = sp.pos.y; S.z = sp.pos.z; S.d = 0; }
    const tp = t ? Math.atan2(t.pos.y + 1.25 - (sp.pos.y + 1.6), Math.hypot(t.pos.x - sp.pos.x, t.pos.z - sp.pos.z)) : 0;
    S.yaw += wrapA(sp.yaw - S.yaw) * Math.min(1, 12 * dt); S.pitch += (tp - S.pitch) * Math.min(1, 7 * dt);
    const kp = Math.min(1, 22 * dt); S.x += (sp.pos.x - S.x) * kp; S.y += (sp.pos.y - S.y) * Math.min(1, 12 * dt); S.z += (sp.pos.z - S.z) * kp;
    const ey = S.y + 1.6;
    if (Tac.spec3p) {
      // detrás y por encima del hombro; se acerca si hay pared
      const want = 3.4, dx = Math.sin(S.yaw), dz = Math.cos(S.yaw); let d = want;
      while (d > 0.6 && !World.visible(S.x, ey, S.z, S.x + dx * d + Math.cos(S.yaw) * 0.5, ey + 0.5, S.z + dz * d - Math.sin(S.yaw) * 0.5)) d -= 0.3;
      S.d += (d - S.d) * Math.min(1, (d < S.d ? 25 : 5) * dt);
      c.position.set(S.x + dx * S.d + Math.cos(S.yaw) * 0.5, ey + 0.35 + S.d * 0.06, S.z + dz * S.d - Math.sin(S.yaw) * 0.5); c.rotation.set(S.pitch - 0.08, S.yaw, 0, 'YXZ');
      sp.mesh.visible = true; if (this._specM === sp.mesh) this._specM = null;
    } else { c.position.set(S.x, ey, S.z); c.rotation.set(S.pitch, S.yaw, 0, 'YXZ'); sp.mesh.visible = false; this._specM = sp.mesh; }
  },
  render(dt) {
    const c = this.cam, p = Pl, r = this.renderer, live = G.state === 'playing' || G.state === 'countdown';
    if (!p.slots.length) return;
    G.shake *= Math.exp(-9 * dt); const sh = live ? G.shake : 0, st = p.slot().st, a = p.ads * p.ads * (3 - 2 * p.ads);
    const bob = p.ground && p.alive ? Math.abs(Math.sin(p.bobT * 1.45)) * (G.tacish ? 0.012 : 0.035) * Math.min(1, p.speedNow / 6) * (1 - a) : 0;
    const sp = Tac.on && !p.alive && Tac.spec && Tac.spec.alive && G.now - (Pl.deadAt || 0) > 2 ? Tac.spec : null;
    if (this._specM && this._specM !== (sp && sp.mesh)) { this._specM.visible = true; this._specM = null; }
    if (sp) this.specCam(sp, c, dt);
    else { c.position.set(p.pos.x, p.pos.y + p.eyeH + bob - p.landDip + (p.stepOff || 0), p.pos.z);
    c.rotation.set(p.pitch + p.kick + rnd(-sh, sh), p.yaw + (p.kickY || 0) + rnd(-sh, sh), p.roll, 'YXZ'); }
    const h0 = P.settings.fov + (p.sprint ? 5 : 0) + (p.slideT > 0 ? 6 : 0), hz = 2 * Math.atan(Math.tan(h0 * 0.008727) / this.adsZoom(st)) * 57.2958, hf = lerp(h0, hz, a), vf = 2 * Math.atan(Math.tan(hf * 0.008727) / Math.min(c.aspect, 16 / 9)) * 57.2958;
    if (Math.abs(c.fov - vf) > 0.01) { c.fov += (vf - c.fov) * Math.min(1, 14 * dt); c.updateProjectionMatrix(); }
    if (World.sky) World.sky.position.copy(c.position);
    if (live) { if (sp && !Tac.spec3p) VM.specUpdate(sp, dt); else VM.update(dt); HUD.update(dt); }
    const showVM = (p.alive || (sp && !Tac.spec3p)) && G.state !== 'ended';
    if (p.alive && this._wasSpec) { this._wasSpec = false; VM.set(p.slot()); } if (sp) this._wasSpec = true;
    const smode = this.shadowMode(); let hid = null;
    if (smode === 2) { if (++this.fn % 2 === 0 || G.state !== 'playing') r.shadowMap.needsUpdate = true; }
    else if (smode === 1 && this.shadowDirty) { this.shadowDirty = false; r.shadowMap.needsUpdate = true; hid = G.soldiers.filter(s => s.mesh && s.mesh.visible); hid.forEach(s => { s.mesh.visible = false; }); Abil.group.visible = false; }
    { const vh = Math.hypot(p.vel.x, p.vel.z); Ink.spdBase = p.alive ? clamp((vh - p.walkSpeed() * 1.08) / 6, 0, 0.32) : 0; }
    { const u = Ink.mat.uniforms, hurt = p.alive ? clamp(1 - p.hp / 60, 0, 1) * 0.8 : (Tac.on && Tac.spec ? 0 : 0.6); u.hurt.value += (hurt - u.hurt.value) * Math.min(1, 6 * dt); u.ca.value = u.hurt.value * 0.04 + (HUD.stunT > 0 ? 0.05 : 0); u.ink.value = (P.settings.ink === 0 || ESTILO.grosor() === 0) ? 0 : 1;
      Ink.render(r, G.scene, c, VM.scene, VM.cam, showVM, this.bloom, dt); }
    if (hid) { hid.forEach(s => { s.mesh.visible = true; }); Abil.group.visible = true; }
  },
};
