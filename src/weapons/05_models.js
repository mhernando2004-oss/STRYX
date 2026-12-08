/* ===== Modelos procedurales: armas, soldados, zombis y objetos ===== */
const Models = {
  camoCache: {}, anim: [], mats: null, geoCache: {},
  init() {
    this.mats = {
      dark: new THREE.MeshStandardMaterial({ color: LC(0x16191d), roughness: 0.55, metalness: 0.35 }),
      metal: new THREE.MeshStandardMaterial({ color: LC(0x50565e), roughness: 0.3, metalness: 0.9 }),
      rubber: new THREE.MeshStandardMaterial({ color: LC(0x111214), roughness: 0.9, metalness: 0 }),
      glass: new THREE.MeshBasicMaterial({ color: 0x6fe0ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
      lens: new THREE.MeshStandardMaterial({ color: LC(0x0a1a24), roughness: 0.05, metalness: 1 }),
      dot: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2), toneMapped: false }),
      skin: new THREE.MeshStandardMaterial({ color: LC(0xc79a78), roughness: 0.75 }),
      zskin: new THREE.MeshStandardMaterial({ color: LC(0x6f8f5a), roughness: 0.85 }),
      zeye: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 2.2, 0.2), toneMapped: false }),
      zrag: new THREE.MeshStandardMaterial({ color: LC(0x4b4038), roughness: 1 }),
    };
  },
  box(a, b, c) { const k = a + '_' + b + '_' + c; return this.geoCache[k] || (this.geoCache[k] = new THREE.BoxGeometry(a, b, c)); },
  camoMat(id) {
    if (this.camoCache[id]) return this.camoCache[id];
    const c = D.camos[id] || D.camos.base; let seed = 7; for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const tex = canvasTex(128, (x, s) => {
      x.fillStyle = c.c[0]; x.fillRect(0, 0, s, s);
      if (id === 'digital') { for (let i = 0; i < 140; i++) { x.fillStyle = c.c[1 + (i % 2)]; x.fillRect((R() * 16 | 0) * 8, (R() * 16 | 0) * 8, 8 + (R() * 3 | 0) * 8, 8); } }
      else if (id === 'tigre') { x.strokeStyle = c.c[1]; for (let i = 0; i < 14; i++) { x.lineWidth = 3 + R() * 6; x.beginPath(); const y = R() * s; x.moveTo(-5, y); x.bezierCurveTo(s * 0.3, y + 20 * R(), s * 0.6, y - 20 * R(), s + 5, y + 10); x.stroke(); } }
      else for (let i = 0; i < 26; i++) { x.fillStyle = c.c[1 + (i % 2)]; x.beginPath(); x.ellipse(R() * s, R() * s, 6 + R() * 22, 4 + R() * 12, R() * 3.14, 0, 6.3); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 400; i++) x.fillRect(R() * s, R() * s, 1, 1);
    });
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: c.shiny ? 0.18 : 0.5, metalness: c.shiny ? 1 : 0.3 });
    if (c.glow) { m.emissive = LC(c.glow); m.emissiveIntensity = 1.6; }
    if (c.anim) { m.emissive = new THREE.Color(0, 0, 0); this.anim.push(m); }
    return (this.camoCache[id] = m);
  },
  tick(t) { for (const m of this.anim) { m.color.setHSL((t * 0.12) % 1, 0.85, 0.55); m.emissive.setHSL((t * 0.12) % 1, 0.9, 0.18); } },
  weapon(wid, camoId, att) {
    if (Assets.ready && D.wm[wid]) { const rg = buildRealWeapon(wid, camoId); if (rg) return rg; }
    att = att || []; const w = D.weapons[wid], s = w.sh, g = new THREE.Group(), M = this.mats, body = this.camoMat(camoId || 'base');
    const add = (geo, mat, x, y, z, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; g.add(m); return m; };
    const box = (a, b, c) => this.box(a, b, c);
    const h = s.h, len = s.len, isP = w.cls === 'pi';
    add(box(0.052, h, len), body, 0, h / 2, -len / 2);
    add(box(0.056, h * 0.28, len * 0.62), M.dark, 0, h * 0.86, -len * 0.42);           // riel superior
    add(box(0.054, 0.012, len * 0.5), M.metal, 0, h * 0.2, -len * 0.55);               // franja metálica
    if (!isP) add(box(0.058, h * 0.35, 0.06), M.dark, 0, h * 0.62, -len * 0.18);         // ventana de expulsión
    const bar = s.bar * (att.includes('canon') ? 1.3 : 1);
    if (bar > 0) {
      add(new THREE.CylinderGeometry(0.013, 0.013, bar, 10), M.metal, 0, h * 0.62, -len - bar / 2, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), M.dark, 0, h * 0.62, -len - bar + 0.02, Math.PI / 2);  // bocacha
      if (!isP) { add(box(0.05, h * 0.72, bar * 0.55), M.dark, 0, h * 0.5, -len - bar * 0.29); for (let k = 0; k < 3; k++) add(box(0.056, 0.012, 0.03), M.metal, 0, h * 0.5, -len - bar * (0.1 + k * 0.16)); }
    }
    if (s.stock > 0) { const sl = s.stock * (att.includes('culata') ? 0.8 : 1); add(box(0.04, h * 0.8, sl), M.dark, 0, h * 0.34, sl / 2); add(box(0.046, h * 1.25, 0.03), M.rubber, 0, h * 0.2, sl - 0.015); }
    if (isP) add(box(0.04, 0.12, 0.05), M.rubber, 0, -0.055, -0.03, 0.22);
    else add(box(0.036, 0.1, 0.042), M.rubber, 0, -0.045, -0.07, 0.3);
    add(box(0.008, 0.035, 0.03), M.metal, 0, -0.01, -0.12);                              // gatillo
    if (s.mag > 0) { const mh = s.mag * (att.includes('cargador') ? 1.35 : 1); add(box(s.magW || 0.032, mh, 0.058), M.metal, 0, -mh / 2 + 0.005, -len * 0.42, -0.14); }
    if (s.pump) add(box(0.06, 0.05, 0.15), M.rubber, 0, h * 0.28, -len - 0.16);
    if (s.rev) add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), M.metal, 0, h * 0.45, -len * 0.75, Math.PI / 2);
    if (att.includes('empu') && !isP) add(box(0.028, 0.08, 0.03), M.rubber, 0, -0.03, -len - bar * 0.3);
    let sightY;
    if (w.scope || s.optic) {
      const sl = w.scope ? 0.22 : 0.13, sr = w.scope ? 0.028 : 0.022; sightY = h + sr + 0.016;
      add(new THREE.CylinderGeometry(sr, sr, sl, 14), M.dark, 0, sightY, -len * 0.45, Math.PI / 2);
      add(new THREE.CylinderGeometry(sr * 1.2, sr, 0.03, 14), M.dark, 0, sightY, -len * 0.45 - sl / 2, Math.PI / 2);
      add(new THREE.CylinderGeometry(sr * 0.9, sr * 0.9, 0.004, 14), M.lens, 0, sightY, -len * 0.45 + sl / 2 + 0.001, Math.PI / 2);
      add(box(0.02, 0.02, 0.03), M.dark, 0, h + 0.008, -len * 0.45 - sl * 0.25); add(box(0.02, 0.02, 0.03), M.dark, 0, h + 0.008, -len * 0.45 + sl * 0.25);
    } else if (att.includes('reflex')) {
      sightY = h + 0.034; add(box(0.04, 0.012, 0.05), M.dark, 0, h + 0.006, -len * 0.4);
      add(box(0.004, 0.044, 0.006), M.dark, -0.022, h + 0.03, -len * 0.4); add(box(0.004, 0.044, 0.006), M.dark, 0.022, h + 0.03, -len * 0.4); add(box(0.048, 0.004, 0.006), M.dark, 0, h + 0.054, -len * 0.4);
      add(new THREE.PlaneGeometry(0.04, 0.04), M.glass, 0, h + 0.032, -len * 0.4);
      add(new THREE.CircleGeometry(0.0022, 8), M.dot, 0, sightY, -len * 0.4 - 0.002);
    } else {
      sightY = h + 0.02;
      add(box(0.006, 0.02, 0.008), M.dark, -0.011, h + 0.01, -0.03); add(box(0.006, 0.02, 0.008), M.dark, 0.011, h + 0.01, -0.03);
      add(box(0.004, 0.024, 0.006), M.dark, 0, h + 0.008, -len - (isP ? -0.02 : bar * 0.5));
    }
    g.userData = { sightY, muzzleZ: -len - bar - 0.02, muzzleY: h * 0.62, leftZ: isP ? -0.04 : -len - bar * 0.25, leftY: isP ? -0.085 : -0.02, gripY: -0.06, stockLen: s.stock };
    return g;
  },
  // soldado en tercera persona mirando a -Z, origen en los pies
  soldier(pal, withGun) {
    const g = new THREE.Group(), L = (c, r) => new THREE.MeshStandardMaterial({ color: LC(c), roughness: r || 0.85, metalness: 0 });
    const uni = L(pal.uni), vest = L(pal.vest, 0.7), acc = new THREE.MeshBasicMaterial({ color: LC(pal.acc).multiplyScalar(1.8), toneMapped: false }), dark = this.mats.dark, rub = this.mats.rubber;
    const mk = (a, b, c, mat, x, y, z, parent) => { const m = new THREE.Mesh(this.box(a, b, c), mat); m.position.set(x, y, z); m.castShadow = true; (parent || g).add(m); return m; };
    const leg = x => { const p = new THREE.Group(); p.position.set(x, 0.82, 0); mk(0.2, 0.46, 0.22, uni, 0, -0.23, 0, p); mk(0.21, 0.12, 0.23, vest, 0, -0.44, -0.01, p); mk(0.19, 0.36, 0.2, uni, 0, -0.62, 0, p); mk(0.22, 0.12, 0.32, rub, 0, -0.76, -0.04, p); g.add(p); return p; };
    const legL = leg(-0.13), legR = leg(0.13);
    const up = new THREE.Group(); g.add(up);
    mk(0.5, 0.6, 0.28, uni, 0, 1.12, 0, up); mk(0.56, 0.42, 0.36, vest, 0, 1.18, 0, up);
    for (const x of [-0.17, 0, 0.17]) mk(0.12, 0.14, 0.06, vest, x, 1.06, -0.2, up);           // cargadores del chaleco
    mk(0.4, 0.42, 0.18, vest, 0, 1.14, 0.27, up);                                               // mochila
    mk(0.12, 0.3, 0.02, acc, 0.12, 1.2, 0.365, up);                                             // marca de equipo
    mk(0.5, 0.06, 0.32, dark, 0, 0.86, 0, up);                                                  // cinturón
    mk(0.25, 0.27, 0.25, this.mats.skin, 0, 1.57, 0, up);
    mk(0.33, 0.14, 0.33, vest, 0, 1.71, 0, up); mk(0.35, 0.05, 0.37, vest, 0, 1.64, -0.01, up); // casco
    mk(0.27, 0.07, 0.03, acc, 0, 1.6, -0.14, up);                                               // visor
    const arm = (x, rx, rz) => { const p = new THREE.Group(); p.position.set(x, 1.36, 0); p.rotation.set(rx, 0, rz); mk(0.15, 0.3, 0.15, uni, 0, -0.14, 0, p); mk(0.14, 0.3, 0.14, uni, 0, -0.4, 0, p); mk(0.15, 0.1, 0.15, rub, 0, -0.58, 0, p); up.add(p); return p; };
    arm(0.32, 1.25, 0.15); arm(-0.32, 1.35, -0.55);
    if (withGun !== false) { mk(0.07, 0.11, 0.62, dark, 0.14, 1.27, -0.5, up); mk(0.04, 0.14, 0.06, rub, 0.14, 1.17, -0.42, up); mk(0.03, 0.12, 0.05, this.mats.metal, 0.14, 1.16, -0.6, up); }
    g.userData = { legL, legR, up };
    return g;
  },
  zombie() {
    const g = new THREE.Group(), M = this.mats;
    const mk = (a, b, c, mat, x, y, z, parent) => { const m = new THREE.Mesh(this.box(a, b, c), mat); m.position.set(x, y, z); m.castShadow = true; (parent || g).add(m); return m; };
    const leg = x => { const p = new THREE.Group(); p.position.set(x, 0.82, 0); mk(0.2, 0.82, 0.22, M.zrag, 0, -0.41, 0, p); mk(0.21, 0.1, 0.28, M.zskin, 0, -0.77, -0.03, p); g.add(p); return p; };
    const legL = leg(-0.13), legR = leg(0.13), up = new THREE.Group(); up.rotation.x = 0.22; g.add(up);
    mk(0.5, 0.62, 0.28, M.zrag, 0, 1.12, 0, up); mk(0.3, 0.2, 0.29, M.zskin, 0.08, 1.3, -0.01, up);
    mk(0.27, 0.28, 0.27, M.zskin, 0, 1.58, -0.02, up); mk(0.05, 0.04, 0.02, M.zeye, -0.06, 1.6, -0.16, up); mk(0.05, 0.04, 0.02, M.zeye, 0.06, 1.6, -0.16, up);
    const arm = x => { const p = new THREE.Group(); p.position.set(x, 1.36, 0); p.rotation.x = 1.45; mk(0.13, 0.58, 0.13, M.zskin, 0, -0.27, 0, p); up.add(p); return p; };
    const armL = arm(-0.3), armR = arm(0.3);
    g.userData = { legL, legR, up, armL, armR };
    return g;
  },
  tag(team) {
    const m = new THREE.Mesh(this.box(0.26, 0.36, 0.05), new THREE.MeshBasicMaterial({ color: team === 0 ? new THREE.Color(0.6, 2.2, 4) : new THREE.Color(4, 0.6, 0.4), toneMapped: false }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 24), m.material); m.add(ring); return m;
  },
  nameplate(text, color, world) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = '700 34px "Barlow Condensed", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(text, 129, 35); x.fillStyle = color; x.fillText(text, 128, 33);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, opacity: 0.92, sizeAttenuation: !!world, toneMapped: false, fog: false }));
    if (world) sp.scale.set(1.9, 0.48, 1); else sp.scale.set(0.15, 0.0375, 1); sp.position.y = 2.12; sp.renderOrder = 5; return sp;
  },
};
