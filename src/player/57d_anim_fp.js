/* ===== Coreografía de primera persona hecha en Blender (tools/brazos/animaciones.py -> 57c_anim_glb.js) =====
   Cada canal es un empty animado (curvas Bézier en Blender, muestreadas a 30 fps al exportar). AFP.s(clip, u, canal)
   devuelve el valor del canal en el punto u (0..1) del clip. Lo usan sacar, recargar (cargador, pistola y escopeta),
   inspeccionar, plantar y desactivar el núcleo. */
const AFP = {
  ready: false, I: {}, _o: {},
  load() {
    if (this._p || typeof ANIM_FP_GLB === 'undefined' || !THREE.GLTFLoader) return this._p;
    const bin = atob(ANIM_FP_GLB), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return (this._p = new Promise(res => new THREE.GLTFLoader().parse(u8.buffer, '', g => {
      for (const a of g.animations || []) for (const t of a.tracks) if (/\.position$/.test(t.name)) this.I[t.name.replace(/\.position$/, '').replace(/_\d+$/, '')] = t.createInterpolant();
      this.ready = !!this.I.arma_pos; res();
    }, e => { console.warn('anim_fp', e); res(); })));
  },
  s(clip, u, ch, out) {
    const c = ANIM_FP_CLIPS[clip], it = this.I[ch]; out = out || this._o[ch] || (this._o[ch] = new THREE.Vector3()); if (!c || !it) return out.set(0, 0, 0);
    const v = it.evaluate(c[0] + clamp(u, 0, 1) * c[1] + 1 / 30); return out.set(v[0], v[1], v[2]);
  },
};
AFP.load();
const _afA = new THREE.Vector3(), _afB = new THREE.Vector3();
// plantar (con el núcleo en las manos) y desactivar (las manos dejan el arma y bajan al núcleo del suelo)
{ const hu = VM.handUpdate; VM.handUpdate = function (dt, p) {
    const r = hu.apply(this, arguments);
    if (p.hand === 'core' && Pl.busy === 'plant' && AFP.ready && this.hands && Tac.core) { const u = clamp(Tac.core.prog / D.TAC.plant, 0, 1), a = AFP.s('plantar', u, 'nucleo_pos', _afA), b = AFP.s('plantar', u, 'nucleo_rot', _afB); this.hands.position.add(a); this.hands.position.y += 0.06 * Math.min(1, u * 5); this.hands.rotation.x += b.x; this.hands.rotation.y += b.y; this.hands.rotation.z += b.z; }
    return r;
  }; }
{ const up = VM.update; VM.update = function (dt) {
    const p = Pl, def = p.busy === 'def' && (!p.hand || p.hand === 'gun') && AFP.ready && Tac.core;
    if (def) {
      if (this.model) this.model.visible = false; if (!this.hands) this.buildHands(); const h = this.hands; if (!h) return up.apply(this, arguments);
      for (const k of ['R', 'L']) if (this[k]) this[k].g.visible = false;
      h.visible = true; this.knifeHand.visible = false; this.coreHand.visible = true; this._defA = true;
      const u = clamp(Tac.core.def / D.TAC.defuse, 0, 1), a = AFP.s('desactivar', u, 'nucleo_pos', _afA), b = AFP.s('desactivar', u, 'nucleo_rot', _afB);
      h.position.set(a.x, -0.15 + a.y, -0.44 + a.z); h.rotation.set(0.42 + b.x, b.y, b.z); if (this.coreGlow) this.coreGlow.material.color.setRGB(0.6, 1.8 + Math.sin(G.now * 9) * 0.5, 2.2);
      return;
    }
    if (this._defA) { this._defA = false; for (const k of ['R', 'L']) if (this[k]) this[k].g.visible = true; if (this.hands && (!p.hand || p.hand === 'gun')) this.hands.visible = false; }
    return up.apply(this, arguments);
  }; }
// cuchillo: las claves viven ahora en Blender (clips cuchillo_a, _b, _c, _stab y _draw); KN.pose las muestrea de ahí
for (const k in KN.M) KN.M[k].id = KN.M[k].id || k;
{ const p0 = KN.pose; KN.pose = function (mv, u) {
    const c = mv && 'cuchillo_' + mv.id; if (!AFP.ready || !ANIM_FP_CLIPS[c]) return p0.apply(this, arguments);
    const f = ch => AFP.s(c, u, ch, new THREE.Vector3()).toArray();
    const Lh = f('kn_izq'); Lh[1] -= 0.05; Lh[0] -= 0.02; // la mano libre algo más baja: se intuye sin tapar
    return { pos: f('kn_pos'), T: f('kn_hoja'), B: f('kn_dorso'), Lh };
  }; }
// núcleo en las manos: lo sujetan por los lados con las palmas hacia dentro, los dedos hacia delante y los pulgares arriba
{ const bh = VM.buildHands; VM.buildHands = function () {
    const had = this.handKey, r = bh.apply(this, arguments); if (this.handKey === had && this._coreFix) return r; this._coreFix = true;
    if (this.CL && this.CR && this.CL.h.nb) {
      const F = new THREE.Vector3(), T = new THREE.Vector3(0, 1, 0.12).normalize();
      F.set(0.12, -0.25, -1).normalize(); VMH.place(this.CL, Hands.mix(Hands.P.support, Hands.P.relax, 0.3), new THREE.Vector3().crossVectors(T, F), T, new THREE.Vector3(-0.08, 0.02, 0.01), new THREE.Vector3(-0.25, -0.3, 0.3));
      F.set(-0.12, -0.25, -1).normalize(); VMH.place(this.CR, Hands.mix(Hands.P.support, Hands.P.relax, 0.3), new THREE.Vector3().crossVectors(F, T), T, new THREE.Vector3(0.08, 0.02, 0.01), new THREE.Vector3(0.25, -0.3, 0.3));
    }
    return r;
  }; }
