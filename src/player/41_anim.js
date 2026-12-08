/* ===== Animación del operador (fase 1) =====
   Tren inferior con AnimationMixer: clips horneados al arrancar (reposo, andar, trote y agachado en 4 direcciones →
   mezcla de 8 direcciones, sprint, salto en 3 partes, caída, rodilla en tierra para plantar y 4 muertes direccionales).
   Las transiciones entre estados son fundidos (crossfade) de ~0,15 s y todos los ciclos comparten fase, así que los
   pies no patinan al cambiar de dirección o de velocidad. Tren superior por encima: el torso apunta según el pitch
   (aim offset), se inclina en las curvas y al frenar, el arma cuelga del socket hand_R_weapon y los brazos van por IK
   de dos huesos (la izquierda al guardamanos). Hitboxes por hueso (cabeza, torso, brazos, piernas). */
const ANIM = (() => {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _t = V(), _p = V(), _q = Q(), _wq = Q(), _pq = Q(), _gq = Q(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0);
  // ---------- utilidades sobre huesos (sin giro de reposo) ----------
  const setWQ = (bone, qw) => { bone.parent.getWorldQuaternion(_pq); bone.quaternion.copy(_pq.invert().multiply(qw)); bone.updateMatrixWorld(true); };
  const rotW = (bone, axis, ang) => { if (!ang) return; _q.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(_wq); _wq.premultiply(_q); setWQ(bone, _wq); };
  const aimB = (bone, child, target) => { bone.getWorldPosition(_a); child.getWorldPosition(_b); _c.subVectors(_b, _a).normalize(); _d.subVectors(target, _a).normalize(); _q.setFromUnitVectors(_c, _d); bone.getWorldQuaternion(_wq); _wq.premultiply(_q); setWQ(bone, _wq); };
  // IK analítico de 2 huesos con vector polo (hacia dónde apunta el codo/rodilla)
  const ik2 = (up, lo, end, target, pole) => {
    up.getWorldPosition(_a); lo.getWorldPosition(_b); end.getWorldPosition(_c); const la = _a.distanceTo(_b), lb = _b.distanceTo(_c);
    _t.subVectors(target, _a); let d = _t.length(); const dir = _t.normalize(); d = clamp(d, 0.02, (la + lb) * 0.9995);
    const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    _p.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (_p.lengthSq() < 1e-8) _p.set(0, 0, 1); _p.normalize();
    _e.copy(_a).addScaledVector(dir, la * ca).addScaledVector(_p, la * sa); const goal = _d.copy(_a).addScaledVector(dir, d).clone();
    aimB(up, lo, _e); aimB(lo, end, goal);
  };
  // giro de mundo que lleva el marco de reposo (a, b) al marco deseado (A, B)
  const frameQ = (a, b, A, B, out) => { const c = _c.crossVectors(a, b), C = _d.crossVectors(A, B); _m.makeBasis(a, b, c); _m2.makeBasis(A, B, C); _m2.multiply(_m.transpose()); return out.setFromRotationMatrix(_m2); };
  const ss = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0), 0, 1); return u * u * (3 - 2 * u); };

  // ---------- poses para hornear ----------
  const GAITS = {
    walk: { D: 0.56, stF: 0.33, stB: 0.4, lift: 0.11, drop: 0.075, bob: 0.024, lean: 0.06, twist: 0.1, sep: 0.09, toe: 0.5, heel: 0.22, walk: 1, v: 2.8 },
    jog: { D: 0.3, stF: 0.3, stB: 0.5, lift: 0.27, drop: 0.065, bob: 0.034, lean: 0.14, twist: 0.13, sep: 0.08, toe: 0.75, heel: 0.2, v: 5.6 },
    sprint: { D: 0.26, stF: 0.34, stB: 0.56, lift: 0.38, drop: 0.075, bob: 0.044, lean: 0.27, twist: 0.16, sep: 0.075, toe: 0.85, heel: 0.15, v: 8.2 },
    crouch: { D: 0.58, stF: 0.42, stB: 0.46, lift: 0.1, drop: 0.34, bob: 0.016, lean: 0.42, twist: 0.08, sep: 0.13, toe: 0.4, heel: 0.15, walk: 1, v: 2.8 },
  };
  for (const k in GAITS) { const g = GAITS[k]; g.dist = (g.stF + g.stB) / g.D; }
  const DIRS = { F: [0, 1, 0], B: [0, -1, 0], L: [1, 0, 0.72], R: [-1, 0, -0.72] }; // dirección (x,z) y giro de cadera hacia el movimiento
  function gaitPose(B, phi, g, dk) {
    const [dx, dz, yaw0] = DIRS[dk], back = dk === 'B', yaw = yaw0, tw = Math.sin(phi * Math.PI * 2) * g.twist * (back ? -1 : 1);
    // cadera: altura con rebote (péndulo al andar, vuelo al correr), balanceo lateral e inclinación hacia la marcha
    let bob; if (g.walk) bob = -g.bob * Math.cos(phi * Math.PI * 4 - Math.PI * g.D * 0.5);
    else { const uL = phi % 1, uR = (phi + 0.5) % 1; bob = uL < g.D ? -g.bob * Math.sin(Math.PI * uL / g.D) : uR < g.D ? -g.bob * Math.sin(Math.PI * uR / g.D) : g.bob * 0.6 * Math.sin(Math.PI * (((uL - g.D) % 0.5) / (0.5 - g.D))); }
    const sway = g.walk ? Math.sin(phi * Math.PI * 2) * 0.018 : 0;
    B.Hips.position.set(sway * Math.cos(yaw), 0.98 - g.drop + bob, 0);
    const lean = back ? -g.lean * 0.45 : g.lean; B.Hips.quaternion.setFromEuler(new THREE.Euler(lean, yaw + tw, (g.walk ? -sway * 2.2 : 0), 'YXZ'));
    B.Hips.updateMatrixWorld(true);
    // la columna devuelve el torso al frente y recoge parte de la inclinación
    const up = back ? 0.06 : -lean * 0.55;
    B.Spine.quaternion.setFromEuler(new THREE.Euler(up * 0.5, -(yaw + tw) * 0.45, 0, 'YXZ')); B.Spine1.quaternion.setFromEuler(new THREE.Euler(up * 0.35, -(yaw + tw) * 0.35, 0, 'YXZ')); B.Spine2.quaternion.setFromEuler(new THREE.Euler(up * 0.15, -(yaw + tw) * 0.2, 0, 'YXZ'));
    B.Hips.updateMatrixWorld(true);
    const hipQ = new THREE.Quaternion().setFromAxisAngle(_Y, yaw);
    for (const [S, k, off] of [['Left', 1, 0], ['Right', -1, 0.5]]) {
      const u = (phi + off) % 1; let along, h = 0, pitch = 0;
      if (u < g.D) { const s = u / g.D; along = lerp(g.stF, -g.stB, s); pitch = -g.toe * ss(0.55, 1, s); }
      else { const w = (u - g.D) / (1 - g.D), e = w * w * (3 - 2 * w); along = lerp(-g.stB, g.stF, e); h = g.lift * Math.pow(Math.sin(Math.PI * w), 0.85) * (w < 0.5 ? 1 : 1 - 0.25 * (w - 0.5)); pitch = w < 0.35 ? -g.toe * (1 - w / 0.35) : w > 0.7 ? g.heel * ss(0.7, 1, w) : 0; }
      const base = new THREE.Vector3(k * g.sep, 0, 0).applyQuaternion(hipQ), heelUp = Math.max(0, -pitch);
      const tgt = new THREE.Vector3(base.x + dx * along, 0.095 + h + Math.sin(heelUp) * 0.105, base.z + dz * along);
      const pole = new THREE.Vector3(k * 0.18, 0.1, 1).applyQuaternion(hipQ);
      ik2(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], tgt, pole);
      const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw + k * 0.06, 0, 'YXZ')); setWQ(B[S + 'Foot'], fq);
      B[S + 'ToeBase'].quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.min(0.9, heelUp * 0.9)); B[S + 'ToeBase'].updateMatrixWorld(true);
    }
  }
  // pose de pies plantados (reposo, agachado, aterrizaje): cadera a una altura y pies en su sitio
  function standPose(B, hipY, lean, feet, opt) {
    opt = opt || {}; B.Hips.position.set(opt.hx || 0, hipY, opt.hz || 0); B.Hips.quaternion.setFromEuler(new THREE.Euler(lean, opt.yaw || 0, opt.roll || 0, 'YXZ')); B.Hips.updateMatrixWorld(true);
    const up = -lean * (opt.keep === undefined ? 0.6 : opt.keep);
    B.Spine.quaternion.setFromEuler(new THREE.Euler(up * 0.5 + (opt.sp || 0), -(opt.yaw || 0) * 0.5, 0, 'YXZ')); B.Spine1.quaternion.setFromEuler(new THREE.Euler(up * 0.35 + (opt.sp1 || 0), -(opt.yaw || 0) * 0.3, 0, 'YXZ')); B.Spine2.quaternion.setFromEuler(new THREE.Euler(up * 0.15 + (opt.sp2 || 0), -(opt.yaw || 0) * 0.2, 0, 'YXZ'));
    B.Hips.updateMatrixWorld(true);
    for (const [S, k] of [['Left', 1], ['Right', -1]]) {
      const f = feet[S], tgt = new THREE.Vector3(f[0], f[1], f[2]), pole = new THREE.Vector3(k * 0.25, 0, 1);
      ik2(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], tgt, f[4] ? new THREE.Vector3(f[4][0], f[4][1], f[4][2]) : pole);
      setWQ(B[S + 'Foot'], new THREE.Quaternion().setFromEuler(new THREE.Euler(f[3] || 0, k * 0.1, 0, 'YXZ')));
      if (f[5]) { B[S + 'ToeBase'].quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), f[5]); B[S + 'ToeBase'].updateMatrixWorld(true); }
    }
  }
  const armsRelax = (B, k) => { // brazos sueltos (muertes): caen hacia fuera
    for (const [S, s] of [['Left', 1], ['Right', -1]]) { B[S + 'Arm'].quaternion.setFromEuler(new THREE.Euler(-0.25 * k, 0, s * (0.35 + 0.55 * k))); B[S + 'ForeArm'].quaternion.setFromEuler(new THREE.Euler(-0.5 * k, 0, s * 0.2 * k)); }
  };
  function bake() {
    const sk = OPR.skeleton(), root = new THREE.Group(); root.add(sk.root); const B = {}; sk.bones.forEach(b => { B[b.name.slice(9)] = b; }); const rest = sk.bones.map(b => b.position.clone());
    const reset = () => { sk.bones.forEach((b, i) => { b.position.copy(rest[i]); b.quaternion.identity(); }); root.updateMatrixWorld(true); };
    const LEG = ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'], ARMS = ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'Neck', 'Head'];
    const clips = {};
    const rec = (name, dur, n, fn, bones, loop) => {
      const times = [], tq = bones.map(() => []), tp = []; let prev = bones.map(() => null);
      for (let i = 0; i <= n; i++) {
        const u = i / n; reset(); fn(B, loop ? u % 1 : u); times.push(u * dur); tp.push(B.Hips.position.x, B.Hips.position.y, B.Hips.position.z);
        bones.forEach((nm, j) => { const q = B[nm].quaternion.clone(); if (prev[j] && prev[j].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); prev[j] = q; tq[j].push(q.x, q.y, q.z, q.w); });
      }
      const tracks = bones.map((nm, j) => new THREE.QuaternionKeyframeTrack('mixamorig' + nm + '.quaternion', times, tq[j]));
      tracks.push(new THREE.VectorKeyframeTrack('mixamorigHips.position', times, tp));
      clips[name] = new THREE.AnimationClip(name, dur, tracks); clips[name].userData = { loop };
    };
    for (const gk of ['walk', 'jog', 'crouch']) for (const dk of ['F', 'B', 'L', 'R']) rec(gk + '_' + dk, 1, 24, (B, u) => gaitPose(B, u, GAITS[gk], dk), LEG, true);
    rec('sprint_F', 1, 24, (B, u) => gaitPose(B, u, GAITS.sprint, 'F'), LEG, true);
    rec('idle', 3, 18, (B, u) => { const br = Math.sin(u * Math.PI * 2); standPose(B, 0.965 + br * 0.004, 0.04, { Left: [0.125, 0.095, 0.03, 0, null], Right: [-0.13, 0.095, -0.05, 0, null] }, { sp2: br * 0.015, yaw: 0.08 }); }, LEG, true);
    rec('crouch_idle', 2.5, 15, (B, u) => { const br = Math.sin(u * Math.PI * 2); standPose(B, 0.64 + br * 0.004, 0.4, { Left: [0.15, 0.095, 0.17, 0, null], Right: [-0.14, 0.12, -0.2, -0.5, null, 0.6] }, { sp2: br * 0.012, yaw: 0.12 }); }, LEG, true);
    rec('jump', 0.18, 6, (B, u) => { const k = Math.sin(u * Math.PI * 0.5); standPose(B, 0.9 + k * 0.12, 0.12 - k * 0.08, { Left: [0.1, 0.095 + k * 0.08, 0.05, -k * 0.6, null, k * 0.5], Right: [-0.1, 0.095 + k * 0.12, -0.05, -k * 0.7, null, k * 0.6] }); }, LEG, false);
    rec('air', 0.8, 12, (B, u) => { const s = Math.sin(u * Math.PI * 2) * 0.04; standPose(B, 1.0, 0.06, { Left: [0.11, 0.42 + s, 0.16, 0.2, null], Right: [-0.11, 0.33 - s, -0.12, -0.3, null] }); }, LEG, true);
    rec('fall', 0.8, 12, (B, u) => { const s = Math.sin(u * Math.PI * 2) * 0.05; standPose(B, 1.0, -0.04, { Left: [0.16, 0.2 + s, 0.08, 0.1, null], Right: [-0.15, 0.16 - s, -0.06, -0.1, null] }); }, LEG, true);
    rec('land', 0.28, 8, (B, u) => { const k = Math.sin(Math.min(1, u * 1.6) * Math.PI) * (1 - u * 0.3); standPose(B, 0.965 - k * 0.17, 0.06 + k * 0.2, { Left: [0.13, 0.095, 0.06, 0, null], Right: [-0.13, 0.095, -0.05, 0, null] }); }, LEG, false);
    rec('kneel', 2, 10, (B, u) => { const br = Math.sin(u * Math.PI * 2) * 0.004; standPose(B, 0.52 + br, 0.3, { Left: [0.14, 0.095, 0.34, 0, null], Right: [-0.13, 0.1, -0.28, -1.2, null, 0.9] }, { keep: 0.3 }); }, LEG, true);
    // muertes: se doblan las rodillas, el cuerpo cae hacia el lado del empujón y queda tendido
    const die = (dir) => (B, u) => {
      const k = ss(0, 0.75, u), kn = ss(0, 0.3, u), fx = dir === 'L' ? 1 : dir === 'R' ? -1 : 0, fz = dir === 'F' ? 1 : dir === 'B' ? -1 : 0;
      const hy = lerp(0.98, 0.16, ss(0.05, 0.8, u)) - kn * 0.12 * (1 - k), tilt = k * 1.45;
      B.Hips.position.set(fx * k * 0.45, hy, fz * k * 0.5); B.Hips.quaternion.setFromEuler(new THREE.Euler(fz * tilt, fx * 0.4 * k, -fx * tilt, 'YXZ')); B.Hips.updateMatrixWorld(true);
      B.Spine1.quaternion.setFromEuler(new THREE.Euler(fz * 0.25 * k, 0, -fx * 0.2 * k)); B.Spine2.quaternion.setFromEuler(new THREE.Euler(fz * 0.15 * k, 0, -fx * 0.1 * k));
      B.Neck.quaternion.setFromEuler(new THREE.Euler(fz * 0.3 * k - 0.2 * (1 - k) * kn, 0, -fx * 0.3 * k)); B.Head.quaternion.setFromEuler(new THREE.Euler(fz * 0.2 * k, fx * 0.5 * k, 0));
      for (const [S, s] of [['Left', 1], ['Right', -1]]) { B[S + 'UpLeg'].quaternion.setFromEuler(new THREE.Euler(-0.9 * kn * (1 - k) - 0.25 * k * (s > 0 ? 1 : 0.4), 0, s * 0.12 * k)); B[S + 'Leg'].quaternion.setFromEuler(new THREE.Euler(1.5 * kn * (1 - k) + 0.35 * k * (s > 0 ? 1 : 0.2), 0, 0)); B[S + 'Foot'].quaternion.setFromEuler(new THREE.Euler(0.5 * k, 0, 0)); }
      armsRelax(B, k);
    };
    for (const d of ['F', 'B', 'L', 'R']) rec('die_' + d, 1.0, 20, die(d), LEG.concat(ARMS), false);
    reset(); return clips;
  }

  // ---------- grupos de acciones y sus fundidos ----------
  const LOCO = []; for (const gk of ['walk', 'jog', 'crouch']) for (const dk of ['F', 'B', 'L', 'R']) LOCO.push(gk + '_' + dk); LOCO.push('sprint_F', 'idle', 'crouch_idle');
  const ONE = ['jump', 'land', 'die_F', 'die_B', 'die_L', 'die_R'];
  const A = {
    clips: null,
    setup(r) {
      if (!this.clips) this.clips = bake(); const mx = r.mixer = new THREE.AnimationMixer(r.model); r.act = {}; r.w = {};
      for (const k in this.clips) { const a = mx.clipAction(this.clips[k]); a.play(); a.setEffectiveWeight(0); a.setLoop(this.clips[k].userData.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; r.act[k] = a; r.w[k] = 0; }
      r.w.idle = 1; r.act.idle.setEffectiveWeight(1);
      Object.assign(r, { phase: 0, lastT: -1, vel: new THREE.Vector3(), lp: null, cw: 0, cwL: 0, air: 0, airT: 0, landT: 0, jumpT: 0, dead: false, dieK: null, yawRate: 0, lastYaw: null, leanR: 0, leanP: 0, pvz: 0, accF: 0, sq: 0, sqV: 0, kick: 0, kickV: 0, aimP: 0, aimK: 0, sprK: 0, swapT: 0, ik: 1, hb: null });
    },
    // estado deseado → pesos objetivo; los pesos reales se acercan con el tiempo de fundido de cada transición
    update(r, st, dt) {
      const o = r.outer, b = r._b, now = G.now;
      // velocidad medida (vale para bots, jugador y menú) en el espacio del modelo: x = izquierda, z = delante
      o.getWorldPosition(_a); if (!r.lp) r.lp = _a.clone(); const vx = (_a.x - r.lp.x) / Math.max(dt, 1e-3), vz = (_a.z - r.lp.z) / Math.max(dt, 1e-3), vy = (_a.y - r.lp.y) / Math.max(dt, 1e-3); r.lp.copy(_a);
      // orientación de mundo (en los menús el personaje cuelga de otro grupo que también gira)
      o.getWorldQuaternion(_wq); _b.set(0, 0, -1).applyQuaternion(_wq); const yaw = Math.atan2(-_b.x, -_b.z), fx = -Math.sin(yaw), fz = -Math.cos(yaw), lx = -Math.cos(yaw), lz = Math.sin(yaw);
      let lf = vx * fx + vz * fz, ll = vx * lx + vz * lz; if (Math.hypot(lf, ll) > 14 || dt > 0.25) { lf = ll = 0; } // teletransportes
      const kv = Math.min(1, dt * 12); r.vel.x += (ll - r.vel.x) * kv; r.vel.z += (lf - r.vel.z) * kv;
      if (st.speed !== undefined && st.vel) { r.vel.x = st.vel[0]; r.vel.z = st.vel[1]; }
      const sp = Math.hypot(r.vel.x, r.vel.z), dead = b ? !b.alive : !!st.dead, crouch = !!st.crouch, ground = st.ground !== undefined ? st.ground : true, kneel = !!st.kneel;
      // giro (para inclinarse en las curvas)
      if (r.lastYaw === null) r.lastYaw = yaw; const dy = wrapA(yaw - r.lastYaw); r.lastYaw = yaw; r.yawRate += (dy / Math.max(dt, 1e-3) - r.yawRate) * Math.min(1, dt * 8);
      const W = {}; for (const k in r.w) W[k] = 0; let fade = 0.15;
      if (dead) {
        if (!r.dead) { r.dead = true; const p = st.push || [0, 0]; const pf = p[0] * fx + p[1] * fz, pl = p[0] * lx + p[1] * lz; r.dieK = 'die_' + (Math.abs(pf) >= Math.abs(pl) ? (pf < 0 ? 'B' : 'F') : (pl > 0 ? 'L' : 'R')); r.act[r.dieK].reset().play(); r.act[r.dieK].time = 0; }
        W[r.dieK] = 1; fade = 0.06;
      } else {
        if (r.dead) { r.dead = false; r.dieK = null; for (const k of ONE) r.act[k].stop().play(); }
        // agacharse: rampa de 0,15 s con entrada y salida suaves (cámara, malla y hitbox van a la vez)
        r.cwL = clamp(r.cwL + (crouch ? 1 : -1) * dt / 0.15, 0, 1); r.cw = r.cwL * r.cwL * (3 - 2 * r.cwL);
        // aire: despegue → en el aire (o caída larga) → aterrizaje
        if (!ground) { if (r.air === 0) { r.jumpT = vy > 1 || st.up ? 0.18 : 0; r.act.jump.reset().play(); } r.air = 1; r.airT += dt; }
        else if (r.air) { r.air = 0; r.landT = r.airT > 0.25 ? 0.28 : 0.14; r.act.land.reset().play(); r.sqV -= Math.min(6, 1.5 + r.airT * 4); r.airT = 0; }
        if (r.air) { if (r.jumpT > 0) { r.jumpT -= dt; W.jump = 1; } else W[r.airT > 0.7 && (vy < -4 || st.falling) ? 'fall' : 'air'] = 1; fade = 0.1; }
        else if (kneel) { W.kneel = 1; fade = 0.2; }
        else {
          // mezcla por velocidad (andar ↔ trote ↔ sprint) y por dirección (8 direcciones con 4 clips por marcha)
          const ang = Math.atan2(r.vel.x, r.vel.z), cf = Math.cos(ang), sf = Math.sin(ang), den = Math.abs(cf) + Math.abs(sf) || 1;
          const dirW = { F: Math.max(0, cf) / den, B: Math.max(0, -cf) / den, L: Math.max(0, sf) / den, R: Math.max(0, -sf) / den };
          const move = ss(0.15, 0.6, sp), cr = r.cw, std = 1 - cr, sprintW = st.sprint ? ss(6.0, 7.4, sp) * dirW.F : 0;
          const jogW = ss(3.0, 4.6, sp) * (1 - sprintW), walkW = 1 - jogW - sprintW;
          for (const dk of ['F', 'B', 'L', 'R']) { W['walk_' + dk] = move * std * walkW * dirW[dk]; W['jog_' + dk] = move * std * jogW * dirW[dk]; W['crouch_' + dk] = move * cr * dirW[dk]; }
          W.sprint_F = move * std * sprintW; W.idle = (1 - move) * std; W.crouch_idle = (1 - move) * cr;
          if (r.landT > 0) { r.landT -= dt; const k = ss(0, 0.1, r.landT); for (const kk in W) W[kk] *= 1 - k; W.land = k; }
          // fase común: avanza según la distancia recorrida y la longitud de zancada de la mezcla
          const dist = GAITS.walk.dist * walkW * std + GAITS.jog.dist * jogW * std + GAITS.sprint.dist * sprintW * std + GAITS.crouch.dist * cr;
          r.phase = st.phase !== undefined ? st.phase : (r.phase + sp * dt / Math.max(0.6, dist)) % 1;
        }
      }
      // fundido de pesos y aplicación
      const kf = Math.min(1, dt / fade);
      for (const k in r.w) { r.w[k] += (W[k] - r.w[k]) * kf; if (r.w[k] < 0.002) r.w[k] = 0; const a = r.act[k]; a.setEffectiveWeight(r.w[k]); }
      for (const k of LOCO) r.act[k].time = r.phase * this.clips[k].duration;
      for (const k of ['air', 'fall', 'kneel']) r.act[k].time = (now * 1.0) % this.clips[k].duration;
      for (const k of ONE) if (r.w[k] > 0 || k === r.dieK) { const a = r.act[k]; a.time = Math.min(this.clips[k].duration, a.time + dt); }
      // el mixer solo escribe un hueso si su valor cambió respecto al fotograma anterior; como encima va la capa procedural
      // (IK, aim offset), se fuerza la escritura marcando como distinto el búfer del fotograma anterior
      { const mx = r.mixer, bs = mx._bindings, ai = mx._accuIndex; for (let i = 0, n = mx._nActiveBindings; i < n; i++) { const pm = bs[i]; pm.buffer[ai * pm.valueSize + pm.valueSize] = 1e9; } }
      r.mixer.update(0);
      // muelle del "squash" al aterrizar y del retroceso del arma
      r.sqV += (-r.sq * 220 - r.sqV * 16) * dt; r.sq += r.sqV * dt; r.kickV += (-r.kick * 320 - r.kickV * 22) * dt; r.kick += r.kickV * dt;
      r.inner.scale.set(r.s0 * (1 - r.sq * 0.05), r.s0 * (1 + r.sq * 0.09), r.s0 * (1 - r.sq * 0.05));
      return { sp, dead, crouch: r.cw };
    },
  };
  A.GAITS = GAITS; A.ik2 = ik2; A.rotW = rotW; A.setWQ = setWQ; A.frameQ = frameQ; A.aimB = aimB;
  return A;
})();
