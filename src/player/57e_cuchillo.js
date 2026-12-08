/* ===== Cuchillo en primera persona, versión 2 (pedido: «la mano del cuchillo como en la foto y mejor animación») =====
   - Reposo: mano derecha abajo a la derecha con la hoja hacia delante y arriba, apuntando a la mira, el filo hacia
     abajo; la izquierda se ve abajo a la izquierda, relajada y medio cerrada (guante sin dedos), en guardia.
   - Tajos que no se salen de la pantalla: anticipación corta → golpe que acelera → se pasa un poco → vuelve. El filo
     va siempre delante del movimiento y la hoja nunca apunta a la cámara (antes el remate horizontal la giraba hacia ti).
   - Las claves se unen con curvas Catmull-Rom (trayectorias en arco, sin esquinas entre tramos) y cada tramo conserva
     su curva de tiempo (frena en la anticipación, acelera en el golpe). Sustituye a los clips horneados de Blender.
   - El cuerpo acompaña: la mano izquierda se recoge al tajar, y la cámara rota un pelo hacia el lado del golpe. */
{
  const nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map(x => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // dorso de la mano a partir de la hoja T y del filo F (B = F × T con F perpendicular a T)
  const bk = (T, F) => { T = nz(T); const d = dot(F, T); return nz(cr(nz(F.map((x, i) => x - d * T[i])), T)); };
  const IT = nz([-0.33, 0.42, -0.84]), IF = [-0.2, -0.93, -0.3], IP = [0.165, -0.165, -0.37], IL = [-0.2, -0.19, -0.42];
  const K = (u, p, t, f, l, e) => [u, p, nz(t), bk(t, f), l || IL, e || 'io'];
  const idle = (u, e) => K(u, IP, IT, IF, IL, e);
  const M = {
    // tajo de derecha a izquierda bajando: arriba a la derecha con la hoja vertical → cruza la mira → acaba abajo a la izquierda
    a: { dur: 0.42, act: [0.095, 0.19], cancel: 0.27, dmg: [50, 100], sw: [[0.62, 0.42], [-0.62, -0.42]], keys: [idle(0),
      K(0.16, [0.236, -0.035, -0.32], [-0.24, 0.9, -0.36], [-0.95, 0.05, -0.3], [-0.225, -0.2, -0.41], 'out'),
      K(0.24, [0.246, -0.026, -0.326], [-0.2, 0.93, -0.3], [-0.96, 0.05, -0.28], [-0.225, -0.2, -0.41]),
      K(0.40, [0.06, -0.098, -0.43], [-0.6, 0.25, -0.76], [-0.55, -0.75, 0.35], [-0.24, -0.225, -0.4], 'in'),
      K(0.52, [-0.1, -0.15, -0.39], [-0.85, -0.28, -0.45], [-0.2, -0.9, 0.38], [-0.255, -0.24, -0.385], 'out'),
      K(0.62, [-0.112, -0.158, -0.385], [-0.86, -0.32, -0.4], [-0.2, -0.9, 0.38], [-0.255, -0.24, -0.385], 'out'),
      K(0.86, [0.15, -0.172, -0.375], IT, IF, IL), idle(1)] },
    // revés de izquierda a derecha subiendo: la muñeca gira para que el filo vaya delante
    b: { dur: 0.42, act: [0.095, 0.19], cancel: 0.27, dmg: [50, 100], sw: [[-0.62, -0.42], [0.62, 0.42]], keys: [idle(0),
      K(0.16, [-0.03, -0.148, -0.34], [-0.86, -0.1, -0.5], [0.15, 0.95, -0.2], [-0.2, -0.215, -0.43], 'out'),
      K(0.24, [-0.04, -0.152, -0.344], [-0.88, -0.08, -0.47], [0.12, 0.96, -0.22], [-0.2, -0.215, -0.43]),
      K(0.40, [0.085, -0.1, -0.45], [0.1, 0.45, -0.89], [0.85, 0.42, 0.3], [-0.225, -0.21, -0.42], 'in'),
      K(0.52, [0.245, -0.005, -0.37], [0.8, 0.5, -0.33], [0.4, 0.82, 0.4], [-0.23, -0.215, -0.415], 'out'),
      K(0.62, [0.256, 0.004, -0.366], [0.81, 0.52, -0.28], [0.4, 0.82, 0.4], [-0.23, -0.215, -0.415], 'out'),
      K(0.86, [0.16, -0.16, -0.38], IT, IF, IL), idle(1)] },
    // remate horizontal a la altura del pecho, de derecha a izquierda (la hoja barre por delante, nunca hacia ti)
    c: { dur: 0.5, act: [0.11, 0.23], cancel: 0.34, dmg: [60, 110], sw: [[0.72, 0.06], [-0.72, -0.06]], keys: [idle(0),
      K(0.16, [0.225, -0.07, -0.32], [0.12, 0.72, -0.68], [-0.97, 0.1, -0.2], [-0.21, -0.2, -0.43], 'out'),
      K(0.24, [0.232, -0.065, -0.317], [0.14, 0.73, -0.67], [-0.97, 0.1, -0.2], [-0.21, -0.2, -0.43]),
      K(0.40, [0.04, -0.095, -0.46], [-0.45, 0.2, -0.87], [-0.87, 0.0, 0.45], [-0.245, -0.225, -0.4], 'in'),
      K(0.52, [-0.148, -0.118, -0.39], [-0.88, 0.08, -0.47], [-0.47, 0.0, 0.88], [-0.26, -0.235, -0.385], 'out'),
      K(0.62, [-0.162, -0.122, -0.382], [-0.89, 0.06, -0.45], [-0.45, 0.0, 0.89], [-0.26, -0.235, -0.385], 'out'),
      K(0.86, [0.15, -0.165, -0.378], IT, IF, IL), idle(1)] },
    // estocada: carga atrás con tensión, empuja con todo el cuerpo hacia la mira, aguanta y vuelve
    stab: { dur: 0.8, act: [0.22, 0.31], cancel: 0.62, dmg: [75, 150], heavy: true, sw: [[0.07, 0.05], [-0.05, -0.04]], keys: [idle(0),
      K(0.16, [0.2, -0.125, -0.265], [-0.08, 0.3, -0.95], [-0.05, -0.95, -0.3], [-0.17, -0.24, -0.36], 'out'),
      K(0.27, [0.206, -0.115, -0.245], [-0.06, 0.32, -0.94], [-0.05, -0.95, -0.3], [-0.165, -0.245, -0.35]),
      K(0.34, [0.085, -0.115, -0.56], [-0.34, 0.33, -0.88], [-0.25, -0.93, -0.25], [-0.245, -0.29, -0.33], 'in'),
      K(0.40, [0.08, -0.117, -0.58], [-0.35, 0.32, -0.88], [-0.25, -0.93, -0.25], [-0.245, -0.29, -0.33], 'out'),
      K(0.58, [0.095, -0.127, -0.53], [-0.33, 0.35, -0.87], [-0.25, -0.93, -0.25], [-0.235, -0.27, -0.35]),
      K(0.8, [0.145, -0.158, -0.41], [-0.28, 0.36, -0.89], IF, [-0.22, -0.22, -0.4]), idle(1)] },
    // sacar: sube desde abajo con la hoja hacia abajo, da la vuelta en la mano (la vuelta la pone KN.vm) y se asienta
    draw: { dur: 0.5, keys: [K(0, [0.25, -0.42, -0.3], [0.2, -0.6, -0.78], [0.3, 0.3, 0.9], [-0.22, -0.46, -0.4]),
      K(0.5, [0.172, -0.13, -0.355], [-0.25, 0.6, -0.76], [-0.15, -0.85, -0.5], [-0.215, -0.2, -0.42], 'out'),
      K(0.72, [0.16, -0.172, -0.372], IT, IF, IL), idle(1)] },
  };
  for (const k in M) { M[k].id = k; Object.assign(KN.M[k] || (KN.M[k] = {}), M[k]); }
  // las claves horneadas en Blender ya no mandan: el cuchillo usa estas
  if (typeof ANIM_FP_CLIPS !== 'undefined') for (const k in M) delete ANIM_FP_CLIPS['cuchillo_' + k];

  // ---------- interpolación: Catmull-Rom entre claves, con la curva de tiempo de cada tramo ----------
  const cat = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
  KN.pose = function (mv, u) {
    const Ks = mv.keys; let i = 0; while (i < Ks.length - 2 && u > Ks[i + 1][0]) i++;
    const a = Ks[i], b = Ks[i + 1], a0 = Ks[Math.max(0, i - 1)], b1 = Ks[Math.min(Ks.length - 1, i + 2)];
    const x = clamp((u - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1), k = (this.E[b[5]] || this.E.io)(x);
    const C = j => [0, 1, 2].map(c => cat(a0[j][c], a[j][c], b[j][c], b1[j][c], k));
    return { pos: C(1), T: nz(C(2)), B: nz(C(3)), Lh: C(4) };
  };
  // reposo: la base de KN.vm usa M.a.keys[0]; que sea el reposo nuevo
  KN.M.a.keys[0] = idle(0);

  // ---------- la mano izquierda: relajada y medio cerrada (no una garra), con la palma hacia dentro ----------
  { const bld = KN.build; KN.build = function (vm) {
      const had = this.g; bld.apply(this, arguments); if (!this.g || had === this.g && this._lh2) return; this._lh2 = true;
      Hands.pose(this.L.h, Hands.mix(Hands.P.relax, Hands.P.fist, 0.42));
    }; }
  // ---------- el cuerpo acompaña: giro de cámara mínimo hacia el lado del tajo y la izquierda se recoge ----------
  { const v0 = KN.vm; KN.vm = function (vm, dt, p) {
      const mv = this.mv, t = this.t; v0.apply(this, arguments); if (!this.g) return;
      // izquierda en guardia: dedos hacia delante y un poco hacia dentro, pulgar arriba (se ven los nudillos, no la palma)
      const q = this._q[1]; Hands.orientFT(this.L.h, this._v[4].set(0.38, -0.06, -0.92), this._v[5].set(0.22, 0.96, 0.14), q); this.L.h.root.quaternion.copy(q);
      if (!mv || this.stop > 0 || !p.isPlayer) return;
      const a = mv.act, mid = (a[0] + a[1]) / 2;
      if (t >= a[0] - 0.02 && t <= a[1] + 0.03 && !this._kicked) {
        this._kicked = mv; const s = mv.id === 'b' ? 1 : mv.id === 'stab' ? 0 : -1;
        p.roll += 0.016 * s; p.kick += mv.heavy ? 0.012 : 0.004; if (mv.heavy) G.shake = Math.max(G.shake || 0, 0.006);
      }
      if (t < a[0] - 0.02 || t > mid + 0.2) this._kicked = null;
    }; }
}
