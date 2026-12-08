/* =====================================================================================================================
   GUÍA DE ESTILO DE STRYX — cómic de ciencia ficción de los 90 + animación cel japonesa de los 90
   Todo el aspecto visual sale de aquí: paleta, rampa toon (2-3 tonos con bordes duros y sombras de color), trama de puntos,
   contornos (inverted hull en personajes y armas; Sobel en el escenario), texturas pintadas a mano y posprocesado.
   Para afinar el look, toca solo los valores de este archivo (ver "AJUSTES RÁPIDOS" al final de la respuesta / del archivo).
   ===================================================================================================================== */
const ESTILO = {
  ciudad: 'Neo-Kaigan', año: 2100,
  // ---------- 1. PALETA ----------
  pal: {
    cielo: { cenit: 0x0f9db5, alto: 0x2cc6d6, horizonte: 0xbdf2ec, sol: 0xfff1c9 },      // turquesa / cian
    hormigon: [0xf1e5c9, 0xe8d6b2, 0xdcc49b, 0xcfb58c],                                    // crema y beige
    acento: { naranja: 0xff7a1f, rojo: 0xe8392b, amarillo: 0xffc927 },
    neon: { rosa: 0xff4fa3, azul: 0x36b6ff, verde: 0x4dffb5 },
    // color dominante por zona (para orientarse): A cálido, B frío, medio neutro
    zona: {
      A: { muro: 0xf3c296, muro2: 0xeeb07e, remate: 0xd85a2c, bajo: 0xe0a678 },
      B: { muro: 0xa6d4de, muro2: 0x8fc4d3, remate: 0x2a78a3, bajo: 0x8cbccb },
      M: { muro: 0xf0e4c7, muro2: 0xe4d3ae, remate: 0x7f8794, bajo: 0xd8c7a3 },
    },
    equipo: { aliado: 0x2fd6ff, enemigo: 0xff4d24 },
    tinta: 0x140e1c,
  },
  // ---------- 2. SHADING TOON ----------
  // la luz es cálida y la sombra tira a azul; la sombra profunda (cara muy de espaldas o rincones) a violeta, con trama
  toon: {
    tonos: 3,                      // 3 = luz, sombra y sombra profunda · 2 = solo luz y sombra
    luz: [1.05, 1.0, 0.92],        // tono iluminado (multiplica al color del material)
    sombra: [0.6, 0.64, 0.87],     // sombra fría azulada (algo más clara: se lee mejor lo que hay en la sombra)
    profunda: [0.45, 0.43, 0.68],  // sombra profunda violeta suave
    corte: 0.04,                   // dónde cae el borde luz/sombra (N·L)
    suave: 0.2,                    // ancho del paso de luz a sombra (0 = borde duro de cómic; 0,2 = degradado estilizado)
    sombraSuave: [0.15, 0.85],     // el borde de las sombras proyectadas se funde (antes era un corte duro que dejaba dientes)
    corteProfundo: -0.42,          // por debajo de esto, sombra profunda
    aoProfundo: 0.6,               // rincones con oclusión por debajo de esto -> sombra profunda
    profundaK: 0.45,               // cuánto pesa la sombra profunda (1 = la de antes)
    envolvente: 0.14,              // la cara iluminada se degrada un poco con el ángulo (no queda plana)
    rebote: 0.13,                  // luz rebotada del suelo (cálida) en las caras en sombra que miran hacia abajo
    trama: 0.0085,                 // tamaño de los puntos de la trama (en tangente del ángulo de vista)
    tramaK: 0,                     // trama de puntos de cómic en la sombra profunda (0 = sin trama)
    rimCorte: 0.55, rimSuave: 0.12, rimK: 0.9, rimEquipo: 0.74,   // rim light de los personajes (borde suave)
  },
  // ---------- 3. CONTORNOS ----------
  // finos y discretos: solo marcan la silueta (antes 1,8 / 2,8 / 2,6 px y pliegues marcados). Los enemigos llevan contorno del color elegido
  contorno: { personaje: 1.0, enemigo: 1.7, arma: 1.25, mano: 1.15, escenario: 0.75, pliegue: 0.25, fuerza: 0.55, lejosMin: 0.55, lejos: 30 },
  // ---------- 4. POSPROCESADO (por calidad: 0 baja, 1 media, 2 alta, 3 ultra) ----------
  // acabado limpio: sin aberración cromática, sin grano de papel y sin posterizar (eran parte del filtro de cómic)
  post: [
    { aberracion: 0, grano: 0, posterizar: 0, vineta: 0.14, bloom: false },
    { aberracion: 0, grano: 0, posterizar: 0, vineta: 0.16, bloom: true },
    { aberracion: 0, grano: 0, posterizar: 0, vineta: 0.16, bloom: true },
    { aberracion: 0, grano: 0, posterizar: 0, vineta: 0.16, bloom: true },
  ],
  bloom: { umbral: 1.05, fuerza: 0.6, radio: 0.45 },   // solo neones y efectos (valores > 1)
  // ---------- 5. VFX DE CÓMIC (formas sólidas con tinta, nada de partículas realistas) ----------
  vfx: {
    fogonazo: [0xfff7d6, 0xffd23a, 0xff7a1f],   // núcleo, estrella media, puntas
    chispa: [4.0, 3.1, 1.3],                      // chispas en trazo (>1 = brillan con el bloom)
    polvo: 0xe3d2b0, humoOscuro: 0x5a4c68, humoClaro: 0xf3efe6, sangre: 0xe8203a,
    humoAbil: 0xe9eef2,                           // humo de habilidad (se tiñe un poco con el color del equipo)
    fuego: [[1.7, 1.35, 0.5], [1.55, 0.55, 0.1], [0.95, 0.15, 0.07]],   // explosión: centro, medio, borde
    destello: [[2.6, 2.6, 2.5], [1.9, 2.05, 2.3], [1.2, 1.35, 1.6]],
    borde: 0.07,                                  // grosor de la tinta en el borde que se deshace (0 = sin tinta)
    estiramiento: 0.32,                           // "smear" del arma en las acciones rápidas (0 = sin estirar)
  },
  U: { res: { value: new THREE.Vector2(1920, 1080) }, inkW: { value: 1 } },
  // opciones del menú de gráficos: "Según calidad" (-1 o sin definir) usa el valor por defecto de la calidad elegida
  on(k, def) { const v = typeof P !== 'undefined' && P.settings ? P.settings[k] : undefined; return v === undefined || v === -1 ? !!def : !!v; },
  grosor() { const v = typeof P !== 'undefined' && P.settings ? P.settings.inkW : undefined; return v === undefined || v === null ? 1 : +v; },
  aplicarAjustes() { const g = this.grosor(); this.U.inkW.value = g; for (const k in this._hm) this._hm[k].visible = g > 0; },

  // ---------- instalación: sustituye la iluminación de TODOS los materiales toon por el cel de la guía ----------
  amb: { x: 1, y: 1, z: 1, w: 1 },
  instalar() {
    if (this._ok) return; this._ok = true; const T = this.toon, v3 = a => `vec3(${a.map(x => x.toFixed(3)).join(', ')})`;
    const L = THREE.ShaderLib.toon; let f = L.fragmentShader;
    const pars = `
#define CEL_LUZ ${v3(T.luz)}
#define CEL_SOMBRA ${v3(T.sombra)}
#define CEL_PROFUNDA ${v3(T.profunda)}
#define CEL_CORTE ${T.corte.toFixed(3)}
#define CEL_PROFUNDO ${(T.tonos >= 3 ? T.corteProfundo : -2).toFixed(3)}
#define CEL_AO ${(T.tonos >= 3 ? T.aoProfundo : -1).toFixed(3)}
#define CEL_TRAMA ${T.trama.toFixed(5)}
#define CEL_TRAMA_K ${T.tramaK.toFixed(3)}
#define CEL_RIM_CORTE ${T.rimCorte.toFixed(3)}
#define CEL_RIM_SUAVE ${T.rimSuave.toFixed(3)}
#define CEL_SUAVE ${Math.max(0.001, T.suave).toFixed(3)}
#define CEL_SH0 ${T.sombraSuave[0].toFixed(3)}
#define CEL_SH1 ${T.sombraSuave[1].toFixed(3)}
#define CEL_PROF_K ${T.profundaK.toFixed(3)}
#define CEL_ENV ${T.envolvente.toFixed(3)}
#define CEL_REBOTE ${T.rebote.toFixed(3)}
uniform vec4 celAmb;
`;
    const main = `
	vec3 celN = normalize( normal );
	float celNL = 1.0, celSh = 1.0; vec3 celSun = vec3( 1.0 ), celSky = vec3( 1.0 ), celGnd = vec3( 0.85, 0.78, 0.66 );
	#if NUM_DIR_LIGHTS > 0
		celNL = dot( celN, directionalLights[ 0 ].direction ); celSun = directionalLights[ 0 ].color;
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			celSh = receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
		#endif
	#endif
	#if NUM_HEMI_LIGHTS > 0
		celSky = hemisphereLights[ 0 ].skyColor; celGnd = hemisphereLights[ 0 ].groundColor;
	#endif
	vec3 celHue = celSun / max( max( celSun.r, celSun.g ), max( celSun.b, 0.001 ) );
	vec3 celSkyHue = celSky / max( max( celSky.r, celSky.g ), max( celSky.b, 0.001 ) );
	vec3 celGndHue = celGnd / max( max( celGnd.r, celGnd.g ), max( celGnd.b, 0.001 ) );
	float celLit = smoothstep( CEL_CORTE - CEL_SUAVE, CEL_CORTE + CEL_SUAVE, celNL ) * smoothstep( CEL_SH0, CEL_SH1, celSh );
	float celUp = dot( celN, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
	float celDeep = ( 1.0 - celLit ) * max( smoothstep( CEL_PROFUNDO + 0.25, CEL_PROFUNDO - 0.25, celNL ), smoothstep( CEL_AO + 0.2, CEL_AO - 0.2, celAOv ) ) * CEL_PROF_K;
	vec3 celShade = mix( CEL_SOMBRA, CEL_SOMBRA * celSkyHue, 0.3 );
	vec3 celT = mix( mix( celShade, CEL_PROFUNDA, celDeep ), CEL_LUZ * celHue * ( 1.0 - CEL_ENV + CEL_ENV * clamp( celNL * 1.6, 0.0, 1.0 ) ), celLit );
	celT *= 1.0 + 0.07 * celUp * ( 1.0 - celLit );
	celT += ( 1.0 - celLit ) * clamp( -celUp, 0.0, 1.0 ) * CEL_REBOTE * celGndHue;
	celT *= mix( 1.0, 0.86, ( 1.0 - celAOv ) * celLit );
	celT *= celAmb.x;
	vec3 outgoingLight = diffuseColor.rgb * celT;
${T.tramaK > 0 ? '	{ vec2 sp = vViewPosition.xy / max( vViewPosition.z, 0.05 ); sp = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * sp / CEL_TRAMA; vec2 tf = fract( sp ) - 0.5; outgoingLight *= 1.0 - CEL_TRAMA_K * celDeep * ( 1.0 - step( 0.3, length( tf ) ) ); }' : ''}
	#ifdef CEL_RIM
		#ifndef CEL_RIM_C
			#define CEL_RIM_C CEL_RIM_CORTE
		#endif
		{ float fr = 1.0 - clamp( dot( celN, normalize( vViewPosition ) ), 0.0, 1.0 ); outgoingLight = mix( outgoingLight, outgoingLight * 0.35 + CEL_RIM, smoothstep( CEL_RIM_C - CEL_RIM_SUAVE, CEL_RIM_C + CEL_RIM_SUAVE * 0.5, fr ) * ( 0.75 + 0.25 * celLit ) ); }
	#endif
	outgoingLight += totalEmissiveRadiance;`;
    f = f.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + pars)
      .replace('void main() {', 'void main() {\n\tfloat celAOv = 1.0;')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', main);
    if (!/celLit/.test(f)) console.warn('ESTILO: no se pudo instalar el sombreado cel'); L.fragmentShader = f;
    // objeto plano (no Vector4): three lo copia por referencia al clonar uniformes, así un solo valor manda en todos los materiales
    L.uniforms.celAmb = { value: this.amb };
  },
  // rim de equipo en un material toon (se añade como #define: un programa por color)
  rim(m, hex, corte) {
    if (!m || !hex) return m; const c = new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(this.toon.rimK), prev = m.onBeforeCompile, key = m.customProgramCacheKey, def = `#define CEL_RIM vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})\n` + (corte ? `#define CEL_RIM_C ${corte.toFixed(3)}\n` : '');
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); if (!/define CEL_RIM vec3/.test(sh.fragmentShader)) sh.fragmentShader = def + sh.fragmentShader; };
    m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|rim' + hex + (corte || ''); }; m.needsUpdate = true; return m;
  },
  equipo(team) { return team === (typeof Pl !== 'undefined' ? Pl.team : 0) ? this.pal.equipo.aliado : this.pal.equipo.enemigo; },

  // ---------- contorno "inverted hull": copia de la malla por detrás, hinchada por las normales, grosor fijo en píxeles ----------
  _hm: {},
  hullMat(px, col, skinned) {
    const key = px + '|' + col + '|' + skinned; if (this._hm[key]) return this._hm[key];
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).convertSRGBToLinear(), side: THREE.BackSide, skinning: !!skinned, fog: false }), C = this.contorno;
    m.onBeforeCompile = sh => {
      sh.uniforms.hullPx = { value: px }; sh.uniforms.hullRes = this.U.res; sh.uniforms.hullW = this.U.inkW;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float hullPx, hullW; uniform vec2 hullRes;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          { vec3 hn = normal;
            #ifdef USE_SKINNING
              mat4 hsm = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; hsm = bindMatrixInverse * hsm * bindMatrix; hn = ( hsm * vec4( hn, 0.0 ) ).xyz;
            #endif
            vec4 hc = projectionMatrix * vec4( normalize( normalMatrix * hn ), 0.0 );
            float hk = max( hullPx * mix( 1.0, ${C.lejosMin.toFixed(2)}, smoothstep( 4.0, ${C.lejos.toFixed(1)}, -mvPosition.z ) ) * hullRes.y / 1080.0 * hullW, 0.9 * min( hullW, 1.0 ) );
            gl_Position.xy += normalize( hc.xy + vec2( 1e-6 ) ) * hk * gl_Position.w * 2.0 / hullRes; }`);
    };
    m.customProgramCacheKey = () => 'hull' + (skinned ? 's' : ''); return (this._hm[key] = m);
  },
  // añade contorno a las mallas de un objeto (filtro opcional por malla)
  hull(root, px, filter, col) {
    if (!root) return; const list = []; col = col === undefined ? this.pal.tinta : col;
    root.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && !o.userData.isHull && !o.userData.hulled && (!filter || filter(o))) list.push(o); });
    for (const o of list) {
      const mat = o.material; if (!mat || mat.transparent || mat.isMeshBasicMaterial && mat.toneMapped === false) continue; o.userData.hulled = true;
      let h; if (o.isSkinnedMesh) { h = new THREE.SkinnedMesh(o.geometry, this.hullMat(px, col, true)); h.bind(o.skeleton, o.bindMatrix); }
      else if (o.isInstancedMesh) continue; else h = new THREE.Mesh(o.geometry, this.hullMat(px, col, false));
      h.userData.isHull = true; h.userData.shared = true; h.castShadow = false; h.receiveShadow = false; h.frustumCulled = false; h.renderOrder = o.renderOrder; o.add(h);
    }
  },

  // ---------- texturas pintadas a mano (planas, 3-4 tonos, poco detalle fino; los detalles van dibujados) ----------
  _tx: {},
  pintar(kind) {
    if (this._tx[kind]) return this._tx[kind]; const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    let sd = 0; for (const ch of kind) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const g = v => `rgb(${v},${v},${v})`, wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.save(); x.translate(ox, oy); f(); x.restore(); } };
    // mancha plana de contorno irregular (pintura), sin degradado
    const blot = (cx, cy, r, col) => wrap(() => { x.fillStyle = col; x.beginPath(); const n = 9 + (R() * 6 | 0); for (let i = 0; i <= n; i++) { const a = i / n * 6.283, rr = r * (0.65 + R() * 0.45); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (0.6 + R() * 0.3)); } x.fill(); });
    // grieta dibujada a tinta
    const crack = (cx, cy, len, w) => wrap(() => { x.strokeStyle = 'rgba(40,30,55,.55)'; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx, cy); let a = R() * 6.28, px = cx, py = cy; for (let i = 0; i < 6; i++) { a += (R() - 0.5) * 1.2; px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; x.lineTo(px, py); if (R() < 0.3) { x.moveTo(px, py); x.lineTo(px + Math.cos(a + 1) * len / 9, py + Math.sin(a + 1) * len / 9); x.moveTo(px, py); } } x.stroke(); });
    const line = (x0, y0, x1, y1, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
    const drip = (cx, top, len, w, col) => wrap(() => { x.fillStyle = col; x.beginPath(); x.moveTo(cx - w / 2, top); x.lineTo(cx + w / 2, top); x.lineTo(cx + w * 0.3, top + len * 0.7); x.quadraticCurveTo(cx, top + len, cx - w * 0.3, top + len * 0.7); x.closePath(); x.fill(); });
    x.fillStyle = g(240); x.fillRect(0, 0, S, S);
    if (kind === 'hormigon') { // hormigón brutalista: paneles con juntas, agujeros de encofrado y churretes
      for (let i = 0; i < 4; i++) { const v = 228 + (R() * 18 | 0); x.fillStyle = g(v); x.fillRect((i % 2) * 256, (i >> 1) * 256, 256, 256); }
      for (let i = 0; i < 10; i++) blot(R() * S, R() * S, 30 + R() * 50, 'rgba(200,196,214,.35)');
      for (let i = 0; i < 6; i++) drip(R() * S, (R() < 0.5 ? 0 : 256) + 4, 60 + R() * 110, 10 + R() * 18, 'rgba(150,146,175,.28)');
      for (const p of [0, 256]) { line(p, 0, p, S, 5, 'rgba(60,50,80,.55)'); line(0, p, S, p, 5, 'rgba(60,50,80,.55)'); line(p + 4, 0, p + 4, S, 2, 'rgba(255,255,255,.5)'); line(0, p + 4, S, p + 4, 2, 'rgba(255,255,255,.5)'); }
      for (let i = 0; i < 4; i++) for (const [ax, ay] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { const cx = (i % 2) * 256 + ax, cy = (i >> 1) * 256 + ay; x.fillStyle = 'rgba(70,60,90,.6)'; x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(cx - 1.5, cy - 1.5, 2.5, 0, 7); x.fill(); }
      for (let i = 0; i < 3; i++) crack(R() * S, R() * S, 60 + R() * 60, 2);
    } else if (kind === 'enlucido') { // enlucido pintado: manchas de dos tonos, grietas y algún ladrillo al aire
      for (let i = 0; i < 16; i++) blot(R() * S, R() * S, 30 + R() * 60, R() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(205,196,212,.4)');
      for (let i = 0; i < 5; i++) crack(R() * S, R() * S, 50 + R() * 70, 2.2);
      for (let k = 0; k < 2; k++) { const bx = R() * (S - 120), by = R() * (S - 80); x.fillStyle = 'rgba(190,120,90,.55)'; x.fillRect(bx, by, 110, 70); x.strokeStyle = 'rgba(80,50,60,.6)'; x.lineWidth = 2; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) x.strokeRect(bx + c * 37 + (r % 2) * 18, by + r * 17, 37, 17); x.strokeStyle = 'rgba(60,40,70,.7)'; x.lineWidth = 3; x.strokeRect(bx, by, 110, 70); }
      line(0, 300, S, 300, 3, 'rgba(60,50,80,.35)'); line(0, 304, S, 304, 2, 'rgba(255,255,255,.5)');
    } else if (kind === 'baldosa') {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = 222 + (R() * 30 | 0); x.fillStyle = g(v); x.fillRect(c * 128, r * 128, 128, 128); if (R() < 0.25) { x.fillStyle = 'rgba(190,186,206,.6)'; x.beginPath(); x.moveTo(c * 128 + 128, r * 128); x.lineTo(c * 128 + 128 - 30 - R() * 30, r * 128); x.lineTo(c * 128 + 128, r * 128 + 30 + R() * 30); x.fill(); } }
      for (let p = 0; p <= S; p += 128) { line(p, 0, p, S, 5, 'rgba(70,60,90,.55)'); line(0, p, S, p, 5, 'rgba(70,60,90,.55)'); }
      for (let i = 0; i < 2; i++) crack(R() * S, R() * S, 70, 2);
    } else if (kind === 'asfalto' || kind === 'arena') {
      const sand = kind === 'arena';
      for (let i = 0; i < 22; i++) blot(R() * S, R() * S, 26 + R() * 60, R() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(190,180,205,.35)');
      for (let i = 0; i < (sand ? 90 : 60); i++) { x.fillStyle = R() < 0.5 ? 'rgba(80,70,100,.35)' : 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(R() * S, R() * S, 1.5 + R() * 3, 0, 7); x.fill(); }
      if (!sand) { for (let i = 0; i < 4; i++) crack(R() * S, R() * S, 80 + R() * 80, 2.2); x.fillStyle = 'rgba(170,165,190,.45)'; x.fillRect(R() * 300, R() * 300, 120 + R() * 80, 70 + R() * 50); }
    } else if (kind === 'ladrillo') {
      x.fillStyle = 'rgba(70,60,90,.7)'; x.fillRect(0, 0, S, S);
      for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { const bx = c * 128 + (r % 2) * 64 + 4, by = r * 32 + 4, v = 0.84 + R() * 0.16; x.fillStyle = `rgb(${236 * v | 0},${232 * v | 0},${226 * v | 0})`; x.fillRect(bx, by, 120, 25); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(bx, by, 120, 4); }
    } else if (kind === 'metal') {
      for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.4)' : 'rgba(180,176,200,.45)'; x.fillRect(i * 32, 0, 16, S); line(i * 32, 0, i * 32, S, 2.5, 'rgba(70,60,90,.45)'); }
      for (let i = 0; i < 5; i++) blot(R() * S, R() * S, 16 + R() * 30, 'rgba(200,110,60,.4)');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { x.fillStyle = 'rgba(70,60,90,.6)'; x.beginPath(); x.arc(c * 64 + 32, r * 128 + 10, 3, 0, 7); x.fill(); }
    } else if (kind === 'madera') {
      for (let r = 0; r < 8; r++) { const v = 222 + (R() * 30 | 0); x.fillStyle = g(v); x.fillRect(0, r * 64, S, 64); line(0, r * 64, S, r * 64, 4, 'rgba(70,50,60,.6)'); for (let k = 0; k < 3; k++) { const yy = r * 64 + 12 + R() * 40; line(R() * 100, yy, 200 + R() * 300, yy + (R() - 0.5) * 6, 2, 'rgba(120,90,80,.35)'); } }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return (this._tx[kind] = t);
  },
  // zona del mapa a la que pertenece un punto (A, B, medio o nada)
  zona(map, x, z) {
    if (!map || !map.sites) return null; const dA = Math.hypot(x - map.sites.A.center[0], z - map.sites.A.center[1]), dB = Math.hypot(x - map.sites.B.center[0], z - map.sites.B.center[1]);
    let dM = 1e9; for (const p of map.mid || []) dM = Math.min(dM, Math.hypot(x - p[0], z - p[1]));
    const m = Math.min(dA, dB, dM); if (m > 26) return null; return m === dA ? 'A' : m === dB ? 'B' : 'M';
  },
};
ESTILO.instalar();

/* =====================================================================================================================
   AJUSTES RÁPIDOS (todo en este archivo; se aplica al recargar la página)
   · Grosor del contorno: ESTILO.contorno → personaje (1.8), arma (2.8), mano (2.6) en píxeles a 1080p; escenario (1.0) es el
     trazo del Sobel; pliegue (0.75) son las líneas interiores; lejosMin/lejos adelgazan el contorno con la distancia.
     El jugador además puede elegir Grueso / Normal / Fino / No en Ajustes → ESTILO CÓMIC (multiplica estos valores).
   · Tonos de la rampa: ESTILO.toon.tonos = 2 (luz y sombra) o 3 (añade la sombra profunda violeta con trama).
     corte mueve el borde luz/sombra (más alto = más sombra); sombra/profunda son los colores de la sombra (fríos);
     trama/tramaK = tamaño e intensidad de los puntos de la sombra profunda (tramaK 0 = sin trama).
   · Rim light: toon.rimCorte (más alto = borde más fino), rimK (intensidad), rimEquipo (borde en chalecos y bolsillos).
   · Posprocesado por calidad: ESTILO.post[0..3] → aberracion (solo bordes de pantalla), grano, posterizar (0-1), vineta, bloom.
     Bloom: ESTILO.bloom.umbral (más alto = solo neones y efectos), fuerza y radio.
   · VFX: ESTILO.vfx → colores del fogonazo, chispas, polvo, sangre y explosiones; borde (tinta donde se deshacen) y
     estiramiento (smear del arma en recarga/inspección; 0 = sin estirar).
   ===================================================================================================================== */
