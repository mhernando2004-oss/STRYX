/* ===== Aspecto "realista sin dejar el cómic": superficies escaneadas teñidas con la paleta del mapa, oclusión ambiental
   sacada de la planta del mapa, cielo pintado a alta resolución, mucha luz (sol cálido, cielo que rellena y rebote del suelo) ===== */
const Look = {
  // uniformes compartidos por todos los materiales del escenario (se actualizan al cargar cada mapa)
  U: { lkA: { value: null }, lkH: { value: null }, lkAO: { value: new THREE.Vector4(0, 0, 1, 1) }, lkHO: { value: new THREE.Vector4(0, 0, 1, 1) } },
  // texturas pintadas a mano (guía de estilo) por parte del escenario y ambientación: [textura, repetición]
  SKIN: {
    zoco: { wall: ['enlucido', 0.55], trim: ['hormigon', 1], low: ['ladrillo', 1], plat: ['baldosa', 0.8], ground: ['arena', 0.7], cont: ['metal', 1] },
    refineria: { wall: ['hormigon', 0.5], trim: ['metal', 1], low: ['hormigon', 1], plat: ['baldosa', 0.8], ground: ['asfalto', 0.6], cont: ['metal', 1] },
    astillero: { wall: ['hormigon', 0.5], trim: ['enlucido', 1], low: ['ladrillo', 1], plat: ['baldosa', 0.8], ground: ['asfalto', 0.6], cont: ['metal', 1] },
    estacion: { wall: ['hormigon', 0.5], trim: ['baldosa', 1], low: ['metal', 1], plat: ['baldosa', 0.8], ground: ['baldosa', 0.5], cont: ['metal', 1] },
  },
  tier() { const q = P.settings.quality | 0; return q <= 0 ? 0 : q === 1 ? 1 : 2; },
  // oclusión del mapa (rincones y pie de los muros) -> alimenta al sombreado cel: rincones muy cerrados pasan a sombra profunda
  patch(m) {
    const U = this.U;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLkP; varying vec3 vLkN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLkP = (modelMatrix * vec4(transformed, 1.0)).xyz; vLkN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lkA, lkH; uniform vec4 lkAO, lkHO; varying vec3 vLkP; varying vec3 vLkN;')
        .replace('#include <aomap_fragment>', ['#include <aomap_fragment>',
          '{ vec2 qa = vLkP.xz + vLkN.xz * 0.6; float fh = texture2D(lkH, (qa - lkHO.xy) / lkHO.zw).r * 8.0, fh0 = texture2D(lkH, (vLkP.xz - lkHO.xy) / lkHO.zw).r * 8.0;',
          '  float up = smoothstep(0.4, 0.8, vLkN.y), hg = max(vLkP.y - fh, 0.0), near = 1.0 - smoothstep(0.15, 0.9, vLkP.y - fh0);',
          '  float cont = texture2D(lkA, (vLkP.xz + vLkN.xz * 0.3 - lkAO.xy) / lkAO.zw).r;',
          '  celAOv = mix(mix(0.5, 1.0, smoothstep(0.0, 1.2, hg)), mix(1.0, mix(0.45, 1.0, cont), near), up); }'].join('\n'));
    };
    m.customProgramCacheKey = () => 'lkcel'; return m;
  },
  surf(tex, rep) { const T = ESTILO.pintar(tex).clone(); T.needsUpdate = true; T.repeat.set(rep, rep); return this.patch(Toon.mat({ map: T, vertexColors: true })); },
  cache: {},
  mats(id) {
    const key = id; if (this.cache[key]) return this.cache[key]; const S = this.SKIN[id] || this.SKIN.astillero, th = World.THEMES[id] || World.THEMES.astillero;
    const o = {
      wall: this.surf(S.wall[0], S.wall[1]), trim: this.surf(S.trim[0], S.trim[1]), low: this.surf(S.low[0], S.low[1]), plat: this.surf(S.plat[0], S.plat[1]),
      cont: this.surf('metal', 0.5), wood: this.surf('madera', 0.7),
      neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(th.neon).multiplyScalar(2.4), toneMapped: false }),
    };
    return (this.cache[key] = o);
  },
  ground(id, tint) { const S = this.SKIN[id] || this.SKIN.astillero, T = ESTILO.pintar(S.ground[0]).clone(); T.needsUpdate = true; T.repeat.set(S.ground[1], S.ground[1]); return this.patch(Toon.mat({ map: T, color: tint })); },
  prop(m) { return Toon.from(m); },
  // texturas de oclusión del mapa: contacto (muros y coberturas difuminados) y altura del suelo por metro (plataformas)
  bake(map) {
    const W = World.gw, Dp = World.gh; if (!W) return;
    const d = new Uint8Array(W * Dp); for (let i = 0; i < W * Dp; i++) d[i] = Math.min(255, Math.round(World.gH[i] / 8 * 255));
    if (this.hT) this.hT.dispose(); const h = this.hT = new THREE.DataTexture(d, W, Dp, THREE.LuminanceFormat, THREE.UnsignedByteType); h.minFilter = h.magFilter = THREE.LinearFilter; h.flipY = false; h.needsUpdate = true;
    this.U.lkH.value = h; this.U.lkHO.value.set(World.ox, World.oz, W, Dp);
  },
  aoCanvas(boxes, W, Dp) {
    const S = 4, M = 14, aw = Math.ceil(W + M * 2), ah = Math.ceil(Dp + M * 2), cv = document.createElement('canvas'); cv.width = aw * S; cv.height = ah * S;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.filter = 'blur(' + (S * 0.85) + 'px)'; x.fillStyle = 'rgba(0,0,0,.8)';
    for (const b of boxes) { if (b.walk && b.y1 - b.y0 < 0.7) continue; const m = b.y1 - b.y0 < 1.4 ? 0.22 : 0.4; x.fillRect((b.x0 - m + aw / 2) * S, (b.z0 - m + ah / 2) * S, (b.x1 - b.x0 + 2 * m) * S, (b.z1 - b.z0 + 2 * m) * S); }
    x.filter = 'none';
    const t = new THREE.CanvasTexture(cv); t.flipY = false; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (this.aT) this.aT.dispose(); this.aT = t; this.U.lkA.value = t; this.U.lkAO.value.set(-aw / 2, -ah / 2, aw, ah); return t;
  },
  // cielo de anime de los 90: degradado turquesa, sol con halo y cúmulos planos de 3 tonos con borde duro (sin difuminar)
  sky(map) {
    const S = 2048, H = 1024, cv = document.createElement('canvas'); cv.width = S; cv.height = H; const x = cv.getContext('2d');
    const hx = n => '#' + (n >>> 0).toString(16).padStart(6, '0'), top = map.skyTop || ESTILO.pal.cielo.cenit, hor = map.sky || ESTILO.pal.cielo.horizonte, sunC = map.sun || ESTILO.pal.cielo.sol;
    const C = n => new THREE.Color(n), mixC = (a, b, t) => '#' + C(a).lerp(C(b), t).getHexString();
    const gs = map.grad || [0.22, 0.42], g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mixC(top, 0x000033, 0.15)); g.addColorStop(gs[0], hx(top)); g.addColorStop(gs[1], mixC(top, hor, 0.5)); g.addColorStop(0.5, hx(hor)); g.addColorStop(1, mixC(hor, 0x3a3a5a, 0.35));
    x.fillStyle = g; x.fillRect(0, 0, S, H);
    let sd = (top ^ hor) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const dir = new THREE.Vector3().fromArray(map.sunDir || [0.45, 0.8, 0.35]).normalize(), u = ((Math.atan2(dir.z, -dir.x) / (Math.PI * 2)) % 1 + 1) % 1, v = Math.acos(dir.y) / Math.PI;
    const sx = u * S, sy = v * H, wrap = f => { for (const o of [-S, 0, S]) { x.save(); x.translate(o, 0); f(); x.restore(); } };
    // sol: disco plano con anillos de halo por escalones
    wrap(() => { for (const [r, a] of [[240, 0.08], [150, 0.12], [90, 0.18], [44, 1]]) { x.fillStyle = a === 1 ? mixC(sunC, 0xffffff, 0.6) : `rgba(255,250,225,${a})`; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill(); } });
    // cúmulos: forma de bolas fundidas; tono claro, sombra azulada en la base y luz cálida en el lado del sol
    const shade = mixC(top, 0xffffff, 0.55), base = '#fbfdff', warm = mixC(sunC, 0xffffff, 0.35);
    const cloud = (cx, cy, w, n) => {
      const parts = []; for (let k = 0; k < n; k++) { const t = k / Math.max(1, n - 1) - 0.5; parts.push([cx + t * w + (R() - 0.5) * w * 0.12, cy - Math.cos(t * Math.PI) * w * 0.2 * (0.6 + R() * 0.6), w * (0.11 + R() * 0.09) * (1.15 - Math.abs(t))]); }
      const blob = (dx, dy, k) => { x.beginPath(); for (const [px, py, r] of parts) { x.moveTo(px + dx + r * k, py + dy); x.arc(px + dx, py + dy, r * k, 0, 7); } x.rect(cx - w * 0.5 + dx, cy - 2 + dy, w, w * 0.08); x.fill(); };
      wrap(() => { x.fillStyle = shade; blob(0, 0, 1); x.save(); x.beginPath(); x.rect(cx - w, cy - w, w * 2, w * 0.98 - w * 0.04); x.clip(); x.fillStyle = base; blob(-w * 0.02, -w * 0.05, 0.94); x.fillStyle = warm; blob(-w * 0.05, -w * 0.08, 0.6); x.restore(); });
    };
    for (let i = 0; i < 24; i++) { const cb = map.cloudBand || [0.2, 0.25], cy = H * (cb[0] + R() * cb[1]); cloud(R() * S, cy, 110 + R() * 280 * (cy / H + 0.4), 5 + (R() * 6 | 0)); }
    // megaciudad lejana: torres brutalistas en silueta con puntos de neón
    if (!map.noCity) for (let layer = 0; layer < 3; layer++) {
      const base = H * 0.5 + 2, col = mixC(hor, 0x3a4a7a, 0.18 + layer * 0.14), hmax = [64, 48, 30][layer]; x.fillStyle = col;
      let px = -40; while (px < S + 40) { const w = 16 + R() * 44, h = 10 + R() * hmax * (R() < 0.18 ? 1.9 : 1); x.fillRect(px, base - h, w, h + 4); if (R() < 0.3) x.fillRect(px + w * 0.3, base - h - 6, w * 0.4, 6); if (R() < 0.2) x.fillRect(px + w * 0.45, base - h - 22, 2, 20); if (layer === 2 && R() < 0.5) { x.fillStyle = R() < 0.5 ? '#ff7ac0' : '#7fd8ff'; x.fillRect(px + R() * w, base - R() * h, 3, 3); x.fillStyle = col; } px += w + R() * 8; }
    }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  },
  // un sol fuerte de tarde (cálido, sombras duras) + luz hemisférica de color; el relleno direccional se quita (el cel usa la luz 0)
  lights(map, sd) {
    G.sun.color.copy(LC(map.sun || 0xffe6bf)); G.sun.intensity = 1.0; G.sun.position.copy(sd).multiplyScalar(80); G.sun.target.position.set(0, 0, 0);
    if (G.fill && G.fill.parent) G.fill.parent.remove(G.fill);
    G.hemi.color.copy(LC(map.skyTop || ESTILO.pal.cielo.alto)); G.hemi.groundColor.copy(LC(map.ground || 0xd8c3a2)); G.hemi.intensity = 0.6;
  },
};
// los objetos del decorado usan el mismo cel que el resto
Instancer.toon = m => Look.prop(m);
