/* ===== Mundo: mapa, materiales, cielo, colisiones, rayos y navegación ===== */
const LC = hex => new THREE.Color(hex).convertSRGBToLinear();
const lin = v => Math.pow(v, 2.2);
function addBox(b, cx, cy, cz, w, h, d, col, noAO) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2, T = 2;
  const r = ((col >> 16) & 255) / 255, g = ((col >> 8) & 255) / 255, bl = (col & 255) / 255, ao = noAO ? 1 : 0.8;
  const face = (v, n, su, sv, top) => {
    const base = b.p.length / 3;
    for (let k = 0; k < 4; k++) { const s = top ? 1 : (k < 2 ? ao : 1); b.p.push(v[k][0], v[k][1], v[k][2]); b.n.push(n[0], n[1], n[2]); b.c.push(lin(r) * s, lin(g) * s, lin(bl) * s); }
    b.u.push(0, 0, su / T, 0, su / T, sv / T, 0, sv / T);
    b.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], d, h);
  face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], d, h);
  face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], w, d, true);
  face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], w, h);
  face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], w, h);
}
function canvasTex(size, draw, repeat, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8; if (srgb !== false) t.encoding = THREE.sRGBEncoding; return t;
}
// textura de color + mapa de normales procedurales para un tipo de superficie
function surfTex(kind) {
  const S = 128, H = new Float32Array(S * S), V = new Float32Array(S * S); let seed = kind.length * 977 + kind.charCodeAt(0) * 131;
  const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let h = 0.5, v = 0.84 + R() * 0.12;
    if (kind === 'cont') { h = 0.5 + 0.5 * Math.cos(i / 16 * 6.2832); v *= 0.82 + 0.18 * h; if (j < 4 || j > S - 5) { h = 1.2; v *= 0.72; } if (R() < 0.006) v *= 0.6; }
    else if (kind === 'wood') { const pl = j % 32, row = j >> 5; h = pl < 2 ? 0 : 0.6 + 0.12 * Math.sin(i * 0.33 + row * 2.1) + R() * 0.1; v *= pl < 2 ? 0.5 : 0.8 + 0.16 * Math.sin(i * 0.19 + row * 1.7); if (i < 6 || i > S - 7 || j < 6 || j > S - 7) { h = 1.1; v *= 0.78; } }
    else if (kind === 'ground') { h = 0.5 + R() * 0.5; v = 0.74 + R() * 0.26; if ((i % 64 < 1) || (j % 64 < 1)) { h = 0; v *= 0.7; } }
    else { h = 0.5 + R() * 0.16; if (i < 2 || j < 2) { h = 0; v *= 0.55; } if (j % 64 === 30) { h = 0.2; v *= 0.8; } }
    H[j * S + i] = h; V[j * S + i] = v;
  }
  const mk = fill => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S); fill(im.data); x.putImageData(im, 0, 0); return [c, x]; };
  const [cc, cx] = mk(d => { for (let k = 0; k < S * S; k++) { const g = Math.min(255, V[k] * 255) | 0; d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = g; d[k * 4 + 3] = 255; } });
  if (kind !== 'wood') for (let k = 0; k < 7; k++) { const g = cx.createRadialGradient(0, 0, 1, 0, 0, 26); g.addColorStop(0, 'rgba(0,0,0,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.save(); cx.translate(R() * S, R() * S); cx.scale(1, 1.6 + R()); cx.fillStyle = g; cx.fillRect(-30, -30, 60, 60); cx.restore(); }
  const str = kind === 'cont' ? 2.4 : kind === 'wood' ? 2.6 : kind === 'ground' ? 1.3 : 1.6;
  const [nc] = mk(d => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = H[j * S + (i + 1) % S] - H[j * S + (i + S - 1) % S], b = H[((j + 1) % S) * S + i] - H[((j + S - 1) % S) * S + i]; let nx = -a * str, ny = b * str, nz = 1; const l = Math.hypot(nx, ny, nz); const k = (j * S + i) * 4; d[k] = (nx / l * 0.5 + 0.5) * 255; d[k + 1] = (ny / l * 0.5 + 0.5) * 255; d[k + 2] = (nz / l * 0.5 + 0.5) * 255; d[k + 3] = 255; } });
  const t = c => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; return x; };
  const map = t(cc); map.encoding = THREE.sRGBEncoding; return { map, normalMap: t(nc) };
}
const World = {
  boxes: [], grid: null, gw: 0, gh: 0, ox: 0, oz: 0, group: null, map: null, mats: null, sky: null, env: null, hitN: [0, 1, 0],
  // superficies escaneadas (Megascans del usuario) por ambientación: color con oclusión, normal y rugosidad
  THEMES: {
    // paletas vivas de cómic: muro (dos tonos), remate, coberturas, plataformas, suelo y neón
    zoco: { wall: 'plaster', trim: 'plaster', low: 'brick', plat: 'tile', ground: 'sand', tw: 0xeedcbc, tw2: 0xe0c49c, tt: 0xb8664c, tl: 0xd2b48c, tp: 0xd9c29c, gt: 0xd8c3a2, neon: 0xffb347 },
    refineria: { wall: 'panel', trim: 'stripe', low: 'panel', plat: 'tile', ground: 'tile', tw: 0xd2dbe4, tw2: 0xb4c3d3, tt: 0x2f8f8a, tl: 0x8f9cab, tp: 0xa3b0bf, gt: 0x9aa3ac, neon: 0x5ef0ff },
    astillero: { wall: 'panel', trim: 'plaster', low: 'brick', plat: 'metal', ground: 'asphalt', tw: 0xf1e5c9, tw2: 0xe8d6b2, tt: 0x2f6394, tl: 0xdcb58a, tp: 0xc7cfd7, gt: 0xa8a39b, neon: 0xff8a3d },
    estacion: { wall: 'panel', trim: 'stripe', low: 'panel', plat: 'tile', ground: 'tile', tw: 0xe3e8ed, tw2: 0xcfd9e2, tt: 0xe0b12a, tl: 0x8f9cab, tp: 0xb9b4aa, gt: 0xa7adb3, neon: 0x5ef0ff },
  },
  texCache: {},
  tex(name, rep) {
    const k = name + rep; if (this.texCache[k]) return this.texCache[k]; const L = this.loader || (this.loader = new THREE.TextureLoader());
    // mientras carga, un píxel del color medio (y normal plana): nunca se ven superficies negras
    const ph = suf => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'), a = (typeof Look !== 'undefined' && Look.AVG[name]) || [0.25, 0.25, 0.25], g = v => Math.round(Math.pow(v, 1 / 2.2) * 255); x.fillStyle = suf === 'n' ? 'rgb(128,128,255)' : suf === 'r' ? 'rgb(230,230,230)' : `rgb(${g(a[0])},${g(a[1])},${g(a[2])})`; x.fillRect(0, 0, 1, 1); return c; };
    const ld = (suf, srgb) => { const t = L.load('assets/tex/' + name + '_' + suf + '.webp', () => { this.texLoaded = (this.texLoaded || 0) + 1; if (Game.renderer) Game.renderer.initTexture && Game.renderer.initTexture(t); if (Game.shadowDirty !== undefined) Game.shadowDirty = true; }); if (!t.image) { t.image = ph(suf); t.needsUpdate = true; } t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; t.repeat.set(rep, rep); return t; };
    return (this.texCache[k] = { map: ld('a', true), normalMap: ld('n'), roughnessMap: ld('r') });
  },
  // en el menú se van bajando las superficies escaneadas de todas las ambientaciones (así la partida arranca con todo listo)
  // texturas pintadas de la guía de estilo (se generan una vez, en segundos libres del menú)
  preload() { if (typeof ESTILO === 'undefined') return; for (const k of ['hormigon', 'enlucido', 'baldosa', 'asfalto', 'arena', 'ladrillo', 'metal', 'madera']) ESTILO.pintar(k); },
  // chapa ondulada de los contenedores: nervios verticales cada ~30 cm
  corrug() { if (this._cg) return this._cg; const t = this.tex('corrug', 1), o = {}; for (const k in t) { const x = o[k] = t[k]; x.center.set(0.5, 0.5); x.rotation = Math.PI / 2; x.repeat.set(0.3, 0.3); } return (this._cg = o); },
  matCache: {},
  themeMats(id) {
    if (typeof Look !== 'undefined') return Look.mats(id);
    if (this.matCache[id]) return this.matCache[id]; const th = this.THEMES[id] || this.THEMES.astillero;
    const mk = k => Toon.mat({ map: Paint.tex(k), vertexColors: true });
    return (this.matCache[id] = { wall: mk(th.wall), trim: mk(th.trim), low: mk(th.low), plat: mk(th.plat), cont: mk('metal'), wood: mk('panel'), neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(th.neon).multiplyScalar(1.6), toneMapped: false }) });
  },
  initMats() { this.gtex = surfTex('ground'); },
  kind(col, h) { return [C_.R, C_.B, C_.Gn, C_.O, C_.CA, C_.CB].includes(col) ? 'cont' : (col === C_.CR || col === C_.WD) ? 'wood' : (col === C_.LOW || h < 1.4) ? 'low' : 'wall'; },
  build(map, scene) {
    if (!this.mats) this.initMats();
    this.map = map; this.boxes = [];
    if (this.group) { scene.remove(this.group); this.group.traverse(o => { if (o.isInstancedMesh) { o.dispose && o.dispose(); if (o.geometry.userData.inst) o.geometry.dispose(); return; } if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); }
    for (const d of this._disp || []) d.dispose(); this._disp = [];
    const g = this.group = new THREE.Group(); scene.add(g);
    const W = map.size[0], Dp = map.size[1], wc = map.wall;
    const list = map.boxes.concat([[0, -Dp / 2 - 0.5, W + 2, 1, 6, wc], [0, Dp / 2 + 0.5, W + 2, 1, 6, wc], [-W / 2 - 0.5, 0, 1, Dp + 2, 6, wc], [W / 2 + 0.5, 0, 1, Dp + 2, 6, wc]]);
    const B = () => ({ p: [], n: [], u: [], c: [], i: [] }), bufs = { cont: B(), wood: B(), wall: B(), trim: B(), low: B(), conc: B(), plat: B(), neon: B() }, theme = this.THEMES[map.theme || map.id] || this.THEMES.astillero, mats = this.themeMats(map.theme || map.id);
    let vs = 7; const vr = () => { vs = (vs * 16807) % 2147483647; return vs / 2147483647; };
    // color de vértice casi blanco con pequeñas variaciones: la textura manda; los contenedores conservan su pintura
    const tint = (hex, k) => { const c = new THREE.Color(hex), f = 0.9 + vr() * 0.1 * k; return (Math.round(c.r * 255 * f) << 16) | (Math.round(c.g * 255 * f) << 8) | Math.round(c.b * 255 * f); };
    const dress = Dress.plan(map);
    list.forEach((b, idx) => {
      const cx = b[0], cz = b[1], w = b[2], d = b[3], h = b[4], col = b[5], y0 = b[6] || 0, hid = dress.hide.has(idx) || b[9] === 1;
      this.boxes.push({ x0: cx - w / 2, x1: cx + w / 2, y0, y1: y0 + h, z0: cz - d / 2, z1: cz + d / 2, prop: hid && b[9] !== 1, nodraw: b[9] === 1, walk: !!b[7], kd: b[7] ? 'plat' : this.kind(col, h), surf: b[8] || null });
      if (hid) return; const kd = b[7] ? 'plat' : this.kind(col, h), outer = idx >= map.boxes.length; if (outer && (map.open || (map.openE && idx === map.boxes.length + 3))) return;
      // color dominante de la zona (A cálido, B frío, medio neutro) para orientarse de un vistazo
      const zp = !outer && typeof ESTILO !== 'undefined' ? (map.zonaPal || ESTILO.pal.zona)[ESTILO.zona(map, cx, cz)] : null, cTW = zp ? zp.muro : theme.tw, cTW2 = zp ? zp.muro2 : theme.tw2, cTT = zp ? zp.remate : theme.tt, cTL = zp ? zp.bajo : theme.tl;
      if (kd === 'plat') { addBox(bufs.plat, cx, y0 + h / 2, cz, w, h, d, tint(theme.tp, 1)); addBox(bufs.trim, cx, y0 + h - 0.05, cz, w + 0.06, 0.1, d + 0.06, tint(theme.tt, 1), true); return; }
      if (kd === 'cont' || kd === 'wood') { addBox(bufs[kd], cx, y0 + h / 2, cz, w, h, d, col); return; }
      if (kd === 'low') { addBox(bufs.low, cx, y0 + h / 2, cz, w, h, d, tint(cTL, 1)); addBox(bufs.trim, cx, y0 + h + 0.06, cz, w + 0.12, 0.12, d + 0.12, tint(cTT, 1), true); return; }
      // muro sólido: zócalo, cuerpo y remate superior para que no parezca una caja
      const pl = Math.min(0.55, h * 0.12), cap = 0.22;
      addBox(bufs.trim, cx, y0 + pl / 2, cz, w + 0.08, pl, d + 0.08, tint(cTT, 1));
      addBox(bufs.wall, cx, y0 + pl + (h - pl - cap) / 2, cz, w, h - pl - cap, d, tint(vr() < 0.35 ? cTW2 : cTW, 1), true);
      if (!outer && h > 3 && w * d > 3 && vr() < 0.3) addBox(bufs.neon, cx, y0 + h * 0.78, cz, w + 0.1, 0.07, d + 0.1, 0xffffff, true);
      addBox(bufs.trim, cx, y0 + h - cap / 2, cz, w + 0.18, cap, d + 0.18, tint(cTT, 1), true);
      if (!outer && h > 3 && w * d > 4 && vr() < 0.5) { const hz = w > d; addBox(bufs.trim, cx, y0 + h * 0.62, cz, hz ? w + 0.06 : w + 0.06, 0.1, hz ? d + 0.06 : d + 0.06, tint(cTT, 1), true); }
    });
    for (const a of dress.add) this.boxes.push({ x0: a[0] - a[2] / 2, x1: a[0] + a[2] / 2, y0: 0, y1: a[4], z0: a[1] - a[3] / 2, z1: a[1] + a[3] / 2, prop: true, kd: 'prop' });
    for (const im of Instancer.build(dress.objs)) g.add(im);
    // decorado exterior sin colisión: edificios, pilas y grúas alrededor del mapa
    let seed = W * 131 + Dp * 17; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const dc = map.decor || [0x6f757d, 0x565c64, 0x7d848c];
    // ciudad alrededor: dos filas de edificios por lado, con franjas de ventanas, remates y equipos en la azotea
    const bTone = [theme.tw, theme.tw2, theme.tl], winC = 0x2a3340;
    for (let side = map.skyline ? 4 : 0; side < 4; side++) {
      const horiz = side < 2, len = horiz ? W + 90 : Dp + 90, sgn = side % 2 ? 1 : -1;
      for (let row = 0; row < 2; row++) {
        let t = -len / 2;
        while (t < len / 2) {
          const bw = 7 + R() * 12, bd = 7 + R() * 9, h = row ? 16 + R() * 26 : 7 + R() * 14, off = (horiz ? Dp : W) / 2 + 5 + row * 16 + bd / 2 + R() * 3;
          const x = horiz ? t + bw / 2 : sgn * off, z = horiz ? sgn * off : t + bw / 2, w = horiz ? bw : bd, d = horiz ? bd : bw, col = tint(bTone[(R() * 3) | 0], 1);
          addBox(bufs.wall, x, h / 2, z, w, h, d, col);
          for (let y = 3; y < h - 2; y += 3.2) addBox(bufs.trim, x, y, z, w + 0.06, 1.0, d + 0.06, winC, true);
          addBox(bufs.trim, x, h + 0.25, z, w + 0.3, 0.5, d + 0.3, tint(theme.tt, 1), true);
          if (R() < 0.6) addBox(bufs.low, x + (R() - 0.5) * w * 0.4, h + 1.1, z + (R() - 0.5) * d * 0.4, 2 + R() * 2, 1.6, 2 + R() * 2, tint(theme.tl, 1), true);
          if (R() < 0.25) addBox(bufs.trim, x, h + 3, z, 0.25, 5, 0.25, 0x3a3f46, true);
          t += bw + 1 + R() * 3;
        }
      }
    }
    if (map.crane) for (const sx of [-1, 1]) { const x = sx * (W / 2 + 9), z = -Dp / 2 - 7; addBox(bufs.cont, x - 3, 14, z, 1, 28, 1, 0xc9a227); addBox(bufs.cont, x + 3, 14, z, 1, 28, 1, 0xc9a227); addBox(bufs.cont, x, 28.5, z + 9, 8, 1.4, 30, 0xc9a227, true); addBox(bufs.cont, x, 25, z + 16, 2.6, 2.6, 6, C_.R, true); }
    for (const k in bufs) {
      const buf = bufs[k]; if (!buf.p.length) continue; const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.c, 3)); geo.setIndex(buf.i);
      const m = new THREE.Mesh(geo, mats[k] || mats.wall); m.castShadow = m.receiveShadow = true; m.userData.lk = mats[k] ? k : 'wall'; g.add(m);
    }
    // suelo con textura escaneada, teñido con la paleta y con la oclusión de contacto de muros y coberturas (texturas compartidas por todo el escenario)
    Look.aoCanvas(this.boxes, W, Dp); const themeId = map.theme || map.id;
    const gm = Look.ground(themeId, LC(theme.gt)); this._disp.push(gm);
    const gg = new THREE.PlaneGeometry(map.open ? W : W + 160, map.open ? Dp : Dp + 160, 1, 1), uv = gg.attributes.uv, ps = gg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 3, ps.getY(i) / 3);
    const ground = new THREE.Mesh(gg, gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.lkG = themeId; g.add(ground);
    // cielo, niebla, sol
    const top = map.skyTop || 0x3f78c8, hor = map.sky;
    const st = Look.sky(map);
    st.wrapT = THREE.ClampToEdgeWrapping; this._disp.push(st);
    const dome = this.sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 16), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; g.add(dome); this._disp.push(dome.material);
    const sd = new THREE.Vector3().fromArray(map.sunDir || [0.45, 0.8, 0.35]).normalize();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.softTex(), color: map.sun || 0xfff2d0, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, toneMapped: false })); this._disp.push(glow.material); glow.scale.set(90, 90, 1); glow.position.copy(sd).multiplyScalar(300); dome.add(glow);
    scene.background = LC(hor); scene.fog = new THREE.Fog(LC(hor), map.fogNear || 50, map.fogFar || 260);
    if (G.sun) {
      Look.lights(map, sd);
      const c = G.sun.shadow.camera; c.left = -W / 2 - 8; c.right = W / 2 + 8; c.top = Dp / 2 + 14; c.bottom = -Dp / 2 - 14; c.near = 10; c.far = 170; c.updateProjectionMatrix();

    }
    // mapa de entorno para reflejos del arma
    try { if (Game.renderer) { const es = new THREE.Scene(), d2 = new THREE.Mesh(dome.geometry, dome.material); es.add(d2); const gp = new THREE.Mesh(new THREE.CircleGeometry(320, 24), new THREE.MeshBasicMaterial({ color: LC(map.ground) })); this._disp.push(gp.geometry, gp.material); gp.rotation.x = -Math.PI / 2; gp.position.y = -4; es.add(gp); const pm = new THREE.PMREMGenerator(Game.renderer); const rt = pm.fromScene(es, 0.02); if (this.env) this.env.dispose(); this.env = rt; VM.scene.environment = rt.texture; G.scene.environment = rt.texture; pm.dispose(); } } catch (e) { /* sin reflejos */ }
    // rejilla de navegación
    this.gw = W; this.gh = Dp; this.ox = -W / 2; this.oz = -Dp / 2;
    // rejilla con altura del suelo por celda (plataformas y escaleras)
    this.grid = new Uint8Array(W * Dp); this.gH = new Float32Array(W * Dp);
    for (let j = 0; j < Dp; j++) for (let i = 0; i < W; i++) {
      const x = this.ox + i + 0.5, z = this.oz + j + 0.5; let h = 0;
      for (const b of this.boxes) if (b.walk && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 > h) h = b.y1;
      this.gH[j * W + i] = h;
      for (let q = 0; q < this.boxes.length; q++) { const b = this.boxes[q]; if (!(x > b.x0 - 0.42 && x < b.x1 + 0.42 && z > b.z0 - 0.42 && z < b.z1 + 0.42)) continue;
        if (b.walk ? b.y1 > h + 0.55 : (b.y1 > h + 0.45 && b.y0 < h + 1.6)) { this.grid[j * W + i] = 1; break; } }
    }
    const n = W * Dp; this._g = new Float32Array(n); this._from = new Int32Array(n); this._st = new Uint32Array(n); this._cl = new Uint32Array(n); this._stamp = 0;
    Look.bake(map);
  },
  blocked(x, z) { const i = Math.floor(x - this.ox), j = Math.floor(z - this.oz); return i < 0 || j < 0 || i >= this.gw || j >= this.gh || this.grid[j * this.gw + i] === 1; },
  hAt(x, z) { const i = Math.floor(x - this.ox), j = Math.floor(z - this.oz); return i < 0 || j < 0 || i >= this.gw || j >= this.gh ? 0 : this.gH[j * this.gw + i]; },
  // ¿se puede pasar de (x0,z0) a (x1,z1)? sin muro y sin escalón de más de medio metro
  canStep(x0, z0, x1, z1) { return !this.blocked(x1, z1) && Math.abs(this.hAt(x1, z1) - this.hAt(x0, z0)) <= 0.55; },
  // altura del suelo bajo un punto: la plataforma más alta que no esté por encima de lo que se puede subir
  floorAt(x, z, r, maxTop) { let f = 0; for (const b of this.boxes) if (b.walk && b.y1 <= maxTop && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 > f) f = b.y1; return f; },
  freeNear(x, z) {
    if (!this.blocked(x, z)) return [x, z];
    const ci = Math.floor(x - this.ox), cj = Math.floor(z - this.oz);
    for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= this.gw || j >= this.gh || this.grid[j * this.gw + i]) continue;
      return [this.ox + i + 0.5, this.oz + j + 0.5];
    }
    return [0, this.oz + 2.5];
  },
  walkLine(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.4);
    let px = x0, pz = z0; for (let k = 1; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (k < n && this.blocked(x, z)) return false; if (Math.abs(this.hAt(x, z) - this.hAt(px, pz)) > 0.55) return false; px = x; pz = z; }
    return true;
  },
  path(sx, sz, tx, tz) {
    const gw = this.gw, gh = this.gh, grid = this.grid;
    [sx, sz] = this.freeNear(sx, sz); [tx, tz] = this.freeNear(tx, tz);
    const s = Math.floor(sz - this.oz) * gw + Math.floor(sx - this.ox), t = Math.floor(tz - this.oz) * gw + Math.floor(tx - this.ox);
    if (s === t) return [[tx, tz]];
    const stamp = ++this._stamp, gS = this._g, from = this._from, st = this._st, cl = this._cl;
    const ti = t % gw, tj = (t / gw) | 0;
    const heap = [], hf = [];
    const push = (n, f) => { let i = heap.length; heap.push(n); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = n; hf[i] = f; };
    const pop = () => {
      const top = heap[0], ln = heap.pop(), lf = hf.pop(), len = heap.length;
      if (len) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= len) break; if (c + 1 < len && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; heap[i] = heap[c]; hf[i] = hf[c]; i = c; } heap[i] = ln; hf[i] = lf; }
      return top;
    };
    const H = n => { const dx = Math.abs(n % gw - ti), dz = Math.abs(((n / gw) | 0) - tj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    gS[s] = 0; st[s] = stamp; from[s] = -1; push(s, H(s));
    let found = false;
    while (heap.length) {
      const c = pop(); if (c === t) { found = true; break; }
      if (cl[c] === stamp) continue; cl[c] = stamp;
      const ci = c % gw, cj = (c / gw) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue; const n = nj * gw + ni;
        if (grid[n] || cl[n] === stamp || Math.abs(this.gH[n] - this.gH[c]) > 0.55) continue;
        if (di && dj && (grid[cj * gw + ni] || grid[nj * gw + ci])) continue;
        const ng = gS[c] + (di && dj ? 1.414 : 1);
        if (st[n] !== stamp || ng < gS[n]) { gS[n] = ng; st[n] = stamp; from[n] = c; push(n, ng + H(n)); }
      }
    }
    if (!found) return [[tx, tz]];
    const raw = []; for (let c = t; c !== -1; c = from[c]) raw.push([this.ox + (c % gw) + 0.5, this.oz + ((c / gw) | 0) + 0.5]);
    raw.reverse(); raw[raw.length - 1] = [tx, tz];
    const out = []; let cur = [sx, sz], i = 0;
    while (i < raw.length) { let j = raw.length - 1; while (j > i && !this.walkLine(cur[0], cur[1], raw[j][0], raw[j][1])) j--; out.push(raw[j]); cur = raw[j]; i = j + 1; }
    return out;
  },
  // rayo contra cajas y suelo; devuelve distancia y deja la normal del impacto en hitN
  ray(ox, oy, oz, dx, dy, dz, max) {
    let t = max; const N = this.hitN; this.hitK = -1; if (dy < -1e-6) { const tg = -oy / dy; if (tg >= 0 && tg < t) { t = tg; N[0] = 0; N[1] = 1; N[2] = 0; } } this.hitProp = false;
    const B = this.boxes;
    this.hitProp = false; for (let k = 0; k < B.length; k++) { const h = rayBox(ox, oy, oz, dx, dy, dz, B[k].x0, B[k].y0, B[k].z0, B[k].x1, B[k].y1, B[k].z1); if (h >= 0 && h < t) { t = h; this.hitProp = B[k].prop; this.hitK = k; N[0] = N[1] = N[2] = 0; N[_rbAx] = (_rbAx === 0 ? dx : _rbAx === 1 ? dy : dz) > 0 ? -1 : 1; } }
    return t;
  },
  visible(ax, ay, az, bx, by, bz) {
    let dx = bx - ax, dy = by - ay, dz = bz - az; const d = Math.hypot(dx, dy, dz); if (d < 0.01) return true;
    dx /= d; dy /= d; dz /= d; return this.ray(ax, ay, az, dx, dy, dz, d) >= d - 0.02;
  },
  free(x, z, r) { for (const b of this.boxes) if (!b.roof && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) return false; return true; },
  // mueve al jugador: los obstáculos son sólidos a toda altura (no se puede subir a nada)
  // movimiento con colisión: las cajas normales son muros; las plataformas se pisan y sus bordes solo se suben si son escalones (≤ 0,5 m)
  move(pos, vel, dt, r, snap) {
    const B = this.boxes, e = 1e-3, ST = 0.5; let ground = false;
    const ov = b => !b.roof && pos.x + r > b.x0 && pos.x - r < b.x1 && pos.z + r > b.z0 && pos.z - r < b.z1 && (!b.walk || b.y1 > pos.y + ST);
    const px = pos.x; pos.x += vel.x * dt;
    for (const b of B) if (ov(b)) { pos.x = px <= b.x0 ? b.x0 - r - e : px >= b.x1 ? b.x1 + r + e : (vel.x > 0 ? b.x0 - r - e : b.x1 + r + e); vel.x = 0; }
    const pz = pos.z; pos.z += vel.z * dt;
    for (const b of B) if (ov(b)) { pos.z = pz <= b.z0 ? b.z0 - r - e : pz >= b.z1 ? b.z1 + r + e : (vel.z > 0 ? b.z0 - r - e : b.z1 + r + e); vel.z = 0; }
    const fl = this.floorAt(pos.x, pos.z, r * 0.5, pos.y + ST);
    pos.y += vel.y * dt;
    if (pos.y <= fl) { pos.y = fl; if (vel.y < 0) vel.y = 0; ground = true; }
    else if (snap && vel.y <= 0 && pos.y - fl < 0.55) { pos.y = fl; vel.y = 0; ground = true; }
    return ground;
  },
};
let _rbAx = 0;
function rayBox(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tmin = 0, tmax = 1e9, a, b, inv, ax = 0;
  if (Math.abs(dx) < 1e-8) { if (ox < x0 || ox > x1) return -1; } else { inv = 1 / dx; a = (x0 - ox) * inv; b = (x1 - ox) * inv; if (a > b) { const s = a; a = b; b = s; } if (a > tmin) { tmin = a; ax = 0; } if (b < tmax) tmax = b; if (tmin > tmax) return -1; }
  if (Math.abs(dy) < 1e-8) { if (oy < y0 || oy > y1) return -1; } else { inv = 1 / dy; a = (y0 - oy) * inv; b = (y1 - oy) * inv; if (a > b) { const s = a; a = b; b = s; } if (a > tmin) { tmin = a; ax = 1; } if (b < tmax) tmax = b; if (tmin > tmax) return -1; }
  if (Math.abs(dz) < 1e-8) { if (oz < z0 || oz > z1) return -1; } else { inv = 1 / dz; a = (z0 - oz) * inv; b = (z1 - oz) * inv; if (a > b) { const s = a; a = b; b = s; } if (a > tmin) { tmin = a; ax = 2; } if (b < tmax) tmax = b; if (tmin > tmax) return -1; }
  _rbAx = ax; return tmin;
}
function rayBoxExit(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tmax = 1e9; const ax = [[ox, dx, x0, x1], [oy, dy, y0, y1], [oz, dz, z0, z1]];
  for (const [o, d, a, b] of ax) { if (Math.abs(d) < 1e-8) continue; let p = (a - o) / d, q = (b - o) / d; if (p > q) { const s = p; p = q; q = s; } if (q < tmax) tmax = q; }
  return tmax;
}
function hitSoldier(s, ox, oy, oz, dx, dy, dz, max) {
  const eh = s.isPlayer ? s.eyeH : 1.58; let best = null;
  const cx = s.pos.x, cy = s.pos.y + eh, cz = s.pos.z, r = 0.21;
  const lx = cx - ox, ly = cy - oy, lz = cz - oz, tca = lx * dx + ly * dy + lz * dz;
  if (tca > 0) { const d2 = lx * lx + ly * ly + lz * lz - tca * tca; if (d2 < r * r) { const t = tca - Math.sqrt(r * r - d2); if (t >= 0 && t < max) best = { t, head: true }; } }
  const hw = 0.3, t = rayBox(ox, oy, oz, dx, dy, dz, cx - hw, s.pos.y, cz - hw, cx + hw, s.pos.y + eh - 0.17, cz + hw);
  if (t >= 0 && t < max && (!best || t < best.t - 0.08)) best = { t, head: false };
  return best;
}
function spreadDir(d, rad) {
  if (rad <= 0) return { x: d.x, y: d.y, z: d.z };
  let rx = -d.z, rz = d.x; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  const ux = -rz * d.y, uy = rz * d.x - rx * d.z, uz = rx * d.y;
  const a = Math.random() * 6.2832, m = Math.tan(rad) * Math.random();
  const ca = Math.cos(a) * m, sa = Math.sin(a) * m;
  let x = d.x + rx * ca + ux * sa, y = d.y + uy * sa, z = d.z + rz * ca + uz * sa; const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
}
