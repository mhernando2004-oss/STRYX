/* ===== Fase 4: armas =====
   Armas por piezas (cuerpo + cargador, cierre/corredera, palanca, bomba, gatillo y tambor que se mueven), dos armas
   nuevas para tener al menos 2 por categoría (Arpón, francotirador de cerrojo; Bisonte, ametralladora ligera),
   patrones de retroceso aprendibles por arma (la primera bala va donde apuntas), tiempo de sacar por arma,
   sonido por capas (cerca/lejos, cola de interior/exterior, recarga por partes), impactos según la superficie
   (metal, hormigón, madera, cristal) con agujeros de bala pintados, casquillos en primera persona e inspección por tipo. */
// ---------- armas nuevas ----------
Object.assign(D.weapons, {
  arpon: { name: 'Arpón', cls: 'sr', dmg: 101, min: 101, head: 2.0, leg: 0.85, base: 0.1, move: 8, pen: 1.6, rpm: 72, range: 70, mag: 5, res: 15, reload: 2.6, hip: 6, ads: 0, rec: 0.075, recH: 0.008, adsT: 0.26, adsFov: 30, zoom: 2.5, mob: 0.98, auto: 0, lvl: 6, scope: 1, bolt: 1, sh: { len: 0.5, bar: 0.5, stock: 0.24, mag: 0.07, h: 0.085 } },
  bisonte: { name: 'Bisonte', cls: 'lmg', dmg: 30, min: 27, head: 2.6, leg: 0.85, base: 0.55, move: 3.0, pen: 1.8, rpm: 650, range: 26, mag: 50, res: 100, reload: 3.4, hip: 3.2, ads: 0.35, rec: 0.015, recH: 0.006, adsT: 0.32, adsFov: 54, mob: 0.92, auto: 1, lvl: 8, sh: { len: 0.48, bar: 0.32, stock: 0.21, mag: 0.14, h: 0.094 } },
});
Object.assign(GUN.spec, {
  arpon: { k: 'rifle', H: 0.074, rl: 0.26, up: 'flat', hg: 0.26, hgs: 'slim', bar: 0.36, brl: 0.012, muz: 'can', stock: 'skel', sl: 0.24, mag: 'box', ml: 0.07, sight: 'scope', extra: 'boltk' },
  bisonte: { k: 'rifle', H: 0.094, rl: 0.3, up: 'flat', hg: 0.22, hgs: 'mlok', bar: 0.18, brl: 0.016, muz: 'flash', stock: 'ar', sl: 0.21, mag: 'box', ml: 0.14, sight: 'dot', extra: 'belt' },
});
Object.assign(D.tacPrice, { arpon: 1100, bisonte: 1700 });
D.tacCats = [['Pistolas', ['pnueve', 'silbido', 'cobre']], ['Subfusiles', ['colibri', 'vibora']], ['Escopetas', ['yunque', 'trueno']], ['Fusiles', ['tempestad', 'kestrel', 'bastion']], ['Francotiradores', ['lince', 'arpon', 'aguijon']], ['Ametralladoras', ['bisonte', 'goliat']]];
for (const id of ['arpon', 'bisonte']) { if (!D.primaries.includes(id)) D.primaries.push(id); if (!D.gunOrder.includes(id)) D.gunOrder.push(id); D.botGuns.push(id); }
// tiempo de sacar cada arma (s) y su patrón de retroceso
const DRAW = { pi: 0.26, smg: 0.32, sg: 0.45, ar: 0.4, mr: 0.45, lmg: 0.62, sr: 0.55 };
for (const id in D.weapons) { const w = D.weapons[id]; if (w.draw === undefined) w.draw = DRAW[w.cls] || 0.4; }
// retroceso aprendible: siempre el mismo dibujo por arma. Automáticas: primero sube, luego vaivén lateral con un
// sentido propio de cada arma; semiautomáticas: sube en cada disparo con un pequeño zigzag fijo
D.recoil = id => {
  let s = 0; for (const ch of id) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const dir = s % 2 ? 1 : -1, ph = (s % 628) / 100, w = D.weapons[id] || {}, c = w.cls;
  if (c === 'smg') return i => [i < 5 ? 0.75 : 0.32, i < 5 ? (i % 2 ? 0.05 : -0.05) : dir * Math.sin(ph + i * 0.9) * 0.8];
  if (c === 'lmg') return i => [i < 9 ? 0.85 : 0.22, i < 9 ? dir * 0.05 : dir * (0.35 + Math.sin(ph + i * 0.28) * 0.55)];
  if (c === 'ar') return i => [i < 6 ? 1 : i < 14 ? 0.42 : 0.3, i < 6 ? (i % 2 ? 0.07 : -0.05) : i < 14 ? dir * (i - 5) * 0.11 : dir * Math.sin(ph + (i - 14) * 0.5) * 0.95];
  return i => [1, (i % 2 ? 1 : -1) * dir * 0.12];
};

const ARM4 = {
  _v: [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3()), _q: new THREE.Quaternion(), _m: new THREE.Matrix4(), _m2: new THREE.Matrix4(),
  fireT: 9, pumpT: 9, boltT: 9, cylA: 0, cylT: 9, shells: [], si: 0,
  // ---------- piezas móviles en primera persona ----------
  fire(cls) {
    this.fireT = 0; const m = VM.model; if (!m) return; const u = m.userData;
    if (u.parts.cyl) this.cylT = 0;
    if (cls === 'sg' && u.parts.pump) this.pumpT = 0; else if (u.boltAction) this.boltT = 0; else this.shell(m, cls === 'sg');
  },
  update(dt) {
    const m = VM.model; if (!m || !m.userData.parts) return; const u = m.userData, P = u.parts, p = Pl; this._dt = dt;
    this.fireT += dt; this.pumpT += dt; this.boltT += dt; this.cylT += dt;
    const kick = t => t < 0.025 ? t / 0.025 : Math.max(0, 1 - (t - 0.025) / 0.07); // atrás rápido y vuelta
    const k = kick(this.fireT), sl = p.slot && p.slot(), rl0 = p.reloadT > 0 && p.reloadDur > 0 ? 1 - p.reloadT / p.reloadDur : -1;
    VM._lockBack = !!(sl && sl.ammo === 0 && P.slide && rl0 < 0.86); // pistola vacía: corredera atrás
    if (P.slide) P.slide.position.z = P.slide.userData.rest.z + 0.024 * k + (VM._lockBack ? 0.024 : 0);
    if (P.bolt) P.bolt.position.z = P.bolt.userData.rest.z + 0.028 * k;
    if (P.trigger) P.trigger.rotation.x = -0.35 * Math.max(0, 1 - this.fireT / 0.08);
    // escopeta de bomba: a los 0,12 s la bomba va atrás (sale el cartucho) y vuelve
    if (P.pump) { const t = this.pumpT, a = t > 0.12 && t < 0.42 ? Math.sin(Math.PI * (t - 0.12) / 0.3) : 0; P.pump.position.z = P.pump.userData.rest.z + 0.075 * a; if (t > 0.27 && !this._pumpShell) { this._pumpShell = 1; this.shell(m, true); Snd.tone(900, 500, 0.05, 0.12, 'square'); Snd.noise(0.07, 2600, 900, 0.12, 0, 'bandpass'); } if (t < 0.27) this._pumpShell = 0; }
    // cerrojo manual: sube la maneta, atrás (sale la vaina), adelante y abajo
    if (P.handle && u.boltAction) { const t = this.boltT, h = P.handle, r = h.userData.rest; let up = 0, back = 0;
      if (t > 0.18 && t < 0.78) { const s = (t - 0.18) / 0.6; up = s < 0.2 ? s / 0.2 : s > 0.8 ? (1 - s) / 0.2 : 1; back = s < 0.2 ? 0 : s < 0.5 ? (s - 0.2) / 0.3 : s < 0.8 ? 1 - (s - 0.5) / 0.3 : 0; if (s > 0.45 && !this._boltShell) { this._boltShell = 1; this.shell(m, false); Snd.tone(1300, 700, 0.05, 0.12, 'square'); } }
      if (t < 0.2) { this._boltShell = 0; if (t < 0.05 && !this._bs) { this._bs = 1; } } if (t > 0.78 && this._bs) { this._bs = 0; Snd.tone(700, 1400, 0.05, 0.1, 'square'); }
      h.rotation.z = up * 1.1; h.position.set(r.x, r.y, r.z + back * 0.06); }
    // revólver: el tambor gira un sexto por disparo
    if (P.cyl) { this.cylA += (this.cylT < 0.12 ? dt / 0.12 : 0) * Math.PI / 3; P.cyl.rotation.z = this.cylA; }
    // recarga: el cargador va con la mano izquierda (sale, baja, vuelve otro y entra); la palanca se tira al final
    this.mag(m, u, P, p);
    if (P.handle && !u.boltAction) { const rl = p.reloadT > 0 && p.reloadDur > 0 ? 1 - p.reloadT / p.reloadDur : -1, a = rl > 0.78 && rl < 0.9 ? Math.sin(Math.PI * (rl - 0.78) / 0.12) : 0; P.handle.position.z = P.handle.userData.rest.z + 0.05 * a; if (a > 0.95 && !this._ch) { this._ch = 1; Snd.tone(1500, 800, 0.04, 0.12, 'square'); Snd.tone(700, 1300, 0.05, 0.1, 'square', 0, 0.07); } if (rl < 0.78) this._ch = 0; }
    this.shellsUpdate(dt);
  },
  mag(m, u, P, p) {
    const mg = P.mag; if (!mg) return; const rl = p.reloadT > 0 && p.reloadDur > 0 ? 1 - p.reloadT / p.reloadDur : -1, L = VM.L, on = rl >= 0.22 && rl < 0.7 && L && L.h.root.parent;
    // el cargador viejo se suelta y cae (se ve caer); la mano baja al cinturón y vuelve con otro
    if (rl >= 0.27 && rl < 0.42) { if (!this._dropped) { this._dropped = 1; this.dropMag(mg); } mg.visible = false; } else { mg.visible = true; if (rl < 0.2) this._dropped = 0; }
    this.dropUpdate(this._dt || 0.016);
    if (on) {
      m.updateMatrixWorld(true); L.h.root.updateMatrixWorld(true);
      if (!this.magRel) { mg.updateMatrixWorld(true); this.magRel = new THREE.Matrix4().copy(L.h.root.matrixWorld).invert().multiply(mg.matrixWorld); } // se agarra donde está
      this._m.copy(L.h.root.matrixWorld).multiply(this.magRel); this._m2.copy(m.matrixWorld).invert().multiply(this._m); this._m2.decompose(mg.position, mg.quaternion, this._v[0]);
      if (!this._mo) { this._mo = 1; Snd.tone(820, 520, 0.05, 0.14, 'square'); Snd.noise(0.05, 3000, 1200, 0.08, 0, 'bandpass'); }
    } else {
      if (this.magRel) { this.magRel = null; mg.position.copy(mg.userData.rest); mg.quaternion.identity(); if (rl >= 0.7) { Snd.noise(0.06, 2400, 700, 0.18, 0, 'bandpass'); Snd.tone(300, 170, 0.08, 0.16, 'triangle'); } }
      if (rl < 0) this._mo = 0;
    }
  },
  dropMag(mg) {
    const d = this.drop || (this.drop = new THREE.Group()); while (d.children.length) d.remove(d.children[0]);
    mg.updateMatrixWorld(true); for (const c of mg.children) if (c.isMesh && !c.userData.isHull) { const k = new THREE.Mesh(c.geometry, c.material); d.add(k); ESTILO.hull(k, ESTILO.contorno.arma); }
    if (d.parent !== VM.root) VM.root.add(d); mg.matrixWorld.decompose(d.position, d.quaternion, d.scale); d.visible = true;
    d.userData = { v: new THREE.Vector3(-0.55, -0.25, 0.05), w: new THREE.Vector3(rnd(-3, 3), rnd(-2, 2), 5), t: 0.6 };
  },
  dropUpdate(dt) { const d = this.drop; if (!d || !d.visible) return; const u = d.userData; if ((u.t -= dt) <= 0) { d.visible = false; return; } u.v.y -= 7 * dt; d.position.addScaledVector(u.v, dt); d.rotation.x += u.w.x * dt; d.rotation.y += u.w.y * dt; d.rotation.z += u.w.z * dt; },
  // ---------- casquillos en primera persona: salen por la ventana de eyección, dan vueltas y caen ----------
  shell(m, big) {
    if (!this.sg) { this.sg = new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 8); this.sg.rotateX(Math.PI / 2); this.sgB = new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10); this.sgB.rotateX(Math.PI / 2); this.smat = Toon.mat({ color: LC('#d9a640') }); this.smatB = Toon.mat({ color: LC('#c0392b') }); }
    const port = m.userData.port; if (!port) return; let s = this.shells[this.si = (this.si + 1) % 10];
    if (!s) { s = this.shells[this.si] = new THREE.Mesh(this.sg, this.smat); s.frustumCulled = false; ESTILO.hull(s, 1.6); s.userData = {}; }
    if (s.parent !== VM.root) VM.root.add(s); s.geometry = big ? this.sgB : this.sg; s.material = big ? this.smatB : this.smat; s.children.forEach(c => { c.geometry = s.geometry; });
    m.updateMatrixWorld(true); s.position.fromArray(port).applyMatrix4(m.matrixWorld); s.quaternion.setFromRotationMatrix(m.matrixWorld);
    const v = this._v[1].set(rnd(1.4, 1.9), rnd(1.3, 1.9), rnd(0.1, 0.5)).transformDirection(m.matrixWorld).multiplyScalar(rnd(1.4, 1.9));
    const u = s.userData; u.v = (u.v || new THREE.Vector3()).copy(v); u.w = new THREE.Vector3(rnd(-20, 20), rnd(-25, 25), rnd(-20, 20)); u.t = 0.55; s.visible = true;
  },
  shellsUpdate(dt) { for (const s of this.shells) { if (!s || !s.visible) continue; const u = s.userData; if ((u.t -= dt) <= 0) { s.visible = false; continue; } u.v.y -= 6 * dt; s.position.addScaledVector(u.v, dt); s.rotation.x += u.w.x * dt; s.rotation.y += u.w.y * dt; s.rotation.z += u.w.z * dt; } },
  hideShells() { for (const s of this.shells) if (s) s.visible = false; if (this.drop) this.drop.visible = false; },

  // ---------- inspección según el tipo de arma (encima de la general) ----------
  inspect(m, dt) {
    const t = 2.4 - VM.inspT, u = m.userData, P = u.parts, cls = (Pl.slot() || {}).st ? Pl.slot().st.cls : 'ar', e = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    if (VM.inspT <= 0) { if (P.mag && !this.magRel) P.mag.position.copy(P.mag.userData.rest); return; }
    if (cls === 'pi') { const sp = e(0.9, 1.5); m.rotation.x += Math.PI * 2 * sp; if (P.slide) P.slide.position.z = P.slide.userData.rest.z + 0.02 * Math.sin(Math.PI * e(1.7, 2.1)); } // voltereta y comprueba la recámara
    else if (cls === 'smg') { m.rotation.z += 0.5 * Math.sin(Math.PI * e(0.5, 2.1)); if (P.mag) P.mag.position.y = P.mag.userData.rest.y - 0.012 * Math.sin(Math.PI * e(1.1, 1.6)); }   // de lado y pulsa el retén del cargador
    else if (cls === 'sg') { if (P.pump) P.pump.position.z = P.pump.userData.rest.z + 0.06 * Math.sin(Math.PI * e(1.2, 1.7)); m.rotation.z += 0.25 * Math.sin(Math.PI * e(0.8, 2.0)); } // bombea
    else if (cls === 'sr' || cls === 'mr') { if (P.handle && u.boltAction) P.handle.rotation.z = 1.1 * Math.sin(Math.PI * e(1.1, 1.8)); else if (P.handle) P.handle.position.z = P.handle.userData.rest.z + 0.04 * Math.sin(Math.PI * e(1.1, 1.6)); m.rotation.y += 0.2 * Math.sin(Math.PI * e(0.6, 2.0)); }
    else if (cls === 'lmg') { m.position.y -= 0.03 * Math.sin(Math.PI * e(0.3, 2.2)); m.rotation.z += 0.12 * Math.sin(t * 9) * Math.sin(Math.PI * e(1.3, 1.9)); } // pesa: la apoya y le da dos palmadas
    else { if (P.handle) P.handle.position.z = P.handle.userData.rest.z + 0.04 * Math.sin(Math.PI * e(1.3, 1.7)); } // fusil: tira un poco de la palanca
  },
};

// ---------- sonido por capas ----------
Object.assign(Snd, {
  nz(dur, f0, f1, gain, pan, type, delay) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + (delay || 0); const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl); fl.connect(g); g.connect(this.out(pan)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  // ¿interior o exterior? techo encima y paredes cerca (se cachea por zona)
  room(x, y, z) {
    if (typeof World === 'undefined' || !World.ray) return 0; const k = Math.round(x / 3) + ':' + Math.round(z / 3), c = this._room || (this._room = {}); if (c[k] !== undefined) return c[k];
    let sc = World.ray(x, y + 1.5, z, 0, 1, 0, 12) < 8 ? 2 : 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (World.ray(x, y + 1.5, z, dx, 0, dz, 12) < 4.5) sc++;
    return (c[k] = sc >= 4 ? 1 : 0);
  },
  shotV: { ar: [3200, 150, 0.5, 1], smg: [4200, 190, 0.42, 0.85], sg: [1800, 90, 0.8, 1.2], lmg: [2600, 120, 0.55, 1.1], mr: [2400, 110, 0.65, 1.1], sr: [1700, 70, 0.9, 1.4], pi: [3600, 170, 0.45, 0.8] },
});
{
  const shot0 = Snd.shot;
  Snd.shot = function (cls, dist = 0, pan = 0) {
    if (!this.ctx) return; const a = 1 / (1 + dist * dist / 180); if (a < 0.02) return; const v = this.shotV[cls] || this.shotV.ar, cx = this._ctx || {}, far = clamp((dist - 12) / 40, 0, 1);
    const delay = dist > 20 ? Math.min(0.25, dist / 343) : 0, cut = v[0] * (1 - far * 0.75), wid = cx.wid || '', pitch = 0.9 + ((wid.charCodeAt(0) || 0) % 7) * 0.035;
    // cerca: chasquido brillante + cuerpo + golpe grave; lejos: más grave, sin chasquido y con retraso (velocidad del sonido)
    if (far < 0.6) this.nz(0.05, 9000 * pitch, 3500, 0.12 * v[2] * a * (1 - far), pan, 'highpass', delay);
    this.nz(0.13 * v[3], cut * pitch, 300, v[2] * a, pan, 'lowpass', delay);
    this.tone(v[1] * pitch, 40, 0.12 * v[3], v[2] * 0.9 * a, 'triangle', pan, delay);
    // cola: interior = reflexiones cortas y oscuras; exterior = ecos largos (rebote en los edificios)
    const room = cx.x !== undefined ? this.room(cx.x, cx.y || 0, cx.z) : 0;
    if (room) { for (const [d, g] of [[0.035, 0.3], [0.07, 0.22], [0.11, 0.15]]) this.nz(0.1, 1100, 220, v[2] * a * g, pan, 'lowpass', delay + d); this.nz(0.32, 700, 120, v[2] * a * 0.12, pan, 'lowpass', delay + 0.05); }
    else { this.nz(0.22, 1600, 300, v[2] * a * 0.16, pan, 'lowpass', delay + 0.22); this.nz(0.35, 900, 200, v[2] * a * 0.09, pan, 'lowpass', delay + 0.5); this.nz(0.8, 600, 120, v[2] * a * 0.05, pan, 'lowpass', delay + 0.1); }
  };
  // contexto de quién dispara (para el timbre por arma y la cola de interior/exterior)
  const bf = Bots.fire; Bots.fire = function (b) { Snd._ctx = { wid: b.wid, x: b.pos.x, y: b.pos.y, z: b.pos.z }; try { return bf.apply(this, arguments); } finally { Snd._ctx = null; } };
  for (const fn of ['tshoot', 'shoot']) { const f0 = Pl[fn]; if (!f0) continue; Pl[fn] = function (sl) { Snd._ctx = { wid: sl && sl.wid, x: this.pos.x, y: this.pos.y, z: this.pos.z }; try { return f0.apply(this, arguments); } finally { Snd._ctx = null; } }; }
  // recarga por partes: el sonido sale cuando la mano saca y mete el cargador (ARM4.mag) y al tirar de la palanca
  Snd.reload = function () { this.tone(500, 380, 0.04, 0.08, 'square'); };
  Snd.reloadEnd = function () { };
  // escopetas: cartuchos uno a uno durante la recarga
  const pu = Pl.update; Pl.update = function (dt) {
    const rt0 = this.reloadT, r = pu.apply(this, arguments), sl = this.slot && this.slot(), st = sl && sl.st;
    if (st && this.reloadT > 0 && this.reloadDur > 0 && st.cls === 'sg') { const u0 = 1 - rt0 / this.reloadDur, u1 = 1 - this.reloadT / this.reloadDur; for (const q of [0.2, 0.38, 0.56, 0.74]) if (u0 < q && u1 >= q) { Snd.tone(1700, 1100, 0.035, 0.1, 'square'); Snd.nz(0.05, 2600, 900, 0.1, 0, 'bandpass'); } }
    return r;
  };
  // tiempo de sacar propio de cada arma
  const sw = Pl.swap; Pl.swap = function () { const c0 = this.cur, r = sw.apply(this, arguments); if (this.cur !== c0) { const st = this.slot().st; this.swapT = (st.draw || 0.35) * (this.hasPerk('manos') ? 0.7 : 1); } return r; };
  const sh = Pl.setHand; Pl.setHand = function (h) { const h0 = this.hand, r = sh.apply(this, arguments); if (h === 'gun' && h0 !== 'gun' && this.hand === 'gun') this.swapT = Math.max(this.swapT, (this.slot().st.draw || 0.35) * 0.85); return r; };
  // primera persona
  const vf = VM.fire; VM.fire = function (cls) { const r = vf.apply(this, arguments); ARM4.fire(cls); return r; };
  const vs = VM.set; VM.set = function () { ARM4.magRel = null; ARM4.hideShells(); return vs.apply(this, arguments); };
  const vu = VM.update; VM.update = function (dt) { const r = vu.apply(this, arguments), m = this.model; if (m && (!Pl.hand || Pl.hand === 'gun')) { ARM4.update(dt); ARM4.inspect(m, dt); } else ARM4.hideShells(); return r; };
}

// ---------- impactos según la superficie y agujeros de bala ----------
const HOLES = {
  N: 48, kinds: ['metal', 'concrete', 'wood', 'glass'], im: {}, i: {},
  tex(kind) {
    const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); x.translate(S / 2, S / 2);
    const ink = 'rgba(30,22,40,0.95)';
    if (kind === 'metal') { x.fillStyle = 'rgba(255,240,200,0.9)'; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.fillStyle = ink; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.strokeStyle = 'rgba(60,50,70,.7)'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * 1.05; x.beginPath(); x.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); x.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); x.stroke(); } }
    else if (kind === 'concrete') { x.fillStyle = 'rgba(60,55,70,0.55)'; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = 15 + (i % 3) * 4; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.fillStyle = ink; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.strokeStyle = ink; x.lineWidth = 2.2; for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; x.beginPath(); x.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); x.lineTo(Math.cos(a + 0.2) * 20, Math.sin(a + 0.2) * 20); x.stroke(); } }
    else if (kind === 'wood') { x.fillStyle = 'rgba(240,200,140,0.95)'; x.beginPath(); x.ellipse(0, 0, 13, 9, 0.4, 0, 7); x.fill(); x.fillStyle = ink; x.beginPath(); x.arc(0, 0, 6.5, 0, 7); x.fill(); x.strokeStyle = 'rgba(90,55,30,.9)'; x.lineWidth = 2; for (const a of [0.3, 2.1, 3.9]) { x.beginPath(); x.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); x.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); x.stroke(); } }
    else { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + (i % 2) * 0.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * (22 + (i % 3) * 5), Math.sin(a) * (22 + (i % 3) * 5)); x.stroke(); } x.beginPath(); x.arc(0, 0, 11, 0, 7); x.stroke(); x.fillStyle = 'rgba(40,60,80,0.9)'; x.beginPath(); x.arc(0, 0, 4, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  },
  init(scene) {
    const g = new THREE.PlaneGeometry(0.13, 0.13), z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const k of this.kinds) { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: this.tex(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), this.N); m.frustumCulled = false; m.renderOrder = 2; for (let i = 0; i < this.N; i++) m.setMatrixAt(i, z); scene.add(m); this.im[k] = m; this.i[k] = 0; }
  },
  add(kind, x, y, z, n) {
    const m = this.im[kind]; if (!m) return; const o = this._o || (this._o = new THREE.Object3D()); o.position.set(x + n[0] * 0.006, y + n[1] * 0.006, z + n[2] * 0.006); o.lookAt(x + n[0], y + n[1], z + n[2]); o.rotateZ(Math.random() * 6.28); const s = rnd(0.75, 1.15); o.scale.set(s, s, 1); o.updateMatrix();
    m.setMatrixAt(this.i[kind] = (this.i[kind] + 1) % this.N, o.matrix); m.instanceMatrix.needsUpdate = true;
  },
  clear() { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (const k in this.im) { const m = this.im[k]; for (let i = 0; i < this.N; i++) m.setMatrixAt(i, z); m.instanceMatrix.needsUpdate = true; } },
};
{
  // partículas nuevas: astillas de madera, fragmentos de cristal y lascas de hormigón
  const addKind = (k, mat, n) => { if (FX.pk[k] || !FX.pk.dust) return; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), mat, n), z = new THREE.Matrix4().makeScale(0, 0, 0); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setMatrixAt(i, z); FX.pk.dust.im.parent.add(im); FX.pk[k] = { im, i: 0, live: 0, it: Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 1, sy: 1, sz: 1, r: 0 })) }; FX.mats[k] = mat; };
  const fi = FX.init; FX.init = function (scene) { const r = fi.apply(this, arguments); addKind('wood', Toon.mat({ color: LC('#b07a45') }), 50); addKind('glass', new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.9, 2.2), toneMapped: false, transparent: true, opacity: 0.85 }), 40); addKind('chip', Toon.mat({ color: LC('#8d8a92') }), 50); HOLES.init(scene); return r; };
  const surfOf = () => { const k = World.hitK, b = k >= 0 && World.boxes[k]; if (!b) return 'concrete'; if (b.surf) return b.surf; return b.kd === 'cont' || b.kd === 'plat' || b.kd === 'prop' ? 'metal' : b.kd === 'wood' ? 'wood' : 'concrete'; };
  FX.impact = function (x, y, z, n, prop) {
    const s = surfOf(), V = typeof VFXC !== 'undefined' ? VFXC : null, nx = n[0], ny = n[1], nz = n[2];
    if (s === 'metal') { for (let i = 0; i < 5; i++) this.part('spark', x, y, z, nx * 5 + rnd(-3, 3), ny * 5 + rnd(0, 4), nz * 5 + rnd(-3, 3), 0.1 + Math.random() * 0.15, 0.4, 0.4, 1.6); if (V) V.star(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02, 0.2, 0.07, 0xfff1b0); this.puff(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06, 0.06, 0.3, 0.3, 0.3, 0xb9b4ad, 0.2); if (Math.random() < 0.5) Snd.tone(2400 + Math.random() * 900, 1800, 0.05, 0.035, 'triangle'); }
    else if (s === 'wood') { for (let i = 0; i < 6; i++) this.part('wood', x, y, z, nx * 3 + rnd(-2, 2), ny * 3 + rnd(0.5, 3), nz * 3 + rnd(-2, 2), 0.35 + Math.random() * 0.3, 0.25, 0.25, 1.4); this.puff(x + nx * 0.08, y + ny * 0.08, z + nz * 0.08, 0.08, 0.45, 0.45, 0.35, 0xc9a77a, 0.25); }
    else if (s === 'glass') { for (let i = 0; i < 8; i++) this.part('glass', x, y, z, nx * 2.5 + rnd(-2.5, 2.5), ny * 2 + rnd(-0.5, 2.5), nz * 2.5 + rnd(-2.5, 2.5), 0.4 + Math.random() * 0.3, 0.35, 0.05, 0.35); if (V) V.star(x, y, z, 0.24, 0.08, 0xe8fbff); Snd.tone(3200, 2600, 0.06, 0.05, 'triangle'); }
    else { for (let i = 0; i < 5; i++) this.part('chip', x, y, z, nx * 3 + rnd(-2, 2), ny * 3 + rnd(0, 3), nz * 3 + rnd(-2, 2), 0.3 + Math.random() * 0.25, 0.4, 0.4, 0.4); this.puff(x + nx * 0.1, y + ny * 0.1, z + nz * 0.1, 0.14, 0.75, 0.6, 0.5, 0x8f8a82, 0.3); if (V && Math.random() < 0.5) V.star(x, y, z, 0.16, 0.06, 0xfff3c4); }
    if (!prop || s === 'metal') HOLES.add(s, x, y, z, n);
  };
  const wb = World.build; World.build = function () { const r = wb.apply(this, arguments); HOLES.clear(); Snd._room = null; return r; };
}
