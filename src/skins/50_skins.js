/* ===== Fase 9: aspectos (skins) =====
   Rarezas: Común y Rara cambian colores y calcomanías; Épica añade piezas al modelo y un material especial
   (holográfico, metal pulido o tinta viva animada); Legendaria trae modelo propio, fogonazo y trazadoras propios,
   sonido propio e inspección propia; Mítica suma niveles desbloqueables (efectos y sonido, efecto de baja, finisher
   animado y variantes de color) y brilla más con cada baja de la ronda.
   Colecciones temáticas: armas + cuchillo + tarjeta + grafiti + llavero. Atuendos de personaje por patrocinador.
   Todo se compra con créditos ganados jugando (sin dinero real). El arsenal y la tienda están en 51_arsenal.js. */
D.RAR = ['Común', 'Rara', 'Épica', 'Legendaria', 'Mítica'];
D.RARC = ['#9aa4b1', '#3fa7ff', '#b36bff', '#ffb52e', '#ff3d6e'];
D.RARK = ['コモン', 'レア', 'エピック', 'レジェンド', 'ミシック'];
D.RARP = [300, 650, 1450, 2400, 3800];
// los camuflajes de siempre solo cambian color y calcomanías: pasan a Común o Rara
for (const [id, r] of Object.entries({ base: 0, arena: 0, selva: 0, artico: 0, carmesi: 1, oro: 1, neon: 1, magma: 1, vacio: 1, tigre: 1, digital: 1, cobalto: 1, fantasma: 1, aurora: 1 })) if (D.camos[id]) D.camos[id].rar = r;
for (const [id, pr] of Object.entries({ neon: 600, magma: 650, vacio: 650, aurora: 900 })) if (D.camos[id]) D.camos[id].price = pr;
for (const k of D.knives) if (D.camos[k.c]) k.rar = D.camos[k.c].rar;

// ---------- colecciones ----------
// mat: material especial · model: piezas propias · fx: fogonazo/trazadora/sonido · insp: inspección propia
D.skinSets = [
  { id: 'chatarra', n: 'Chatarra', rar: 1, kana: 'スクラップ', theme: 'Piezas recuperadas del desguace del puerto: óxido, remaches y bandas de peligro.', c: ['#8a6a3a', '#2c2622', '#ff8a2a'], decal: 'scrap', w: ['yunque', 'colibri', 'pnueve'], charm: 'tuerca', card: 'chapa', spray: 'tuerca' },
  { id: 'farolillo', n: 'Farolillo', rar: 2, kana: 'チョウチン', theme: 'El mercado nocturno de Linterna: papel rojo, tinta que se mueve y luz cálida.', c: ['#c8352e', '#2a0f12', '#ffcf6a'], mat: 'ink', model: 'tassel', w: ['kestrel', 'vibora'], charm: 'farolillo', card: 'farolillo', spray: 'farolillo' },
  { id: 'prisma', n: 'Prisma', rar: 2, kana: 'プリズム', theme: 'Holografía de los anuncios de Neo-Kaigan: cambia de color según lo miras.', c: ['#c9d6ff', '#2a2f4a', '#8af2ff'], mat: 'holo', model: 'fins', w: ['tempestad', 'trueno', 'silbido'], charm: 'cubo', card: 'prisma', spray: 'prisma' },
  { id: 'espejo', n: 'Espejo', rar: 2, kana: 'カガミ', theme: 'Acero pulido a mano en los talleres de Vértex: refleja la ciudad entera.', c: ['#dfe6ee', '#3a4250', '#ffe08a'], mat: 'chrome', model: 'shroud', w: ['bastion', 'aguijon', 'cobre'], charm: 'bala', card: 'espejo', spray: 'espejo' },
  { id: 'marea', n: 'Marea Profunda', rar: 3, kana: 'シンカイ', theme: 'Lo que la marea arrastra a la dársena: corales, burbujas y luz bajo el agua.', c: ['#0b3a5a', '#03121f', '#3fe0d0'], mat: 'marea', model: 'wave', fx: 'marea', insp: 'twirl', w: ['vibora', 'lince'], charm: 'pez', card: 'marea2', spray: 'pez',
    variants: [{ n: 'Abisal', c: ['#0b3a5a', '#03121f', '#3fe0d0'] }, { n: 'Coral', c: ['#5a1a3a', '#1a0612', '#ff7a9a'] }, { n: 'Bioluz', c: ['#0a2a14', '#020c06', '#7aff6a'] }] },
  { id: 'dragon', n: 'Dragón de Neón', rar: 3, kana: 'ネオンリュウ', theme: 'La leyenda del dragón que duerme bajo los neones del mercado.', c: ['#1a0b24', '#0a0410', '#ff3df0'], mat: 'dragon', model: 'dragon', fx: 'dragon', insp: 'spin', w: ['kestrel', 'pnueve'], charm: 'perla', card: 'dragon', spray: 'dragon',
    variants: [{ n: 'Rosa', c: ['#1a0b24', '#0a0410', '#ff3df0'] }, { n: 'Jade', c: ['#08201a', '#02090a', '#3dffb0'] }, { n: 'Oro', c: ['#241808', '#0a0602', '#ffc23d'] }] },
  { id: 'cenit', n: 'Cénit 2100', rar: 4, kana: 'ゼニト２１００', theme: 'El arma de exhibición de Zénit Global: energía pura que crece con cada baja.', c: ['#e8eef8', '#3a4458', '#7af0ff'], mat: 'cenit', model: 'cenit', fx: 'cenit', insp: 'cenit', w: ['bastion'], charm: 'halo', card: 'cenit', spray: 'cenit', mythic: 1,
    variants: [{ n: 'Cénit', c: ['#e8eef8', '#3a4458', '#7af0ff'] }, { n: 'Ocaso', c: ['#ffe4d0', '#5a2a3a', '#ff7a3d'] }, { n: 'Abismo', c: ['#2a2a3a', '#0a0a12', '#b36bff'] }, { n: 'Aurora', c: ['#e0fff4', '#1a4a44', '#3dffb0'] }],
    levels: [{ n: 'Modelo y material', cost: 0 }, { n: 'Fogonazo, trazadoras y sonido', cost: 600 }, { n: 'Efecto de baja', cost: 800 }, { n: 'Finisher animado', cost: 1000 }, { n: 'Variantes de color', cost: 1200 }] },
];
D.skinSetById = {}; for (const s of D.skinSets) D.skinSetById[s.id] = s;
// cada colección crea un aspecto por arma (dentro de D.camos, así todo el juego lo entiende) y un cuchillo
for (const s of D.skinSets) {
  s.items = [];
  for (const w of s.w) { const id = s.id + '_' + w; D.camos[id] = { name: s.n, rar: s.rar, c: s.c.slice(), w, set: s.id, price: D.RARP[s.rar] }; s.items.push({ k: 'skin', id, w }); }
  const kc = 'k_' + s.id; D.camos[kc] = { name: s.n, rar: s.rar, c: s.c.slice(), set: s.id, knifeOnly: 1 };
  D.knives.push({ id: kc, n: s.n, c: kc, set: s.id, rar: s.rar, price: [500, 900, 1800, 2900, 4200][s.rar] }); s.items.push({ k: 'knife', id: kc });
}
// el resto del juego lista D.camos para cualquier arma: los aspectos de colección solo valen para la suya
const camoFor = (wid, cid) => { const c = D.camos[cid]; return c && !c.knifeOnly && (!c.w || c.w === wid); };

// ---------- llaveros ----------
D.charms = [
  { id: 'tuerca', n: 'Tuerca', shape: 'nut', c: '#c9a46a', rar: 1, price: 300 }, { id: 'farolillo', n: 'Farolillo', shape: 'lantern', c: '#e8392b', rar: 2, price: 450 },
  { id: 'cubo', n: 'Cubo holográfico', shape: 'cube', c: '#8af2ff', rar: 2, price: 450 }, { id: 'bala', n: 'Bala pulida', shape: 'bullet', c: '#ffe08a', rar: 2, price: 450 },
  { id: 'pez', n: 'Pez de la dársena', shape: 'fish', c: '#3fe0d0', rar: 3, price: 600 }, { id: 'perla', n: 'Perla del dragón', shape: 'pearl', c: '#ff3df0', rar: 3, price: 600 },
  { id: 'halo', n: 'Halo de Cénit', shape: 'halo', c: '#7af0ff', rar: 4, price: 800 },
  { id: 'dado', n: 'Dado de la suerte', shape: 'dice', c: '#f4ead5', rar: 0, price: 250 }, { id: 'gato', n: 'Gato de la fortuna', shape: 'cat', c: '#f4ead5', rar: 1, price: 350 }, { id: 'estrella', n: 'Estrella', shape: 'star', c: '#ffd23a', rar: 0, price: 250 },
];
D.charmById = {}; for (const c of D.charms) D.charmById[c.id] = c;
// tarjetas y grafitis de las colecciones
for (const s of D.skinSets) {
  if (!D.cards.find(c => c.id === s.card)) D.cards.push({ id: s.card, name: s.n, c: [s.c[0], s.c[1], s.c[2]], p: { chatarra: 'shards', farolillo: 'sun', prisma: 'rings', espejo: 'lines', marea: 'waves', dragon: 'tri', cenit: 'rings' }[s.id], set: s.id, rar: s.rar, price: [200, 300, 450, 600, 800][s.rar] });
  if (!D.sprays.find(x => x.id === 's_' + s.spray)) D.sprays.push({ id: 's_' + s.spray, n: s.n, set: s.id, rar: s.rar, price: [100, 150, 250, 350, 450][s.rar] });
  s.items.push({ k: 'card', id: s.card }, { k: 'spray', id: 's_' + s.spray }, { k: 'charm', id: s.charm });
}

// ---------- atuendos de personaje por patrocinador (3 cada uno: el de siempre, uno raro y uno épico) ----------
// colores: chaqueta, pantalón, armadura, armadura 2, guantes, botas, casco, tiras y neón (el visor sigue siendo del equipo)
D.outfitsBy = {
  zenit: [{ n: 'Ejecutivo', rar: 0 }, { n: 'Ascenso', rar: 1, j: '#efeae0', p: '#cfc8b8', a: '#ff4d3d', a2: '#8a1a1a', g: '#2a2b31', b: '#2a2c33', h: '#f4f1ea', s: '#c9a24a', ne: '#ffb03a' }, { n: 'Cumbre roja', rar: 2, j: '#5a0f14', p: '#240608', a: '#ff2a2a', a2: '#ffd06a', g: '#140406', b: '#120406', h: '#1a0608', s: '#ffd06a', ne: '#ff3d2a' }],
  marea: [{ n: 'Estándar', rar: 0 }, { n: 'Oleaje', rar: 1, j: '#e6f4fb', p: '#9fc4d8', a: '#2fa8ff', a2: '#0b2d55', g: '#1d2c3c', b: '#1a2633', h: '#ffffff', s: '#3fe0d0', ne: '#3fe0d0' }, { n: 'Abisal', rar: 2, j: '#05142a', p: '#030c18', a: '#16d0e0', a2: '#062a4a', g: '#020a14', b: '#020810', h: '#06223a', s: '#3fe0d0', ne: '#7af0ff' }],
  vertex: [{ n: 'Estándar', rar: 0 }, { n: 'Taller', rar: 1, j: '#3a3550', p: '#26233a', a: '#a86bff', a2: '#d6c8ff', g: '#18161f', b: '#141218', h: '#d6c8ff', s: '#a86bff', ne: '#e0b0ff' }, { n: 'Calibre', rar: 2, j: '#141018', p: '#0c0a10', a: '#c9d1db', a2: '#a86bff', g: '#08060a', b: '#08060a', h: '#c9d1db', s: '#ffe08a', ne: '#c07bff' }],
  kobalt: [{ n: 'Estándar', rar: 0 }, { n: 'Muralla', rar: 1, j: '#56606a', p: '#3a424c', a: '#35d0c0', a2: '#e8e2d6', g: '#22282e', b: '#1c2126', h: '#e8e2d6', s: '#35d0c0', ne: '#35d0c0' }, { n: 'Bastión', rar: 2, j: '#0b2a28', p: '#061a18', a: '#e8e2d6', a2: '#35d0c0', g: '#041210', b: '#041210', h: '#35d0c0', s: '#ffd23a', ne: '#7affea' }],
  halo: [{ n: 'Estándar', rar: 0 }, { n: 'Turno de noche', rar: 1, j: '#f2f6f0', p: '#c8d4c4', a: '#6ee36b', a2: '#154a1a', g: '#2a3328', b: '#232b22', h: '#ffffff', s: '#e8392b', ne: '#6ee36b' }, { n: 'Urgencias', rar: 2, j: '#e8392b', p: '#3a1210', a: '#ffffff', a2: '#6ee36b', g: '#1a0806', b: '#140604', h: '#ffffff', s: '#6ee36b', ne: '#9aff8a' }],
  ascua: [{ n: 'Estándar', rar: 0 }, { n: 'Bombero', rar: 1, j: '#c8a23a', p: '#3a3226', a: '#ff8a2a', a2: '#2a1206', g: '#1c1610', b: '#16120c', h: '#ffd23a', s: '#f4ead5', ne: '#ff8a2a' }, { n: 'Brasa viva', rar: 2, j: '#1a0806', p: '#0e0403', a: '#ff5a1f', a2: '#ffc23d', g: '#0a0302', b: '#080202', h: '#2a0a04', s: '#ffc23d', ne: '#ff7a1f' }],
  lince: [{ n: 'Estándar', rar: 0 }, { n: 'Rastreador', rar: 1, j: '#5a5236', p: '#3a3424', a: '#ffd23a', a2: '#2a2410', g: '#201c12', b: '#1a160e', h: '#ffd23a', s: '#f4ead5', ne: '#ffe08a' }, { n: 'Vigía nocturno', rar: 2, j: '#101420', p: '#0a0c14', a: '#ffd23a', a2: '#4a5a8a', g: '#06080e', b: '#06080c', h: '#1a2030', s: '#7af0ff', ne: '#ffd23a' }],
  ferro: [{ n: 'Estándar', rar: 0 }, { n: 'Forja', rar: 1, j: '#4a3a30', p: '#2a221c', a: '#c9d1db', a2: '#ff8a2a', g: '#1a1410', b: '#140f0c', h: '#c9d1db', s: '#ff8a2a', ne: '#ffb06a' }, { n: 'Hierro pulido', rar: 2, j: '#c9d1db', p: '#8a929c', a: '#2a3038', a2: '#ffd23a', g: '#2a3038', b: '#22282e', h: '#e8eef4', s: '#ffd23a', ne: '#ffe08a' }],
};
for (const a of D.agents) { const L = D.outfitsBy[a.id] || (D.outfitsBy[a.id] = [{ n: 'Estándar', rar: 0 }]); L.forEach((o, i) => { o.id = a.id + '_' + i; o.price = [0, 900, 1800][o.rar] || 0; }); }

// ---------- estado guardado ----------
const SKS = () => { if (!P.skins) P.skins = {}; const s = P.skins; s.lv = s.lv || {}; s.var = s.var || {}; s.charm = s.charm || {}; s.outfit = s.outfit || {}; s.outfits = s.outfits || []; s.charms = s.charms || []; s.bundles = s.bundles || []; return s; };
{ const ld = Save.load.bind(Save); Save.load = function () { const r = ld(); SKS(); if (!P.skins.gift) { P.skins.gift = 1; P.credits += 6000; } return r; }; }

const Skins = {
  U: { t: { value: 0 }, heat: { value: 0 }, boost: { value: 0 } },
  set(id) { const c = D.camos[id]; return c && c.set ? D.skinSetById[c.set] : null; },
  owned(id) { return id === 'base' || P.owned.camos.includes(id); },
  level(id) { const s = this.set(id); if (!s || !s.mythic) return 5; return Math.max(1, SKS().lv[id] || 1); },
  variant(id) { const s = this.set(id); if (!s || !s.variants) return 0; const v = SKS().var[id] || 0; return s.mythic && this.level(id) < 5 ? 0 : v; },
  cols(id, v) { const s = this.set(id); if (!s) return D.camos[id] ? D.camos[id].c : ['#3a3f47', '#2b2f36', '#4b525b']; return s.variants ? s.variants[v === undefined ? this.variant(id) : v].c : s.c; },
  fxOn(id) { const s = this.set(id); return !!(s && s.fx && (!s.mythic || this.level(id) >= 2)); },
  feats(s) { const f = []; if (s.rar <= 1) f.push('Colores y calcomanías'); if (s.mat) f.push({ holo: 'Material holográfico', chrome: 'Metal pulido', ink: 'Tinta animada', marea: 'Agua en movimiento', dragon: 'Escamas de neón', cenit: 'Energía reactiva' }[s.mat]); if (s.model) f.push(s.rar >= 3 ? 'Modelo propio' : 'Modelo modificado'); if (s.fx) f.push('Fogonazo y trazadoras propios', 'Sonido propio'); if (s.insp) f.push('Inspección propia'); if (s.mythic) f.push('Efecto de baja', 'Finisher animado', 'Brilla con cada baja'); if (s.variants) f.push(s.variants.length + ' variantes'); return f; },
  charmOf(wid) { const c = SKS().charm[wid]; return c && D.charmById[c] ? c : null; },
  ownsCharm(id) { return SKS().charms.includes(id); },
  outfitOf(aid) { return SKS().outfit[aid] || 0; },
  ownsOutfit(aid, i) { return i === 0 || SKS().outfits.includes(aid + '_' + i); },

  // ---------- materiales especiales ----------
  glsl: `
    uniform float skT, skHeat, skBoost; uniform vec3 skA, skB, skC;
    float skH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float skN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(skH(i), skH(i + vec2(1, 0)), f.x), mix(skH(i + vec2(0, 1)), skH(i + vec2(1, 1)), f.x), f.y); }
    vec3 skHue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }`,
  code: {
    holo: `{ float fr = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); vec3 hh = skHue(fr * 1.4 + vUv.x * 0.9 + skT * 0.06);
      float sc = step(0.86, fract(vUv.y * 26.0 - skT * 0.7)); diffuseColor.rgb = mix(skA, hh, 0.6);
      totalEmissiveRadiance += hh * (0.18 + 0.7 * fr * fr) + sc * 0.22 * hh + skBoost * hh; }`,
    ink: `{ float n1 = skN(vUv * vec2(7.0, 2.2) + vec2(skT * 0.16, skT * 0.05)), n2 = skN(vUv * vec2(16.0, 5.0) - vec2(skT * 0.3, 0.0));
      float fill = smoothstep(0.6, 0.62, n1), edge = smoothstep(0.55, 0.57, n1) - fill; diffuseColor.rgb = mix(skA, skB, fill); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.01, 0.02), clamp(edge, 0.0, 1.0));
      totalEmissiveRadiance += skC * step(0.8, n2) * (1.0 - fill) * 0.55 + skBoost * skC; }`,
    marea: `{ vec2 p = vUv * vec2(10.0, 3.2); float cc = 0.0; for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.7 + skT * 0.9), cos(p.x * 1.3 - skT * 0.7)) * 0.35; cc += abs(sin(p.x + p.y)); }
      cc = pow(clamp(1.0 - cc / 3.0, 0.0, 1.0), 3.0) * 3.0; diffuseColor.rgb = mix(skA, skB, clamp(1.0 - vUv.y, 0.0, 1.0));
      totalEmissiveRadiance += skC * (step(0.45, cc) * 0.85 + 0.08) + skBoost * skC; }`,
    dragon: `{ vec2 q = vUv * vec2(34.0, 8.0); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q) - vec2(0.5, 1.0); float d = length(f * vec2(1.0, 0.9));
      float arc = smoothstep(0.075, 0.0, abs(d - 0.5)), body = smoothstep(0.5, 0.05, d), pulse = 0.5 + 0.5 * sin(skT * 3.0 - vUv.x * 14.0);
      diffuseColor.rgb = mix(skB, skA, 0.25 + 0.75 * body); totalEmissiveRadiance += skC * arc * (0.3 + 0.9 * pulse) + skC * body * 0.05 + skBoost * skC; }`,
    cenit: `{ vec2 g = vUv * vec2(26.0, 6.0); vec2 gi = floor(g), gf = fract(g); float h = skH(gi);
      float ln = h > 0.5 ? step(0.44, gf.y) * step(gf.y, 0.56) : step(0.44, gf.x) * step(gf.x, 0.56); ln *= step(0.25, skH(gi + 3.1));
      float flow = step(0.82, fract(vUv.x * 3.0 - skT * 0.55 + h)), k = 1.0 + skHeat * 0.55 + skBoost * 2.0;
      diffuseColor.rgb = mix(skA, skB, smoothstep(0.25, 0.85, vUv.y)); totalEmissiveRadiance += skC * ln * (0.3 + flow * 1.3) * k + skC * 0.04 * skHeat; }`,
  },
  _mats: {},
  shader(kind, cols, base) {
    const m = Toon.mat({ map: base || null, color: 0xffffff }), U = this.U, A = LC(cols[0]), B = LC(cols[1]), C = LC(cols[2]).multiplyScalar(kind === 'cenit' ? 1.6 : 1.25);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { skT: U.t, skHeat: U.heat, skBoost: U.boost, skA: { value: A }, skB: { value: B }, skC: { value: C } });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + this.glsl).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + this.code[kind]);
      if (!/vUv/.test(sh.vertexShader.split('void main')[0])) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#ifndef USE_UV\nvarying vec2 vUv;\n#endif').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifndef USE_UV\nvUv = uv;\n#endif');
      if (!/varying vec2 vUv/.test(sh.fragmentShader)) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#ifndef USE_UV\nvarying vec2 vUv;\n#endif');
    };
    m.customProgramCacheKey = () => 'skin_' + kind + (base ? 'm' : ''); return m;
  },
  env() {
    if (this._env) return this._env; const r = Game.renderer; if (!r) return null;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#9fc4e8'); g.addColorStop(0.5, '#ffe2c0'); g.addColorStop(0.53, '#3a3f48'); g.addColorStop(1, '#0c0e12'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(40 + i * 80, 40, 30, 70); }
    const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
    const pm = new THREE.PMREMGenerator(r); this._env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return this._env;
  },
  // materiales por pieza del arma (a: cuerpo pintado, b: polímero, m: metal, d: oscuro, n: luces)
  mats(id, v) {
    const s = this.set(id); if (!s || !s.mat) return null; const key = id + '|' + v; if (this._mats[key]) return this._mats[key];
    const c = this.cols(id, v), glow = new THREE.MeshBasicMaterial({ color: LC(c[2]).multiplyScalar(s.rar >= 3 ? 2.2 : 1.7), toneMapped: false });
    let o;
    if (s.mat === 'chrome') { const env = this.env(), mk = (col, r) => new THREE.MeshStandardMaterial({ color: LC(col), metalness: 1, roughness: r, envMap: env, envMapIntensity: 1.25 });
      o = { a: mk(c[0], 0.12), m: mk('#c9ced6', 0.2), b: mk(c[1], 0.32), n: glow, d: new THREE.MeshStandardMaterial({ color: LC('#1a1c20'), metalness: 0.6, roughness: 0.4, envMap: env }) }; }
    else o = { a: this.shader(s.mat, c), b: this.shader(s.mat === 'holo' ? 'holo' : s.mat, [c[1], c[0], c[2]]), n: glow };
    o.glow = glow; o.base = new THREE.Color(c[2]); return (this._mats[key] = o);
  },
  // ---------- piezas del modelo (Épica: modificado · Legendaria y Mítica: propio). Nada por encima de la línea de mira ----------
  // caja de los vértices del arma entre dos z (para pegar las piezas a la superficie real: cañón, guardamanos, cajón y culata)
  vbox(g, zA, zB) { const b = new THREE.Box3(), v = new THREE.Vector3(); g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.parent.name === 'skinmods') return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (v.z >= zA && v.z <= zB) b.expandByPoint(v); } }); return b; },
  mods(g, s, mats) {
    const u = g.userData, bb = new THREE.Box3().setFromObject(g), z0 = bb.min.z, z1 = bb.max.z, L = Math.abs(z1 - z0), my = u.muzzleY || 0.02, mz = u.muzzleZ !== undefined ? u.muzzleZ : z0;
    const hwOf = b => b.isEmpty() ? 0.015 : Math.max(0.008, Math.max(-b.min.x, b.max.x)), mid = b => (b.min.y + b.max.y) / 2;
    const fr = this.vbox(g, mz - 0.005, mz + 0.05), hg = this.vbox(g, mz + L * 0.18, mz + L * 0.42), bd = this.vbox(g, mz + L * 0.45, z1 - L * 0.25), sk = this.vbox(g, z1 - Math.min(0.1, L * 0.16), z1 + 0.01);
    const rb = fr.isEmpty() ? 0.012 : Math.min(0.03, Math.max(fr.max.y - my, my - fr.min.y, hwOf(fr))), hgw = hwOf(hg), bdw = hwOf(bd), skw = hwOf(sk);
    if (hg.isEmpty()) hg.set(new THREE.Vector3(-0.015, my - 0.02, mz), new THREE.Vector3(0.015, my + 0.01, mz + L * 0.4)); if (bd.isEmpty()) bd.copy(hg); if (sk.isEmpty()) sk.copy(bd);
    const G = new THREE.Group(); G.name = 'skinmods'; const P = mats.a, D2 = mats.d || ARMS.mat('#16181d', 't'), N = mats.glow, M2 = mats.m || mats.b || P;
    const add = (geo, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); G.add(o); return o; };
    const box = (w, h, d, x, y, z, m, rx, ry, rz) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
    const tube = (r0, r1, h, z, m, seg, y) => add(new THREE.CylinderGeometry(r0, r1, h, seg || 16), m, 0, y === undefined ? my : y, z, Math.PI / 2);
    const both = f => { f(-1); f(1); };
    if (s.model === 'tassel') { // farolillo: capuchón de papel en la boca, aros oscuros y borlas colgando del guardamanos
      tube(rb + 0.006, rb + 0.006, 0.044, mz + 0.026, P, 18); for (const dz of [0.004, 0.048]) tube(rb + 0.0075, rb + 0.0075, 0.0035, mz + dz, D2, 18);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; box(0.0012, 0.0012, 0.044, Math.cos(a) * (rb + 0.0063), my + Math.sin(a) * (rb + 0.0063), mz + 0.026, D2); }
      both(sx => { const z = mz + L * 0.3; box(0.0016, 0.03, 0.0016, sx * (hgw + 0.003), hg.min.y - 0.012, z, D2); add(new THREE.SphereGeometry(0.0045, 10, 8), N, sx * (hgw + 0.003), hg.min.y - 0.029, z); add(new THREE.ConeGeometry(0.004, 0.022, 8), P, sx * (hgw + 0.003), hg.min.y - 0.043, z, Math.PI); });
    }
    if (s.model === 'fins') { // prisma: anillo hexagonal en la boca y esquirlas de cristal bajo el guardamanos
      tube(rb + 0.007, rb + 0.007, 0.03, mz + 0.018, N, 6); tube(rb + 0.0085, rb + 0.0085, 0.006, mz + 0.035, P, 6);
      for (let k = 0; k < 4; k++) { const o = add(new THREE.OctahedronGeometry(0.011, 0), k % 2 ? N : P, 0, hg.min.y - 0.007 - (k % 2) * 0.003, mz + L * 0.2 + k * 0.024, 0.5, 0, 0); o.scale.set(0.35, 1, 1.6); }
      both(sx => { const o = add(new THREE.OctahedronGeometry(0.012, 0), N, sx * (bdw + 0.002), mid(bd) - 0.006, mz + L * 0.6); o.scale.set(0.25, 0.8, 2.4); });
    }
    if (s.model === 'shroud') { // espejo: funda pulida del cañón, freno de boca con lumbreras y filetes dorados en el cajón
      const len = Math.max(0.04, Math.min(L * 0.2, hg.isEmpty() ? 0.08 : (mz + L * 0.18) - mz + 0.02)); tube(rb + 0.003, rb + 0.003, len, mz + len / 2 + 0.012, P, 20);
      tube(rb + 0.0055, rb + 0.0055, 0.022, mz + 0.008, M2, 20); both(sx => box(0.004, 0.004, 0.012, sx * (rb + 0.005), my, mz + 0.008, D2));
      both(sx => { box(0.0012, 0.0035, L * 0.34, sx * (bdw + 0.0008), mid(bd), mz + L * 0.62, N); box(0.0012, 0.0025, L * 0.2, sx * (hgw + 0.0008), mid(hg) - 0.004, mz + L * 0.3, N); });
    }
    if (s.model === 'wave') { // marea: cresta de coral en la boca, aleta de ola bajo el guardamanos, rayas de agua y burbujas en la culata
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; if (Math.sin(a) > 0.55) continue; add(new THREE.ConeGeometry(0.0045, 0.026, 5), k % 2 ? N : P, Math.cos(a) * (rb + 0.003), my + Math.sin(a) * (rb + 0.003), mz + 0.006, -Math.PI / 2); }
      for (let k = 0; k < 3; k++) box(0.003, 0.016 - k * 0.003, 0.05, 0, hg.min.y - 0.006 - k * 0.006, mz + L * 0.22 + k * 0.03, k % 2 ? N : P, -0.35);
      both(sx => { for (let k = 0; k < 4; k++) box(0.0012, 0.003, 0.045, sx * (bdw + 0.0008), mid(bd) - 0.01 + k * 0.006, mz + L * 0.55 + Math.sin(k * 1.3) * 0.01, k % 2 ? N : P, 0, 0, 0.0); });
      for (let k = 0; k < 6; k++) add(new THREE.SphereGeometry(0.0028 + (k % 3) * 0.0016, 8, 6), N, -(skw + 0.003), mid(sk) - 0.012 + k * 0.006, z1 - 0.03 - k * 0.011);
    }
    if (s.model === 'dragon') { // dragón: cabeza alrededor y por debajo de la boca (mandíbula, mejillas, ojos, cuernos y colmillos), escamas y cola
      const hz = mz + 0.02; box(rb * 2 + 0.012, 0.009, 0.05, 0, my - rb - 0.008, hz, P, 0.1); box(rb * 2 + 0.004, 0.004, 0.044, 0, my - rb - 0.0015, hz + 0.002, D2);
      for (let k = 0; k < 4; k++) add(new THREE.ConeGeometry(0.0022, 0.009, 4), M2, (k - 1.5) * 0.006, my - rb - 0.003, hz - 0.024, -Math.PI / 2 + 0.6);
      both(sx => { box(0.006, rb * 2 + 0.006, 0.05, sx * (rb + 0.005), my - 0.002, hz + 0.004, P, 0, sx * 0.08); const eye = box(0.0035, 0.004, 0.007, sx * (rb + 0.0085), my + rb * 0.35, hz - 0.006, N); eye.rotation.y = sx * 0.3;
        box(0.004, 0.006, 0.06, sx * (rb + 0.007), my - 0.004, hz + 0.05, D2, -0.35, sx * 0.18); });
      both(sx => { for (let k = 0; k < 7; k++) box(0.0016, 0.009, 0.016, sx * (bdw + 0.0012), mid(bd) - 0.004 - (k % 2) * 0.005, mz + L * 0.48 + k * 0.022, k % 2 ? N : P, 0, 0, sx * 0.15); });
      box(0.004, 0.05, 0.04, 0, sk.min.y - 0.012, z1 - 0.045, P, 0.6); box(0.0045, 0.018, 0.022, 0, sk.min.y - 0.034, z1 - 0.03, N, 0.6);
    }
    if (s.model === 'cenit') { // cénit: anillo de energía flotando alrededor del cañón, cristal bajo el guardamanos, aletas en la culata y vetas de luz
      const ring = add(new THREE.TorusGeometry(rb + 0.014, 0.0028, 8, 36), N, 0, my, mz + Math.min(0.06, L * 0.12)); ring.name = 'cring';
      const cr = add(new THREE.OctahedronGeometry(0.014, 0), N, 0, hg.min.y - 0.02, mz + L * 0.3); cr.scale.set(0.7, 1.4, 0.7); cr.name = 'ccrys';
      both(sx => { box(0.003, 0.03, 0.06, sx * (skw + 0.003), mid(sk) - 0.004, z1 - 0.05, P, 0.35, sx * 0.15); box(0.0012, 0.003, L * 0.42, sx * (bdw + 0.0008), mid(bd) - 0.006, mz + L * 0.55, N); box(0.0012, 0.003, L * 0.18, sx * (hgw + 0.0008), mid(hg), mz + L * 0.28, N); });
    }
    g.add(G); return G;
  },
  _modT: {},
  // ninguna pieza puede tapar la línea de mira: lo que entra en el pasillo de la mira se encoge (si rodea el cañón) o baja
  clearSight(T, u) {
    const sy = u.sightY; if (sy === undefined) return; const top = sy - 0.016, b = new THREE.Box3(), c = new THREE.Vector3(); T.updateMatrixWorld(true);
    for (const o of T.children) {
      b.setFromObject(o); if (b.max.y <= top || b.min.x > 0.018 || b.max.x < -0.018) continue; b.getCenter(c); const h = b.max.y - c.y;
      if (Math.abs(c.x) < 0.01 && h > 0 && c.y < top) o.scale.multiplyScalar(Math.max(0.45, (top - c.y) / h));
      o.updateMatrixWorld(true); b.setFromObject(o); if (b.max.y > top) { o.position.y -= b.max.y - top; o.updateMatrixWorld(true); }
    }
  },
  // ---------- llaveros (cuelgan del lado izquierdo, al final del cajón) ----------
  charm(id) {
    const c = D.charmById[id]; if (!c) return null; this._charmT = this._charmT || {}; if (this._charmT[id]) return this._charmT[id].clone(); const g = new THREE.Group(), piv = new THREE.Group(); piv.name = 'piv'; g.add(piv);
    const col = LC(c.c), M = Toon.mat({ color: col }), Gl = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.9), toneMapped: false }), Dk = Toon.mat({ color: LC('#24262c') });
    const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (sx) o.scale.set(sx, sy || sx, sz || sx); piv.add(o); return o; };
    add(new THREE.CylinderGeometry(0.0009, 0.0009, 0.022, 4), Dk, 0, -0.011, 0); add(new THREE.TorusGeometry(0.003, 0.0009, 5, 10), Dk, 0, -0.002, 0);
    const y = -0.03, S = 0.011;
    switch (c.shape) {
      case 'lantern': add(new THREE.SphereGeometry(S, 10, 8), Gl, 0, y, 0, 1, 1.25, 1); add(new THREE.CylinderGeometry(S * 0.55, S * 0.55, S * 0.3, 10), Dk, 0, y + S * 1.25, 0); add(new THREE.CylinderGeometry(S * 0.55, S * 0.55, S * 0.3, 10), Dk, 0, y - S * 1.25, 0); break;
      case 'cube': add(new THREE.BoxGeometry(S * 1.5, S * 1.5, S * 1.5), Gl, 0, y, 0).rotation.set(0.6, 0.7, 0); break;
      case 'bullet': add(new THREE.CylinderGeometry(S * 0.45, S * 0.45, S * 1.6, 10), M, 0, y, 0); add(new THREE.ConeGeometry(S * 0.45, S * 0.9, 10), M, 0, y - S * 1.25, 0).rotation.x = Math.PI; break;
      case 'fish': add(new THREE.SphereGeometry(S, 10, 8), M, 0, y, 0, 1.5, 0.8, 0.6); add(new THREE.ConeGeometry(S * 0.7, S, 4), Gl, -S * 1.8, y, 0).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(S * 0.18, 6, 5), Dk, S * 0.9, y + S * 0.25, S * 0.4); break;
      case 'pearl': add(new THREE.SphereGeometry(S, 14, 10), Gl, 0, y, 0); add(new THREE.TorusGeometry(S * 1.2, S * 0.12, 6, 18), M, 0, y, 0).rotation.x = 1.2; break;
      case 'halo': add(new THREE.TorusGeometry(S, S * 0.18, 6, 22), Gl, 0, y, 0); add(new THREE.OctahedronGeometry(S * 0.55, 0), M, 0, y, 0); break;
      case 'nut': add(new THREE.CylinderGeometry(S, S, S * 0.7, 6), M, 0, y, 0).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(S * 0.45, S * 0.45, S * 0.75, 10), Dk, 0, y, 0).rotation.x = Math.PI / 2; break;
      case 'dice': add(new THREE.BoxGeometry(S * 1.5, S * 1.5, S * 1.5), M, 0, y, 0).rotation.set(0.3, 0.5, 0.2); for (const [dx, dy] of [[-0.4, 0.4], [0.4, -0.4], [0, 0]]) add(new THREE.SphereGeometry(S * 0.16, 5, 4), Dk, dx * S, y + dy * S, S * 0.78); break;
      case 'cat': add(new THREE.SphereGeometry(S, 10, 8), M, 0, y, 0, 1, 0.95, 0.85); for (const sx of [-1, 1]) add(new THREE.ConeGeometry(S * 0.35, S * 0.6, 4), M, sx * S * 0.55, y + S * 0.95, 0); add(new THREE.BoxGeometry(S * 0.25, S * 0.9, S * 0.2), LC ? Gl : M, S * 1.15, y + S * 0.4, 0).rotation.z = -0.6; break;
      default: { const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? S * 0.45 : S * 1.1; k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } add(new THREE.ExtrudeGeometry(st, { depth: S * 0.4, bevelEnabled: false }), Gl, 0, y, -S * 0.2); }
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.shared = o.userData.sharedGeo = true; } }); this._charmT[id] = g; return g.clone();
  },
  attachCharm(g, wid) {
    const id = this.charmOf(wid); if (!id) return; const ch = this.charm(id); if (!ch) return; const bb = new THREE.Box3().setFromObject(g), u = g.userData;
    ch.position.set(bb.min.x - 0.004, Math.min((u.sightY || bb.max.y) - 0.035, bb.max.y - 0.03), bb.max.z - Math.min(0.09, (bb.max.z - bb.min.z) * 0.25)); ch.name = 'charm'; g.add(ch); u.charm = ch;
  },
};
{ // el arma sale con su aspecto: materiales especiales, piezas, variante y llavero
  const mk0 = GUN.make.bind(GUN);
  GUN.make = function (wid, skin, lo) {
    if (Skins.set(skin) && !camoFor(wid, skin)) skin = 'base'; const s = Skins.set(skin);
    const g = mk0(wid, skin, lo); g.userData.skin = skin; g.userData.wid = wid; if (!s) { if (!lo) Skins.attachCharm(g, wid); return g; }
    const v = Skins.variant(skin), M = Skins.mats(skin, v);
    if (M) g.traverse(o => { if (o.isMesh && o.userData.slot && M[o.userData.slot]) o.material = M[o.userData.slot]; });
    if (s.model) { // las piezas se hacen una vez por arma, aspecto y variante y luego se clonan (comparten geometría y material)
      const key = wid + '|' + skin + '|' + v + (lo ? '|lo' : ''); let T = Skins._modT[key];
      if (!T) { T = Skins.mods(g, s, M || { a: g.children.find(o => o.userData.slot === 'a').material, glow: ARMS.mat(s.c[2], 'neon') }); g.remove(T); Skins.clearSight(T, g.userData); T.traverse(o => { if (o.isMesh) o.userData.shared = o.userData.sharedGeo = true; }); Skins._modT[key] = T; }
      const G = T.clone(); G.traverse(o => { if (o.isMesh) o.castShadow = !lo; }); g.add(G);
    }
    if (!lo) Skins.attachCharm(g, wid); g.userData.glow = M && M.glow; return g;
  };
  // la variante cambia los colores de la librea pintada (Común y Rara) y de las colecciones sin material especial
  const lv0 = GUN.livery.bind(GUN);
  GUN.livery = function (wid, skin, c) {
    const s = Skins.set(skin); if (s) c = Skins.cols(skin); const k = wid + '|' + skin + (s ? '|' + Skins.variant(skin) : ''); if (this.tex[k]) return this.tex[k]; if (s) delete this.tex[wid + '|' + skin];
    const t = lv0(wid, skin, c); if (s || (D.camos[skin] && D.camos[skin].rar <= 1)) Skins.decals(t.image, wid, skin, c, s); t.needsUpdate = true; this.tex[k] = t; return t;
  };
  const col0 = ARMS.colors.bind(ARMS); ARMS.colors = function (wid, skin) { const s = Skins.set(skin); return s ? Skins.cols(skin) : col0(wid, skin); };
}
// calcomanías: logo del patrocinador, número de serie, katakana, banda de peligro y código de barras (Común/Rara y colecciones)
Skins.decals = function (cv, wid, skin, c, s) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, K = W / 512; let sd = 11; for (const ch of wid + skin) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const a = D.agents[(sd >>> 3) % D.agents.length], ink = '#140e1c', paper = '#f4ead5';
  if (s && s.decal === 'scrap') { // óxido, remaches y soldaduras
    for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(${120 + R() * 60 | 0},${60 + R() * 30 | 0},20,${0.25 + R() * 0.3})`; x.beginPath(); x.ellipse(R() * W, R() * H, (6 + R() * 18) * K, (3 + R() * 10) * K, R() * 3, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(30,24,20,.7)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(R() * W, R() < 0.5 ? 10 * K : H - 10 * K, 2.2 * K, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(255,170,60,.5)'; x.lineWidth = 1.5 * K; for (let i = 0; i < 4; i++) { const px = R() * W; x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(px + k * 4 * K, H * 0.45 + (k % 2 ? 3 : -3) * K); x.stroke(); }
  }
  // banda de peligro
  if (R() < 0.7 || s) { const px = W * (0.12 + R() * 0.2), w = 44 * K, h = 14 * K, py = H * 0.72; x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); x.fillStyle = '#f2c230'; x.fillRect(px, py, w, h); x.fillStyle = ink; for (let k = -2; k < 8; k++) { x.beginPath(); x.moveTo(px + k * 10 * K, py + h); x.lineTo(px + (k * 10 + 5) * K, py + h); x.lineTo(px + (k * 10 + 15) * K, py); x.lineTo(px + (k * 10 + 10) * K, py); x.fill(); } x.restore(); }
  // pegatina del patrocinador
  { const px = W * (0.52 + R() * 0.12), py = H * 0.5, r = 15 * K; x.fillStyle = ink; x.beginPath(); x.arc(px, py, r + 2.5 * K, 0, 7); x.fill(); x.fillStyle = '#' + new THREE.Color(a.col).getHexString(); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.fillStyle = paper; x.font = `bold ${15 * K}px "Bebas Neue",Impact,Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(a.short[0], px, py + K); }
  // número de serie y katakana
  x.font = `bold ${16 * K}px "Bebas Neue",Impact,Arial`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = 'rgba(244,234,213,.85)'; x.fillText((s ? s.id.slice(0, 3).toUpperCase() : 'NK') + '-' + String(10 + (sd % 89)).padStart(2, '0'), W * 0.76, H * 0.36);
  if (s && s.kana) { x.font = `900 ${13 * K}px "Noto Sans JP",sans-serif`; x.fillStyle = c[2]; x.fillText(s.kana, W * 0.3, H * 0.3); }
  // código de barras
  x.fillStyle = 'rgba(20,14,28,.75)'; for (let i = 0, px = W * 0.86; i < 14; i++) { const w = (1 + (R() * 3 | 0)) * K; x.fillRect(px, H * 0.62, w, 12 * K); px += w + (1 + (R() * 2 | 0)) * K; }
};
// el cuchillo de una colección usa su material especial (mango y hoja) y su color de luz
{ const bk = Blade.make; Blade.make = function (skin) {
    const g = bk(skin), ks = D.knives.find(k => k.id === skin), s = ks && ks.set && D.skinSetById[ks.set]; if (!s) return g;
    const M = Skins.mats(skin, 0) || {}, glow = M.glow || ARMS.mat(s.c[2], 'neon');
    g.traverse(o => { if (!o.isMesh) return; const sl = o.userData.slot; if ((sl === 'a' || sl === 'm') && M.a) o.material = sl === 'a' ? M.a : (M.m || M.b || M.a); if (sl === 'n') o.material = glow; });
    g.userData.glow = s.c[2]; g.userData.skin = skin; return g;
  }; }

// ---------- efectos: fogonazo propio, trazadoras, sonido, inspección, baja, finisher y brillo reactivo ----------
Object.assign(Skins, {
  tex: {},
  sprite(kind) {
    if (this.tex[kind]) return this.tex[kind]; const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), c = S / 2; x.strokeStyle = x.fillStyle = '#fff';
    if (kind === 'ring') { x.lineWidth = 10; x.beginPath(); x.arc(c, c, S * 0.38, 0, 7); x.stroke(); }
    else if (kind === 'hex') { x.lineWidth = 8; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(c + Math.cos(a) * S * 0.4, c + Math.sin(a) * S * 0.4); } x.stroke(); }
    else if (kind === 'star') { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = k % 2 ? S * 0.08 : S * 0.48; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.fill(); }
    else if (kind === 'bubble') { x.lineWidth = 6; x.beginPath(); x.arc(c, c, S * 0.36, 0, 7); x.stroke(); x.beginPath(); x.arc(c - S * 0.12, c - S * 0.12, S * 0.08, 0, 7); x.fill(); }
    else if (kind === 'flame') { x.beginPath(); x.moveTo(c, S * 0.05); x.quadraticCurveTo(S * 0.92, S * 0.55, c, S * 0.95); x.quadraticCurveTo(S * 0.08, S * 0.55, c, S * 0.05); x.fill(); }
    else { const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
    const t = new THREE.CanvasTexture(cv); return (this.tex[kind] = t);
  },
  FXK: { dragon: ['flame', 'star', 'ring'], marea: ['bubble', 'ring', 'bubble'], cenit: ['hex', 'ring', 'star'] },
  _pool: [],
  // partículas de efecto (planos aditivos mirando a la cámara) en la escena que se pida: vista en primera persona, escenario del menú o el mundo
  camOf(sc) { return sc === VM.scene ? VM.cam : sc === Stage.scene ? Stage.cam : Game.cam; },
  spawn(sc, kind, col, x, y, z, size, life, vx, vy, vz, grow) {
    let p = null; for (const q of this._pool) if (!q.visible) { p = q; break; }
    if (!p) { if (this._pool.length >= 220) p = this._pool.reduce((a, q) => (q.userData.fx.t / q.userData.fx.life > a.userData.fx.t / a.userData.fx.life ? q : a)); else { p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); p.frustumCulled = false; p.userData.fx = { t: 0, life: 1 }; this._pool.push(p); } }
    if (p.parent !== sc) sc.add(p); p.material.map = this.sprite(kind); p.material.color.copy(col); p.material.needsUpdate = true; p.position.set(x, y, z); p.scale.setScalar(size); p.visible = true; p.renderOrder = 20;
    p.userData.fx = { t: 0, life, vx: vx || 0, vy: vy || 0, vz: vz || 0, s0: size, grow: grow || 1.6, sc }; return p;
  },
  fxUpdate(dt) {
    for (const p of this._pool) { if (!p.visible) continue; const f = p.userData.fx; f.t += dt; const k = f.t / f.life; if (k >= 1) { p.visible = false; continue; }
      p.position.x += f.vx * dt; p.position.y += f.vy * dt; p.position.z += f.vz * dt; f.vy -= dt * 0.4 * (f.s0 < 0.05 ? 1 : 0); p.scale.setScalar(f.s0 * (1 + (f.grow - 1) * k)); p.material.opacity = 1 - k * k; const c = this.camOf(f.sc); if (c) p.quaternion.copy(c.quaternion); }
  },
  // fogonazo en la boca del cañón: se calcula en coordenadas de la escena del arma (sirve en la vista en primera persona y en el arsenal)
  flash(model, fx) {
    const u = model.userData, K = this.FXK[fx] || this.FXK.cenit, col = (u.glow && u.glow.color ? u.glow.color.clone() : new THREE.Color(2, 2, 2)); let sc = model; while (sc.parent) sc = sc.parent;
    model.updateMatrixWorld(true); const o = model.localToWorld(new THREE.Vector3(0, u.muzzleY || 0.02, (u.muzzleZ || -0.4) - 0.03)), f = new THREE.Vector3(0, 0, -1).transformDirection(model.matrixWorld), s = model.getWorldScale(new THREE.Vector3()).x;
    const up = new THREE.Vector3(0, 1, 0).transformDirection(model.matrixWorld), sd = new THREE.Vector3(1, 0, 0).transformDirection(model.matrixWorld);
    this.spawn(sc, K[0], col, o.x, o.y, o.z, 0.09 * s, 0.09, f.x * 0.6 * s, f.y * 0.6 * s, f.z * 0.6 * s, 2.2);
    this.spawn(sc, K[1], col, o.x + f.x * 0.01 * s, o.y + f.y * 0.01 * s, o.z + f.z * 0.01 * s, 0.05 * s, 0.12, 0, 0, 0, 3.4);
    for (let i = 0; i < 4; i++) { const a = rnd(-0.4, 0.4), b = rnd(-0.1, 0.5), w = rnd(0.6, 1.4); this.spawn(sc, K[2], col, o.x, o.y, o.z, 0.016 * s, 0.22 + Math.random() * 0.1, (f.x * w + sd.x * a + up.x * b) * s, (f.y * w + sd.y * a + up.y * b) * s, (f.z * w + sd.z * a + up.z * b) * s, 0.6); }
  },
  sound(fx) {
    if (!Snd.ctx) return;
    if (fx === 'dragon') { Snd.tone(110, 55, 0.22, 0.12, 'sawtooth'); Snd.noise(0.12, 2600, 900, 0.06, 0, 'bandpass'); }
    else if (fx === 'marea') { Snd.tone(520, 1400, 0.08, 0.08, 'sine'); Snd.tone(780, 1900, 0.06, 0.05, 'sine', 0, 0.04); Snd.noise(0.16, 1800, 600, 0.05, 0, 'highpass'); }
    else if (fx === 'cenit') { Snd.tone(880, 860, 0.14, 0.06, 'triangle'); Snd.tone(1320, 1300, 0.14, 0.05, 'triangle'); Snd.tone(1760, 2400, 0.1, 0.03, 'sine', 0, 0.02); }
  },
  // cuál es el aspecto del arma que lleva el jugador
  plSkin() { const sl = Pl && Pl.slot && Pl.slot(); if (!sl || !sl.wid || (Pl.hand && Pl.hand !== 'gun')) return null; const w = P.weapons[sl.wid]; return w && w.camo !== 'base' ? w.camo : null; },
  // efecto de baja: hexágono y anillo de luz sobre el caído y chispas (sc y k: escena y escala, para verlo también en el arsenal)
  killFx(x, y, z, col, big, sc, k) {
    sc = sc || G.scene; k = k || 1; const c = new THREE.Color(col).multiplyScalar(2);
    this.spawn(sc, 'hex', c, x, y + k, z, (big ? 2.6 : 1.4) * k, big ? 1.2 : 0.7, 0, 0.4 * k, 0, 2.6); this.spawn(sc, 'ring', c, x, y + k, z, (big ? 1.8 : 1) * k, big ? 1.0 : 0.6, 0, 0.2 * k, 0, 3);
    for (let i = 0; i < (big ? 18 : 9); i++) this.spawn(sc, i % 2 ? 'star' : 'hex', c, x + rnd(-0.4, 0.4) * k, y + (0.6 + Math.random()) * k, z + rnd(-0.4, 0.4) * k, 0.18 * k, 0.8 + Math.random() * 0.5, rnd(-1.5, 1.5) * k, (1.5 + Math.random() * 2) * k, rnd(-1.5, 1.5) * k, 0.5);
    Snd.tone(1320, 2640, 0.18, 0.07, 'triangle'); Snd.tone(990, 1980, 0.22, 0.05, 'sine', 0, 0.05);
  },
  // finisher: columna de luz, emblema enorme girando sobre el caído y onda expansiva
  finisher(x, y, z, col, sc, k) {
    sc = sc || G.scene; k = k || 1; const c = new THREE.Color(col).multiplyScalar(2.4);
    if (!this.fin) { const g = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 14, 24, 1, true), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })), emb = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: this.sprite('hex'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
      beam.position.y = 7; g.add(beam); g.add(emb); g.userData = { beam, emb, t: 9 }; g.frustumCulled = false; this.fin = g; }
    const f = this.fin; if (f.parent !== sc) sc.add(f); f.position.set(x, y, z); f.scale.setScalar(k); f.visible = true; f.userData.t = 0; f.userData.beam.material.color.copy(c); f.userData.emb.material.color.copy(c);
    this.killFx(x, y, z, col, true, sc, k); Snd.tone(220, 880, 0.9, 0.12, 'sawtooth'); Snd.tone(440, 1760, 1.1, 0.08, 'triangle', 0, 0.15); Snd.noise(1.2, 3000, 300, 0.08, 0, 'bandpass'); if (sc === G.scene) G.shake = Math.max(G.shake || 0, 0.2);
  },
  finUpdate(dt) {
    const f = this.fin; if (!f || !f.visible) return; const u = f.userData; u.t += dt; const k = u.t / 2.6; if (k >= 1) { f.visible = false; return; }
    const up = Math.min(1, u.t / 0.35), out = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; u.beam.material.opacity = 0.55 * up * out; u.beam.scale.set(1 + k * 0.6, up, 1 + k * 0.6);
    u.emb.position.y = 1.2 + up * 2.6 + k * 0.8; u.emb.rotation.y = u.t * 3.2; u.emb.rotation.z = Math.sin(u.t * 2) * 0.2; u.emb.scale.setScalar(0.4 + up * 1.1); u.emb.material.opacity = out;
  },
});
{ // disparo del jugador: fogonazo, trazadora y sonido propios si el aspecto los tiene
  const vf = VM.fire; VM.fire = function (cls) {
    const r = vf.apply(this, arguments), sk = Skins.plSkin(), s = sk && Skins.set(sk);
    if (s && s.fx && Skins.fxOn(sk) && this.model) { Skins.flash(this.model, s.fx); Skins._snd = s.fx; } return r;
  };
  const ss = Snd.shot; Snd.shot = function (cls, dist, pan) { const r = ss.apply(this, arguments); if (!dist && Skins._snd) { Skins.sound(Skins._snd); Skins._snd = null; } return r; };
  const cs = Combat.shot; Combat.shot = function (sh) { const sk = sh === Pl ? Skins.plSkin() : null; Skins._tr = sk && Skins.fxOn(sk) ? sk : null; try { return cs.apply(this, arguments); } finally { Skins._tr = null; } };
  const tr = FX.tracer; FX.tracer = function () {
    const r = tr.apply(this, arguments), m = this.tracers[this.ti]; if (!m) return r; if (!m._mat0) m._mat0 = m.material;
    if (Skins._tr) { const c = Skins.cols(Skins._tr)[2], k = 'tr' + c; Skins._trm = Skins._trm || {}; if (!Skins._trm[k]) { Skins._trm[k] = m._mat0.clone(); Skins._trm[k].color = new THREE.Color(c).multiplyScalar(2.4); Skins._trm[k].toneMapped = false; } m.material = Skins._trm[k]; } else if (m.material !== m._mat0) m.material = m._mat0;
    return r;
  };
}
{ // inspección propia: voltereta, molinete o lanzamiento al aire (encima de la de siempre)
  const ins = ARM4.inspect; ARM4.inspect = function (m, dt) {
    if (!(VM.inspT >= 0)) VM.inspT = 0; const r = ins.apply(this, arguments); const sk = m && m.userData.skin, s = sk && Skins.set(sk); if (!s || !s.insp || !(VM.inspT > 0)) return r;
    Skins.inspPose(m, 2.4 - VM.inspT, s.insp); return r;
  };
}
// inspecciones propias (se suman a la de la clase): siempre giros sobre el eje del cañón para no meter el arma en la cámara
Skins.inspPose = function (m, t, kind, sc) {
  const e = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, bell = (a, b) => Math.sin(Math.PI * e(a, b));
  if (kind === 'spin') { // dragón: lo levanta, enseña la cabeza y lo hace rodar de un golpe de muñeca
    m.position.y += 0.02 * bell(0.3, 1.9); m.rotation.z += Math.PI * 2 * e(1.05, 1.55); this._boostT = Math.max(this._boostT, 0.9 * bell(0.95, 1.9));
  } else if (kind === 'twirl') { // marea: flota como bajo el agua, se balancea dos veces y suelta burbujas
    const w = bell(0.3, 2.2); m.position.y += 0.02 * w + 0.006 * Math.sin(t * 5) * w; m.rotation.z += 0.55 * Math.sin(t * 4.2) * w; this._boostT = Math.max(this._boostT, 0.55 * w);
    if (w > 0.2 && Math.random() < 0.35) { const u = m.userData; m.updateMatrixWorld(true); let S = m; while (S.parent) S = S.parent; const p = m.localToWorld(new THREE.Vector3(rnd(-0.02, 0.02), (u.muzzleY || 0.02) + 0.01, rnd(u.muzzleZ || -0.4, 0.05))), k = m.getWorldScale(new THREE.Vector3()).x; this.spawn(S, 'bubble', LC(this.cols(u.skin)[2]).multiplyScalar(1.6), p.x, p.y, p.z, 0.012 * k, 0.9, 0, 0.06 * k, 0, 1.4); }
  } else if (kind === 'cenit') { // cénit: sube, el anillo se acelera, carga energía y rueda entero
    const up = bell(0.35, 2.05); m.position.y += 0.025 * up; m.rotation.z += Math.PI * 2 * e(1.15, 1.75); this._boostT = Math.max(this._boostT, 1.3 * up);
    const ring = m.getObjectByName('cring'); if (ring) ring.rotation.z = t * (4 + 14 * up); const cr = m.getObjectByName('ccrys'); if (cr) cr.rotation.y = t * 5;
  }
};
Skins._boostT = 0;
{ // efecto de baja (Mítica nivel 3+) y finisher (nivel 4+): en la última baja de la ronda o, sin rondas, cada 5 bajas seguidas
  const k0 = Match.kill.bind(Match); Match.kill = function (v, k) {
    const r = k0.apply(Match, arguments);
    try { if (k === Pl && v && v !== Pl) { const sk = Skins.plSkin(), s = sk && Skins.set(sk); if (s && s.mythic) { const lv = Skins.level(sk), col = Skins.cols(sk)[2];
      const last = Tac.on ? G.soldiers.every(e => !e.alive || e.team === Pl.team) : (Pl.streak > 0 && Pl.streak % 5 === 0);
      if (lv >= 4 && last) Skins.finisher(v.pos.x, v.pos.y || 0, v.pos.z, col); else if (lv >= 3) Skins.killFx(v.pos.x, v.pos.y || 0, v.pos.z, col, false); } } } catch (e) { console.warn('skins kill', e); }
    return r;
  };
}
// el tiempo de los materiales, el brillo reactivo (bajas de la ronda) y las partículas avanzan en partida y en el menú
Skins.tick = function (dt) {
  dt = Math.min(0.1, dt || 0.016); this.U.t.value = performance.now() / 1000; const b = this.U.boost; if (!isFinite(b.value)) b.value = 0; b.value += ((isFinite(this._boostT) ? this._boostT : 0) - b.value) * Math.min(1, dt * 10); this._boostT = 0;
  this.fxUpdate(dt); this.finUpdate(dt);
};
{ const gr = Game.render.bind(Game); Game.render = function (dt) {
    const sk = Skins.plSkin(), s = sk && Skins.set(sk), heat = s && s.mythic ? Math.min(5, (Tac.on ? Pl.rk : Pl.streak) || 0) : 0;
    Skins.U.heat.value += (heat - Skins.U.heat.value) * Math.min(1, (dt || 0.016) * 4); Skins.tick(dt); return gr(dt);
  };
  const su = Stage.update; Stage.update = function (t) { const r = su.apply(this, arguments); if (G.state === 'menu') { const now = performance.now(); Skins.tick((now - (Skins._mt || now)) / 1000); Skins._mt = now; Skins.U.heat.value = Skins.previewHeat || 0; } return r; };
}
// el llavero se balancea con el movimiento del arma (péndulo simple)
{ const up = VM.update; if (up) VM.update = function (dt) { const r = up.apply(this, arguments); const ch = this.model && this.model.userData.charm; if (ch) Skins.swing(ch, dt, this.model); return r; }; }
// péndulo amortiguado: lo empujan el giro de la cámara, el movimiento del jugador y el vaivén del arma
Skins.swing = function (ch, dt, model) {
  dt = Math.min(0.05, Math.max(1e-3, dt || 0.016)); const piv = ch._piv || (ch._piv = ch.getObjectByName('piv')), u = ch._sw || (ch._sw = { ax: 0, az: 0, vx: 0, vz: 0 }); if (!piv) return;
  const wp = model.getWorldPosition(new THREE.Vector3()), mv = u.last ? wp.clone().sub(u.last).divideScalar(dt) : new THREE.Vector3(); u.last = wp;
  const yaw = Pl.yaw || 0, pit = Pl.pitch || 0, dy = u.ly === undefined ? 0 : Math.atan2(Math.sin(yaw - u.ly), Math.cos(yaw - u.ly)) / dt, dp = u.lp === undefined ? 0 : (pit - u.lp) / dt; u.ly = yaw; u.lp = pit;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), vf = -(Pl.vel.x * sy + Pl.vel.z * cy), vs = Pl.vel.x * cy - Pl.vel.z * sy, af = u.vf === undefined ? 0 : (vf - u.vf) / dt, as = u.vs === undefined ? 0 : (vs - u.vs) / dt; u.vf = vf; u.vs = vs;
  const fx = clamp(af * 0.02 + dp * 0.25 + mv.y * 6, -6, 6), fz = clamp(-as * 0.02 + dy * 0.35 - mv.x * 6, -6, 6);
  u.vx += (-u.ax * 70 - u.vx * 4.5 + fx * 4) * dt; u.vz += (-u.az * 70 - u.vz * 4.5 + fz * 4) * dt; u.ax = clamp(u.ax + u.vx * dt, -1, 1); u.az = clamp(u.az + u.vz * dt, -1, 1); piv.rotation.set(u.ax, 0, u.az);
};
// grafitis de las colecciones
{ const sd = Spray.draw.bind(Spray); Spray.draw = function (x, id, S) {
    const sp = D.sprays.find(q => q.id === id), s = sp && sp.set && D.skinSetById[sp.set]; if (!s) return sd(x, id, S);
    const c = S / 2, [c0, c1, c2] = s.c; x.lineJoin = x.lineCap = 'round';
    x.fillStyle = c2; x.strokeStyle = '#140e1c'; x.lineWidth = S * 0.05;
    const star = (r0, r1, n) => { x.beginPath(); for (let k = 0; k < n * 2; k++) { const a = -Math.PI / 2 + k * Math.PI / n, r = k % 2 ? r1 : r0; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.closePath(); };
    if (s.id === 'farolillo') { x.fillStyle = c0; x.beginPath(); x.ellipse(c, c, S * 0.26, S * 0.32, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#140e1c'; x.fillRect(c - S * 0.15, c - S * 0.4, S * 0.3, S * 0.08); x.fillRect(c - S * 0.15, c + S * 0.32, S * 0.3, S * 0.08); x.fillStyle = c2; x.font = `900 ${S * 0.3}px "Noto Sans JP",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('灯', c, c + S * 0.02); }
    else if (s.id === 'dragon') { x.fillStyle = c2; x.beginPath(); x.moveTo(c - S * 0.36, c + S * 0.2); x.quadraticCurveTo(c - S * 0.1, c - S * 0.45, c + S * 0.32, c - S * 0.18); x.lineTo(c + S * 0.12, c - S * 0.05); x.quadraticCurveTo(c + S * 0.3, c + S * 0.2, c - S * 0.1, c + S * 0.36); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(c + S * 0.14, c - S * 0.18, S * 0.04, 0, 7); x.fill(); }
    else if (s.id === 'marea') { x.strokeStyle = c2; x.lineWidth = S * 0.07; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(S * 0.12, c + k * S * 0.14 - S * 0.1); x.quadraticCurveTo(S * 0.3, c - S * 0.2 + k * S * 0.14, c, c + k * S * 0.14 - S * 0.1); x.quadraticCurveTo(S * 0.7, c + k * S * 0.14, S * 0.88, c - S * 0.16 + k * S * 0.14); x.stroke(); } }
    else if (s.id === 'cenit') { x.strokeStyle = c2; x.lineWidth = S * 0.06; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(c + Math.cos(a) * S * 0.36, c + Math.sin(a) * S * 0.36); } x.stroke(); x.fillStyle = c2; star(S * 0.22, S * 0.08, 4); x.fill(); }
    else if (s.id === 'prisma') { const g = x.createLinearGradient(S * 0.2, S * 0.2, S * 0.8, S * 0.8); ['#ff5ab6', '#ffd85a', '#5affc8', '#5ab8ff'].forEach((q, i) => g.addColorStop(i / 3, q)); x.fillStyle = g; x.beginPath(); x.moveTo(c, S * 0.12); x.lineTo(S * 0.86, S * 0.8); x.lineTo(S * 0.14, S * 0.8); x.closePath(); x.fill(); x.stroke(); }
    else if (s.id === 'espejo') { x.fillStyle = '#dfe6ee'; star(S * 0.4, S * 0.16, 4); x.fill(); x.stroke(); x.fillStyle = '#fff'; star(S * 0.16, S * 0.06, 4); x.fill(); }
    else { x.fillStyle = c0; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(c + Math.cos(a) * S * 0.36, c + Math.sin(a) * S * 0.36); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#2c2622'; x.beginPath(); x.arc(c, c, S * 0.15, 0, 7); x.fill(); }
  }; }
// la colección de siempre deja de listar aspectos de otras armas o de cuchillos
{ const co = Prog.camoOwned.bind(Prog); Prog.camoOwned = function (wid, cid) { const c = D.camos[cid]; if (!c || c.knifeOnly) return false; if (c.set) return camoFor(wid, cid) && P.owned.camos.includes(cid); return P.owned.camos.includes(cid) || co(wid, cid); }; }
// atuendos: el patrocinador manda en los colores; cada atuendo cambia chaqueta, pantalón, armadura, guantes, casco, tiras y luces
{ const p0 = OPR.pal.bind(OPR); OPR.pal = function (aid, team, outfit, rim) {
    const p = p0(aid, team, 0, rim), L = D.outfitsBy[p.aid] || [], i = typeof outfit === 'number' ? outfit % Math.max(1, L.length) : 0, o = L[i];
    if (o && o.j) { const c = p.cols; c[0] = o.j; c[1] = o.p; c[2] = o.a; c[3] = o.a2; c[4] = o.g; c[5] = o.b; c[7] = o.h; c[9] = o.s; c[10] = o.ne; }
    p.outfit = i; return p;
  };
  // el personaje del jugador (menú, portada, arsenal) lleva el atuendo elegido para su patrocinador, también al cambiar de patrocinador
  const rp = Rig.palFor; Rig.palFor = function (opId, rim) { const p = rp.call(this, opId, rim); p.outfit = Skins.outfitOf(p.aid); p.me = 1; return p; };
  const mk = Rig.make; Rig.make = function (pal) { const r = mk.apply(this, arguments); if (r && pal && pal.me) r.me = 1; return r; };
  const rpl = Rig.repal; Rig.repal = function (r, aid) { if (r && r.me && r.pal) r.pal.outfit = Skins.outfitOf(aid); return rpl.apply(this, arguments); };
}
