/* ===== VFX de cómic (guía de estilo, apartado 5) =====
   Fogonazo: estrella dibujada de 3 fotogramas. Impactos: chispas en trazo, estrellita de golpe y polvo sólido con tinta.
   Tiro a la cabeza: salpicón rojo de tinta. Humo, destellos, fuego y explosiones: formas sólidas con contorno que se
   deshacen con ruido posterizado (sin partículas realistas ni transparencias suaves). El arma se estira ("smear") en
   las acciones rápidas. Colores y grosores en ESTILO.vfx. */
const VFXC = {
  tx: {}, U: { ink: { value: new THREE.Color(ESTILO.pal.tinta).convertSRGBToLinear() } }, stars: [], splats: [], flames: [],
  rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
  lc(hex) { return new THREE.Color(hex).convertSRGBToLinear(); },
  hx(c) { return '#' + new THREE.Color(c).getHexString(); },
  // puntas de estrella irregulares (se calculan una vez y se pintan varias veces a distinta escala)
  starPts(n, r0, r1, R, rot) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * Math.PI * 2, rr = i % 2 ? r0 * (0.75 + R() * 0.5) : r1 * (0.62 + R() * 0.38); p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return p; },
  poly(x, cx, cy, pts, k) { x.beginPath(); pts.forEach(([px, py], i) => x[i ? 'lineTo' : 'moveTo'](cx + px * k, cy + py * k)); x.closePath(); },

  // ---------- fogonazo: estrella de cómic dibujada (puntas naranjas, estrella amarilla, núcleo blanco, borde de tinta) ----------
  fogonazo(f, side) {
    const key = 'fog' + f + (side ? 's' : ''); if (this.tx[key]) return this.tx[key];
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), R = this.rng(17 + f * 31 + (side ? 101 : 0)), V = ESTILO.vfx;
    const pts = this.starPts([8, 7, 6][f], S * [0.21, 0.2, 0.16][f], S * [0.45, 0.4, 0.29][f], R, R() * 6.28); x.lineJoin = 'round';
    // tinta por detrás (solo asoma fuera de la estrella), luego los rellenos planos
    this.poly(x, S / 2, S / 2, pts, 1); x.lineWidth = 7; x.strokeStyle = this.hx(ESTILO.pal.tinta); x.stroke(); x.fillStyle = this.hx(V.fogonazo[2]); x.fill();
    this.poly(x, S / 2, S / 2, pts, 0.7); x.fillStyle = this.hx(V.fogonazo[1]); x.fill();
    this.poly(x, S / 2, S / 2, pts, 0.36); x.fillStyle = this.hx(V.fogonazo[0]); x.fill();
    if (f === 0) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(S / 2, S / 2, S * 0.09, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return (this.tx[key] = t);
  },
  fogMats: null,
  fogMat(f, side) {
    if (!this.fogMats) this.fogMats = {}; const k = f + (side ? 's' : ''); if (this.fogMats[k]) return this.fogMats[k];
    return (this.fogMats[k] = new THREE.MeshBasicMaterial({ map: this.fogonazo(f, side), alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(1.45, 1.4, 1.3), depthWrite: false, fog: false }));
  },

  // ---------- texturas de datos para formas sólidas que se deshacen ----------
  // R = tono (1 luz, 0 sombra), G = tinta, B = orden de disolución (alto = aguanta más), A = forma
  dataTex(key, S, draw, o) {
    if (this.tx[key]) return this.tx[key]; o = o || {};
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
    const R = this.rng(o.seed || 7); draw(x, S, R); const img = x.getImageData(0, 0, S, S).data, N = S * S, m = new Uint8Array(N), d = new Float32Array(N);
    for (let i = 0; i < N; i++) { m[i] = img[i * 4 + 3] > 127 ? 1 : 0; d[i] = m[i] ? 1e6 : 0; }
    // distancia al borde (chaflán de dos pasadas)
    const at = (cx, cy) => cx < 0 || cy < 0 || cx >= S || cy >= S ? 0 : d[cy * S + cx];
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const i = y * S + xx; if (!m[i]) continue; d[i] = Math.min(d[i], at(xx - 1, y) + 1, at(xx, y - 1) + 1, at(xx - 1, y - 1) + 1.414, at(xx + 1, y - 1) + 1.414); }
    for (let y = S - 1; y >= 0; y--) for (let xx = S - 1; xx >= 0; xx--) { const i = y * S + xx; if (!m[i]) continue; d[i] = Math.min(d[i], at(xx + 1, y) + 1, at(xx, y + 1) + 1, at(xx + 1, y + 1) + 1.414, at(xx - 1, y + 1) + 1.414); }
    // ruido de valor (dos octavas) para que se deshaga a manchas
    const G = 9, gr = new Float32Array((G + 1) * (G + 1)), gr2 = new Float32Array((G * 2 + 1) * (G * 2 + 1)); for (let i = 0; i < gr.length; i++) gr[i] = R(); for (let i = 0; i < gr2.length; i++) gr2[i] = R();
    const vn = (g, n, u, v) => { const fx = u * n, fy = v * n, ix = Math.min(n - 1, fx | 0), iy = Math.min(n - 1, fy | 0), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), w = n + 1; return (g[iy * w + ix] * (1 - sx) + g[iy * w + ix + 1] * sx) * (1 - sy) + (g[(iy + 1) * w + ix] * (1 - sx) + g[(iy + 1) * w + ix + 1] * sx) * sy; };
    const out = new Uint8Array(N * 4), inkW = (o.ink || 0.035) * S, deep = (o.deep || 0.22) * S, off = Math.round((o.shade || 0.12) * S), core = o.core;
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
      const i = y * S + xx, j = ((S - 1 - y) * S + xx) * 4; if (!m[i]) continue;   // la fila 0 del lienzo es arriba; en la textura, abajo
      const lit = core ? d[i] > core * S : at(xx + off, y + off) > 0 || at(xx + (off >> 1), y + (off >> 1)) > 0 && d[i] > off;
      const n = vn(gr, G, xx / S, y / S) * 0.65 + vn(gr2, G * 2, xx / S, y / S) * 0.35, b = Math.min(1, 0.06 + 0.62 * Math.min(1, d[i] / deep) + 0.34 * n);
      out[j] = lit ? 255 : 0; out[j + 1] = d[i] <= inkW ? 255 : 0; out[j + 2] = Math.round(b * 255); out[j + 3] = 255;
    }
    const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return (this.tx[key] = t);
  },
  // nube de humo/polvo: círculos solapados
  puffTex(v) {
    return this.dataTex('puff' + v, 128, (x, S, R) => { const n = 6 + v; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R() * 0.5, r = S * (0.16 + R() * 0.08); x.beginPath(); x.arc(S / 2 + Math.cos(a) * S * 0.2, S / 2 + Math.sin(a) * S * 0.17, r, 0, 7); x.fill(); } x.beginPath(); x.arc(S / 2, S / 2, S * 0.25, 0, 7); x.fill(); }, { seed: 41 + v * 13, shade: 0.13, ink: 0.04, deep: 0.24 });
  },
  // salpicón de tinta roja: mancha central, puntas y gotas
  splatTex(v) {
    return this.dataTex('splat' + v, 256, (x, S, R) => {
      const c = S / 2, pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, r = S * (0.17 + R() * 0.09); pts.push([Math.cos(a) * r, Math.sin(a) * r]); } this.poly(x, c, c, pts, 1); x.fill();
      for (let i = 0; i < 7; i++) { const a = R() * 6.28, L = S * (0.3 + R() * 0.17), w = 0.1 + R() * 0.12; x.beginPath(); x.moveTo(c + Math.cos(a - w) * S * 0.12, c + Math.sin(a - w) * S * 0.12); x.lineTo(c + Math.cos(a) * L, c + Math.sin(a) * L); x.lineTo(c + Math.cos(a + w) * S * 0.12, c + Math.sin(a + w) * S * 0.12); x.fill(); x.beginPath(); x.arc(c + Math.cos(a) * L, c + Math.sin(a) * L, S * (0.018 + R() * 0.02), 0, 7); x.fill(); }
      for (let i = 0; i < 10; i++) { const a = R() * 6.28, L = S * (0.32 + R() * 0.14); x.beginPath(); x.arc(c + Math.cos(a) * L, c + Math.sin(a) * L, S * (0.012 + R() * 0.028), 0, 7); x.fill(); }
    }, { seed: 77 + v * 19, shade: 0.05, ink: 0.022, deep: 0.16 });
  },
  // estrellita de golpe (impactos y explosiones)
  hitTex(v) {
    return this.dataTex('hit' + v, 128, (x, S, R) => { this.poly(x, S / 2, S / 2, this.starPts(v ? 7 : 8, S * 0.21, S * 0.47, R, R() * 6.28), 1); x.fill(); }, { seed: 5 + v * 23, core: 0.1, ink: 0.026, deep: 0.2 });
  },
  // llama de fuego (tres fotogramas que se alternan)
  flameTex(v) {
    return this.dataTex('flame' + v, 128, (x, S, R) => {
      for (let k = 0; k < 3; k++) { const cx = S * (0.32 + k * 0.18 + (R() - 0.5) * 0.06), h = S * (0.5 + R() * 0.38) * (k === 1 ? 1 : 0.75), w = S * (0.13 + R() * 0.05) * (k === 1 ? 1.25 : 1), by = S * 0.9; x.beginPath(); x.moveTo(cx - w, by - w * 0.6); x.quadraticCurveTo(cx - w * 1.1, by - h * 0.55, cx + (R() - 0.5) * w, by - h); x.quadraticCurveTo(cx + w * 1.1, by - h * 0.5, cx + w, by - w * 0.6); x.arc(cx, by - w * 0.6, w, 0, Math.PI); x.fill(); }
    }, { seed: 300 + v * 7, core: 0.07, ink: 0.04, deep: 0.18 });
  },
  // material de sprite sólido: dos tonos, tinta en el borde, se deshace con la opacidad (umbral de ruido)
  solidMat(tex, hex, sombra) {
    const m = new THREE.SpriteMaterial({ map: tex, color: this.lc(hex), transparent: false, depthWrite: true, fog: true });
    m.userData.sombra = { value: new THREE.Vector3().fromArray(sombra || [0.6, 0.62, 0.86]) }; m.userData.borde = { value: ESTILO.vfx.borde };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uSombra = this.userData.sombra; sh.uniforms.uBorde = this.userData.borde; sh.uniforms.uInk = VFXC.U.ink;
      sh.fragmentShader = 'uniform vec3 uSombra; uniform vec3 uInk; uniform float uBorde;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
        'vec4 tx = texture2D( map, vUv ); float th = 1.0 - opacity;',
        'if ( tx.a < 0.5 || tx.b < th ) discard;',
        'vec3 cl = diffuse * mix( uSombra, vec3( 1.0 ), step( 0.5, tx.r ) );',
        'float ik = max( step( 0.5, tx.g ), step( tx.b, th + uBorde ) * step( 0.003, th ) );',
        'diffuseColor = vec4( mix( cl, uInk, ik ), 1.0 );'].join('\n'));
    };
    m.customProgramCacheKey = () => 'vfxsolid'; return m;
  },

  // ---------- geometría de nube (humo, explosiones): esferas fundidas ----------
  cluster(seed, n) {
    const key = 'cl' + seed + '_' + n; if (this.tx[key]) return this.tx[key]; const R = this.rng(seed), gs = [new THREE.SphereGeometry(0.6, 18, 12)];
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R() * 0.6, e = (R() - 0.35) * 1.3, r = 0.34 + R() * 0.16, g = new THREE.SphereGeometry(0.36 + R() * 0.14, 14, 10); g.translate(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.85, Math.sin(a) * Math.cos(e) * r); gs.push(g); }
    const g = THREE.BufferGeometryUtils.mergeBufferGeometries(gs); gs.forEach(q => q.dispose()); g.computeBoundingSphere(); return (this.tx[key] = g);
  },
  noiseGLSL: [
    'float vh3( vec3 p ){ return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }',
    'float vn3( vec3 p ){ vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );',
    '  return mix( mix( mix( vh3( i ), vh3( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( vh3( i + vec3( 0.0, 1.0, 0.0 ) ), vh3( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),',
    '             mix( mix( vh3( i + vec3( 0.0, 0.0, 1.0 ) ), vh3( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( vh3( i + vec3( 0.0, 1.0, 1.0 ) ), vh3( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ), f.z ); }'].join('\n'),
  // bola de fuego/destello sin luz: tres bandas de color según mire a cámara + ruido posterizado, tinta donde se deshace
  fireMat() {
    return new THREE.ShaderMaterial({
      uniforms: { uDis: { value: 0 }, uT: { value: 0 }, c0: { value: new THREE.Vector3() }, c1: { value: new THREE.Vector3() }, c2: { value: new THREE.Vector3() }, uInk: this.U.ink, uBorde: { value: ESTILO.vfx.borde } },
      vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize( normalMatrix * normal ); vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: ['uniform float uDis, uT, uBorde; uniform vec3 c0, c1, c2, uInk; varying vec3 vN, vV, vP;', this.noiseGLSL,
        'void main(){ float n = vn3( vP * 2.4 + vec3( 0.0, -uT * 1.7, 0.0 ) ) * 0.62 + vn3( vP * 5.3 + uT ) * 0.38;',
        '  if ( n < uDis ) discard;',
        '  float fr = abs( dot( normalize( vN ), normalize( vV ) ) ) + ( n - 0.5 ) * 0.6 - uDis * 0.35;',
        '  vec3 c = fr > 0.8 ? c0 : fr > 0.5 ? c1 : c2;',
        '  if ( uDis > 0.01 && n < uDis + uBorde ) c = uInk;',
        '  gl_FragColor = vec4( c, 1.0 ); }'].join('\n'),
    });
  },
  // humo de habilidad: material toon (cel de la guía) que se deshace con ruido 3D y dos tonos de "pintura"
  smokeMat(col) {
    const m = Toon.mat({ color: col, side: THREE.DoubleSide }); m.userData.dis = { value: 1 };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uDis = this.userData.dis; sh.uniforms.uInk = VFXC.U.ink;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPd;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPd = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPd; uniform float uDis; uniform vec3 uInk;\n' + VFXC.noiseGLSL)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat vfxN = vn3( vWPd * 0.9 ) * 0.6 + vn3( vWPd * 2.3 ) * 0.4; if ( vfxN < uDis ) discard;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix( 0.9, 1.0, step( 0.47, vn3( vWPd * 1.4 + 7.0 ) ) );')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif ( uDis > 0.01 && vfxN < uDis + 0.06 ) gl_FragColor.rgb = uInk;');
    };
    m.customProgramCacheKey = () => 'vfxsmoke'; return m;
  },
  // fuego en el suelo: ruido posterizado en tres colores con tinta en los bordes
  flameDiscMat() {
    const F = ESTILO.vfx.fuego;
    return new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 1 }, c0: { value: new THREE.Vector3().fromArray(F[0]) }, c1: { value: new THREE.Vector3().fromArray(F[1]) }, c2: { value: new THREE.Vector3().fromArray(F[2]) }, uInk: this.U.ink },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: ['uniform float uT, uA; uniform vec3 c0, c1, c2, uInk; varying vec2 vUv;', this.noiseGLSL,
        'void main(){ vec2 p = ( vUv - 0.5 ) * 2.0; float r = length( p );',
        '  float n = vn3( vec3( p * 3.1, uT * 1.3 ) ) * 0.6 + vn3( vec3( p * 7.0, -uT * 2.1 ) ) * 0.4, f = n - r * 0.62 + 0.3 - ( 1.0 - uA ) * 0.6;',
        '  if ( f < 0.18 ) discard;',
        '  vec3 c = f > 0.5 ? c0 : f > 0.33 ? c1 : c2; if ( f < 0.215 ) c = uInk;',
        '  gl_FragColor = vec4( c, 1.0 ); }'].join('\n'),
    });
  },

  // ---------- instalación sobre FX / Abil / VM ----------
  setup() {
    const V = ESTILO.vfx;
    // las luces de punto no aportan nada al cel (solo cuenta el sol): fuera, y los shaders son más baratos
    if (FX.light) FX.light.visible = false; if (FX.mlight) FX.mlight.visible = false;
    // materiales de partículas en cómic
    FX.mats.spark.color.setRGB(V.chispa[0], V.chispa[1], V.chispa[2]); FX.mats.blood.color.copy(this.lc(V.sangre)).multiplyScalar(0.8);
    for (const k of ['brass', 'dust']) { const p = FX.pk[k]; if (!p) continue; const nm = Toon.mat({ color: k === 'brass' ? this.lc(0xe8b43c) : this.lc(V.polvo) }); p.im.material = nm; FX.mats[k] = nm; }
    // fogonazo de terceros: estrella dibujada
    for (const f of FX.flashes) { f.material.dispose(); f.material = new THREE.SpriteMaterial({ map: this.fogonazo(0), alphaTest: 0.5, color: new THREE.Color(1.5, 1.45, 1.3), toneMapped: false, depthWrite: false, fog: false }); }
    // humo/polvo: sprites sólidos que se deshacen
    FX.smoke.forEach((sp, i) => { sp.material.dispose(); sp.material = this.solidMat(this.puffTex(i % 3), V.polvo); });
    // agujeros de bala dibujados
    { const cv = document.createElement('canvas'), S = 64; cv.width = cv.height = S; const x = cv.getContext('2d'), R = this.rng(99), c = S / 2;
      const chip = this.starPts(7, S * 0.27, S * 0.43, R, 0), hole = this.starPts(6, S * 0.14, S * 0.22, R, 0.4);
      this.poly(x, c, c, chip, 1); x.lineWidth = 3; x.strokeStyle = this.hx(ESTILO.pal.tinta); x.stroke(); x.fillStyle = this.hx(0xf3e7cf); x.fill();
      this.poly(x, c, c, hole, 1); x.fillStyle = this.hx(ESTILO.pal.tinta); x.fill();
      x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 3; i++) { const a = R() * 6.28; x.moveTo(c + Math.cos(a) * S * 0.2, c + Math.sin(a) * S * 0.2); x.lineTo(c + Math.cos(a + 0.2) * S * 0.47, c + Math.sin(a + 0.2) * S * 0.47); } x.stroke();
      const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; const dm = FX.decalIM.material; dm.map = t; dm.alphaTest = 0.5; dm.transparent = false; dm.depthWrite = false; dm.needsUpdate = true; }
    // estrellitas de golpe y salpicones (pools)
    const sc = FX.tracers[0] && FX.tracers[0].parent || G.scene;
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(this.solidMat(this.hitTex(i % 2), 0xfff3c4, [1.0, 0.62, 0.26])); s.visible = false; s.userData = { life: 0, max: 1 }; sc.add(s); this.stars.push(s); }
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(this.solidMat(this.splatTex(i % 2), V.sangre, [0.55, 0.12, 0.3])); s.visible = false; s.userData = { life: 0, max: 1 }; sc.add(s); this.splats.push(s); }
    for (const t of [0, 1, 2]) this.flames.push(this.solidMat(this.flameTex(t), 0xffb03a, [1.0, 0.45, 0.25]));
    // bolas de fuego con contorno en las explosiones
    for (const b of FX.booms) { const u = b.userData, ball = new THREE.Mesh(this.cluster(5, 7), this.fireMat()); ESTILO.hull(ball, 2.2); ball.visible = false; b.add(ball); u.ball = ball; u.ballHull = ball.children.find(c => c.userData.isHull); u.fire.visible = false; u.ring.material.blending = THREE.NormalBlending; }
    if (VM.flash) { const [a, b] = VM.flash.children; if (a) { a.material = this.fogMat(0); a.scale.setScalar(0.66); } if (b) { b.material = this.fogMat(0, true); b.scale.setScalar(0.75); } }
    this.ready = true;
  },
  install() {
    const V = ESTILO.vfx, self = this;
    const vmi0 = VM.init.bind(VM); VM.init = function () { const r = vmi0(); self.setup(); return r; };

    // --- envoltorios de FX ---
    const puff0 = FX.puff.bind(FX), remap = { 0x8f8a82: V.polvo, 0x3c3a38: V.humoOscuro, 0xdfe5ea: V.humoClaro, 0x6a0a10: V.sangre, 0x9a9a9a: V.polvo };
    FX.puff = function (x, y, z, s0, s1, life, a, col, vy) {
      puff0(x, y, z, s0, s1, life, a, col, vy); const sp = this.smoke[this.si], u = sp.userData;
      u.a = 1; sp.material.opacity = 0; sp.material.color.copy(self.lc(remap[col] !== undefined ? remap[col] : col || V.polvo)); sp.material.rotation = rnd(-0.35, 0.35);
    };
    const imp0 = FX.impact.bind(FX);
    FX.impact = function (x, y, z, n, prop) { imp0(x, y, z, n, prop); self.star(x + n[0] * 0.04, y + n[1] * 0.04, z + n[2] * 0.04, rnd(0.2, 0.3), 0.075, 0xfff3c4); };
    const burst0 = FX.burst.bind(FX);
    FX.burst = function (x, y, z, n, kind, sp) { burst0(x, y, z, kind === 'blood' ? Math.ceil(n * 0.6) : n, kind, sp); if (kind === 'blood' && n >= 7) self.splat(x, y, z); };
    const ex0 = FX.explode.bind(FX);
    FX.explode = function (x, y, z, r, white) {
      ex0(x, y, z, r, white); if (!self.ready) return; const b = this.booms[this.bi], u = b.userData, C = white ? V.destello : V.fuego, U = u.ball.material.uniforms;
      U.c0.value.fromArray(C[0]); U.c1.value.fromArray(C[1]); U.c2.value.fromArray(C[2]); U.uDis.value = 0; u.ball.visible = true; u.ball.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      self.star(x, y + 0.6, z, Math.max(1.4, r * 0.6), 0.09, white ? 0xffffff : 0xffe08a, white ? [0.78, 0.86, 1.0] : [1.0, 0.5, 0.2]);
    };
    const upd0 = FX.update.bind(FX), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), dv = new THREE.Vector3(), m4 = new THREE.Matrix4(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    FX.update = function (dt) {
      upd0(dt);
      // chispas en trazo: orientadas según su velocidad y estiradas
      const p = this.pk.spark; if (p && p.live) { for (let i = 0; i < p.it.length; i++) { const s = p.it[i]; if (s.life <= 0) continue; dv.set(s.vx, s.vy, s.vz); const L = dv.length() || 1; dv.multiplyScalar(1 / L); q.setFromUnitVectors(Z, dv); sv.set(0.3 * s.sx, 0.3 * s.sx, (1.2 + L * 0.28) * s.sx); m4.compose(pv.set(s.x, s.y, s.z), q, sv); p.im.setMatrixAt(i, m4); } p.im.instanceMatrix.needsUpdate = true; }
      // fogonazos de terceros: 3 fotogramas
      for (const f of this.flashes) if (f.visible) { const k = f.userData.life, fr = k > 0.034 ? 0 : k > 0.017 ? 1 : 2, t = self.fogonazo(fr); if (f.material.map !== t) f.material.map = t; }
      // explosiones: la bola crece y se deshace
      for (const b of this.booms) if (b.visible) { const u = b.userData, k = 1 - Math.max(0, u.life) / 0.45; u.fire.visible = false; u.ball.scale.setScalar(0.35 + Math.sqrt(k) * u.r * 0.42); const U = u.ball.material.uniforms; U.uDis.value = Math.max(0, (k - 0.3) / 0.7); U.uT.value = G.now; if (u.ballHull) u.ballHull.visible = U.uDis.value < 0.04; }
      self.tick(dt);
    };
    const reset0 = FX.reset.bind(FX);
    FX.reset = function () { reset0(); for (const s of self.stars.concat(self.splats)) { s.visible = false; s.userData.life = 0; } };

    // --- habilidades: humo sólido con contorno, fuego posterizado, muro con tinta ---
    const smoke0 = Abil.smoke.bind(Abil);
    Abil.smoke = function (x, z, r, dur, s) {
      smoke0(x, z, r, dur, s); const o = this.smokes[this.smokes.length - 1], old = o.mesh.material, col = this.col(s).lerp(self.lc(V.humoAbil), 0.8);
      o.mesh.geometry = self.cluster(11, 9); o.mesh.material = Ink.soft(self.smokeMat(col)); old.dispose(); ESTILO.hull(o.mesh, 2.0); o.hull = o.mesh.children.find(c => c.userData.isHull);
    };
    const fire0 = Abil.fire.bind(Abil);
    Abil.fire = function (x, z, s) {
      fire0(x, z, s); const f = this.fires[this.fires.length - 1], old = f.mesh.material; f.mesh.material = self.flameDiscMat(); old.dispose(); f.mesh.position.y += 0.02;
      f.fl = []; for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(self.flames[i % 3]), a = i / 7 * 6.28 + Math.random() * 0.6, rr = i ? 0.3 + Math.random() * 0.42 : 0; sp.center.set(0.5, 0.08); sp.position.set(Math.cos(a) * rr, 0.0, Math.sin(a) * rr); sp.userData = { H: 0.75 + Math.random() * 0.55, f: i % 3, ph: Math.random() }; f.mesh.add(sp); f.fl.push(sp); }
    };
    const wall0 = Abil.wall.bind(Abil);
    Abil.wall = function (x, z, yaw, len, dur, s) { wall0(x, z, yaw, len, dur, s); const w = this.walls[this.walls.length - 1], old = w.mesh.material; w.mesh.material = Toon.mat({ color: this.col(s).lerp(new THREE.Color(0xdfe8f0), 0.35) }); old.dispose(); ESTILO.hull(w.mesh, 1.8); };
    const aupd0 = Abil.update.bind(Abil);
    Abil.update = function (dt) {
      aupd0(dt); const cam = Game.cam && Game.cam.position;
      for (const o of this.smokes) { const m = o.mesh.material; if (!m.userData.dis) continue; m.userData.dis.value = 1 - clamp(m.opacity, 0, 1); m.transparent = false; m.depthWrite = true; m.opacity = 1;
        if (o.hull) o.hull.visible = m.userData.dis.value < 0.04 && (!cam || Math.hypot(cam.x - o.x, (cam.y - o.y) / 0.85, cam.z - o.z) > o.r * 1.08); }
      for (const f of this.fires) { const U = f.mesh.material.uniforms; if (!U) continue; U.uT.value = G.now; U.uA.value = clamp(f.t / 0.7, 0, 1);
        if (f.fl) for (const sp of f.fl) { const u = sp.userData, fr = (Math.floor(G.now * 12 + u.ph * 3) + u.f) % 3; sp.material = self.flames[fr]; const k = u.H * Math.min(1, f.t / 0.7, (7 - f.t) * 4) / f.mesh.scale.x; sp.scale.set(k, k * (1 + 0.12 * Math.sin(G.now * 17 + u.ph * 6)), 1); } }
    };
    const warm0 = Abil.warmObjs.bind(Abil);
    Abil.warmObjs = function () {
      const o = warm0(), a = new THREE.Mesh(self.cluster(11, 9), self.smokeMat(new THREE.Color(1, 1, 1))), b = new THREE.Mesh(this.dg, self.flameDiscMat()), c = new THREE.Mesh(this.sg, Toon.mat({ color: 0xffffff }));
      for (const m of [a, b, c]) { m.position.set(0, -50, 0); this.group.add(m); o.push(m); } return o;
    };

    // --- arma en primera persona: fogonazo de 3 fotogramas y "smear" (estiramiento) en las acciones rápidas ---
    const vmu0 = VM.update.bind(VM), vmh0 = VM.handUpdate.bind(VM), prev = new THREE.Vector3(), cur = new THREE.Vector3(), vel = new THREE.Vector3(), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), ST = new THREE.Matrix4();
    let sm = 0, pop = 0, lastRel = 0, lastObj = null;
    const smear = (obj, dt) => {
      self.smearM = null; if (!obj) return; obj.updateMatrix(); cur.set(0.07, 0.11, -0.26).applyMatrix4(obj.matrix);   // punto fuera del eje: también cuenta el giro sobre el cañón
      const u = obj.userData; if (u.smP && lastObj === obj && dt > 0) { vel.copy(cur).sub(u.smP).multiplyScalar(1 / Math.max(dt, 1 / 240)); } else vel.set(0, 0, 0); (u.smP || (u.smP = new THREE.Vector3())).copy(cur); lastObj = obj;
      // solo en acciones rápidas (recarga, inspección, cambio de arma, cuchillo); nunca al disparar ni al apuntar
      const act = Pl.reloadT > 0 || VM.inspT > 0 || Pl.swapT > 0 || Pl.meleeT > 0 || Pl.kAtkT > 0, sp = vel.length(), want = act && Pl.ads < 0.2 && Ink.lineas !== false ? clamp((sp - 0.35) * 0.45, 0, 1) * (V.estiramiento || 0) : 0;
      sm += (want - sm) * Math.min(1, (want > sm ? 30 : 12) * dt);
      const rl = Pl.reloadT > 0 ? 1 : 0; if (lastRel && !rl && Pl.alive) pop = 0.2; lastRel = rl; pop = Math.max(0, pop - dt);
      const pk = pop > 0 ? 1 + 0.07 * Math.sin((0.2 - pop) / 0.2 * Math.PI) : 1;
      if (sm < 0.004 && pk === 1) return;
      const d = sp > 1e-4 ? vel.multiplyScalar(1 / sp) : vel.set(0, 1, 0), k = sm, a = 1 + k, c = (1 - k * 0.3) * pk, e = ST.elements;
      // S = c·I + (a·pk − c)·d·dᵀ (estira en la dirección del movimiento y adelgaza en las otras)
      const w = a * pk - c; ST.set(c + w * d.x * d.x, w * d.x * d.y, w * d.x * d.z, 0, w * d.y * d.x, c + w * d.y * d.y, w * d.y * d.z, 0, w * d.z * d.x, w * d.z * d.y, c + w * d.z * d.z, 0, 0, 0, 0, 1);
      // se aplica al grupo raíz solo mientras se dibuja (no toca la colocación de manos ni huesos)
      T1.makeTranslation(obj.position.x, obj.position.y, obj.position.z); T2.makeTranslation(-obj.position.x, -obj.position.y, -obj.position.z);
      self.smearM = (self._sm || (self._sm = new THREE.Matrix4())).copy(T1).multiply(ST).multiply(T2);
    };
    self.smear = smear; // también lo usa el cuchillo nuevo
    const ink0 = Ink.render.bind(Ink);
    Ink.render = function (r, scene, cam, vmScene, vmCam, showVM, bloom, dt) {
      const M = showVM && self.smearM && VM.root; if (!M) return ink0(r, scene, cam, vmScene, vmCam, showVM, bloom, dt);
      VM.root.matrixAutoUpdate = false; VM.root.matrix.copy(self.smearM);
      try { return ink0(r, scene, cam, vmScene, vmCam, showVM, bloom, dt); } finally { VM.root.matrix.identity(); VM.root.matrixAutoUpdate = true; VM.root.updateMatrixWorld(true); }
    };
    VM.update = function (dt) {
      const r = vmu0(dt), m = this.model, p = Pl;
      // exageración anime: golpes secos al sacar y meter el cargador, rebote final y floritura al inspeccionar
      if (m && m.visible && p.ads < 0.2) {
        if (p.reloadT > 0 && p.reloadDur > 0) { const u = 1 - p.reloadT / p.reloadDur, f1 = u < 0.11 ? Math.sin(Math.PI * u / 0.11) : 0, f2 = u > 0.58 && u < 0.67 ? Math.sin(Math.PI * (u - 0.58) / 0.09) : 0, f3 = u > 0.88 ? Math.sin(Math.PI * (u - 0.88) / 0.12) : 0;
          const sg = m.userData.pistol || (m.userData.magKind && m.userData.magKind !== 'tube' && m.userData.magKind !== 'top') ? -0.6 : 1;
          m.rotation.z += 0.42 * f1 * sg - 0.14 * f3 * sg; m.position.y += 0.035 * f1 + 0.025 * f2; m.rotation.x += 0.26 * f2; }
        if (this.inspT > 2.1) { const t = (2.4 - this.inspT) / 0.3; m.rotation.y += 0.7 * Math.sin(Math.PI * t); m.position.y += 0.03 * Math.sin(Math.PI * t); }
      }
      if (this.flash && this.flash.visible) { const k = this.flashT, fr = k > 0.027 ? 0 : k > 0.013 ? 1 : 2, [a, b] = this.flash.children; if (a) a.material = self.fogMat(fr); if (b) b.material = self.fogMat(fr, true); }
      if (m && m.visible) smear(m, dt);
      return r;
    };
    VM.handUpdate = function (dt, p) { const r = vmh0(dt, p); smear(this.hands, dt); return r; };

    // --- menú de gráficos: grosor del contorno (y apagarlo) ---
    const aq0 = Game.applyQuality.bind(Game); Game.applyQuality = function () { const r = aq0.apply(null, arguments); ESTILO.aplicarAjustes(); return r; };
    // --- calentar shaders: que los sprites nuevos también se compilen antes de jugar ---
    const warmG = Game.warm.bind(Game);
    Game.warm = function () { const L = self.stars.concat(self.splats), pv = L.map(o => o.visible); L.forEach(o => { o.visible = true; o.position.y = -50; }); for (const b of FX.booms) b.userData.ball.visible = true; try { warmG(); } finally { L.forEach((o, i) => { o.visible = pv[i]; }); for (const b of FX.booms) b.userData.ball.visible = false; } };
  },
  // estrellita de golpe: 2 fotogramas, dura un suspiro
  star(x, y, z, s, life, hex, sombra) {
    if (!this.stars.length) return; const sp = this.stars[this.si = ((this.si || 0) + 1) % this.stars.length], u = sp.userData; sp.position.set(x, y, z); sp.scale.set(s, s, 1); sp.visible = true; u.life = u.max = life; u.s = s;
    sp.material.color.copy(this.lc(hex || 0xfff3c4)).multiplyScalar(1.45); sp.material.userData.sombra.value.fromArray(sombra || [1.0, 0.62, 0.26]); sp.material.rotation = Math.random() * 6.28; sp.material.opacity = 1;
  },
  // salpicón rojo de tinta en los tiros a la cabeza
  splat(x, y, z) {
    if (!this.splats.length) return; const sp = this.splats[this.pi = ((this.pi || 0) + 1) % this.splats.length], u = sp.userData; sp.position.set(x, y, z); sp.visible = true; u.life = u.max = 0.5; sp.scale.set(0.3, 0.3, 1);
    sp.material.rotation = Math.random() * 6.28; sp.material.opacity = 1;
  },
  tick(dt) {
    for (const s of this.stars) if (s.visible) { const u = s.userData; if ((u.life -= dt) <= 0) { s.visible = false; continue; } const k = 1 - u.life / u.max, t = this.hitTex(k < 0.5 ? 0 : 1); if (s.material.map !== t) s.material.map = t; s.material.opacity = k < 0.5 ? 1 : 1 - (k - 0.5) * 1.6; s.scale.setScalar(u.s * (0.85 + k * 0.4)); }
    for (const s of this.splats) if (s.visible) { const u = s.userData; if ((u.life -= dt) <= 0) { s.visible = false; continue; } const k = 1 - u.life / u.max, g = Math.min(1, k / 0.16); s.scale.setScalar(0.4 + 1.5 * (1 - (1 - g) * (1 - g))); s.material.opacity = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7; s.position.y -= dt * 0.25 * k; }
  },
};
VFXC.install();
