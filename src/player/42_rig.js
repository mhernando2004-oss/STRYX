/* ===== Rig del operador (fase 1): sustituye al soldado escaneado =====
   Rig.make: esqueleto con nombres Mixamo, malla cercana y lejana sobre un único esqueleto, contorno de tinta y el socket
   hand_R_weapon en la mano derecha (el arma cuelga de ahí, nunca de otro sitio). Rig.pose: piernas con el AnimationMixer
   (ANIM) y encima la capa procedural: inclinación en curvas y frenadas, aim offset del torso, arma en la mano y brazos por
   IK de dos huesos con vector polo (codos abajo y hacia fuera). Al final se guardan las hitboxes por hueso. */
{
  const R0 = { make: Rig.make, pose: Rig.pose, setGun: Rig.setGun, setLod: Rig.setLod, dispose: Rig.dispose };
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const _a = V(), _b = V(), _c = V(), _f = V(), _r = V(), _u = V(), _fp = V(), _up = V(), _G = V(), _L = V(), _w = V(), _pr = V(), _pl = V(), _t1 = V(), _t2 = V(), _A = V(), _B = V(), _dl = V(), _nl = V(), _dr = V(), _nr = V();
  const _Y = new THREE.Vector3(0, 1, 0), _q = Q(), _qg = Q(), _qh = Q(), _ql = Q(), _qx = Q(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
  // nombres antiguos (UE) que aún usa algún código → huesos nuevos
  const ALIAS = { pelvis: 'Hips', spine_02: 'Spine', spine_03: 'Spine1', spine_04: 'Spine2', spine_05: 'Spine2', neck_01: 'Neck', head: 'Head', upperarm_l: 'LeftArm', lowerarm_l: 'LeftForeArm', hand_l: 'LeftHand', upperarm_r: 'RightArm', lowerarm_r: 'RightForeArm', hand_r: 'RightHand', thigh_l: 'LeftUpLeg', calf_l: 'LeftLeg', foot_l: 'LeftFoot', thigh_r: 'RightUpLeg', calf_r: 'RightLeg', foot_r: 'RightFoot' };
  const TEAM_RIM = t => '#' + new THREE.Color(t === 1 ? ESTILO.pal.equipo.enemigo : ESTILO.pal.equipo.aliado).getHexString();
  const OUTFIT = { recluta: 0, brasa: 0, nomada: 0, vigia: 1, aureo: 1, sombra: 2 };
  const isEnemyRim = rim => { if (!rim) return false; const c = new THREE.Color(rim); return c.r > c.b + 0.15; };
  // direcciones de la mano en la pose de referencia (brazos en A a 40°): d = muñeca→nudillos, n = palma
  const ca = Math.cos(OPR.ARM), sa = Math.sin(OPR.ARM);
  _dr.set(-ca, -sa, 0); _nr.set(sa, -ca, 0); _dl.set(ca, -sa, 0); _nl.set(-sa, -ca, 0);

  function palOf(pal, opt) {
    let p;
    if (pal && pal._opr) p = OPR.pal(pal.aid, pal.team, pal.outfit, pal.rim);
    else { // paletas antiguas (modos clásicos): acento azul = aliado; patrocinador y equipación al azar
      const acc = pal && pal.acc !== undefined ? new THREE.Color(pal.acc) : null, team = acc && acc.b > acc.r ? 0 : 1, ags = D.agents;
      p = OPR.pal(ags[(Math.random() * ags.length) | 0].id, team, (Math.random() * OPR.outfits.length) | 0, pal && pal.rim ? pal.rim : TEAM_RIM(team));
    }
    if (opt.zombie) { // infectado: misma ropa apagada, piel verdosa, visor y neón muertos
      p = Object.assign({}, p, { cols: p.cols.slice(), rim: null, zombie: 1 }); const c = p.cols;
      c[0] = '#3b3a2c'; c[1] = '#2e2b22'; c[2] = '#4a4636'; c[3] = '#2a281f'; c[4] = '#3c4a34'; c[6] = '#5f7a4e'; c[7] = '#2c2a22'; c[8] = '#1a1c16'; c[10] = '#2a2a20';
    }
    return p;
  }

  Rig.palFor = function (opId, rim) {
    const aid = P.tac && D.agentById[P.tac.agent] ? P.tac.agent : (D.agents[0] || {}).id;
    return { _opr: 1, aid, team: isEnemyRim(rim) ? 1 : 0, outfit: OUTFIT[opId] !== undefined ? OUTFIT[opId] : 0, rim: rim || null, op: opId };
  };
  Tac.palette = function (aid, team) {
    const a = D.agentById[aid] || D.agents[(Math.random() * D.agents.length) | 0]; this._lastPick = a.id;
    const t = team !== 0 ? 1 : 0, rim = t ? (D.outlines[P.tac.outline] || TEAM_RIM(1)) : TEAM_RIM(0);
    return { _opr: 1, aid: a.id, team: t, outfit: (Math.random() * OPR.outfits.length) | 0, rim };
  };

  Rig.make = function (pal, opt) {
    opt = opt || {}; const p = palOf(pal, opt), s0 = opt.scale || 0.97;
    const outer = new THREE.Group(), inner = new THREE.Group(), model = new THREE.Group();
    inner.rotation.y = Math.PI; inner.scale.setScalar(s0); outer.add(inner); inner.add(model);
    const sk = OPR.skeleton(); model.add(sk.root); const bones = {}; for (const b of sk.bones) bones[b.name.slice(9)] = b; for (const k in ALIAS) bones[k] = bones[ALIAS[k]];
    const mat = OPR.mat(p, opt.hidden), lod = [OPR.build(0), OPR.build(1)].map(g => { const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = !opt.hidden; m.userData.shared = true; model.add(m); return m; });
    outer.updateMatrixWorld(true); const skel = new THREE.Skeleton(sk.bones); for (const m of lod) m.bind(skel); // primero las matrices, luego bind
    lod[1].visible = false; if (!opt.hidden) for (const m of lod) ESTILO.hull(m, ESTILO.contorno.personaje);
    // socket del arma: en el centro del puño, con los ejes del arma (derecha, arriba, atrás)
    const S = OPR.sock, holder = new THREE.Group(); holder.name = 'hand_R_weapon'; holder.position.copy(S.pos); holder.quaternion.setFromRotationMatrix(_m.makeBasis(S.X, S.Y, S.Z)); bones.RightHand.add(holder);
    const r = { opr: true, outer, inner, model, bones, skel, lod, mat, pal: p, holder, gun: null, zombie: !!opt.zombie, hidden: !!opt.hidden, s0, small: [], M: { pal: p } };
    ANIM.setup(r); r.lastT = -1; return r;
  };
  // cambia el patrocinador/equipo de un personaje ya creado (color, logo y visor)
  Rig.repal = function (r, aid, team) {
    if (!r || !r.opr) return; const o = r.pal; r.pal = OPR.pal(aid, team === undefined ? o.team : team, o.outfit, team === undefined ? o.rim : TEAM_RIM(team));
    r.mat = OPR.mat(r.pal, r.hidden); for (const m of r.lod) m.material = r.mat; r.M.pal = r.pal;
  };
  Rig.setGun = function (r, wid, skin) {
    if (!r.opr) return R0.setGun.call(this, r, wid);
    for (const c of r.holder.children.slice()) r.holder.remove(c); r.gun = null; r.gunId = wid;
    if (!wid || !D.weapons[wid]) return;
    const g = GUN.make(wid, skin || 'base', true); g.traverse(o => { if (o.isMesh) o.castShadow = !r.hidden; }); r.holder.add(g); r.swapT = r.lastT < 0 ? 0 : 0.35;
  };
  Rig.setLod = function (r, d) { if (!r.opr) return R0.setLod.call(this, r, d); const far = d > 17; if (r.lod[1].visible !== far) { r.lod[0].visible = !far; r.lod[1].visible = far; } };
  Rig.dispose = function (r) {
    if (!r.opr) return R0.dispose.call(this, r);
    if (r.mixer) { r.mixer.stopAllAction(); r.mixer.uncacheRoot(r.model); r.mixer = null; }
    if (r.skel && r.skel.boneTexture) { r.skel.boneTexture.dispose(); r.skel.boneTexture = null; }
  };

  // ---------- poses del arma (en el marco de apuntado: derecha, arriba, delante; metros desde la base del cuello) ----------
  // [x, y, z, bajada de la boca (rad), giro hacia dentro (rad)]
  const GP = {
    rifle: { aim: [0.1, -0.03, 0.25, 0, 0], ready: [0.13, -0.2, 0.25, 0.5, 0.18], sprint: [0.09, -0.18, 0.21, -0.45, 0.95] },
    pistol: { aim: [0.035, -0.03, 0.43, 0, 0.02], ready: [0.06, -0.24, 0.3, 0.62, 0.1], sprint: [0.14, -0.33, 0.14, 1.0, 0.2] },
  };
  const blend3 = (P0, k1, P1, k2, P2, i) => lerp(lerp(P0[i], P1[i], k1), P2[i], k2);
  const rotAbout = (q, axis, ang) => { if (ang) q.premultiply(_qx.setFromAxisAngle(axis, ang)); return q; };

  function upper(r, st, s, A, dt) {
    const Bn = r.bones, b = r._b, s0 = r.s0, now = G.now;
    // inclinación al girar (fuerza centrípeta) y al acelerar/frenar: todo el cuerpo pivota sobre los pies
    const rollT = A.dead ? 0 : clamp(-Math.atan(A.sp * r.yawRate / 9.8) * 0.6, -0.24, 0.24);
    const af = (r.vel.z - r.pvz) / Math.max(dt, 1e-3); r.pvz = r.vel.z; r.accF += (clamp(af, -40, 40) - r.accF) * Math.min(1, dt * 5);
    const pitT = A.dead || !s.ground ? 0 : clamp(r.accF * 0.012, -0.15, 0.1);
    r.leanR += (rollT - r.leanR) * Math.min(1, dt * 6); r.leanP += (pitT - r.leanP) * Math.min(1, dt * 6);
    r.model.rotation.set(r.leanP, 0, r.leanR); r.outer.updateMatrixWorld(true);
    if (A.dead) { if (r.gun) r.gun.visible = false; return; }
    // marco de mundo del personaje
    r.outer.getWorldQuaternion(_q); _f.set(0, 0, -1).applyQuaternion(_q); _f.y = 0; _f.normalize(); _r.set(-_f.z, 0, _f.x);
    if (r.zombie || (b && b.zombie)) return zombieArms(r, b, st, dt);
    // estado del arma
    const g = r.gun, u = g ? g.userData : {}, pis = !!u.pistol, poses = pis ? GP.pistol : GP.rifle;
    let pitch = st.pitch || 0, aimT = st.aimK !== undefined ? st.aimK : 0.35, rl = st.reload !== undefined ? st.reload : -1;
    if (b) {
      pitch = 0; const t = b.target; if (t && b.vis && t.pos) { const ty = t.pos.y + (t.isPlayer ? t.eyeH - 0.3 : 1.25); pitch = Math.atan2(ty - (b.pos.y + 1.45), Math.hypot(t.pos.x - b.pos.x, t.pos.z - b.pos.z)); }
      aimT = (t && b.vis) || now - (b.lastShotT || -99) < 1.6 ? 1 : 0; rl = b.reloadT > 0 && b.w ? 1 - b.reloadT / (b.w.reload || 2) : -1;
      if (b.lastShotT !== r.lastShot) { if (r.lastShot !== undefined && now - b.lastShotT < 0.12) r.kickV += pis ? 4.5 : 3.2; r.lastShot = b.lastShotT; }
    } else if (st.fired) r.kickV += pis ? 4.5 : 3.2;
    const sprT = s.sprint && A.sp > 5.2 ? 1 : 0; if (sprT) aimT = 0; if (rl >= 0) aimT = Math.min(aimT, 0.5);
    r.aimP += (clamp(pitch, -1.2, 1.2) - r.aimP) * Math.min(1, dt * 10); r.aimK += (aimT - r.aimK) * Math.min(1, dt * 7); r.sprK += (sprT - r.sprK) * Math.min(1, dt * 6);
    if (r.swapT > 0) r.swapT = Math.max(0, r.swapT - dt);
    const p = r.aimP * (1 - r.sprK), cp = Math.cos(p), sp = Math.sin(p);
    _fp.copy(_f).multiplyScalar(cp).addScaledVector(_Y, sp); _up.copy(_Y).multiplyScalar(cp).addScaledVector(_f, -sp);
    // torso: el pitch se reparte por la columna, cuello y cabeza; con arma larga el pecho se perfila (hombro izquierdo delante)
    const blade = g && !pis && !s.kneel ? 0.32 * (0.45 + 0.55 * r.aimK) * (1 - r.sprK) : 0;
    ANIM.rotW(Bn.Spine, _Y, -blade * 0.3);
    ANIM.rotW(Bn.Spine1, _Y, -blade * 0.35); ANIM.rotW(Bn.Spine1, _r, p * 0.22);
    ANIM.rotW(Bn.Spine2, _Y, -blade * 0.35); ANIM.rotW(Bn.Spine2, _r, p * 0.28);
    ANIM.rotW(Bn.Neck, _Y, blade * 0.45); ANIM.rotW(Bn.Neck, _r, p * 0.22);
    ANIM.rotW(Bn.Head, _Y, blade * 0.45); ANIM.rotW(Bn.Head, _r, p * 0.28);
    if (s.kneel || !g) { if (g) g.visible = !s.kneel; return handsLow(r, s, st, now); }
    g.visible = true;
    // pose del arma: listo (bajada) ↔ apuntando ↔ esprint; retroceso con muelle, recarga y cambio de arma
    const P0 = poses.ready, P1 = poses.aim, P2 = poses.sprint, k1 = r.aimK, k2 = r.sprK;
    let gx = blend3(P0, k1, P1, k2, P2, 0), gy = blend3(P0, k1, P1, k2, P2, 1), gz = blend3(P0, k1, P1, k2, P2, 2), dip = blend3(P0, k1, P1, k2, P2, 3), yin = blend3(P0, k1, P1, k2, P2, 4), roll = 0;
    const kick = r.kick; gz -= kick * 0.05; dip -= kick * (pis ? 0.22 : 0.1);
    let rk = 0; if (rl >= 0) { rk = Math.sin(Math.PI * Math.min(1, rl * 1.1)); gy -= 0.06 * rk; gz -= 0.05 * rk; roll += 0.55 * rk; dip += 0.25 * rk; yin += 0.25 * rk; }
    if (r.swapT > 0) { const k = Math.sin(Math.PI * 0.5 * Math.min(1, r.swapT / 0.35 * 1.4)); gy -= 0.22 * k; dip += 0.9 * k; }
    // lanzar una habilidad: el arma baja a un lado mientras la mano izquierda hace el gesto
    let cu = -1; if (r.castT > 0) { r.castT = Math.max(0, r.castT - dt); cu = 1 - r.castT / (r.castD || 0.55); const ck = Math.sin(Math.PI * Math.min(1, cu * 1.15)); gy -= 0.1 * ck; dip += 0.55 * ck; yin += 0.35 * ck; gx += 0.04 * ck; }
    Bn.Neck.getWorldPosition(_c);
    _G.copy(_c).addScaledVector(_r, gx * s0).addScaledVector(_up, gy * s0).addScaledVector(_fp, gz * s0);
    _w.copy(_fp).negate(); _qg.setFromRotationMatrix(_m.makeBasis(_r, _up, _w));
    rotAbout(_qg, _r, -dip); rotAbout(_qg, _up, yin); rotAbout(_qg, _fp, -roll);
    // mano derecha: la orientación sale del arma (socket) y la muñeca se coloca para que el puño rodee la empuñadura
    _qh.copy(r.holder.quaternion).invert().premultiply(_qg);
    _t1.copy(r.holder.position).multiplyScalar(s0).applyQuaternion(_qh); _a.copy(_G).sub(_t1);
    _pr.copy(_r).multiplyScalar(0.6).addScaledVector(_Y, -1).addScaledVector(_f, -0.3);
    ANIM.ik2(Bn.RightArm, Bn.RightForeArm, Bn.RightHand, _a, _pr); ANIM.setWQ(Bn.RightHand, _qh);
    // arma colgada del socket (la empuñadura en el centro del puño)
    if (!u.__grip) { u.__grip = 1; g.position.set(0, -(u.gripY !== undefined ? u.gripY : -0.05), -(u.gripZ !== undefined ? u.gripZ : 0.03)); g.quaternion.identity(); if (!r.hidden && !u.__hull) { u.__hull = 1; ESTILO.hull(g, ESTILO.contorno.personaje); } }
    // mano izquierda: guardamanos por debajo (en C), empuñadura vertical o, con pistola, abrazando la mano derecha
    const vert = u.foreKind === 'vert';
    const sL = g.getObjectByName('grip_L'); // socket del arma (el mismo que usa la primera persona)
    if (pis) _t1.set(-0.03, -0.07, 0.012); else if (sL) _t1.copy(sL.position).setY(sL.position.y - (vert ? 0 : 0.012)); else _t1.set(0, (u.leftY !== undefined ? u.leftY : -0.03) - (vert ? 0 : 0.012), u.leftZ !== undefined ? u.leftZ : -0.3);
    _t1.x -= 0; _t1.y -= u.gripY !== undefined ? u.gripY : -0.05; _t1.z -= u.gripZ !== undefined ? u.gripZ : 0.03;
    _L.copy(_t1).multiplyScalar(s0).applyQuaternion(_qg).add(_G);
    if (pis) { _A.set(0, -Math.cos(0.4), -Math.sin(0.4)); _B.set(1, 0, 0); }
    else if (vert) { _A.set(0, -Math.sin(0.2), -Math.cos(0.2)); _B.set(1, 0, 0); }
    else { _A.set(Math.cos(0.4), 0, -Math.sin(0.4)); _B.set(0, 1, 0); }
    _A.applyQuaternion(_qg); _B.applyQuaternion(_qg); ANIM.frameQ(_dl, _nl, _A, _B, _ql);
    // durante la recarga la mano deja el guardamanos (peso del IK 1→0→1): va al cargador, al cinturón y vuelve
    if (rl >= 0 && !pis) { const lw = leftReload(r, rl, _L); }
    if (cu >= 0) leftCast(r, cu, _L, _ql);
    _t2.set(-r.holder.position.x, r.holder.position.y, r.holder.position.z).multiplyScalar(s0).applyQuaternion(_ql); _b.copy(_L).sub(_t2);
    _pl.copy(_r).multiplyScalar(-0.7).addScaledVector(_Y, -1).addScaledVector(_f, -0.2);
    ANIM.ik2(Bn.LeftArm, Bn.LeftForeArm, Bn.LeftHand, _b, _pl); ANIM.setWQ(Bn.LeftHand, _ql);
  }
  // recarga: el punto de la mano izquierda viaja guardamanos → cargador → bolsillo del cinturón → cargador → guardamanos
  function leftReload(r, u, L) {
    const e = t => t * t * (3 - 2 * t); r.bones.Spine2.getWorldPosition(_t2);
    const mag = _a.copy(_G).addScaledVector(_up, -0.1 * r.s0).addScaledVector(_fp, -0.1 * r.s0);
    const belt = _w.copy(_t2).addScaledVector(_Y, -0.38 * r.s0).addScaledVector(_r, -0.13 * r.s0).addScaledVector(_f, 0.08 * r.s0);
    const hg = _c.copy(L);
    if (u < 0.2) L.lerpVectors(hg, mag, e(u / 0.2)); else if (u < 0.42) L.lerpVectors(mag, belt, e((u - 0.2) / 0.22));
    else if (u < 0.64) L.lerpVectors(belt, mag, e((u - 0.42) / 0.22)); else if (u < 0.78) L.copy(mag).addScaledVector(_Y, 0.02 * Math.sin((u - 0.64) / 0.14 * Math.PI));
    else L.lerpVectors(mag, hg, e((u - 0.78) / 0.22));
    return 1;
  }
  // gesto de habilidad: lanzar (granadas, humos, destellos) por encima del hombro, o despliegue con la palma hacia delante
  function leftCast(r, u, L, ql) {
    const e = t => t * t * (3 - 2 * t), s0 = r.s0, thr = r.castK === 'throw'; r.bones.LeftArm.getWorldPosition(_t2);
    const back = _a.copy(_t2).addScaledVector(_Y, (thr ? 0.3 : -0.12) * s0).addScaledVector(_f, (thr ? -0.22 : 0.2) * s0).addScaledVector(_r, (thr ? -0.04 : -0.1) * s0);
    const fwd = _w.copy(_t2).addScaledVector(_Y, (thr ? 0.12 : -0.18) * s0).addScaledVector(_f, (thr ? 0.6 : 0.62) * s0).addScaledVector(_r, (thr ? 0.08 : -0.02) * s0);
    const hg = _c.copy(L);
    if (u < 0.3) L.lerpVectors(hg, back, e(u / 0.3)); else if (u < 0.55) L.lerpVectors(back, fwd, e((u - 0.3) / 0.25)); else L.lerpVectors(fwd, hg, e((u - 0.55) / 0.45));
    // palma: mirando al frente en el despliegue y al soltar
    if (u > 0.25 && u < 0.75) { _A.copy(_f).addScaledVector(_Y, 0.4).normalize(); _B.copy(_f); const k = Math.sin(Math.PI * (u - 0.25) / 0.5); ANIM.frameQ(_dl, _nl, _A, _B, _qx); ql.slerp(_qx, k); }
  }
  // plantar/desactivar (o sin arma): las dos manos abajo, delante de las rodillas, tecleando
  function handsLow(r, s, st, now) {
    const Bn = r.bones, s0 = r.s0; r.outer.localToWorld(_t1.set(0, 0, 0)); const base = _t1;
    const kn = s.kneel;
    for (const [S, sx, d0, n0] of [['Left', -1, _dl, _nl], ['Right', 1, _dr, _nr]]) {
      if (kn) { _A.copy(_f).addScaledVector(_Y, -0.7).normalize(); _B.copy(_Y).negate().addScaledVector(_f, -0.7).normalize(); } else { _A.set(0, -1, 0); _B.copy(_r).multiplyScalar(-sx); }
      ANIM.frameQ(d0, n0, _A, _B, _ql);
      if (kn) _L.copy(base).addScaledVector(_f, 0.42 * s0).addScaledVector(_r, sx * 0.08 * s0).addScaledVector(_Y, (0.3 + Math.max(0, Math.sin(now * 13 + sx * 1.7)) * 0.03) * s0);
      else _L.copy(base).addScaledVector(_r, sx * 0.2 * s0).addScaledVector(_Y, 0.86 * s0).addScaledVector(_f, 0.02);
      const hp = r.holder.position; _t2.set(sx < 0 ? -hp.x : hp.x, hp.y, hp.z).multiplyScalar(s0).applyQuaternion(_ql); _b.copy(_L).sub(_t2);
      _pl.copy(_r).multiplyScalar(sx * 0.7).addScaledVector(_Y, -0.6).addScaledVector(_f, -0.5);
      ANIM.ik2(Bn[S + 'Arm'], Bn[S + 'ForeArm'], Bn[S + 'Hand'], _b, _pl); ANIM.setWQ(Bn[S + 'Hand'], _ql);
    }
  }
  // infectado: encorvado y con los brazos por delante; al atacar, zarpazo hacia abajo
  function zombieArms(r, b, st, dt) {
    const Bn = r.bones, s0 = r.s0, now = G.now, atk = b ? (b.atkT > 0.6 ? Math.sin(Math.PI * (1 - (b.atkT - 0.6) / 0.4)) : 0) : st.attack || 0;
    ANIM.rotW(Bn.Spine1, _r, -0.28 - atk * 0.2); ANIM.rotW(Bn.Neck, _r, 0.18); ANIM.rotW(Bn.Head, _r, 0.12 + Math.sin(now * 1.3) * 0.05);
    Bn.Spine2.getWorldPosition(_c);
    for (const [S, sx] of [['Left', -1], ['Right', 1]]) {
      _L.copy(_c).addScaledVector(_f, (0.55 + atk * 0.15) * s0).addScaledVector(_r, sx * 0.2 * s0).addScaledVector(_Y, (0.05 + Math.sin(now * 2.3 + sx) * 0.05 - atk * 0.3) * s0);
      _pl.copy(_r).multiplyScalar(sx * 0.6).addScaledVector(_Y, -1);
      ANIM.ik2(Bn[S + 'Arm'], Bn[S + 'ForeArm'], Bn[S + 'Hand'], _L, _pl);
    }
  }

  // ---------- hitboxes por hueso: cápsulas en el espacio del personaje (cabeza 2, torso y brazos 1, piernas 0) ----------
  const HB = [[2, 'Head', 'HeadTop_End', 0.22, 0.56, 0.104], [1, 'Neck', 'Head', 0, 1, 0.062], [1, 'Hips', 'Spine2', 0.4, 1, 0.155],
    [1, 'LeftArm', 'LeftForeArm', 0, 1, 0.064], [1, 'LeftForeArm', 'LeftHand', 0, 1.25, 0.054], [1, 'RightArm', 'RightForeArm', 0, 1, 0.064], [1, 'RightForeArm', 'RightHand', 0, 1.25, 0.054],
    [0, 'LeftUpLeg', 'LeftLeg', 0, 1, 0.088], [0, 'LeftLeg', 'LeftFoot', 0, 1.05, 0.066], [0, 'RightUpLeg', 'RightLeg', 0, 1, 0.088], [0, 'RightLeg', 'RightFoot', 0, 1.05, 0.066]];
  function hitboxes(r) {
    _inv.copy(r.outer.matrixWorld).invert(); const out = r.hb || (r.hb = new Float32Array(HB.length * 8));
    for (let i = 0; i < HB.length; i++) {
      const h = HB[i]; _a.setFromMatrixPosition(r.bones[h[1]].matrixWorld).applyMatrix4(_inv); _b.setFromMatrixPosition(r.bones[h[2]].matrixWorld).applyMatrix4(_inv);
      _c.lerpVectors(_a, _b, h[3]); _w.lerpVectors(_a, _b, h[4]); const o = i * 8; out[o] = h[0]; out[o + 1] = _c.x; out[o + 2] = _c.y; out[o + 3] = _c.z; out[o + 4] = _w.x; out[o + 5] = _w.y; out[o + 6] = _w.z; out[o + 7] = h[5] * r.s0;
    }
  }
  Rig.HB = HB;

  Rig.pose = function (r, st) {
    if (!r.opr) return R0.pose.call(this, r, st);
    st = st || {}; const b = r._b, now = G.now, dt = r.lastT < 0 ? 1 / 60 : clamp(now - r.lastT, 0, 0.25); r.lastT = now;
    const g = r.holder.children[0] || null; if (g !== r.gun) r.gun = g; // los menús meten su propia arma en r.holder
    const s = { crouch: !!st.crouch, ground: st.ground !== false, sprint: !!st.sprint, kneel: !!st.kneel, dead: !!st.dead, push: st.push, phase: st.phase };
    if (b) { s.crouch = !!b.crouch; s.sprint = b.speed > 6.2; s.kneel = !!(b.planting || b.defusing); s.ground = b.ground !== false; s.up = (b.jv || 0) > 2; s.falling = (b.jv || 0) < -4; s.push = b.rag ? [b.rag.dx, b.rag.dz] : null; }
    else { s.up = !!st.up; s.falling = !!st.falling; }
    const A = ANIM.update(r, s, dt);
    upper(r, st, s, A, dt);
    hitboxes(r);
  };

  // ---------- impacto de bala contra las cápsulas (rayo en el espacio del personaje) ----------
  const _ro = V(), _rd = V(), _qi = Q();
  function rayCap(o, d, ax, ay, az, bx, by, bz, rr) {
    const bax = bx - ax, bay = by - ay, baz = bz - az, oax = o.x - ax, oay = o.y - ay, oaz = o.z - az;
    const baba = bax * bax + bay * bay + baz * baz, bard = bax * d.x + bay * d.y + baz * d.z, baoa = bax * oax + bay * oay + baz * oaz, rdoa = d.x * oax + d.y * oay + d.z * oaz, oaoa = oax * oax + oay * oay + oaz * oaz;
    let best = -1; const A = baba - bard * bard;
    if (A > 1e-9) { const Bq = baba * rdoa - baoa * bard, C = baba * oaoa - baoa * baoa - rr * rr * baba, h = Bq * Bq - A * C; if (h >= 0) { const t = (-Bq - Math.sqrt(h)) / A, y = baoa + t * bard; if (t >= 0 && y > 0 && y < baba) best = t; } }
    for (const [cx, cy, cz] of [[ax, ay, az], [bx, by, bz]]) { const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz, bb = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - rr * rr, h = bb * bb - c; if (h >= 0) { const t = -bb - Math.sqrt(h); if (t >= 0 && (best < 0 || t < best)) best = t; } }
    return best;
  }
  const hs0 = hitSoldier;
  hitSoldier = function (s, ox, oy, oz, dx, dy, dz, max) {
    const rig = s.isPlayer ? s.rig : s.mesh && s.mesh.userData.rig;
    if (!rig || !rig.opr || !rig.hb) return hs0(s, ox, oy, oz, dx, dy, dz, max);
    // descarte rápido: distancia del rayo al eje vertical del cuerpo
    const px = s.pos.x - ox, pz = s.pos.z - oz, hl = Math.hypot(dx, dz); if (hl > 1e-6) { const t = (px * dx + pz * dz) / (hl * hl), cx = ox + dx * t - s.pos.x, cz = oz + dz * t - s.pos.z; if (cx * cx + cz * cz > 1.6) return null; }
    const o = rig.outer; _qi.copy(o.quaternion).invert(); _ro.set(ox - o.position.x, oy - o.position.y, oz - o.position.z).applyQuaternion(_qi); _rd.set(dx, dy, dz).applyQuaternion(_qi);
    const hb = rig.hb; let best = null;
    for (let i = 0; i < hb.length; i += 8) { const t = rayCap(_ro, _rd, hb[i + 1], hb[i + 2], hb[i + 3], hb[i + 4], hb[i + 5], hb[i + 6], hb[i + 7]); if (t >= 0 && t < max && (!best || t < best.t)) best = { t, head: hb[i] === 2, zone: hb[i] }; }
    return best;
  };

  // ---------- muerte: el empujón del disparo elige la animación (hacia atrás, delante o a un lado) y el cuerpo resbala ----------
  const ru = Phys.ragUpdate;
  Phys.ragUpdate = function (b, dt) {
    const rig = b.mesh && b.mesh.userData.rig; if (!rig || !rig.opr) return ru.call(this, b, dt);
    const R = b.rag, m = b.mesh; R.t += dt; const fr = R.t > 0.4 ? 7 : 1.5; R.vx *= Math.exp(-fr * dt); R.vz *= Math.exp(-fr * dt);
    const nx = b.pos.x + R.vx * dt, nz = b.pos.z + R.vz * dt; if (!World.blocked(nx + R.dx * 0.5, nz + R.dz * 0.5)) { b.pos.x = nx; b.pos.z = nz; } else { R.vx *= -0.2; R.vz *= -0.2; }
    R.vy -= 20 * dt; R.y += R.vy * dt; const fl = World.hAt(b.pos.x, b.pos.z); if (R.y < fl) { R.y = fl; R.vy = R.vy < -2 ? -R.vy * 0.25 : 0; }
    R.yaw += R.spin * dt * 0.25; R.spin *= Math.exp(-3 * dt);
    if (!R.snd && R.t > 0.62) { R.snd = 1; Snd.noise && Snd.noise(0.12, 300, 120, 0.12, 0, 'lowpass'); }
    const sink = R.t > 5.5 ? Math.min(0.5, (R.t - 5.5) * 0.45) : 0;
    m.position.set(b.pos.x, R.y - sink, b.pos.z); m.quaternion.setFromAxisAngle(_Y, R.yaw);
    if (m.visible) Rig.pose(rig, { dead: true });
    if (R.t > 6.6) m.visible = false;
  };

  // ---------- enganches: cada bot conoce su rig, los colores siguen al patrocinador final y el jugador tiene su cuerpo ----------
  const cr = Bots.create; Bots.create = function () { const b = cr.apply(this, arguments), rig = b.mesh && b.mesh.userData.rig; if (rig) rig._b = b; return b; };
  const cz = Bots.createZombie; Bots.createZombie = function () { const b = cz.apply(this, arguments), rig = b.mesh && b.mesh.userData.rig; if (rig) rig._b = b; return b; };
  const ts = Tac.start; Tac.start = function () {
    const r = ts.apply(this, arguments);
    for (const s of G.soldiers) { const rig = s.mesh && s.mesh.userData.rig; if (rig && rig.opr && s.agent && rig.pal.aid !== s.agent) Rig.repal(rig, s.agent); }
    if (Pl.rig) Rig.repal(Pl.rig, Pl.agent || Pl.rig.pal.aid, 0);
    return r;
  };
  // los bots también se agachan al aguantar un ángulo disparando y a veces saltan al cambiar de posición (se ve desde fuera)
  const bf = Bots.finish; Bots.finish = function (b, dt) {
    // el cuaternión que deja la física (aparición/caída) puede dejar x y z en ±π; aquí solo cuenta el giro en Y
    if (b.mesh) b.mesh.rotation.set(0, b.yaw, 0);
    if (b.alive && !b.zombie && b.mesh && b.mesh.userData.rig && !b.remote && !b.puppet) {
      if ((b.crT = (b.crT || 0) - dt) <= 0) { b.crT = rnd(1.2, 2.8); b.crouch = !!(b.vis && b.target && b.speed < 0.5 && Math.random() < 0.4 && !(b.w && b.w.cls === 'sr')); }
      if (b.crouch && (b.speed > 0.5 || !b.vis)) b.crouch = false;
      if (b.jy === undefined) { b.jy = 0; b.jv = 0; }
      if (b.jy <= 0 && b.speed > 4.5 && !b.vis && G.tacish && Math.random() < dt * 0.05) { b.jv = 5.4; b.jy = 0.001; }
      if (b.jy > 0) { b.jv -= 20 * dt; b.jy += b.jv * dt; if (b.jy <= 0) { b.jy = 0; b.jv = 0; } }
      b.ground = b.jy <= 0;
    }
    const r = bf.call(this, b, dt); if (b.jy > 0) b.mesh.position.y += b.jy; return r;
  };
  const sp0 = Bots.spawn; Bots.spawn = function (b) { b.crouch = false; b.jy = 0; b.jv = 0; b.ground = true; return sp0.apply(this, arguments); };
  // cuerpo propio: no se dibuja (la vista es la del arma), pero se anima para tener hitboxes que siguen a los huesos
  const pu = Pl.update; Pl.update = function (dt) {
    const r = pu.apply(this, arguments);
    if (!this.rig) this.rig = Rig.make(Tac.palette(this.agent, 0), { hidden: true });
    const rg = this.rig, sl = this.slot && this.slot(), wid = sl && sl.wid; if (rg.gunId !== wid) Rig.setGun(rg, wid);
    rg.outer.position.set(this.pos.x, this.pos.y, this.pos.z); rg.outer.rotation.set(0, this.yaw, 0); rg.outer.updateMatrixWorld(true);
    const fired = this.lastShotT !== rg._ls; rg._ls = this.lastShotT;
    Rig.pose(rg, { crouch: this.crouch || this.slideT > 0, ground: this.ground, sprint: this.sprint, pitch: this.pitch, dead: !this.alive, aimK: this.ads > 0.3 ? 1 : 0.6, fired: fired && G.now - this.lastShotT < 0.05, reload: this.reloadT > 0 ? 1 - this.reloadT / (this.reloadDur || 1) : -1 });
    return r;
  };
}
