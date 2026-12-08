/* ===== Fase 4: calidad gráfica =====
   Sombras
   - Alta y Ultra: dos "cascadas". Cerca: el sol (G.sun) con un encuadre ajustado al jugador (Ultra ±26 m, Alta ±34 m,
     4096 px, desplazado hacia donde mira y ajustado al tamaño del texel para que no tiemble al moverse) y actualizado
     en vivo. Lejos: una segunda luz (G.solLejos) sin intensidad que solo proyecta sombra de TODO el mapa (Ultra 4096,
     Alta 2048) y se calcula una sola vez al cargar el mapa. El sombreado cel mezcla las dos sin costura.
   - Media: un mapa de sombras fijo de todo el mapa (2048). Baja: sin sombras (manchas bajo los personajes).
   - Sombras suaves (PCF) con el sesgo ajustado a cada cascada.
   Iluminación y posprocesado
   - Tone mapping ACES (aproximación de Narkowicz) con exposición, en lugar del recorte suave anterior.
   - Oclusión ambiental en pantalla (SSAO) suave a partir de la profundidad: Alta (8 muestras) y Ultra (12).
   - Bloom muy sutil (solo neones y efectos por encima de 1).
   - Sombreado algo más suave y sombras menos azuladas: aspecto más limpio.
   Texturas
   - Filtrado anisotrópico según calidad (Ultra: el máximo de la tarjeta), mipmaps trilineales y sRGB correcto. */
const GFX = {
  R: [0, 0, 34, 26], NEAR: [0, 0, 4096, 4096], FAR: [0, 0, 2048, 4096], ANISO: [1, 4, 8, 99], AO: [0, 0, 8, 12],
  q() { return typeof P !== 'undefined' && P.settings ? (P.settings.quality | 0) : 2; },
  servidor() { return typeof SRV !== 'undefined'; },
  // ---------- texturas ----------
  aniso() {
    if (this.servidor() || !Game.renderer || !G.scene) return;
    let max = 1; try { max = Game.renderer.capabilities.getMaxAnisotropy() || 1; } catch (e) { }
    const a = Math.max(1, Math.min(max, this.ANISO[this.q()])), vistos = new Set();
    G.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'aoMap', 'metalnessMap', 'bumpMap']) {
      const t = m[k]; if (!t || vistos.has(t) || !t.isTexture || t.isDataTexture) continue; vistos.add(t);
      if (t.generateMipmaps !== false && t.minFilter !== THREE.LinearMipmapLinearFilter && t.minFilter !== THREE.NearestFilter) { t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; }
      if (t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; }
      if (k === 'map' || k === 'emissiveMap') { if (t.encoding !== THREE.sRGBEncoding) { t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; m.needsUpdate = true; } }
      else if (t.encoding !== THREE.LinearEncoding) { t.encoding = THREE.LinearEncoding; t.needsUpdate = true; m.needsUpdate = true; }
    } });
  },
  // ---------- sombras en dos cascadas ----------
  mapa: null,   // encuadre de todo el mapa (lo pone World al cargarlo)
  lejos() {
    if (!G.solLejos) { const l = G.solLejos = new THREE.DirectionalLight(0xffffff, 0); l.castShadow = false; l.shadow.autoUpdate = false; G.scene.add(l); G.scene.add(l.target); }
    return G.solLejos;
  },
  configurar() {
    if (this.servidor() || !G.sun || !Game.renderer) return;
    const q = this.q(), mode = Game.shadowMode(), cas = mode === 2 && q >= 2, L = this.lejos();
    // la luz lejana: solo con cascadas (Alta y Ultra con sombras dinámicas)
    const fs = this.FAR[q] || 2048;
    if (L.castShadow !== cas || (cas && L.shadow.mapSize.x !== fs)) {
      L.castShadow = cas; if (cas) { L.shadow.mapSize.set(fs, fs); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
      for (const sc of [G.scene]) sc.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    }
    if (cas && G.sun.shadow.mapSize.x !== this.NEAR[q]) { G.sun.shadow.mapSize.set(this.NEAR[q], this.NEAR[q]); if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; } }
    G.sun.shadow.bias = cas ? -0.00028 : -0.0004; G.sun.shadow.normalBias = cas ? 0.022 : 0.04; G.sun.shadow.radius = 1;
    L.shadow.bias = -0.0007; L.shadow.normalBias = 0.06;
    this.cascadas = cas;
    if (!cas) this.encuadreMapa(G.sun); else { this.encuadreMapa(L); this.rehacerLejos(); }
    Game.shadowDirty = true; try { Game.renderer.shadowMap.needsUpdate = true; } catch (e) { }
  },
  // todo el mapa (como antes): para la cascada lejana o para el sol en calidad media
  encuadreMapa(l) {
    const m = this.mapa; if (!m || !l) return; const c = l.shadow.camera;
    c.left = m.left; c.right = m.right; c.top = m.top; c.bottom = m.bottom; c.near = m.near; c.far = m.far; c.updateProjectionMatrix();
    l.position.copy(m.pos); l.target.position.copy(m.target); l.updateMatrixWorld(); l.target.updateMatrixWorld();
  },
  // cerca: encuadre ajustado al jugador, desplazado hacia donde mira y "pegado" a la rejilla de texeles
  _d: null, _rot: null, _inv: null, _v: null,
  ajustar() {
    if (!this.cascadas || !this.mapa || !Game.cam) return;
    const q = this.q(), R = this.R[q] || 34, sz = G.sun.shadow.mapSize.x, tx = 2 * R / sz;
    const d = this._d || (this._d = new THREE.Vector3()); d.copy(this.mapa.pos).sub(this.mapa.target).normalize();
    if (!this._rot) { this._rot = new THREE.Matrix4(); this._inv = new THREE.Matrix4(); this._v = new THREE.Vector3(); this._f = new THREE.Vector3(); }
    this._rot.lookAt(d, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)); this._inv.copy(this._rot).invert();
    // centro: la cámara, adelantada hacia donde mira (en horizontal)
    const cam = Game.cam, f = this._f; cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
    const v = this._v.copy(cam.position).addScaledVector(f, R * 0.42); v.y = Math.max(0, v.y - 1.2);
    v.applyMatrix4(this._inv); v.x = Math.round(v.x / tx) * tx; v.y = Math.round(v.y / tx) * tx; v.applyMatrix4(this._rot);
    const c = G.sun.shadow.camera; if (c.left !== -R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 230; c.updateProjectionMatrix(); }
    G.sun.target.position.copy(v); G.sun.position.copy(v).addScaledVector(d, 110);
  },
};
// ---------- 1. sombreado cel: mezcla de las dos cascadas ----------
{
  const L = THREE.ShaderLib.toon, viejo = 'celSh = receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;';
  const nuevo = `if ( receiveShadow ) {
				float celS0 = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
				#if NUM_DIR_LIGHT_SHADOWS > 1
					vec3 celP0 = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
					float celE = min( min( celP0.x, 1.0 - celP0.x ), min( celP0.y, 1.0 - celP0.y ) );
					float celW = smoothstep( 0.0, 0.08, celE ) * step( celP0.z, 1.0 );
					float celS1 = celW < 0.999 ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
					celSh = mix( celS1, celS0, celW );
				#else
					celSh = celS0;
				#endif
			}`;
  if (L.fragmentShader.includes(viejo)) L.fragmentShader = L.fragmentShader.replace(viejo, nuevo); else console.warn('GFX: no se encontró la sombra del cel');
}
// sombreado algo más suave y sombras menos azuladas (look limpio); contorno del escenario más discreto; bloom muy sutil
Object.assign(ESTILO.toon, { suave: 0.3, sombra: [0.64, 0.67, 0.8], profunda: [0.5, 0.5, 0.64] });
ESTILO.contorno.fuerza = 0.42; Object.assign(ESTILO.bloom, { umbral: 1.12, fuerza: 0.32, radio: 0.4 });
{ const T = THREE.ShaderLib.toon, v3 = a => `vec3(${a.map(x => x.toFixed(3)).join(', ')})`;
  T.fragmentShader = T.fragmentShader.replace(/#define CEL_SOMBRA vec3\([^)]*\)/, '#define CEL_SOMBRA ' + v3(ESTILO.toon.sombra)).replace(/#define CEL_PROFUNDA vec3\([^)]*\)/, '#define CEL_PROFUNDA ' + v3(ESTILO.toon.profunda)).replace(/#define CEL_SUAVE [0-9.]+/, '#define CEL_SUAVE ' + ESTILO.toon.suave.toFixed(3)); }
// ---------- 2. posprocesado: ACES y oclusión ambiental ----------
{ const su = Ink.setup.bind(Ink); Ink.setup = function (r, W, H, ss) {
    const nuevo = !this.mat; const out = su(r, W, H, ss);
    if (nuevo && this.mat && !this.mat.uniforms.expo) {
      const u = this.mat.uniforms; u.expo = { value: 1.0 }; u.aoK = { value: 0 }; u.aoS = { value: 300 }; u.aoN = { value: 8 };
      let f = this.mat.fragmentShader;
      f = f.replace('uniform vec3 inkCol; varying vec2 vUv;', 'uniform vec3 inkCol; uniform float expo, aoK, aoS, aoN; varying vec2 vUv;');
      const ancla = 'float D(vec2 o){ return lin(texture2D(tD, vUv + o * px).r); }';
      f = f.replace(ancla, ancla + '\n' +
        // ACES (ajuste de Narkowicz): contraste de cine, luces altas recogidas sin quemar
        'vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }\n' +
        // oclusión ambiental solo con la profundidad: muestras en espiral alrededor del píxel, radio según la distancia
        'float ssao(float d, float z){\n' +
        '  if (aoK <= 0.0 || d < 0.045 || d > 0.99999 || z > 70.0) return 1.0;\n' +
        '  float rp = clamp(aoS / z, 2.0, 70.0), occ = 0.0, rot = hash(floor(vUv / pix)) * 6.2832;\n' +
        '  for (int i = 0; i < 12; i++) { if (float(i) >= aoN) break; float t = (float(i) + 0.5) / aoN, a = float(i) * 2.39996 + rot;\n' +
        '    vec2 o = vec2(cos(a), sin(a)) * rp * sqrt(t) * pix; float zs = lin(texture2D(tD, vUv + o).r), df = z - zs;\n' +
        '    occ += smoothstep(0.02 * z, 0.08 * z, df) * (1.0 - smoothstep(0.35 * z, 0.7 * z, df)); }\n' +
        '  return 1.0 - occ / aoN; }');
      f = f.replace('  float d = texture2D(tD, vUv).r, z = lin(d);', '  float d = texture2D(tD, vUv).r, z = lin(d);\n  c *= mix(1.0, ssao(d, z), aoK);');
      f = f.replace('  c = c / (1.0 + max(c - 0.95, 0.0) * 0.6); c = toSRGB(c);', '  c = aces(c * expo); c = toSRGB(c);');
      if (!/aces\(c \* expo\)/.test(f) || !/ssao\(d, z\)/.test(f)) console.warn('GFX: no se pudo ampliar el posprocesado');
      this.mat.fragmentShader = f; this.mat.needsUpdate = true;
    }
    if (this.mat && this.mat.uniforms.aoK) GFX.post();
    return out;
  }; }
GFX.post = function () {
  const u = Ink.mat && Ink.mat.uniforms; if (!u || !u.aoK) return; const q = this.q(), on = Game.postOn ? Game.postOn() : q >= 1;
  u.aoN.value = this.AO[q] || 8; u.aoK.value = on && this.AO[q] ? (q >= 3 ? 0.75 : 0.6) : 0;
  // radio de la oclusión: ~0,5 m en pantalla (píxeles·metro con el campo de visión actual)
  const H = Ink.h || 1080, fov = (Game.cam && Game.cam.fov) || 70; u.aoS.value = 0.5 * (H / 2) / Math.tan(fov * Math.PI / 360);
  u.expo.value = 1.04;
};
// ---------- 3. enganches ----------
{ const aq = Game.applyQuality.bind(Game); Game.applyQuality = function () { const r = aq(); try { GFX.configurar(); GFX.aniso(); GFX.post(); } catch (e) { console.warn('calidad', e); } return r; }; }
{ const wb = World.build.bind(World); World.build = function (map, scene) {
    const r = wb(map, scene);
    try { if (G.sun) { const c = G.sun.shadow.camera; GFX.mapa = { left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far, pos: G.sun.position.clone(), target: G.sun.target.position.clone() }; GFX.configurar(); setTimeout(() => GFX.aniso(), 400); } } catch (e) { console.warn('mapa gráficos', e); }
    return r;
  }; }
// antes de cada imagen: encuadre de la sombra cercana (solo cuando se va a recalcular)
{ const rd = Ink.render.bind(Ink); Ink.render = function (r, scene, cam) {
    if (scene === G.scene && GFX.cascadas && G.state !== 'menu') { try { if (r.shadowMap.needsUpdate) GFX.ajustar(); } catch (e) { } }
    return rd.apply(this, arguments);
  }; }
// la sombra lejana es fija y sin personajes: se calcula una sola vez (solo ese mapa de sombras, sin dibujar la escena)
GFX.rehacerLejos = function () {
  if (this._pend) return; this._pend = true;
  setTimeout(() => {
    this._pend = false; const L = G.solLejos, r = Game.renderer; if (!L || !L.castShadow || !r || this.servidor()) return;
    const vis = G.soldiers.filter(s => s.mesh && s.mesh.visible); vis.forEach(s => { s.mesh.visible = false; });
    const ag = Abil.group ? Abil.group.visible : false; if (Abil.group) Abil.group.visible = false;
    try { G.scene.updateMatrixWorld(); L.shadow.needsUpdate = true; r.shadowMap.needsUpdate = true; r.shadowMap.render([L], G.scene, Game.cam); } catch (e) { console.warn('sombra lejana', e); }
    vis.forEach(s => { s.mesh.visible = true; }); if (Abil.group) Abil.group.visible = ag; r.shadowMap.needsUpdate = true;
  }, 700);
};
{ const dp = Game.deploy.bind(Game); Game.deploy = function () { const r = dp.apply(this, arguments); GFX.rehacerLejos(); return r; }; }
// ---------- 4. contador de FPS con la paleta (y milisegundos) ----------
{ const st = document.createElement('style'); st.textContent = '#fps{font:600 12px/1 var(--f-txt,Inter,sans-serif)!important;letter-spacing:.06em!important;color:var(--hueso,#ECE8E1)!important;background:rgba(15,25,35,.78)!important;border-left:2px solid var(--cian,#3FD9C3);padding:6px 10px!important}#fps b{color:var(--cian,#3FD9C3);font-weight:700}'; document.head.appendChild(st); }
