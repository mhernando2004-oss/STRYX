/* ===== Tercera persona: gesto al usar habilidades =====
   Lo que ven los demás cuando un soldado (bot o jugador de la red) lanza una habilidad: el arma baja a un lado y la
   mano izquierda hace el gesto. Lanzar por encima del hombro para granadas, humos y destellos; palma al frente para
   despliegues (muro, trampa, dron, pulso, ataque); nada para las de efecto propio (curar, estimulante, carrera). */
const CAST3P = { throw: ['frag', 'molly', 'flash', 'concuss', 'slow', 'smoke'], deploy: ['trap', 'wall', 'reveal', 'shield', 'drone', 'strike', 'lockdown'] };
{ const u0 = Abil.use; Abil.use = function (s, key) {
    const ok = u0.apply(this, arguments);
    if (ok && s && !s.isPlayer) { const rig = s.mesh && s.mesh.userData.rig, ab = this.def(s, key);
      if (rig && ab) { const k = CAST3P.throw.includes(ab.kind) ? 'throw' : CAST3P.deploy.includes(ab.kind) ? 'deploy' : null; if (k) { rig.castK = k; rig.castD = k === 'throw' ? 0.6 : 0.5; rig.castT = rig.castD; } } }
    return ok;
  }; }
