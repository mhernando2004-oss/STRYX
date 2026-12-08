/* ===== Fase 3: cuchillo =====
   Cuchillo futurista nuevo (tanto con filo de energía) en agarre natural. Ataque principal: tajos diagonales que
   alternan derecha→izquierda / izquierda→derecha en combo de 3 (anticipación, golpe con estela anime y recuperación).
   Secundario: estocada fuerte (más daño, más recuperación). El golpe se detecta barriendo rayos durante los fotogramas
   activos (siguen a la hoja); por la espalda hace más daño. Al acertar: parón de 50 ms, sacudida, chispas o salpicón de
   tinta y un sonido distinto si das a un jugador o a una pared. Sacar el cuchillo e inspeccionarlo tienen animación
   propia y con el cuchillo en la mano corres un poco más. */
// ---------- modelo: el mango va a lo largo de +Y, la hoja hacia -Y, el filo hacia -Z ----------
Blade.make = function (skin) {
  const ks = D.knives.find(k => k.id === skin) || D.knives[0], cm = D.camos[ks.c] || D.camos.base, base = ks.c === 'base';
  const c = base ? ['#2b2f38', '#353a44', (D.agentById[P.tac && P.tac.agent] || {}).col ? '#' + new THREE.Color(D.agentById[P.tac.agent].col).getHexString() : '#41e0ff'] : cm.c, key = 'knife2|' + skin + '|' + c[2];
  if (!GUN.geo.knife2) {
    const o = { a: [], b: [], d: [], m: [], n: [] }, E = (s, pts, t, x, b) => GUN.E(o, s, pts, t, x, b);
    // hoja de punta recortada (f = lado del filo, y = a lo largo), más larga y ancha: bisel claro en el filo, filo de energía,
    // canal oscuro, dientes en el lomo junto a la guarda y marcas de luz
    E('m', [[-0.013, 0.0], [0.019, 0.0], [0.02, -0.12], [0.016, -0.166], [0.002, -0.206], [-0.006, -0.186], [-0.013, -0.152]], 0.0058, 0, 0.0012);
    E('b', [[0.0125, -0.004], [0.0206, -0.004], [0.0212, -0.12], [0.0172, -0.168], [0.003, -0.208], [0.0008, -0.199], [0.0128, -0.163], [0.0148, -0.12]], 0.0049, 0, 0.0005);
    E('n', [[0.0182, -0.008], [0.0216, -0.008], [0.0222, -0.121], [0.0181, -0.169], [0.0036, -0.209], [0.0028, -0.204], [0.0168, -0.166], [0.0196, -0.12]], 0.0068, 0, 0.0004);
    GUN.B(o, 'd', 0.0062, 0.092, 0.0038, 0, -0.072, -0.0012); // canal
    GUN.R(o, 'm', 0.0074, 0.15, 0.0042, 0, -0.08, -0.0112, 0.0012); // lomo grueso
    for (let i = 0; i < 6; i++) E('m', [[-0.0135, -0.012 - i * 0.0075], [-0.0175, -0.0145 - i * 0.0075], [-0.0135, -0.0185 - i * 0.0075]], 0.0046, 0, 0.0003); // dientes del lomo
    for (let i = 0; i < 3; i++) GUN.B(o, 'n', 0.0064, 0.0055, 0.0022, 0, -0.036 - i * 0.012, 0.0062); // marcas de luz
    GUN.B(o, 'n', 0.0063, 0.04, 0.0012, 0, -0.135, 0.0078); // veta de luz hacia la punta
    // guarda hexagonal ancha con orejetas, tornillos y piloto
    E('d', [[-0.027, 0.0], [0.036, 0.0], [0.041, 0.0075], [0.034, 0.016], [-0.021, 0.016], [-0.029, 0.0075]], 0.019, 0, 0.002);
    for (const sx of [-1, 1]) { GUN.R(o, 'm', 0.004, 0.009, 0.03, sx * 0.0112, 0.008, 0.006, 0.0012); GUN.B(o, 'b', 0.0016, 0.0034, 0.0034, sx * 0.0134, 0.008, -0.012); GUN.B(o, 'b', 0.0016, 0.0034, 0.0034, sx * 0.0134, 0.008, 0.024); }
    GUN.B(o, 'n', 0.0196, 0.0032, 0.009, 0, 0.0078, 0.032);
    // mango ergonómico con huecos para los dedos, paneles oscuros, anillos y tira de luz en el lomo
    E('a', [[-0.0145, 0.015], [0.0165, 0.015], ['q', 0.0225, 0.033, 0.0165, 0.049], ['q', 0.0225, 0.065, 0.0165, 0.081], ['q', 0.0225, 0.097, 0.0165, 0.113], [-0.0152, 0.113], ['q', -0.0195, 0.064, -0.0145, 0.015]], 0.0236, 0, 0.0038);
    for (const sx of [-1, 1]) E('d', [[-0.009, 0.03], [0.011, 0.03], [0.012, 0.098], [-0.0095, 0.098]], 0.0012, sx * 0.0119, 0.0004);
    for (let i = 0; i < 5; i++) GUN.R(o, 'd', 0.0244, 0.0034, 0.0315, 0, 0.022 + i * 0.022, 0.001, 0.0011);
    GUN.B(o, 'n', 0.0242, 0.07, 0.0022, 0, 0.066, -0.0149);
    // pomo anguloso con emisor y anilla para el cordón
    E('d', [[-0.016, 0.111], [0.018, 0.111], [0.022, 0.123], [0.009, 0.139], [-0.013, 0.135]], 0.025, 0, 0.003);
    GUN.B(o, 'n', 0.0256, 0.0042, 0.013, 0, 0.133, 0.0035);
    { const t = new THREE.TorusGeometry(0.0062, 0.0016, 6, 16); t.rotateY(Math.PI / 2); t.translate(0, 0.142, -0.008); o.m.push(t); }
    const U = THREE.BufferGeometryUtils, merged = {};
    for (const k in o) { if (!o[k].length) continue; merged[k] = U.mergeBufferGeometries(o[k].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; })); merged[k].computeBoundingSphere(); }
    GUN.geo.knife2 = merged;
  }
  let mm = GUN.mats[key];
  if (!mm) mm = GUN.mats[key] = { a: Ink.soft(Toon.mat({ map: GUN.polymer(), color: LC(c[0]) })), b: ARMS.mat('#d9dee4', 't'), d: ARMS.mat('#16181d', 't'), m: ARMS.mat(base ? '#3a404a' : c[1], 't'), n: ARMS.mat(c[2], 'neon') };
  const g = new THREE.Group(); for (const k in GUN.geo.knife2) { const m = new THREE.Mesh(GUN.geo.knife2[k], mm[k]); m.userData.shared = m.userData.sharedGeo = true; m.userData.slot = k; g.add(m); }
  g.userData.glow = c[2]; return g;
};

const KN = {
  // movimientos: tiempos en segundos; act = ventana activa (hay daño); keys = [t (0-1), pos, pulgar/hoja, dorso, mano izquierda]
  // claves: [u (0-1), posición de la mano, pulgar/hoja, dorso, mano izquierda, curva para llegar a esta clave]
  // curvas: 'out' frena al llegar (anticipación y final), 'in' acelera (el golpe), 'io' suave. Cada tajo: anticipación →
  // golpe que acelera → seguimiento que se pasa un poco → recuperación que se asienta
  M: (() => {
    // cada clave da la dirección de la hoja (T) y hacia dónde mira el filo (F); el dorso de la mano sale de ahí (B = F × T)
    const nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const bk = (T, F) => { T = nz(T); const d = dot(F, T); return nz(cr(nz(F.map((x, i) => x - d * T[i])), T)); };
    const IT = [-0.29, 0.39, -0.87], IF = [-0.15, -0.95, -0.2], I = [[0.16, -0.17, -0.38], nz(IT), bk(IT, IF), [-0.2, -0.2, -0.42]];
    const K = (u, p, t, f, l, e) => [u, p || I[0], t ? nz(t) : I[1], t ? bk(t, f) : I[2], l || I[3], e || 'io'], idle = (u, e) => [u, I[0], I[1], I[2], I[3], e || 'io'];
    return {
      // tajo de derecha a izquierda bajando (filo delante en todo el arco)
      a: { dur: 0.44, act: [0.1, 0.2], cancel: 0.29, dmg: [50, 100], sw: [[0.62, 0.42], [-0.62, -0.42]], keys: [idle(0),
        K(0.14, [0.235, -0.02, -0.31], [-0.32, 0.86, -0.38], [-0.9, -0.1, -0.3], [-0.21, -0.21, -0.41], 'out'), K(0.23, [0.244, -0.01, -0.316], [-0.3, 0.88, -0.36], [-0.9, -0.1, -0.3], [-0.21, -0.21, -0.41]),
        K(0.34, [0.05, -0.1, -0.44], [-0.55, 0.3, -0.78], [-0.75, -0.55, 0.2], [-0.24, -0.25, -0.38], 'in'), K(0.46, [-0.19, -0.25, -0.37], [-0.85, -0.35, -0.38], [-0.3, -0.9, 0.2], [-0.26, -0.27, -0.37], 'out'),
        K(0.56, [-0.212, -0.27, -0.365], [-0.86, -0.4, -0.32], [-0.3, -0.9, 0.2], [-0.26, -0.27, -0.37], 'out'), K(0.85, [0.164, -0.172, -0.378], IT, IF), idle(1)] },
      // revés de izquierda a derecha subiendo
      b: { dur: 0.44, act: [0.1, 0.2], cancel: 0.29, dmg: [50, 100], sw: [[-0.62, -0.42], [0.62, 0.42]], keys: [idle(0),
        K(0.14, [-0.115, -0.24, -0.31], [-0.75, -0.3, -0.58], [0.9, 0.3, -0.1], [-0.15, -0.15, -0.45], 'out'), K(0.23, [-0.124, -0.248, -0.316], [-0.76, -0.32, -0.56], [0.9, 0.3, -0.1], [-0.15, -0.15, -0.45]),
        K(0.34, [0.06, -0.12, -0.44], [0.4, 0.4, -0.82], [0.85, 0.4, 0.3], [-0.2, -0.2, -0.43], 'in'), K(0.46, [0.25, 0.03, -0.35], [0.85, 0.5, -0.2], [0.3, 0.9, 0.2], [-0.21, -0.21, -0.42], 'out'),
        K(0.56, [0.266, 0.045, -0.345], [0.85, 0.52, -0.16], [0.3, 0.9, 0.2], [-0.21, -0.21, -0.42], 'out'), K(0.85, [0.156, -0.166, -0.384], IT, IF), idle(1)] },
      // remate horizontal a la altura del pecho
      c: { dur: 0.54, act: [0.12, 0.25], cancel: 0.37, dmg: [60, 110], sw: [[0.72, 0.06], [-0.72, -0.06]], keys: [idle(0),
        K(0.14, [0.25, -0.06, -0.29], [0.88, 0.22, 0.42], [0.1, -0.2, -0.95], [-0.24, -0.24, -0.38], 'out'), K(0.22, [0.26, -0.055, -0.285], [0.9, 0.2, 0.4], [0.1, -0.2, -0.95], [-0.24, -0.24, -0.38]),
        K(0.34, [0.03, -0.1, -0.46], [-0.3, 0.1, -0.95], [-0.95, -0.1, 0.3], [-0.26, -0.26, -0.36], 'in'), K(0.46, [-0.24, -0.12, -0.38], [-0.95, 0.05, -0.3], [-0.1, -0.1, 0.99], [-0.27, -0.27, -0.35], 'out'),
        K(0.57, [-0.262, -0.13, -0.37], [-0.95, 0.02, -0.26], [-0.1, -0.1, 0.99], [-0.27, -0.27, -0.35], 'out'), K(0.86, [0.164, -0.172, -0.378], IT, IF), idle(1)] },
      // estocada: carga hacia atrás con tensión, empuja con todo el cuerpo, aguanta y vuelve
      stab: { dur: 0.82, act: [0.22, 0.31], cancel: 0.64, dmg: [75, 150], heavy: true, sw: [[0.07, 0.05], [-0.05, -0.04]], keys: [idle(0),
        K(0.13, [0.185, -0.075, -0.25], [-0.08, 0.28, -0.96], [-0.05, -0.97, -0.25], [-0.17, -0.24, -0.35], 'out'), K(0.27, [0.195, -0.06, -0.205], [-0.06, 0.3, -0.95], [-0.05, -0.97, -0.25], [-0.16, -0.25, -0.33]),
        K(0.34, [0.095, -0.125, -0.56], [-0.18, 0.12, -0.98], [-0.05, -0.99, -0.1], [-0.25, -0.31, -0.31], 'in'), K(0.39, [0.09, -0.13, -0.585], [-0.19, 0.11, -0.98], [-0.05, -0.99, -0.1], [-0.25, -0.31, -0.31], 'out'),
        K(0.56, [0.1, -0.135, -0.54], [-0.2, 0.14, -0.97], [-0.05, -0.99, -0.1], [-0.24, -0.3, -0.33]), K(0.78, [0.145, -0.16, -0.41], [-0.26, 0.32, -0.91], IF, [-0.21, -0.22, -0.4]), idle(1)] },
      // sacar: sube desde abajo con la hoja hacia abajo, da una vuelta en la mano, se pasa un poco y se asienta
      draw: { dur: 0.5, keys: [K(0, [0.24, -0.5, -0.28], [0.25, -0.55, -0.8], [0.3, 0.3, 0.9], [-0.22, -0.5, -0.4]), K(0.5, [0.17, -0.14, -0.36], [-0.22, 0.55, -0.8], [-0.15, -0.85, -0.5], [-0.21, -0.2, -0.42], 'out'),
        K(0.7, [0.155, -0.178, -0.385], [-0.3, 0.36, -0.88], IF), idle(1)] },
    };
  })(),
  E: { io: x => x * x * (3 - 2 * x), in: x => x * x * x, out: x => 1 - (1 - x) * (1 - x) * (1 - x) },
  REACH: 2.4, mv: null, t: 0, combo: 0, lastEnd: -9, queue: null, stop: 0, hit: null, wall: false, drawT: 0, hand0: null,
  _v: [0, 0, 0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3()), _q: [0, 0, 0].map(() => new THREE.Quaternion()), _Y: new THREE.Vector3(0, 1, 0), tipP: null,
  // pide un ataque (se llama cada fotograma mientras se mantiene el botón): encadena si llega en la ventana de combo
  attack(p, heavy) {
    if (p.swapT > 0 || this.drawT > 0) return;
    if (this.mv) { if (this.t >= this.mv.act[1]) this.queue = heavy ? 'stab' : 'next'; return; }
    this.start(p, heavy ? 'stab' : null);
  },
  start(p, id) {
    if (!id) { const c = G.now - this.lastEnd < 0.55 ? (this.combo + 1) % 3 : 0; this.combo = c; id = 'abc'[c]; }
    const mv = this.mv = this.M[id]; mv.id = id; this.t = 0; this.queue = null; this.hit = new Set(); this.wall = false; this.sw0 = undefined; this.stop = 0; VM.inspT = 0;
    p.kHeavy = !!mv.heavy; p.kSide = id === 'b'; p.kAtkD = p.kAtkT = mv.dur;
    if (mv.heavy) Snd.noise(0.2, 1300, 380, 0.22, 0, 'bandpass'); else { Snd.noise(0.13, 2900, 800, 0.17, 0, 'bandpass'); Snd.noise(0.09, 5200, 2200, 0.05, 0, 'highpass'); G.shake = Math.max(G.shake || 0, 0.004); }
  },
  update(p, dt) {
    if (p.hand !== 'knife') { this.mv = null; this.drawT = 0; this.hand0 = p.hand; return; }
    if (this.hand0 !== 'knife') { this.hand0 = 'knife'; this.drawT = p.kAtkT > 0 ? 0 : 0.5; this._clink = 0; Snd.tone(1400, 2300, 0.08, 0.05, 'triangle'); Snd.noise(0.1, 4200, 1800, 0.06, 0, 'highpass'); }
    if (this.drawT > 0) this.drawT = Math.max(0, this.drawT - dt);
    if (!this.mv) return;
    if (this.stop > 0) { this.stop -= dt; p.kAtkT = Math.max(0.001, this.mv.dur - this.t); return; } // parón al acertar: la animación se congela un instante
    const mv = this.mv, t0 = this.t; this.t = Math.min(mv.dur, this.t + dt); p.kAtkT = Math.max(0.001, mv.dur - this.t);
    if (mv.heavy && t0 < mv.act[0] && this.t >= mv.act[0]) { G.shake = Math.max(G.shake || 0, 0.012); Snd.noise(0.16, 700, 160, 0.16, 0, 'lowpass'); } // la estocada pega con todo el cuerpo
    if (this.t > mv.act[0] && t0 < mv.act[1]) this.sweep(p, mv);
    if (this.queue && this.t >= mv.cancel) { const q = this.queue; this.lastEnd = G.now; this.start(p, q === 'stab' ? 'stab' : null); return; }
    if (this.t >= mv.dur) { this.mv = null; this.lastEnd = G.now; p.kAtkT = 0.0005; } // el jugador lo baja a 0 (y vuelve al arma si era golpe rápido)
  },
  // barrido: durante la ventana activa se lanzan rayos desde el ojo que recorren el arco del tajo por la pantalla
  // (cruza la mira en el centro de la ventana, así el golpe cae donde apuntas); el arco va del tramo anterior al actual
  sweep(p, mv) {
    const o = p.eye(), V = this._v, a = mv.act, s1 = clamp((this.t - a[0]) / (a[1] - a[0]), 0, 1), s0 = this.sw0 === undefined || this.sw0 > s1 ? Math.max(0, s1 - 0.2) : this.sw0, n = 4;
    this._eu = this._eu || new THREE.Euler(0, 0, 0, 'YXZ'); this._eu.set(p.pitch, p.yaw, 0); const q = this._q[2].setFromEuler(this._eu);
    const f = V[3].set(0, 0, -1).applyQuaternion(q), r = V[4].set(1, 0, 0).applyQuaternion(q), u = V[5].set(0, 1, 0).applyQuaternion(q), A = mv.sw[0], B = mv.sw[1];
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n, x = A[0] + (B[0] - A[0]) * s, y = A[1] + (B[1] - A[1]) * s, d = V[7].copy(f).addScaledVector(r, x).addScaledVector(u, y).normalize();
      // alcance: un poco menos en los bordes del arco (la hoja llega más lejos por delante)
      const reach = this.REACH * (1 - 0.18 * Math.min(1, Math.hypot(x, y))), wt = World.ray(o.x, o.y, o.z, d.x, d.y, d.z, reach);
      let best = null, bt = wt; for (const e of G.soldiers) { if (!e.alive || e === p || e.team === p.team || this.hit.has(e)) continue; const h = hitSoldier(e, o.x, o.y, o.z, d.x, d.y, d.z, bt); if (h && h.t < bt) { bt = h.t; best = e; } }
      const hx = o.x + d.x * bt, hy = o.y + d.y * bt, hz = o.z + d.z * bt;
      if (best) {
        this.hit.add(best); const ax = p.pos.x - best.pos.x, az = p.pos.z - best.pos.z, al = Math.hypot(ax, az) || 1, back = (-Math.sin(best.yaw) * ax - Math.cos(best.yaw) * az) / al < -0.25;
        const dmg = (best.zombie ? 1.6 : 1) * mv.dmg[back ? 1 : 0]; Combat.damage(best, dmg, p, { head: false, wid: 'Cuchillo', melee: true, dist: bt, back });
        HUD.hitmarker(false, !best.alive); FX.burst(hx, hy, hz, 8, 'blood', 2.6); if (typeof VFXC !== 'undefined') { VFXC.splat(hx, hy, hz); VFXC.star(hx, hy, hz, 0.32, 0.12, 0xffffff, [1, 0.35, 0.3]); }
        this.feel(true, back);
      } else if (wt < reach - 0.01 && !this.wall) {
        this.wall = true; const nx = World.hitN ? World.hitN.slice() : [0, 1, 0]; FX.impact(hx, hy, hz, nx, World.hitProp);
        if (typeof VFXC !== 'undefined') VFXC.star(hx - d.x * 0.03, hy - d.y * 0.03, hz - d.z * 0.03, 0.26, 0.1, 0xfff3c4); this.feel(false);
      }
    }
    this.sw0 = s1;
  },
  // respuesta al golpe: parón, sacudida y sonido (carne o pared)
  feel(flesh, back) {
    this.stop = flesh ? 0.055 : 0.04; G.shake = Math.max(G.shake, flesh ? (back ? 0.03 : 0.022) : 0.014);
    if (flesh) { Snd.noise(0.1, 900, 180, 0.32, 0, 'lowpass'); Snd.tone(170, 60, 0.1, 0.28, 'sine'); if (back) Snd.tone(520, 260, 0.12, 0.12, 'square', 0, 0.02); }
    else { Snd.tone(2650, 2250, 0.09, 0.11, 'square'); Snd.tone(3900, 3550, 0.14, 0.07, 'triangle', 0, 0.012); Snd.noise(0.05, 6000, 2600, 0.14, 0, 'highpass'); }
  },

  // ---------- primera persona ----------
  ss(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
  pose(mv, u) { // interpola las claves con la curva de cada tramo → pos, T, B, L
    const K = mv.keys; let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], x = clamp((u - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1), k = (this.E[b[5]] || this.E.io)(x);
    const L = (p, q) => p.map((v, j) => v + (q[j] - v) * k); return { pos: L(a[1], b[1]), T: L(a[2], b[2]), B: L(a[3], b[3]), Lh: L(a[4], b[4]) };
  },
  build(vm) {
    if (this.g && this.kid === ((P.tac && P.tac.knife) || 'base') + '|' + vm.armKey) return;
    if (this.g) vm.root.remove(this.g); this.kid = ((P.tac && P.tac.knife) || 'base') + '|' + vm.armKey;
    const g = this.g = new THREE.Group(); vm.root.add(g); this.R = VMH.arm('r'); this.L = VMH.arm('l'); if (!this.R || !this.L) { this.g = null; return; }
    for (const A of [this.R, this.L]) { g.add(A.g); A.up = new THREE.Mesh(VMH.sleeveGeo, A.sl.material); A.up.scale.set(1.14, 1, 1.14); A.el = new THREE.Mesh(VMA.elbowGeo || (VMA.elbowGeo = new THREE.SphereGeometry(0.056, 14, 10)), A.cf.material); A.g.add(A.up, A.el); }
    // mano derecha en un grupo propio (es el que se mueve; el estiramiento anime lo sigue); hoja en agarre natural
    this.hand = new THREE.Group(); g.add(this.hand); this.hand.add(this.R.h.root); Hands.pose(this.R.h, Hands.P.grip); VMA.center(this.R); this.R.h.root.position.copy(this.R.c).negate();
    this.spin = new THREE.Group(); this.wrap = new THREE.Group(); this.R.h.root.add(this.wrap); this.wrap.position.copy(Hands.gripCenter(this.R.h)); this.wrap.add(this.spin);
    const b = this.blade = Blade.make((P.tac && P.tac.knife) || 'base'); b.scale.setScalar(1.3 / this.R.h.root.scale.x);
    // ejes: hoja (-Y del cuchillo) por el lado del pulgar (+Y de la mano), filo (-Z del cuchillo) hacia los dedos (-Z de la mano)
    b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1)));
    b.position.set(0, 0.058 * b.scale.y, 0.004); this.spin.add(b);
    this.tip = new THREE.Object3D(); this.tip.position.set(0, -0.205, -0.002); b.add(this.tip); this.mid = new THREE.Object3D(); this.mid.position.set(0, -0.11, 0.0); b.add(this.mid);
    vm.root.add(this.L.h.root); Hands.pose(this.L.h, Hands.P.relax); VMA.center(this.L);
    ESTILO.hull(g, ESTILO.contorno.mano, o => !o.userData.slot || /^[abdm]$/.test(o.userData.slot)); ESTILO.hull(this.L.h.root, ESTILO.contorno.mano);
    this.trailInit(vm);
  },
  vm(vm, dt, p) {
    this.build(vm); if (!this.g) return; this.g.visible = true; this.L.h.root.visible = true; const V = this._v, [q0, q1] = this._q;
    // movimiento base: balanceo, bamboleo (más al esprintar) y aterrizaje con los muelles del arma
    vm.springs(dt, p, 0);
    const sf = Math.min(1, p.speedNow / 6) * (p.ground ? 1 : 0.2) * (1 + 0.7 * vm.sprintL), bt = p.bobT * 1.45, bx = Math.sin(bt) * 0.016 * sf, by = Math.abs(Math.cos(bt)) * 0.018 * sf, br = Math.sin(G.now * 1.6) * 0.004;
    const mv = this.mv, idle = this.M.a.keys[0], dr = this.drawT > 0 ? 1 - this.drawT / this.M.draw.dur : -1;
    let P0 = mv ? this.pose(mv, this.t / mv.dur) : dr >= 0 ? this.pose(this.M.draw, dr) : { pos: idle[1], T: idle[2], B: idle[3], Lh: idle[4] };
    let pos = V[0].fromArray(P0.pos), T = V[1].fromArray(P0.T), B = V[2].fromArray(P0.B), Lh = V[3].fromArray(P0.Lh), spin = 0, fing = 0, toss = 0;
    pos.x += bx + vm.sx; pos.y += -by + vm.sy + vm.landY + br; Lh.x += -bx * 0.6 + vm.sx; Lh.y += -by * 0.8 + vm.sy + vm.landY + br * 1.3;
    const ag = vm.sprintL; pos.y -= 0.04 * ag; T.z += 0.3 * ag; Lh.y -= 0.05 * ag; // al esprintar la hoja apunta más abajo
    // reposo: la muñeca no está quieta del todo (balanceo lento de la hoja)
    if (!mv && dr < 0) { const w = G.now; B.x += 0.05 * Math.sin(w * 0.8); T.y += 0.035 * Math.sin(w * 1.1 + 1); T.x += 0.02 * Math.sin(w * 0.6); }
    // sacar: una vuelta completa en la mano mientras sube, con un clic al asentarse
    if (dr >= 0) { spin = -Math.PI * 2 * this.E.out(clamp((dr - 0.05) / 0.5, 0, 1)); if (dr > 0.6 && !this._clink) { this._clink = 1; Snd.tone(2300, 2100, 0.05, 0.06, 'triangle'); Snd.noise(0.04, 7000, 3000, 0.04, 0, 'highpass'); } }
    // inspección: lo acerca, enseña las dos caras de la hoja, lo hace girar entre los dedos, lo lanza al aire y lo recoge
    if (vm.inspT > 0) { vm.inspT -= dt; const t = 2.6 - vm.inspT, k = this.E.out(clamp(t / 0.4, 0, 1)) * (1 - this.E.io(clamp((t - 2.2) / 0.4, 0, 1))), sd = this.E.io(clamp((t - 0.45) / 0.5, 0, 1)) * (1 - this.E.io(clamp((t - 0.95) / 0.3, 0, 1)));
      pos.lerp(V[4].set(0.07, -0.095, -0.31), k); T.lerp(V[5].set(-0.35, 0.62, -0.7), k); B.lerp(V[6].set(0.1 - 0.9 * sd, 0.75 - 0.2 * sd, 0.65 + 0.1 * sd), k); Lh.lerp(V[7].set(-0.22, -0.3, -0.38), k);
      if (t > 1.0 && t < 1.58) { const u = (t - 1.0) / 0.58; spin = Math.PI * 4 * this.E.io(u); fing = Math.sin(Math.PI * u) * 0.8; }
      if (t > 1.62 && t < 2.18) { const u = (t - 1.62) / 0.56; toss = Math.sin(Math.PI * u); spin = Math.PI * 2 * this.E.io(u); fing = Math.min(1, toss * 2); if (u > 0.96 && !this._caught) { this._caught = 1; Snd.tone(1900, 1700, 0.05, 0.05, 'triangle'); } }
      if (t > 2.18 && t < 2.32) pos.y -= 0.012 * Math.sin(Math.PI * (t - 2.18) / 0.14); // lo recoge: la mano cede un poco con el peso
      if (t < 1.6) this._caught = 0;
      if (Input.lmb || Input.rmb) vm.inspT = 0; }
    // orientación de la mano: dorso B y pulgar (hoja) T
    Hands.orient({ side: 'r' }, B, T, q0); this.hand.quaternion.copy(q0); this.hand.position.copy(pos);
    const fk = Math.round(fing * 10) / 10; if (fk !== this._fk) { this._fk = fk; Hands.pose(this.R.h, fk ? Hands.mix(Hands.P.grip, Hands.P.relax, fk) : Hands.P.grip); }
    this.spin.rotation.x = spin; this.spin.position.y = 0.1 * toss / Math.max(0.001, this.R.h.root.scale.x);
    // mano izquierda abierta delante (guardia), palma hacia dentro y abajo
    Hands.orientFT(this.L.h, V[4].set(0.25, 0.45, -0.96), V[5].set(0.95, 0.2, 0.1), q1); this.L.h.root.quaternion.copy(q1); this.L.h.root.position.copy(Lh);
    // brazos con IK (los mismos hombros que con el arma)
    this.g.updateMatrixWorld(true); vm.root.updateMatrixWorld(true);
    this.R.h.root.getWorldPosition(V[4]); V[5].copy(VMA.SH.R); VMA.arm(this.R, V[5], V[4], VMA.POLE.R);
    this.L.h.root.getWorldPosition(V[4]); V[5].copy(VMA.SH.L); VMA.arm(this.L, V[5], V[4], VMA.POLE.L);
    // punta de la hoja en el mundo (para el barrido) y estela
    this.tip.getWorldPosition(V[6]); this.mid.getWorldPosition(V[7]);
    this._eu = this._eu || new THREE.Euler(0, 0, 0, 'YXZ'); this._eu.set(p.pitch, p.yaw, 0); this._q[2].setFromEuler(this._eu); // vista del jugador (igual que la cámara)
    this.tipW = (this.tipW || new THREE.Vector3()).copy(V[6]).normalize().applyQuaternion(this._q[2]);
    this.trail(vm, dt, V[6], V[7]);
  },
  // ---------- estela anime: cinta con alfa en 3 escalones (cómic), blanca dentro y del color del filo fuera ----------
  trailInit(vm) {
    if (this.tr) { vm.root.add(this.tr); return; } const N = this.TN = 16, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3)); geo.setAttribute('ta', new THREE.BufferAttribute(new Float32Array(N * 2), 1)); geo.setAttribute('te', new THREE.BufferAttribute(new Float32Array(N * 2), 1));
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c0: { value: new THREE.Color(1.6, 1.6, 1.6) }, c1: { value: new THREE.Color(0.3, 1.2, 1.5) } },
      vertexShader: 'attribute float ta; attribute float te; varying float vA; varying float vE; void main(){ vA = ta; vE = te; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 c0; uniform vec3 c1; varying float vA; varying float vE; void main(){ float a = vA * vA * (3.0 - 2.0 * vA); if (a < 0.03) discard; float e = smoothstep(0.55, 0.62, vE); vec3 c = mix(c0, c1, e); gl_FragColor = vec4(c, a * 0.32 * (0.35 + 0.65 * vE)); }' });
    const m = this.tr = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; this.pts = []; vm.root.add(m);
  },
  trail(vm, dt, tip, mid) {
    if (!this.tr) return; const mv = this.mv, on = mv && this.t > mv.act[0] && this.t < mv.act[1] + 0.02 && this.stop <= 0;
    if (this.blade && this.blade.userData.glow) this.tr.material.uniforms.c1.value.set(this.blade.userData.glow).multiplyScalar(1.4);
    for (const q of this.pts) q.age += dt;
    if (on) this.pts.unshift({ t: tip.clone(), m: mid.clone(), age: 0 }); while (this.pts.length > this.TN || (this.pts.length && this.pts[this.pts.length - 1].age > 0.09)) this.pts.pop();
    const P = this.tr.geometry.attributes.position, A = this.tr.geometry.attributes.ta, E = this.tr.geometry.attributes.te, n = this.pts.length;
    for (let i = 0; i < this.TN; i++) {
      const q = this.pts[Math.min(i, n - 1)]; if (!q) { A.array[i * 2] = A.array[i * 2 + 1] = 0; continue; }
      const k = 1 - i / Math.max(1, this.TN - 1), life = clamp(1 - q.age / 0.09, 0, 1), a = i < n ? k * life : 0;
      P.setXYZ(i * 2, q.t.x, q.t.y, q.t.z); P.setXYZ(i * 2 + 1, q.m.x, q.m.y, q.m.z); A.array[i * 2] = a; A.array[i * 2 + 1] = a; E.array[i * 2] = 1; E.array[i * 2 + 1] = 0;
    }
    P.needsUpdate = A.needsUpdate = E.needsUpdate = true; this.tr.visible = n > 1;
  },
  hide() { if (this.g) this.g.visible = false; if (this.L) this.L.h.root.visible = false; if (this.tr) this.tr.visible = false; },
};
{
  // ataque del jugador → combo del cuchillo
  Pl.knifeAtk = function (heavy) { KN.attack(this, heavy); };
  const pu = Pl.update; Pl.update = function (dt) { const r = pu.apply(this, arguments); KN.update(this, dt); return r; };
  // con el cuchillo se corre un poco más
  const ws = Pl.walkSpeed; Pl.walkSpeed = function () { return ws.call(this) * (this.hand === 'knife' ? 1.08 : 1); };
  // primera persona: el cuchillo nuevo sustituye al antiguo; el núcleo sigue igual
  const hu = VM.handUpdate; VM.handUpdate = function (dt, p) {
    if (p.hand !== 'knife') { KN.hide(); return hu.call(this, dt, p); }
    if (this.model) this.model.visible = false; if (this.hands) this.hands.visible = false; if (this.knife) this.knife.visible = false;
    KN.vm(this, dt, p); if (typeof VFXC !== 'undefined' && VFXC.smear) VFXC.smear(KN.hand, dt);
  };
  const vu = VM.update; VM.update = function (dt) { if (!Pl.hand || Pl.hand === 'gun') KN.hide(); return vu.apply(this, arguments); };
  const ss = VM.specUpdate; VM.specUpdate = function () { KN.hide(); return ss.apply(this, arguments); };
}
