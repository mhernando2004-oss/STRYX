/* ===== Ambientación de los mapas: ventanas con contraventanas, puertas, toldos de colores, bajantes, aparatos de aire,
   farolas de pared con brillo, carteles de los sitios (A / B) y anuncios de los patrocinadores. Todo en instancias (pocas llamadas) ===== */
const Deco = {
  geos: null,
  build(map, group) {
    if (!map.rows || !map.tac) return; const t0 = performance.now();
    const rows = map.rows, CW = map.CW, CH = map.CH, C = map.cell, W = map.size[0], Dp = map.size[1], id = map.theme || map.id;
    const isWall = (i, j) => i < 0 || j < 0 || i >= CW || j >= CH || rows[j][i] === '#', walk = (i, j) => !isWall(i, j) && !'lckvh~'.includes(rows[j][i]);
    const dg = (i, j) => { const c = rows[j] && rows[j][i]; return c >= '1' && c <= '9' ? +c * 0.4 : 0; };
    let sd = 7; for (const ch of map.id) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    // caras de muro que dan a zona transitable, agrupadas en tramos rectos
    const runs = [];
    for (const [di, dj, yaw] of [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]]) {
      const alongI = dj !== 0;
      const outer = alongI ? CH : CW, inner = alongI ? CW : CH;
      for (let a = 0; a < outer; a++) {
        let start = -1, base = 0;
        for (let b = 0; b <= inner; b++) {
          const i = alongI ? b : a, j = alongI ? a : b, ok = b < inner && isWall(i, j) && walk(i + di, j + dj);
          if (ok && start < 0) { start = b; base = dg(i + di, j + dj); }
          if ((!ok || dg(i + di, j + dj) !== base) && start >= 0) { runs.push({ di, dj, yaw, a, b0: start, b1: b - 1, alongI, base }); start = ok ? b : -1; base = ok ? dg(i + di, j + dj) : 0; }
        }
      }
    }
    const pt = (r, b) => { // punto del muro (centro de la celda b del tramo) en coordenadas del mundo
      const i = r.alongI ? b : r.a, j = r.alongI ? r.a : b; let x = (i + 0.5) * C - W / 2, z = (j + 0.5) * C - Dp / 2; x += r.di * C / 2; z += r.dj * C / 2; return [x, z];
    };
    const L = { win: [], shut: [], door: [], awn: [], pipe: [], ac: [], lamp: [], bulb: [], plant: [] }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
    const put = (list, x, y, z, yaw, sx, sy, sz, col) => { Q.setFromAxisAngle(_vY, yaw); P.set(x, y, z); S.set(sx || 1, sy || 1, sz || 1); list.push({ m: M.compose(P, Q, S).clone(), c: col }); };
    const pal = (Deco.PAL && Deco.PAL[id]) || { zoco: { shut: ['#2f7f8f', '#3f6fb0', '#b5543a', '#5c8a4a'], awn: ['#c8452f', '#e2a23a', '#2f7f8f', '#e9e2cf'], door: '#6b4a2e' }, astillero: { shut: ['#2f6394', '#e9e4da', '#c84a3a', '#3f8f9a'], awn: ['#2f6394', '#e9e4da', '#d9a33a'], door: '#3a4652' }, refineria: { shut: ['#55606b', '#8a96a3'], awn: ['#e0b12a', '#55606b'], door: '#4a525c' }, estacion: { shut: ['#55606b', '#3f86d6'], awn: ['#e0b12a', '#3f86d6'], door: '#4a525c' } }[id] || { shut: ['#55606b'], awn: ['#c8452f'], door: '#4a4a4a' };
    const pick = a => a[(R() * a.length) | 0];
    for (const r of runs) {
      const n = r.b1 - r.b0 + 1, len = n * C; if (len < 2.5) continue;
      const step = 3.2 + R() * 1.6; let s = (len % step) / 2 + step / 2;
      const nx = r.di, nz = r.dj, y0 = r.base;
      for (; s < len - 0.8; s += step) {
        const b = r.b0 + Math.floor(s / C), [px, pz] = pt(r, b), off = (s % C) - C / 2, ax = r.alongI ? 1 : 0, az = r.alongI ? 0 : 1, x = px + ax * off, z = pz + az * off, v = R();
        if (v < 0.55) { // ventana alta con contraventanas
          const wy = y0 + 2.6 + (R() < 0.3 ? 2.2 : 0); put(L.win, x + nx * 0.01, wy, z + nz * 0.01, r.yaw); const sc = pick(pal.shut);
          if (id === 'zoco' || id === 'astillero') { put(L.shut, x + nx * 0.03 + ax * 0.62, wy, z + nz * 0.03 + az * 0.62, r.yaw, 1, 1, 1, sc); put(L.shut, x + nx * 0.03 - ax * 0.62, wy, z + nz * 0.03 - az * 0.62, r.yaw, 1, 1, 1, sc); }
          if (R() < 0.35) put(L.plant, x + nx * 0.18, wy - 0.72, z + nz * 0.18, r.yaw);
        } else if (v < 0.68) { // puerta con toldo
          put(L.door, x + nx * 0.02, y0 + 1.1, z + nz * 0.02, r.yaw, 1, 1, 1, pal.door); put(L.awn, x + nx * 0.5, y0 + 2.55, z + nz * 0.5, r.yaw, 1, 1, 1, pick(pal.awn));
        } else if (v < 0.8) { put(L.ac, x + nx * 0.25, y0 + 2.3 + R() * 1.2, z + nz * 0.25, r.yaw); }
        else if (v < 0.9) { put(L.pipe, x + nx * 0.09, y0 + 3.2, z + nz * 0.09, r.yaw); }
        if (R() < 0.22) { put(L.lamp, x + nx * 0.12 + ax * 0.9, y0 + 3.25, z + nz * 0.12 + az * 0.9, r.yaw); put(L.bulb, x + nx * 0.24 + ax * 0.9, y0 + 3.12, z + nz * 0.24 + az * 0.9, r.yaw); }
      }
    }
    if (!this.geos) this.geos = this.mkGeos();
    const G2 = this.geos, mats = this.mats || (this.mats = {
      win: Ink.soft(Toon.mat({ vertexColors: true })), shut: Toon.mat({ color: 0xffffff }), door: Toon.mat({ color: 0xffffff }), awn: Toon.mat({ color: 0xffffff, side: THREE.DoubleSide }), pipe: Toon.mat({ color: LC(0x7d858e) }), ac: Toon.mat({ vertexColors: true }), lamp: Toon.mat({ color: LC(0x2a2e34) }), bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 1.3), toneMapped: false }), plant: Toon.mat({ vertexColors: true }),
    });
    for (const k in L) {
      const list = L[k]; if (!list.length) continue; const im = new THREE.InstancedMesh(G2[k], mats[k], list.length);
      list.forEach((o, i) => { im.setMatrixAt(i, o.m); if (o.c) { if (!im.instanceColor) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3).fill(1), 3); const c = LC(o.c); im.instanceColor.setXYZ(i, c.r, c.g, c.b); } });
      im.instanceMatrix.needsUpdate = true; im.castShadow = k === 'awn' || k === 'ac'; im.receiveShadow = true; im.userData.shared = true; im.geometry.userData.keep = true; group.add(im);
    }
    // carteles de sitio junto a las entradas y anuncios de patrocinadores en tramos largos
    this.signs(map, group, runs, pt, R); this.runs = runs; this.pt = pt; this.R = R;
    this.stat = { runs: runs.length, items: Object.values(L).reduce((a, b) => a + b.length, 0), ms: Math.round(performance.now() - t0) };
  },
  signs(map, group, runs, pt, R) {
    const C = map.cell, out = [];
    const face = (x, z, maxD) => { let best = null, bd = maxD; for (const r of runs) { const n = r.b1 - r.b0 + 1; if (n < 2) continue; for (let b = r.b0; b <= r.b1; b++) { const [px, pz] = pt(r, b), d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { r, x: px, z: pz }; } } } return best; };
    for (const k of ['A', 'B']) for (const e of map.sites[k].entries) { const f = face(e[0], e[1], 7); if (f) out.push({ f, tex: this.siteTex(k), w: 1.6, h: 1.6, y: f.r.base + 2.2 }); }
    const ads = [['ZÉNIT', '#ff5a3c'], ['MAREA', '#38b6ff'], ['LINCE', '#ffd23a'], ['KÓBALT', '#35d0c0'], ['ASCUA', '#ff8a2a'], ['HALO', '#c77dff']];
    const long = runs.filter(r => (r.b1 - r.b0 + 1) * C > 8); for (let i = 0; i < Math.min(7, long.length); i++) { const r = long[(R() * long.length) | 0], b = Math.round((r.b0 + r.b1) / 2), [x, z] = pt(r, b), ad = ads[(R() * ads.length) | 0]; out.push({ f: { r, x, z }, tex: this.adTex(ad[0], ad[1]), w: 3.2, h: 1.2, y: r.base + 4.2, glow: true }); }
    for (const s of out) {
      const m = new THREE.Mesh(this.geos.sign, new THREE.MeshBasicMaterial({ map: s.tex, color: s.glow ? new THREE.Color(1.6, 1.6, 1.6) : new THREE.Color(1, 1, 1), toneMapped: !s.glow })); m.scale.set(s.w, s.h, 1);
      m.position.set(s.f.x + s.f.r.di * 0.04, s.y, s.f.z + s.f.r.dj * 0.04); m.rotation.y = s.f.r.yaw; m.userData.shared = true; m.geometry.userData.keep = true; group.add(m);
    }
  },
  _st: {},
  siteTex(k) {
    if (this._st[k]) return this._st[k]; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = '#f0c419'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#16191e'; x.fillRect(10, 10, 236, 236); x.fillStyle = '#f0c419'; x.font = '900 200px Barlow Condensed,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 128, 140);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (this._st[k] = t);
  },
  adTex(txt, col) {
    const key = txt; if (this._st[key]) return this._st[key]; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const x = cv.getContext('2d');
    x.fillStyle = '#121418'; x.fillRect(0, 0, 512, 192); x.strokeStyle = col; x.lineWidth = 10; x.strokeRect(10, 10, 492, 172);
    x.font = 'italic 900 120px Barlow Condensed,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; x.shadowBlur = 26; x.fillStyle = '#fff'; x.fillText(txt, 256, 102); x.globalAlpha = 0.55; x.fillStyle = col; x.fillText(txt, 256, 102);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (this._st[key] = t);
  },
  mkGeos() {
    const U = THREE.BufferGeometryUtils, col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const cc = LC(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
    const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x || 0, y || 0, z || 0); return g; };
    // ventana: marco claro, cristal oscuro azulado con reflejo y alféizar
    const win = U.mergeBufferGeometries([col(box(1.0, 1.3, 0.04, 0, 0, 0.02), '#1d2836'), col(box(0.2, 0.9, 0.045, -0.22, 0.12, 0.025), '#3d5a78'), col(box(1.12, 0.08, 0.1, 0, 0.69, 0.05), '#e9e4da'), col(box(1.12, 0.08, 0.12, 0, -0.69, 0.06), '#e9e4da'), col(box(0.08, 1.4, 0.1, -0.56, 0, 0.05), '#e9e4da'), col(box(0.08, 1.4, 0.1, 0.56, 0, 0.05), '#e9e4da'), col(box(0.04, 1.3, 0.06, 0, 0, 0.04), '#e9e4da'), col(box(1.24, 0.06, 0.24, 0, -0.76, 0.12), '#d8d2c6')]);
    const shut = box(0.42, 1.36, 0.04, 0, 0, 0.02); { const p = shut.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.03) p.setZ(i, p.getZ(i) + (Math.round(p.getY(i) * 10) % 2) * 0.004); }
    const door = U.mergeBufferGeometries([box(1.1, 2.2, 0.06, 0, 0, 0.03).toNonIndexed(), box(1.24, 0.1, 0.1, 0, 1.12, 0.05).toNonIndexed(), box(0.06, 0.06, 0.08, 0.38, 0, 0.08).toNonIndexed()]);
    const awn = new THREE.BoxGeometry(1.5, 0.05, 0.95); awn.rotateX(0.32); awn.translate(0, 0, 0);
    const pipe = U.mergeBufferGeometries([new THREE.CylinderGeometry(0.06, 0.06, 6.4, 10).toNonIndexed(), box(0.18, 0.04, 0.14, 0, 1.6, -0.04).toNonIndexed(), box(0.18, 0.04, 0.14, 0, -1.6, -0.04).toNonIndexed()]);
    const ac = U.mergeBufferGeometries([col(box(0.9, 0.62, 0.42), '#d6dadf'), col(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 18).rotateX(Math.PI / 2).translate(0.12, 0, 0.215), '#3a3f46'), col(box(0.2, 0.42, 0.02, -0.28, 0, 0.215), '#8a9098'), col(box(0.04, 0.3, 0.3, 0.42, -0.42, -0.05), '#5f6670')]);
    const lamp = U.mergeBufferGeometries([box(0.12, 0.18, 0.05, 0, 0.06, 0.025).toNonIndexed(), box(0.05, 0.05, 0.25, 0, 0.1, 0.13).toNonIndexed(), box(0.22, 0.06, 0.2, 0, 0.06, 0.24).toNonIndexed()]);
    const bulb = new THREE.SphereGeometry(0.07, 10, 6);
    const plant = U.mergeBufferGeometries([col(box(1.0, 0.2, 0.22, 0, 0, 0.11), '#a5532f'), col(new THREE.SphereGeometry(0.2, 8, 6).scale(1.2, 0.8, 0.8).translate(-0.22, 0.2, 0.1), '#4f8a3a'), col(new THREE.SphereGeometry(0.18, 8, 6).scale(1, 0.8, 0.8).translate(0.2, 0.18, 0.1), '#e05a7a'), col(new THREE.SphereGeometry(0.16, 8, 6).translate(0.02, 0.22, 0.1), '#5f9a44')]);
    const sign = new THREE.PlaneGeometry(1, 1);
    return { win, shut, door, awn, pipe, ac, lamp, bulb, plant, sign };
  },
};
{ const wb = World.build; World.build = function (map, scene) { const r = wb.apply(this, arguments); try { Deco.build(map, this.group); } catch (e) { console.warn('deco', e); } return r; }; }
