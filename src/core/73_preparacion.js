/* ===== Fase 3: preparación de la defensa (fase de compra) =====
   - Defensores: se mueven libres por SU MITAD del mapa (calculada por distancia caminando desde cada base: las celdas
     más cerca de su base que de la atacante, y siempre los sitios A y B enteros) y pueden colocar habilidades.
     Un límite holográfico cian (solo lo ven los defensores) marca hasta dónde pueden ir.
   - Atacantes: esperan tras una barrera holográfica roja en su base hasta que acaba la compra. La barrera para los
     objetos lanzados (rebotan) y durante la compra no hay daño entre equipos.
   - Marcadores de los sitios A y B en pantalla (con la distancia) y minimapa con la zona, la barrera y los aliados.
   - Los bots defensores, en cuanto compran, van a su puesto y preparan (trampas, etc.).
   Todo esto lo ejecuta también el servidor (mismo código), que valida las posiciones con Tac.zonaOk. */
const PREP = {
  z: null, mat: null, matDef: null, defGrp: null, el: null,
  WALK: '.aAdBo',
  // ---------- la mitad de los defensores (rejilla del mapa) ----------
  calc(map) {
    const R = map.rows, CW = map.CW, CH = map.CH, C = map.cell, W = map.size[0], Dp = map.size[1], N = CW * CH;
    if (!R || !CW || !CH) { this.z = null; return; }
    const ch = i => R[(i / CW) | 0][i % CW], walk = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const c = ch(i); walk[i] = this.WALK.includes(c) || (c >= '1' && c <= '9') ? 1 : 0; }
    const cxy = i => [((i % CW) + 0.5) * C - W / 2, (((i / CW) | 0) + 0.5) * C - Dp / 2];
    const bfs = seed => {
      const d = new Int32Array(N).fill(-1), q = [];
      for (let i = 0; i < N; i++) if (walk[i] && seed(i)) { d[i] = 0; q.push(i); }
      for (let h = 0; h < q.length; h++) { const i = q[h], x = i % CW, zz = (i / CW) | 0; for (const [nx, nz] of [[x + 1, zz], [x - 1, zz], [x, zz + 1], [x, zz - 1]]) { if (nx < 0 || nz < 0 || nx >= CW || nz >= CH) continue; const j = nz * CW + nx; if (!walk[j] || d[j] >= 0) continue; d[j] = d[i] + 1; q.push(j); } }
      return d;
    };
    const inR = (r, i) => { const [x, z] = cxy(i); return x > r[0] && x < r[2] && z > r[1] && z < r[3]; };
    const hasD = R.some(row => row.includes('d'));
    const dA = bfs(i => ch(i) === 'a' || inR(map.atkRect, i)), dD = bfs(i => (hasD ? ch(i) === 'd' : false) || inR(map.defRect, i));
    const rat = i => dD[i] < 0 ? 9 : dA[i] < 0 ? 0 : dD[i] / (dA[i] + dD[i]);
    let lim = 0.5; for (let i = 0; i < N; i++) { const c = ch(i); if ((c === 'A' || c === 'B') && dD[i] >= 0) lim = Math.max(lim, rat(i) + 0.02); }
    lim = Math.min(lim, 0.74);
    const ok = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (walk[i] && dD[i] >= 0 && (dA[i] < 0 || (rat(i) <= lim && dA[i] > 4))) ok[i] = 1;
    // encima de cajas y muros bajos junto a la zona también vale (se puede subir a ellos)
    const ok2 = ok.slice();
    for (let i = 0; i < N; i++) if (!walk[i] && !ok[i]) { const x = i % CW, zz = (i / CW) | 0; for (let a = -1; a <= 1 && !ok2[i]; a++) for (let b = -1; b <= 1; b++) { const nx = x + b, nz = zz + a; if (nx >= 0 && nz >= 0 && nx < CW && nz < CH && ok[nz * CW + nx]) { ok2[i] = 1; break; } } }
    // bordes entre una celda permitida y otra caminable prohibida: ahí va el límite visible
    const seg = [];
    for (let i = 0; i < N; i++) {
      if (!ok[i]) continue; const x = i % CW, zz = (i / CW) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = zz + dz; if (nx < 0 || nz < 0 || nx >= CW || nz >= CH) continue; const j = nz * CW + nx; if (!walk[j] || ok[j]) continue;
        const [cx, cz] = cxy(i), ex = cx + dx * C / 2, ez = cz + dz * C / 2; seg.push(dx ? [ex, ez - C / 2, ex, ez + C / 2] : [ex - C / 2, ez, ex + C / 2, ez]); }
    }
    this.z = { CW, CH, C, W, Dp, ok: ok2, seg: this.unir(seg), lim, cxy, n: ok.reduce((a, v) => a + v, 0) };
  },
  // junta segmentos colineales contiguos (menos piezas que dibujar)
  unir(seg) {
    const k = v => Math.round(v * 100);
    const hz = seg.filter(s => s[1] === s[3]).sort((a, b) => a[1] - b[1] || a[0] - b[0]), vt = seg.filter(s => s[0] === s[2]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), out = [];
    for (const s of hz) { const l = out[out.length - 1]; if (l && l[1] === l[3] && k(l[1]) === k(s[1]) && k(l[2]) === k(s[0])) l[2] = s[2]; else out.push(s.slice()); }
    for (const s of vt) { const l = out[out.length - 1]; if (l && l[0] === l[2] && k(l[0]) === k(s[0]) && k(l[3]) === k(s[1])) l[3] = s[3]; else out.push(s.slice()); }
    return out;
  },
  dentro(x, z) { const Z = this.z; if (!Z) return true; const gx = Math.floor((x + Z.W / 2) / Z.C), gz = Math.floor((z + Z.Dp / 2) / Z.C); return gx >= 0 && gz >= 0 && gx < Z.CW && gz < Z.CH && Z.ok[gz * Z.CW + gx] === 1; },
  // punto permitido más cercano (para los bots con puesto en el centro)
  cerca(x, z) {
    const Z = this.z; if (!Z || this.dentro(x, z)) return [x, z]; let best = null, bd = 1e9;
    for (let i = 0; i < Z.ok.length; i++) { if (!Z.ok[i]) continue; const [cx, cz] = Z.cxy(i); if (!World.free(cx, cz, 0.35)) continue; const d = (cx - x) ** 2 + (cz - z) ** 2; if (d < bd) { bd = d; best = [cx, cz]; } }
    return best || [x, z];
  },
  // ---------- holograma (barrera roja de los atacantes y límite cian de los defensores) ----------
  material(col, fuerza) {
    return new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, col: { value: new THREE.Color(col) }, k: { value: fuerza } },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t; uniform vec3 col; uniform float k; varying vec2 vUv; varying vec3 vW;
        void main(){
          float a = vW.x + vW.z;
          float rejilla = smoothstep(0.44, 0.5, abs(fract(a * 0.8) - 0.5)) * 0.55;               // líneas verticales finas
          float barrido = smoothstep(0.42, 0.5, abs(fract(vUv.y * 9.0 - t * 0.6) - 0.5)) * 0.35;   // líneas que suben
          float base = smoothstep(0.10, 0.0, vUv.y) * 1.4, tope = smoothstep(0.93, 1.0, vUv.y) * 0.9;
          float caida = 1.0 - vUv.y * 0.75, pulso = 0.85 + 0.15 * sin(t * 2.6 + a * 0.35);
          float al = (0.05 + rejilla * 0.85 + barrido) * caida * pulso + base + tope;
          gl_FragColor = vec4(col * (1.0 + base * 0.6), clamp(al * k, 0.0, 0.9));
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    });
  },
  panel(grp, mat, x0, z0, x1, z1, h, y) {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.2) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, h), mat); m.position.set((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.renderOrder = 5; grp.add(m);
  },
  montar(map) {
    const bar = Tac.bar; while (bar.children.length) { const c = bar.children.pop(); if (c.geometry) c.geometry.dispose(); }
    this.mat = this.mat || this.material(0xFF4655, 1); this.matDef = this.matDef || this.material(0x3FD9C3, 0.32);
    // barrera roja: los lados del rectángulo de salida atacante que dan a zona abierta (se muestrea el exterior)
    const r = Tac.barRect[0], H = 4.6, paso = 0.5;
    const lados = [[r[0], r[1], r[2], r[1], 0, -1], [r[0], r[3], r[2], r[3], 0, 1], [r[0], r[1], r[0], r[3], -1, 0], [r[2], r[1], r[2], r[3], 1, 0]];
    for (const [x0, z0, x1, z1, nx, nz] of lados) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / paso)); let ini = -1;
      for (let i = 0; i <= n; i++) {
        const k = i / n, px = x0 + (x1 - x0) * k + nx * 0.7, pz = z0 + (z1 - z0) * k + nz * 0.7, abierto = i < n && World.free(px, pz, 0.05);
        if (abierto && ini < 0) ini = i;
        if ((!abierto || i === n) && ini >= 0) { const a = ini / n, b = (abierto ? i : i) / n; const y = World.hAt(x0 + (x1 - x0) * (a + b) / 2, z0 + (z1 - z0) * (a + b) / 2) || 0; this.panel(bar, this.mat, x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b, H, y - 0.05); ini = -1; }
      }
    }
    // límite de los defensores
    if (this.defGrp) { Tac.bar.parent && Tac.bar.parent.remove(this.defGrp); this.defGrp.traverse(o => o.geometry && o.geometry.dispose()); }
    this.defGrp = new THREE.Group(); this.defGrp.visible = false; if (Tac.bar.parent) Tac.bar.parent.add(this.defGrp);
    if (this.z) for (const s of this.z.seg) { const mx = (s[0] + s[2]) / 2, mz = (s[1] + s[3]) / 2; this.panel(this.defGrp, this.matDef, s[0], s[1], s[2], s[3], 2.2, (World.hAt(mx, mz) || 0) - 0.05); }
  },
  // ---------- marcadores de los sitios ----------
  marcas() {
    let el = this.el; if (!el || !el.isConnected) { el = this.el = document.createElement('div'); el.id = 'sitios'; el.innerHTML = '<div data-s="A"><u></u><b>A</b><i></i></div><div data-s="B"><u></u><b>B</b><i></i></div>'; ($('hud') || document.body).appendChild(el); }
    return el;
  },
  pintar() {
    const on = Tac.on && !Tac.mode.range && Tac.phase === 'buy' && G.state === 'playing' && Match.map && Match.map.sites, el = this.marcas();
    // aviso bajo FASE DE COMPRA según el bando
    const hb = $('hvbuy'); if (hb && on) { let pp = hb.querySelector('p.prep'); if (!pp) { hb.insertAdjacentHTML('beforeend', '<p class="prep"></p>'); pp = hb.querySelector('p.prep'); }
      const def = Tac.side(Pl.team) === 'def', k = def ? 'def' : 'atk'; if (pp.dataset.k !== k) { pp.dataset.k = k; pp.className = 'prep ' + k; pp.textContent = def ? 'PREPARA LA DEFENSA · VE A A O B Y COLOCA HABILIDADES' : 'ESPERA TRAS LA BARRERA HASTA QUE ACABE LA COMPRA'; } }
    el.style.display = on ? '' : 'none'; if (!on) return;
    const v = this._v || (this._v = new THREE.Vector3()), W = innerWidth, H = innerHeight;
    for (const d of el.children) {
      const s = Match.map.sites[d.dataset.s], x = s.center[0], z = s.center[1]; v.set(x, (World.hAt(x, z) || 0) + 2.4, z).project(Game.cam);
      if (v.z > 1 || v.z < -1) { d.style.display = 'none'; continue; }
      const sx = clamp((v.x * 0.5 + 0.5) * W, 40, W - 40), sy = clamp((-v.y * 0.5 + 0.5) * H, 70, H - 120);
      d.style.display = ''; d.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`;
      d.lastChild.textContent = Math.round(Math.hypot(Pl.pos.x - x, Pl.pos.z - z)) + ' m';
    }
  },
  // ---------- minimapa: zona de los defensores, barrera atacante ----------
  mini(x, k) {
    if (!Tac.on || Tac.mode.range || Tac.phase !== 'buy') return;
    const def = Tac.side(Pl.team) === 'def', Z = this.z;
    if (def && Z) {
      if (!this._path || this._pathMap !== Match.map.id) { const p = new Path2D(); for (let i = 0; i < Z.ok.length; i++) if (Z.ok[i]) { const [cx, cz] = Z.cxy(i); p.rect(cx - Z.C / 2, cz - Z.C / 2, Z.C, Z.C); } this._path = p; this._pathMap = Match.map.id; }
      x.fillStyle = 'rgba(63,217,195,.2)'; x.fill(this._path);
      x.strokeStyle = 'rgba(63,217,195,.95)'; x.lineWidth = 0.9; x.beginPath(); for (const s of Z.seg) { x.moveTo(s[0], s[1]); x.lineTo(s[2], s[3]); } x.stroke();
    }
    const r = Tac.barRect[0]; x.strokeStyle = 'rgba(255,70,85,.95)'; x.lineWidth = 0.7; x.setLineDash([1.4, 0.9]); x.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.setLineDash([]);
  },
};
// ---------- enganches ----------
// la zona de compra de los defensores es su mitad del mapa
Tac.zonaOk = function (s, x, z) { return this.side(s.team) === 'atk' ? this.inRect(this.barRect[0], x, z) : PREP.dentro(x, z); };
{ const st = Tac.start; Tac.start = function () {
    const m = Match.map; try { if (m && m.tac && m.rows) PREP.calc(m); else PREP.z = null; } catch (e) { console.warn('zona de preparación', e); PREP.z = null; }
    PREP._path = null; const r = st.apply(this, arguments);
    try { if (this.bar && m && m.tac && !this.mode.range) PREP.montar(m); } catch (e) { console.warn('barrera', e); }
    return r;
  }; }
{ const sr = Tac.startRound; Tac.startRound = function () { const r = sr.apply(this, arguments); for (const s of G.soldiers) { s._zx = s.pos.x; s._zz = s.pos.z; } return r; }; }
// durante la compra no hay daño entre equipos (ni balas ni habilidades)
{ const dm = Combat.damage.bind(Combat); Combat.damage = function (v, dmg, att, info) { if (Tac.on && Tac.phase === 'buy' && !Tac.mode.range && att && v && att.team !== v.team) return; return dm(v, dmg, att, info); }; }
// los bots no buscan enemigos en la compra
{ const bt = Bots.think.bind(Bots); Bots.think = function (b) { if (Tac.on && Tac.phase === 'buy' && !Tac.mode.range) { b.vis = false; b.target = null; return TacAI.think(b); } return bt(b); }; }
// los bots defensores: tras comprar, van a su puesto (dentro de su mitad) y preparan
TacAI.prepWant = function (b) {
  const S = Match.map.sites, post = b.post || 'mid';
  if (post === 'mid') { const m = Match.map.mid[b.id % Match.map.mid.length], p = PREP.cerca(m[0], m[1]); return { key: 'prep:mid', x: p[0], z: p[1], hold: 60, watch: m }; }
  const s = S[post], h = this.pick(s.holds, b), e = s.entries.slice().sort((p, q) => Math.hypot(p[0] - h[0], p[1] - h[1]) - Math.hypot(q[0] - h[0], q[1] - h[1]))[0];
  return { key: 'hold:' + post + ':' + h, x: h[0], z: h[1], hold: 60, watch: e };
};
{ const wa = TacAI.want.bind(TacAI); TacAI.want = function (b) { if (Tac.on && Tac.phase === 'buy' && !Tac.mode.range && b.team !== Tac.atk) return b.bought ? this.prepWant(b) : null; return wa(b); }; }
{ const th = TacAI.think.bind(TacAI); TacAI.think = function (b) {
    if (!(Tac.on && Tac.phase === 'buy' && !Tac.mode.range && b.team !== Tac.atk)) return th(b);
    const total = Tac.mode.rush ? 15 : D.TAC.buy;
    if (!b.bought && Tac.t < total - b.buyAt) this.buy(b);
    if (!b.bought) return;
    const w = this.prepWant(b);
    if (w.key !== b.tkey) { b.tkey = w.key; b.tw = w; Bots.goTo(b, w.x, w.z); b.holdNext = w.hold; b.holdT = 0; b.holdYaw = undefined; }
    if (b.holdT > 0) b.holdYaw = this.yawTo(b.pos.x, b.pos.z, w.watch[0], w.watch[1]);
    if (G.now > b.abT) { b.abT = G.now + rnd(0.8, 1.6); try { this.abil(b, w); } catch (e) { } }
  }; }
// al pasar a la fase en vivo, los bots defensores conservan el puesto (no vuelven a calcular el camino desde cero)
// objetos lanzados: rebotan en la barrera roja durante la compra
{ const up = Abil.update.bind(Abil); Abil.update = function (dt) {
    const buy = Tac.on && Tac.phase === 'buy' && !Tac.mode.range && Tac.barRect, r = buy ? Tac.barRect[0] : null, prev = [];
    if (buy) for (const p of this.proj) { if (!p.on) continue; if (p.to && Tac.inRect(r, p.to.x, p.to.z)) { p.to.x = clamp(p.to.x, r[0] - 1.2, r[2] + 1.2); p.to.z = p.to.z < (r[1] + r[3]) / 2 ? r[1] - 1.2 : r[3] + 1.2; } if (p.p) prev.push([p, p.p.x, p.p.z]); }
    const out = up(dt);
    for (const [p, x, z] of prev) if (p.on && p.owner && Tac.side(p.owner.team) === 'def' && !Tac.inRect(r, x, z) && Tac.inRect(r, p.p.x, p.p.z)) { if (x <= r[0] || x >= r[2]) p.v.x *= -0.4; else p.v.z *= -0.4; p.p.x = x; p.p.z = z; p.mesh.position.set(x, p.p.y, z); }
    return out;
  }; }
// pantalla: holograma animado, límite de los defensores, marcadores de los sitios
{ const hu = HUD.update.bind(HUD); HUD.update = function (dt) {
    const r = hu(dt);
    if (PREP.mat) PREP.mat.uniforms.t.value = G.now; if (PREP.matDef) PREP.matDef.uniforms.t.value = G.now;
    if (PREP.defGrp) PREP.defGrp.visible = !!(Tac.on && Tac.phase === 'buy' && Tac.side(Pl.team) === 'def');
    PREP.pintar(); return r;
  }; }
{ const st = document.createElement('style'); st.textContent = `
#sitios{position:fixed;inset:0;pointer-events:none;z-index:6}
#tbig{z-index:40!important}
body:has(#tbig:not(.hidden)) #sitios{display:none!important}
#sitios>div{position:absolute;left:0;top:0;display:grid;justify-items:center;align-items:center;row-gap:8px;will-change:transform}
#sitios u{grid-area:1/1;width:34px;height:34px;background:rgba(15,25,35,.74);border:1.5px solid var(--rojo,#FF4655);transform:rotate(45deg)}
#sitios b{grid-area:1/1;position:relative;font:400 26px/1 var(--f-tit,"Bebas Neue",sans-serif);color:var(--hueso,#ECE8E1);padding-top:2px}
#sitios i{font:600 11px/1 var(--f-txt,Inter,sans-serif);font-style:normal;letter-spacing:.08em;color:var(--hueso,#ECE8E1);text-shadow:0 1px 2px rgba(0,0,0,.8)}
#hvbuy p.prep{margin:6px 0 0;font:500 11px/1.3 var(--f-sub,Oswald,sans-serif);letter-spacing:.2em;text-align:center}
#hvbuy p.prep.def{color:var(--cian,#3FD9C3)}#hvbuy p.prep.atk{color:var(--rojo,#FF4655)}
`; document.head.appendChild(st); }
