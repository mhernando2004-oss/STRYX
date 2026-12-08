/* ===== Estilo cómic: sombreado por bandas (cel), texturas pintadas a mano (procedurales), cielo ilustrado y trazo de tinta en posproceso ===== */
const Toon = {
  _g: null,
  // 3 bandas nítidas: sombra, medio tono y luz
  grad() {
    if (this._g) return this._g; const N = 64, a = new Uint8Array(N * 4), st = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < N; i++) { const x = i / (N - 1), v = 0.4 + 0.3 * st(0.3, 0.38, x) + 0.3 * st(0.62, 0.7, x) + 0.04 * x; const b = Math.round(Math.min(1, v) * 255); a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
    const g = this._g = new THREE.DataTexture(a, N, 1, THREE.RGBAFormat); g.minFilter = g.magFilter = THREE.LinearFilter; g.generateMipmaps = false; g.needsUpdate = true; return g;
  },
  mat(o) { return new THREE.MeshToonMaterial(Object.assign({ gradientMap: this.grad() }, o || {})); },
  cache: new Map(),
  // convierte un material realista en su versión cel (se conserva el color, la textura y el emisivo)
  from(m) {
    if (!m || m.isMeshToonMaterial || m.isMeshBasicMaterial || m.isShaderMaterial || m.isSpriteMaterial) return m; let t = this.cache.get(m); if (t) return t;
    t = this.mat({ map: m.map || null, color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1), emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0), emissiveMap: m.emissiveMap || null, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors, skinning: m.skinning });
    if (m.map) t.color.multiplyScalar(1.08); this.cache.set(m, t); return t;
  },
};
// texturas "pintadas": manchas suaves, desgaste en los bordes y juntas marcadas; siempre en mosaico sin costuras
const Paint = {
  cache: {},
  tex(kind) {
    if (this.cache[kind]) return this.cache[kind]; const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    let sd = 0; for (const ch of kind) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.save(); x.translate(ox, oy); f(); x.restore(); } };
    const blob = (n, a0, a1, r0, r1, col) => { for (let i = 0; i < n; i++) { const cx = R() * S, cy = R() * S, r = r0 + R() * (r1 - r0), a = a0 + R() * (a1 - a0); wrap(() => { x.fillStyle = `rgba(${col},${a})`; x.beginPath(); x.ellipse(cx, cy, r, r * (0.5 + R() * 0.6), R() * 3, 0, 7); x.fill(); }); } };
    const line = (x0, y0, x1, y1, w, a) => { x.strokeStyle = `rgba(20,14,30,${a})`; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
    x.fillStyle = '#ececec'; x.fillRect(0, 0, S, S);
    if (kind === 'plaster') { blob(22, 0.04, 0.08, 20, 60, '255,255,255'); blob(14, 0.02, 0.04, 16, 50, '80,60,40'); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '70,50,30'},${0.04 + R() * 0.05})`; x.fillRect(R() * S, R() * S, 1.5, 1.5); } for (const yy of [0, 128]) { line(0, yy, S, yy, 2, 0.14); line(0, yy + 2, S, yy + 2, 1, 0.05); } }
    else if (kind === 'panel') { blob(16, 0.04, 0.09, 12, 40, '255,255,255'); blob(10, 0.04, 0.08, 10, 30, '30,40,60'); for (const p of [0, 128]) { line(p, 0, p, S, 3, 0.55); line(0, p, S, p, 3, 0.55); line(p + 3, 0, p + 3, S, 1, 0.12); } for (let i = 0; i < 8; i++) { const cx = (i % 2) * 128 + 10, cy = ((i >> 1) % 2) * 128 + 10; x.fillStyle = 'rgba(20,14,30,.5)'; x.beginPath(); x.arc(cx, cy, 2.5, 0, 7); x.arc(cx + 108, cy, 2.5, 0, 7); x.fill(); } }
    else if (kind === 'brick') { x.fillStyle = 'rgba(20,14,30,.6)'; x.fillRect(0, 0, S, S); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const bx = c * 64 + (r % 2) * 32 + 3, by = r * 32 + 3, v = 0.86 + R() * 0.14; x.fillStyle = `rgb(${236 * v | 0},${236 * v | 0},${236 * v | 0})`; x.fillRect(bx, by, 58, 26); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(bx, by, 58, 4); } }
    else if (kind === 'metal') { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(20,20,40,.16)'; x.fillRect(i * 16, 0, 8, S); line(i * 16, 0, i * 16, S, 1.5, 0.35); } blob(10, 0.05, 0.12, 6, 24, '120,60,30'); }
    else if (kind === 'tile') { blob(14, 0.04, 0.08, 14, 40, '255,255,255'); for (const p of [0, 64, 128, 192]) { line(p, 0, p, S, 2, 0.4); line(0, p, S, p, 2, 0.4); } for (let i = 0; i < 6; i++) { const tx = (R() * 4 | 0) * 64, ty = (R() * 4 | 0) * 64; x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '30,30,50'},.07)`; x.fillRect(tx + 1, ty + 1, 62, 62); } }
    else if (kind === 'sand') { blob(40, 0.05, 0.1, 6, 30, '255,240,210'); blob(30, 0.04, 0.09, 4, 18, '120,80,40'); for (let i = 0; i < 160; i++) { const px = R() * S, py = R() * S; x.fillStyle = `rgba(80,50,30,${0.15 + R() * 0.2})`; x.fillRect(px, py, 2, 2); } }
    else if (kind === 'asphalt') { blob(30, 0.05, 0.1, 8, 34, '255,255,255'); blob(24, 0.05, 0.1, 6, 26, '20,20,40'); for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '10,10,20'},${0.15 + R() * 0.2})`; x.fillRect(R() * S, R() * S, 2, 2); } }
    else if (kind === 'stripe') { x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, S, S); for (let i = -4; i < 8; i++) { x.fillStyle = 'rgba(25,20,35,.85)'; x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 32, 0); x.lineTo(i * 64 + 32 + S, S); x.lineTo(i * 64 + S, S); x.fill(); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (this.cache[kind] = t);
  },
  // cielo ilustrado: degradado, sol plano y nubes de dos tonos
  sky(top, hor, sun) {
    const S = 1024, cv = document.createElement('canvas'); cv.width = S; cv.height = S / 2; const x = cv.getContext('2d'), h = n => '#' + n.toString(16).padStart(6, '0');
    const g = x.createLinearGradient(0, 0, 0, S / 2); g.addColorStop(0, h(top)); g.addColorStop(0.38, h(top)); g.addColorStop(0.5, h(hor)); g.addColorStop(1, h(hor)); x.fillStyle = g; x.fillRect(0, 0, S, S / 2);
    let sd = top ^ hor; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 18; i++) {
      const cx = R() * S, cy = S * (0.16 + R() * 0.2), w = 50 + R() * 110, n = 4 + (R() * 4 | 0), parts = [];
      for (let k = 0; k < n; k++) parts.push([cx + (k - n / 2) * w * 0.35 + (R() - 0.5) * 20, cy - R() * w * 0.18, w * (0.25 + R() * 0.2)]);
      for (const [dx, dy, col] of [[3, 6, 'rgba(120,110,170,.5)'], [0, 0, 'rgba(255,255,255,.92)']]) { x.fillStyle = col; for (const [px, py, r] of parts) for (const ox of [-S, 0, S]) { x.beginPath(); x.arc(px + ox + dx, py + dy, r, Math.PI, 0); x.fill(); } x.fillRect(cx - n * w * 0.18 + dx, cy - 2 + dy, n * w * 0.36, 8); }
    }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; return t;
  },
};
// paso final: trazo de tinta a partir de la profundidad (siluetas y aristas), color vivo, viñeta y daño
const Ink = {
  rt: null, w: 0, h: 0,
  // W,H: tamaño del lienzo; ss: supermuestreo (la escena se dibuja a W·ss × H·ss y luego se reduce con filtro: adiós dientes de sierra)
  setup(r, W, H, ss) {
    ss = ss || 1; const w = Math.max(2, Math.round(W * ss)), h = Math.max(2, Math.round(H * ss)); this.W = W; this.H = H; this.ss = ss;
    if (this.rt && this.w === w && this.h === h) return; if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); }
    this.w = w; this.h = h; const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType; dt.format = THREE.DepthFormat;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: r.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false, depthTexture: dt });
    this.rt.texture.minFilter = this.rt.texture.magFilter = THREE.LinearFilter; this.rt.texture.generateMipmaps = false;
    if (!this.mat) {
      this.mat = new THREE.ShaderMaterial({
        uniforms: { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, pix: { value: new THREE.Vector2() }, cn: { value: 0.05 }, cf: { value: 600 }, ink: { value: 1 }, inkCol: { value: new THREE.Color(ESTILO.pal.tinta).convertSRGBToLinear() }, fade: { value: new THREE.Vector2(40, 140) }, hurt: { value: 0 }, aa: { value: 1 }, vig: { value: 0.25 }, sat: { value: 1.08 }, ca: { value: 0 }, caE: { value: 0.004 }, flash: { value: 0 }, crease: { value: ESTILO.contorno.pliegue }, grain: { value: 0.025 }, post: { value: 0.5 }, spd: { value: 0 }, time: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tC, tD; uniform vec2 px, fade, pix; uniform float cn, cf, ink, hurt, vig, sat, ca, caE, flash, aa, crease, grain, post, spd, time; uniform vec3 inkCol; varying vec2 vUv;',
          'float lin(float d){ if (d < 0.045) return 0.05 + d * 4.0; float z = d * 2.0 - 1.0; return 2.0 * cn * cf / (cf + cn - z * (cf - cn)); }',
          'vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }',
          'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
          'float D(vec2 o){ return lin(texture2D(tD, vUv + o * px).r); }',
          'void main(){',
          '  vec2 d0 = vUv - 0.5; float r2 = dot(d0, d0);',
          // aberración cromática solo en los bordes de la pantalla (y más con daño o aturdido)
          '  float cak = caE * smoothstep(0.06, 0.45, r2) + ca * r2; vec2 off = d0 * cak;',
          '  vec4 c0 = texture2D(tC, vUv); vec3 c = c0.rgb; if (cak > 0.0002) { c.r = texture2D(tC, vUv + off).r; c.b = texture2D(tC, vUv - off).b; }',
          // contorno del escenario: Sobel 3x3 sobre la profundidad lineal (siluetas) + laplaciana (pliegues = cambios de normal)
          '  float d = texture2D(tD, vUv).r, z = lin(d);',
          '  float z00 = D(vec2(-1.0, 1.0)), z10 = D(vec2(0.0, 1.0)), z20 = D(vec2(1.0, 1.0)), z01 = D(vec2(-1.0, 0.0)), z21 = D(vec2(1.0, 0.0)), z02 = D(vec2(-1.0, -1.0)), z12 = D(vec2(0.0, -1.0)), z22 = D(vec2(1.0, -1.0));',
          '  float gx = (z20 + 2.0 * z21 + z22) - (z00 + 2.0 * z01 + z02), gy = (z00 + 2.0 * z10 + z20) - (z02 + 2.0 * z12 + z22);',
          '  float e = smoothstep(0.12, 0.3, sqrt(gx * gx + gy * gy) / z);',
          '  float dl = texture2D(tD, vUv - vec2(px.x, 0.0)).r, dr = texture2D(tD, vUv + vec2(px.x, 0.0)).r, du = texture2D(tD, vUv + vec2(0.0, px.y)).r, dd = texture2D(tD, vUv - vec2(0.0, px.y)).r;',
          '  float lap = abs(dl + dr - 2.0 * d) + abs(du + dd - 2.0 * d), gr = abs(dr - dl) + abs(dd - du);',
          '  float msk = c0.a, th = max(0.3 * gr, 2.5e-6 * (d < 0.045 ? 0.04 : 1.0)); e = max(e, smoothstep(th * 0.8, th * 1.6, lap) * crease * step(0.75, msk));',
          '  e *= 1.0 - smoothstep(fade.x, fade.y, z); if (d > 0.99999) e = 0.0;',
          '  c = mix(c, inkCol * (0.55 + 0.45 * c), e * ink * ' + ESTILO.contorno.fuerza.toFixed(3) + ');',
          // pantalla: sin tono fílmico (los colores del cel ya están pintados); los neones por encima de 1 se recogen suave
          '  c = c / (1.0 + max(c - 0.95, 0.0) * 0.6); c = toSRGB(c);',
          '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat); c = mix(c, c * c * (3.0 - 2.0 * c), 0.08);',
          // posterización ligera, grano de papel y líneas de velocidad (bajas, sprint, impulsos)
          '  c = mix(c, floor(c * 20.0 + 0.5) / 20.0, post * 0.5);',
          '  c += (hash(floor(vUv / pix) + floor(time * 24.0) * 13.0) - 0.5) * grain;',
          '  if (spd > 0.001) { float ang = atan(d0.y, d0.x), rr = sqrt(r2) * 2.0, sec = floor(ang * 34.0), on = step(0.8, hash(vec2(sec, floor(time * 14.0)))), w = abs(fract(ang * 34.0) - 0.5); c = mix(c, vec3(1.0), on * smoothstep(0.38 + 0.55 * (1.0 - spd), 1.05, rr) * (1.0 - smoothstep(0.1, 0.32, w)) * min(1.0, spd * 1.4) * 0.75); }',
          '  c *= mix(1.0, 1.0 - vig * 1.5, smoothstep(0.1, 0.6, r2));',
          '  c = mix(c, c * vec3(1.25, 0.35, 0.3), hurt * smoothstep(0.05, 0.45, r2)); c = mix(c, vec3(1.0), flash);',
          '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
          '}'].join('\n'),
        depthTest: false, depthWrite: false,
      });
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    }
    const th = Math.max(1, h / 1080 * ESTILO.contorno.escenario * Math.max(0.5, ESTILO.grosor())); this.mat.uniforms.px.value.set(th / w, th / h); this.mat.uniforms.pix.value.set(1 / w, 1 / h); ESTILO.U.res.value.set(w, h);
  },
  // el arma en primera persona se dibuja en el mismo búfer, con su profundidad comprimida cerca de 0 (siempre delante, con contorno)
  squeeze(cam) {
    const orig = cam.updateProjectionMatrix.bind(cam);
    cam.updateProjectionMatrix = function () { orig(); const e = this.projectionMatrix.elements; for (const i of [0, 1, 2, 3]) { const k = i * 4; e[k + 2] = 0.04 * e[k + 2] - 0.96 * e[k + 3]; } this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); };
    cam.updateProjectionMatrix();
  },
  // efecto de baja: destello breve y líneas de velocidad radiales
  kill() { this.kT = 0.32; },
  apply(q, on) { if (!this.mat) return; const P0 = ESTILO.post[Math.max(0, Math.min(3, q))], u = this.mat.uniforms, g = on && ESTILO.on('grano', true) ? 1 : 0, ps = on && ESTILO.on('poster', true) ? 1 : 0; u.caE.value = P0.aberracion * g; u.grain.value = P0.grano * g; u.post.value = P0.posterizar * ps; u.vig.value = P0.vineta; this.lineas = ESTILO.on('lineas', q >= 1); },
  render(r, scene, cam, vmScene, vmCam, showVM, bloom, dt) {
    { const u = this.mat.uniforms; u.time.value += dt || 0.016; this.kT = Math.max(0, (this.kT || 0) - (dt || 0.016)); const kk = this.kT / 0.32; u.spd.value = this.lineas === false ? 0 : Math.max(this.spdBase || 0, kk); u.flash.value = Math.max(u.flash.value * 0.0, kk * kk * 0.16); }
    r.setRenderTarget(this.rt); r.setClearAlpha(1); r.clear(); r.render(scene, cam); if (showVM) r.render(vmScene, vmCam);
    if (bloom) bloom.render(r, null, this.rt, dt, false);
    const u = this.mat.uniforms; u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture; u.cn.value = cam.near; u.cf.value = cam.far;
    if (scene.fog) { if (scene.fog.isFogExp2) u.fade.value.set(25, 90); else u.fade.value.set(scene.fog.far * 0.3, scene.fog.far * 0.75); }
    const big = this.ss > 1.01 || this.ss < 0.99, aa = u.aa.value > 0.5;
    if (!big) {
      if (aa) { this.fxSetup(r); r.setRenderTarget(this.rt2); r.render(this.qs, this.qc); this.fx.uniforms.tC.value = this.rt2.texture; r.setRenderTarget(null); r.render(this.fxs, this.qc); }
      else { r.setRenderTarget(null); r.render(this.qs, this.qc); }
      return;
    }
    // supermuestreo: tinta y FXAA a resolución alta, y reducción final con filtro de caja (4 muestras bilineales por píxel)
    this.fxSetup(r); this.downSetup();
    r.setRenderTarget(this.rt2); r.render(this.qs, this.qc); let src = this.rt2;
    if (aa) { this.fx.uniforms.tC.value = this.rt2.texture; r.setRenderTarget(this.rt3); r.render(this.fxs, this.qc); src = this.rt3; }
    this.dn.uniforms.tC.value = src.texture; this.dn.uniforms.sp.value.set(1 / this.W, 1 / this.H); r.setRenderTarget(null); r.render(this.dns, this.qc);
  },
  downSetup() {
    if (this.dn) return;
    this.dn = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, sp: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tC; uniform vec2 sp; varying vec2 vUv; void main(){ vec2 o = sp * 0.25; vec3 c = texture2D(tC, vUv + vec2(-o.x, -o.y)).rgb + texture2D(tC, vUv + vec2(o.x, -o.y)).rgb + texture2D(tC, vUv + vec2(-o.x, o.y)).rgb + texture2D(tC, vUv + o).rgb; gl_FragColor = vec4(c * 0.25, 1.0); }' });
    this.dns = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dn); q.frustumCulled = false; this.dns.add(q);
  },
  // FXAA (calidad media): suaviza los dientes de sierra de bordes, tinta, armas y personajes
  fxSetup(r) {
    const w = this.w, h = this.h, mk = () => { const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, stencilBuffer: false }); t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; return t; };
    if (!this.rt2 || this.rt2.width !== w || this.rt2.height !== h) { if (this.rt2) this.rt2.dispose(); this.rt2 = mk(); if (this.rt3) { this.rt3.dispose(); this.rt3 = null; } }
    if ((this.ss > 1.01 || this.ss < 0.99) && !this.rt3) this.rt3 = mk();
    if (!this.fx) {
      this.fx = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, pix: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tC; uniform vec2 pix; varying vec2 vUv;',
          'float lu(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }',
          'void main(){',
          '  vec3 cM = texture2D(tC, vUv).rgb; float lM = lu(cM);',
          '  float lN = lu(texture2D(tC, vUv + vec2(0.0, pix.y)).rgb), lS = lu(texture2D(tC, vUv - vec2(0.0, pix.y)).rgb), lE = lu(texture2D(tC, vUv + vec2(pix.x, 0.0)).rgb), lW = lu(texture2D(tC, vUv - vec2(pix.x, 0.0)).rgb);',
          '  float lMin = min(lM, min(min(lN, lS), min(lE, lW))), lMax = max(lM, max(max(lN, lS), max(lE, lW))), rng = lMax - lMin;',
          '  if (rng < max(0.0312, lMax * 0.125)) { gl_FragColor = vec4(cM, 1.0); return; }',
          '  float lNW = lu(texture2D(tC, vUv + vec2(-pix.x, pix.y)).rgb), lNE = lu(texture2D(tC, vUv + pix).rgb), lSW = lu(texture2D(tC, vUv - pix).rgb), lSE = lu(texture2D(tC, vUv + vec2(pix.x, -pix.y)).rgb);',
          '  float eH = abs(lNW + lNE - 2.0 * lN) + 2.0 * abs(lW + lE - 2.0 * lM) + abs(lSW + lSE - 2.0 * lS), eV = abs(lNW + lSW - 2.0 * lW) + 2.0 * abs(lN + lS - 2.0 * lM) + abs(lNE + lSE - 2.0 * lE);',
          '  bool hor = eH >= eV; float l1 = hor ? lS : lW, l2 = hor ? lN : lE, g1 = abs(l1 - lM), g2 = abs(l2 - lM); float stp = hor ? pix.y : pix.x;',
          '  float lLoc; if (g1 >= g2) { stp = -stp; lLoc = 0.5 * (l1 + lM); } else lLoc = 0.5 * (l2 + lM); float gS = 0.25 * max(g1, g2);',
          '  vec2 cu = vUv; if (hor) cu.y += stp * 0.5; else cu.x += stp * 0.5; vec2 of = hor ? vec2(pix.x, 0.0) : vec2(0.0, pix.y);',
          '  vec2 u1 = cu - of, u2 = cu + of; float e1 = lu(texture2D(tC, u1).rgb) - lLoc, e2 = lu(texture2D(tC, u2).rgb) - lLoc; bool r1 = abs(e1) >= gS, r2 = abs(e2) >= gS;',
          '  for (int i = 0; i < 8; i++) { if (r1 && r2) break; if (!r1) { u1 -= of * (i < 3 ? 1.0 : 2.0); e1 = lu(texture2D(tC, u1).rgb) - lLoc; r1 = abs(e1) >= gS; } if (!r2) { u2 += of * (i < 3 ? 1.0 : 2.0); e2 = lu(texture2D(tC, u2).rgb) - lLoc; r2 = abs(e2) >= gS; } }',
          '  float d1 = hor ? vUv.x - u1.x : vUv.y - u1.y, d2 = hor ? u2.x - vUv.x : u2.y - vUv.y; bool dir1 = d1 < d2; float dm = min(d1, d2), len = d1 + d2;',
          '  bool corr = ((dir1 ? e1 : e2) < 0.0) != (lM - lLoc < 0.0); float off1 = corr ? -dm / len + 0.5 : 0.0;',
          '  float sub = clamp(abs((2.0 * (lN + lS + lE + lW) + lNW + lNE + lSW + lSE) / 12.0 - lM) / rng, 0.0, 1.0); sub = sub * sub * (3.0 - 2.0 * sub); float off2 = sub * sub * 0.75;',
          '  float o = max(off1, off2); vec2 fu = vUv; if (hor) fu.y += o * stp; else fu.x += o * stp;',
          '  gl_FragColor = vec4(texture2D(tC, fu).rgb, 1.0);',
          '}'].join('\n') });
      this.fxs = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fx); q.frustumCulled = false; this.fxs.add(q);
    }
    this.fx.uniforms.pix.value.set(1 / w, 1 / h);
  },
  // marca un material como "personaje/arma": en la tinta solo cuenta su silueta (sin rayas interiores)
  soft(m) {
    if (!m || m.userData.soft) return m; m.userData.soft = true; const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 0.5;'); };
    m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|soft'; }; m.needsUpdate = true; return m;
  },
};
