/* ===== Paso 2.1: arma en primera persona — tamaño en pantalla, mano izquierda y mira =====
   VMFIT coloca cada arma en la cadera para que la boca del cañón y la empuñadura caigan en los mismos puntos de la pantalla
   (como referencia, el encuadre de un shooter táctico: el arma abajo a la derecha, la boca algo a la derecha del centro y el
   centro de la pantalla libre). Las armas largas quedan un poco más lejos y las voluminosas ya no tapan la acción. La cámara del
   arma pasa de 52° a 56°. La mano izquierda sujeta el guardamanos desde abajo y por la izquierda: dorso hacia abajo y afuera,
   dedos rodeando el costado derecho y pulgar estirado hacia delante por el costado izquierdo; el brazo izquierdo es algo más
   largo porque va más estirado. Al apuntar, cada tipo de mira tiene su distancia para que la ventana se vea grande. */
const VMFIT = {
  FOV: 56, cache: {},
  // m: boca del cañón y g: empuñadura, en fracciones de la pantalla (x desde la izquierda, y desde arriba)
  T: {
    pi: { m: [0.585, 0.62], g: [0.65, 0.93], ry: 0.04, rz: -0.07 },
    smg: { m: [0.575, 0.6], g: [0.78, 1.08], ry: 0.1, rz: -0.07 },
    ar: { m: [0.565, 0.6], g: [0.765, 1.1], ry: 0.1, rz: -0.07 }, sg: { m: [0.565, 0.6], g: [0.765, 1.1], ry: 0.1, rz: -0.07 },
    mr: { m: [0.56, 0.6], g: [0.78, 1.16], ry: 0.1, rz: -0.07 }, sr: { m: [0.56, 0.6], g: [0.785, 1.18], ry: 0.1, rz: -0.07 }, lmg: { m: [0.56, 0.6], g: [0.78, 1.16], ry: 0.1, rz: -0.07 },
  },
  // las más voluminosas se alejan un poco para que todas ocupen lo mismo en cadera (~13-15 % de la pantalla con las manos, medido
  // con /tmp/hipcov.js) y DY baja las que, por su alza, suben hasta la altura de la mira
  K: { tempestad: 1.36, colibri: 1.1, vibora: 1.22, yunque: 1.1, trueno: 1.06, goliat: 1.05, lince: 1.03 },
  DY: { colibri: 0.04 },
  AD: { dot: 0.3, holo: 0.28, iron: 0.17 },
  // dorso y pulgar de la mano izquierda en el guardamanos
  LB: [-0.2, -0.98, 0.04], LT: [-0.08, 0.22, -1],
  // agarre vertical bajo el guardamanos (el del Colibrí) para todas las armas largas
  VB: [-1, -0.1, 0.1], VT: [0, 0.97, -0.2], UX: 0, UY: 0.022,
  of(m, st) {
    const u = m.userData, cls = u.pistol ? 'pi' : (st && st.cls) || 'ar', key = (u.wid || (st && st.id) || '?') + '|' + cls; if (this.cache[key]) return this.cache[key];
    const t0 = this.T[cls] || this.T.ar, dy = this.DY[u.wid] || 0, tg = dy ? { m: [t0.m[0], t0.m[1] + dy], g: [t0.g[0], t0.g[1] + dy], ry: t0.ry, rz: t0.rz } : t0, cam = this._cam || (this._cam = new THREE.PerspectiveCamera(this.FOV, 16 / 9, 0.01, 10)); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02, tg.ry, tg.rz)), M = new THREE.Vector3(0, u.muzzleY || 0.02, u.muzzleZ || -0.5).applyQuaternion(q), Gp = new THREE.Vector3(0, u.gripY !== undefined ? u.gripY : -0.055, u.gripZ !== undefined ? u.gripZ : 0.03).applyQuaternion(q);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), err = p => { if (p.z > -0.12) return 1e9; a.copy(M).add(p).project(cam); b.copy(Gp).add(p).project(cam); const ax = (a.x + 1) / 2 - tg.m[0], ay = (1 - a.y) / 2 - tg.m[1], bx = (b.x + 1) / 2 - tg.g[0], by = (1 - b.y) / 2 - tg.g[1]; return 4 * (ax * ax + ay * ay) + bx * bx + by * by; };
    let p = new THREE.Vector3(u.pistol ? 0.07 : 0.095, u.pistol ? -0.1 : -0.113, u.pistol ? -0.4 : -0.25), stp = 0.02, best = err(p);
    for (let it = 0; it < 3000 && stp > 1e-5; it++) { let imp = false; for (const ax of ['x', 'y', 'z']) for (const s of [1, -1]) { const c = p.clone(); c[ax] += s * stp; const e = err(c); if (e < best) { best = e; p = c; imp = true; } } if (!imp) stp *= 0.5; }
    p.multiplyScalar(this.K[u.wid] || 1); return (this.cache[key] = { x: p.x, y: p.y, z: p.z, ry: tg.ry, rz: tg.rz, ad: this.AD[u.sightKind], pz: -0.335 });
  },
};
// brazo izquierdo: hombro algo más adelantado y brazo más largo (va estirado hasta el guardamanos)
const SHL0 = VMA.SH.L.clone(), SHL1 = new THREE.Vector3(-0.27, -0.42, -0.04), longArm = () => !!(VM.model && !VM.model.userData.pistol);
{ const up = VMA.update; VMA.update = function () { this.SH.L.copy(longArm() ? SHL1 : SHL0); return up.apply(this, arguments); }; }
{ const arm0 = VMA.arm; VMA.arm = function (A) { if (A && A.side === 'L' && longArm()) { const ua = this.UA, fa = this.FA; this.UA = this.FA = 0.37; try { return arm0.apply(this, arguments); } finally { this.UA = ua; this.FA = fa; } } return arm0.apply(this, arguments); }; }
// mano izquierda: agarre de cuna bajo el guardamanos (dedos rodeando el costado derecho, pulgar estirado por el izquierdo)
Hands.P.cradle = { f: [[0.9, 0.95, 0.5], [1.0, 1.0, 0.55], [1.05, 1.0, 0.55], [1.1, 0.95, 0.5]], t: [0.55, 0.15, 0.1, 0.35], spread: 0.0 };
Hands.P.cradleTight = Hands.mix(Hands.P.cradle, Hands.P.grip, 0.12);
Hands.P.gripHG = Hands.mix(Hands.P.grip, Hands.P.support, 0.2);
{ const so = GUN.sockets; GUN.sockets = function (g) {
    const r = so.apply(this, arguments), u = g.userData, gl = g.getObjectByName('grip_L'); if (!gl || u.gripLKind !== 'under') return r; const w = u.foreW || 0.046;
    // como el Colibrí: la mano en vertical (pulgar arriba, dorso hacia fuera) cerrada justo bajo el guardamanos y el antebrazo
    // entrando desde abajo; el puño se ajusta al ancho del guardamanos
    gl.position.x = VMFIT.UX * w; gl.position.y -= VMFIT.UY + w * 0.3; Hands.orient({ side: 'l' }, new THREE.Vector3().fromArray(VMFIT.VB), new THREE.Vector3().fromArray(VMFIT.VT), gl.quaternion);
    u.fingL = 'gripHG'; u.gripLKind = 'vertical'; return r;
  }; }
