/* ===== Fase 8: lectura de las habilidades en combate =====
   · Al impactar: onda en el suelo que se abre justo hasta el radio real del efecto (metralla, cegadora, aturdidor,
     fuego, gel y humo), con un golpe de sonido grave y un destello breve en el punto de impacto.
   · Zonas que duran (fuego, gel, humo): borde fino en el suelo durante toda su vida, que parpadea al final para avisar
     de que se acaba. No tapa la vista: es solo una línea a ras de suelo.
   · Color según de quién es: verde azulado si es de tu equipo, rojo si es del rival (así se sabe si es seguro cruzar).
   · Al lanzar una tuya, el hueco de la habilidad en el HUD da un pulso.
   Lo que hace cada habilidad no cambia: solo se añade lectura visual. */
const AREAV = {
  list: [], geoRing: null, geoDisc: null, ALLY: new THREE.Color(0x2ad4c8), FOE: new THREE.Color(0xff4a3d),
  col(s) { return (s && typeof Pl !== 'undefined' && s.team === Pl.team ? this.ALLY : this.FOE).clone(); },
  geo() { if (!this.geoRing) { this.geoRing = new THREE.RingGeometry(0.965, 1, 72); this.geoRing.rotateX(-Math.PI / 2); this.geoDisc = new THREE.CircleGeometry(1, 48); this.geoDisc.rotateX(-Math.PI / 2); } },
  mat(c, op, add) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); },
  // onda de impacto: anillo que crece hasta el radio y un disco que se apaga
  impact(x, z, r, s, y) {
    if (!Abil.group) return; this.geo(); const gy = y !== undefined ? y : World.hAt(x, z), c = this.col(s);
    const ring = new THREE.Mesh(this.geoRing, this.mat(c, 0.9, true)); ring.position.set(x, gy + 0.07, z); ring.scale.setScalar(0.3); ring.renderOrder = 3;
    const disc = new THREE.Mesh(this.geoDisc, this.mat(c, 0.28, true)); disc.position.set(x, gy + 0.05, z); disc.scale.setScalar(r); disc.renderOrder = 3;
    Abil.group.add(ring, disc); this.list.push({ k: 'imp', ring, disc, r, t: 0, life: 0.45 });
    const d = typeof Pl !== 'undefined' ? Math.hypot(Pl.pos.x - x, Pl.pos.z - z) : 20; if (d < 40) Snd.tone(110, 46, 0.22, 0.22 / (1 + d * d / 220), 'sine');
  },
  // borde de una zona que dura: se sigue al objeto de la habilidad y se quita cuando él desaparece
  edge(ref, list, x, z, r, s) {
    if (!Abil.group) return; this.geo(); const m = new THREE.Mesh(this.geoRing, this.mat(this.col(s), 0.7, false)); m.position.set(x, World.hAt(x, z) + 0.06, z); m.scale.setScalar(r); m.renderOrder = 3;
    Abil.group.add(m); this.list.push({ k: 'edge', ring: m, ref, src: list, r });
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i];
      if (o.k === 'imp') {
        o.t += dt; const u = o.t / o.life, e = 1 - Math.pow(1 - Math.min(1, u), 3);
        o.ring.scale.setScalar(0.3 + (o.r - 0.3) * e); o.ring.material.opacity = 0.9 * (1 - Math.max(0, u - 0.55) / 0.45); o.disc.material.opacity = 0.28 * Math.max(0, 1 - u * 1.4);
        if (u >= 1) { Abil.group.remove(o.ring, o.disc); o.ring.material.dispose(); o.disc.material.dispose(); this.list.splice(i, 1); }
      } else {
        const alive = Abil[o.src] && Abil[o.src].includes(o.ref) && o.ref.t > 0;
        if (!alive) { Abil.group.remove(o.ring); o.ring.material.dispose(); this.list.splice(i, 1); continue; }
        const left = o.ref.t, rr = o.ref.r ? (o.src === 'smokes' ? o.ref.r * Math.min(1, ((o.ref.max || 1) - left) * 3 + 0.2) : o.ref.r) : o.r; o.ring.scale.setScalar(rr);
        o.ring.material.opacity = left < 1.2 ? 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(G.now * 18)) : 0.55;
      }
    }
  },
  clear() { for (const o of this.list) { Abil.group.remove(o.ring); if (o.disc) Abil.group.remove(o.disc); } this.list = []; },
};
{ const A = Abil;
  const fl = A.flash.bind(A); A.flash = function (p, s) { AREAV.impact(p.x, p.z, 3, s); return fl(p, s); };
  const cc = A.concuss.bind(A); A.concuss = function (p, s) { AREAV.impact(p.x, p.z, 6.5, s); return cc(p, s); };
  const fi = A.fire; A.fire = function (x, z, s) { const r = fi.apply(this, arguments); const f = this.fires[this.fires.length - 1]; AREAV.impact(x, z, f ? f.r : 3.2, s); if (f) AREAV.edge(f, 'fires', x, z, f.r, s); return r; };
  const fd = A.field; A.field = function (x, z, s) { const r = fd.apply(this, arguments); const f = this.fields[this.fields.length - 1]; AREAV.impact(x, z, f ? f.r : 4, s); if (f) AREAV.edge(f, 'fields', x, z, f.r, s); return r; };
  const sm = A.smoke; A.smoke = function (x, z, r, dur, s) { const ret = sm.apply(this, arguments); const o = this.smokes[this.smokes.length - 1]; AREAV.impact(x, z, r, s); if (o) AREAV.edge(o, 'smokes', x, z, r, s); return ret; };
  const up = A.update; A.update = function (dt) { const r = up.apply(this, arguments); AREAV.update(dt); return r; };
  const rs = A.reset; if (rs) A.reset = function () { AREAV.clear(); return rs.apply(this, arguments); };
}
// metralla: la explosión de la granada (Combat.explode con el nombre de la habilidad) también deja su onda
{ const ex = Combat.explode.bind(Combat); Combat.explode = function (x, y, z, s, r, dmg, wid) { if (typeof wid === 'string' && s && D.agentById[s.agent] && D.agentById[s.agent].ab.some(a => a.name === wid)) AREAV.impact(x, z, r || 5, s, World.hAt(x, z)); return ex.apply(this, arguments); }; }
// pulso en el hueco del HUD al lanzar una habilidad propia
{ const u0 = Abil.use; Abil.use = function (s, key) { const ok = u0.apply(this, arguments); if (ok && s && s.isPlayer) { const e = $('ab' + key); if (e) { e.classList.remove('cast'); void e.offsetWidth; e.classList.add('cast'); } } return ok; }; }
{ const st = document.createElement('style'); st.textContent = `
#tabs2 .ab.cast{animation:abCast .45s cubic-bezier(.2,.8,.2,1)}
@keyframes abCast{0%{transform:scale(1)}25%{transform:scale(1.16);box-shadow:0 0 0 2px var(--rojo),0 0 22px rgba(255,70,85,.6)}100%{transform:scale(1)}}
`; document.head.appendChild(st); }
