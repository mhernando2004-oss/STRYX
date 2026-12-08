/* ===== Tienda (B) rediseñada y minimapa táctico nuevo (centrado en el jugador, con cono de visión, nombres de zonas y mapa grande con M) ===== */
Object.assign(HUD, {
  buyRender() {
    const p = Pl, dm = Match.mode.dm, owned = id => dm ? (P.tac.dmGun === id || P.tac.dmSide === id) : (p.prim === id || p.sec === id), price = id => dm ? 0 : Tac.price(id);
    const ag = D.agentById[p.agent] || D.agents[0], team = G.soldiers.filter(s => s.team === p.team && !s.isPlayer), cc = hex6(ag.col);
    const stat = (w) => `<span class="bst"><i>${Math.round(w.dmg * (w.head || 3))}</i><i>${Math.round(w.dmg)}</i><i>${Math.round(w.dmg * (w.leg || 0.85))}</i></span><span class="bst2">${w.rpm} dpm · ${w.mag} balas${w.burst ? ' · ráfaga' : ''}${w.pen >= 1.5 ? ' · atraviesa' : ''}</span>`;
    const wcard = id => { const w = D.weapons[id], pr = price(id), own = owned(id), ok = p.cr >= pr || own; return `<button class="bw2 ${own ? 'own' : ''} ${ok ? '' : 'no'}" data-buy="w" data-id="${id}"><div class="bi2">${Icons.img(id) || ''}</div><b>${esc(w.name)}</b>${stat(w)}<em>${own ? 'EQUIPADA' : pr ? '◈ ' + pr : 'GRATIS'}</em></button>`; };
    const loss = Tac.loss ? Tac.loss[Pl.team] || 0 : 0, nextMin = 1900 + Math.min(4, loss) * 500;
    const abs = ag.ab.map(ab => { const n = p.ch[ab.key] || 0, full = n >= ab.max; return `<button class="bab ${full ? 'own' : ''} ${!ab.cost || p.cr >= ab.cost ? '' : 'no'}" ${ab.cost ? `data-buy="ab" data-id="${ab.key}"` : ''}><div class="bai">${abIcon(ab.kind)}<kbd>${ab.key}</kbd></div><div><b>${esc(ab.name)}</b><span class="pips">${Array.from({ length: ab.max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span></div><em>${ab.cost ? '◈ ' + ab.cost : 'GRATIS'}</em></button>`; }).join('');
    $('tbuy').classList.add('v2');
    $('tbuy').innerHTML = `<div class="b2h"><div><b>${dm ? 'ELIGE TU ARMA' : 'ARSENAL'}</b><small>${dm ? 'Combate a muerte' : 'RONDA ' + Tac.round + ' · FASE DE COMPRA'}</small></div>
        <div class="b2cr"><small>CRÉDITOS</small><b>◈ ${dm ? '∞' : p.cr.toLocaleString('es')}</b>${dm ? '' : `<em>Mínimo la próxima ronda: ◈ ${nextMin}</em>`}</div><button class="bx2" data-buy="close">✕ <kbd>B</kbd></button></div>
      <div class="b2body"><div class="b2cats">${D.tacCats.map(([n, ids]) => `<div class="b2c"><h5>${n.toUpperCase()}</h5>${ids.map(wcard).join('')}</div>`).join('')}</div>
        ${dm ? '' : `<div class="b2side" style="--c:${cc}"><h5>ESCUDOS</h5>${Object.entries(D.armor).map(([k, a]) => `<button class="bab ${(p.armor || 0) >= a.v ? 'own' : ''} ${p.cr >= a.price ? '' : 'no'}" data-buy="a" data-id="${k}"><div class="bai">${abIcon('shield')}</div><div><b>${a.name}</b><small>+${a.v} de escudo</small></div><em>◈ ${a.price}</em></button>`).join('')}
          <h5><span class="bsp">${spLogo(ag)}</span>${esc(ag.name.toUpperCase())}</h5>${abs}</div>`}</div>
      ${dm ? '<p class="bn">Las armas son gratis en Combate a muerte.</p>' : `<div class="b2team">${team.map(s => { const a = D.agentById[s.agent]; return `<div class="btm" style="--c:${a ? hex6(a.col) : '#555'}"><span class="btl">${a ? spLogo(a) : ''}</span><div><b>${esc(s.name)}</b><small>◈ ${s.cr}</small></div><span class="btw">${s.prim ? Icons.img(s.prim) : '<small>sin principal</small>'}</span>${s.armor > 0 ? '<i class="bta">' + abIcon('shield') + '</i>' : ''}</div>`; }).join('')}</div>
        <p class="bn">Clic: comprar · clic en lo equipado: vender · clic derecho: pedir a un compañero · G: soltar arma</p>`}`;
  },
  // mapa estático: suelo por alturas, bordes de muro, coberturas, sitios y bases
  miniBake() {
    const m = Match.map, S = 6, cv = this.mcv = this.mcv || document.createElement('canvas'); cv.width = m.CW * S; cv.height = m.CH * S; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    const R = m.rows, wall = (i, j) => !R[j] || !R[j][i] || R[j][i] === '#', dg = c => /\d/.test(c) ? +c : 0;
    for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) {
      const ch = R[j][i]; if (ch === '#') continue; const h = dg(ch);
      x.fillStyle = ch === 'A' || ch === 'B' ? '#d9b981' : ch === 'a' ? '#8fb6d6' : ch === 'd' ? '#d69a9a' : ch === 'l' || ch === 'c' ? '#6d7783' : `rgb(${176 + h * 8},${184 + h * 8},${196 + h * 7})`;
      x.fillRect(i * S, j * S, S, S);
      if (h > 0 && h < 9 && ch !== '6' && ch !== '4' && ch !== '5' && ch !== '3' && ch !== '2') { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i * S, j * S + S - 1, S, 1); }
    }
    x.fillStyle = '#e9eef3'; for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) { if (R[j][i] === '#') continue; if (wall(i - 1, j)) x.fillRect(i * S, j * S, 1.5, S); if (wall(i + 1, j)) x.fillRect(i * S + S - 1.5, j * S, 1.5, S); if (wall(i, j - 1)) x.fillRect(i * S, j * S, S, 1.5); if (wall(i, j + 1)) x.fillRect(i * S, j * S + S - 1.5, S, 1.5); }
    x.fillStyle = '#35d6f0'; for (const k of ['A', 'B']) for (const e of m.sites[k].entries) { const ex = (e[0] + m.size[0] / 2) / m.cell * S, ez = (e[1] + m.size[1] / 2) / m.cell * S; x.fillRect(ex - S * 1.2, ez - S * 0.35, S * 2.4, S * 0.7); }
    x.font = '900 34px Barlow Condensed,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const k of ['A', 'B']) { const c = m.sites[k].center, px = (c[0] + m.size[0] / 2) / m.cell * S, pz = (c[1] + m.size[1] / 2) / m.cell * S; x.fillStyle = 'rgba(20,24,30,.85)'; x.fillRect(px - 20, pz - 20, 40, 40); x.strokeStyle = '#ffd27a'; x.lineWidth = 3; x.strokeRect(px - 20, pz - 20, 40, 40); x.fillStyle = '#ffd27a'; x.fillText(k, px, pz + 1); }
    // versión con nombres de zonas para el mapa grande
    const big = this.mcvBig = this.mcvBig || document.createElement('canvas'); big.width = cv.width; big.height = cv.height; const y = big.getContext('2d'); y.drawImage(cv, 0, 0);
    y.font = '700 7px Barlow Condensed,Arial'; y.textAlign = 'center'; y.textBaseline = 'middle';
    for (const z of m.callouts) { if ((z.x1 - z.x0) * (z.z1 - z.z0) < 40 || /escalera/i.test(z.n)) continue; const px = ((z.x0 + z.x1) / 2 + m.size[0] / 2) / m.cell * S, pz = ((z.z0 + z.z1) / 2 + m.size[1] / 2) / m.cell * S; y.lineWidth = 2; y.strokeStyle = 'rgba(15,18,24,.85)'; y.strokeText(z.n.toUpperCase(), px, pz); y.fillStyle = '#fff'; y.fillText(z.n.toUpperCase(), px, pz); }
  },
  tacMini() {
    const cvs = $('mini'); if (cvs.width !== 230) { cvs.width = cvs.height = 230; } const x = this.mctx, S = 230, m = Match.map, p = Pl, now = G.now;
    if (!this.mcv || this._mcvMap !== m.id) { this.miniBake(); this._mcvMap = m.id; }
    const focus = p.alive ? p : (Tac.spec || p), full = P.settings.miniZoom !== 1, R = full ? Math.max(m.size[0], m.size[1]) / 2 * 1.04 : 34, sc = S / (R * 2), px = m.size[0] / m.CW;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
    x.save(); x.beginPath(); x.moveTo(12, 0); x.lineTo(S, 0); x.lineTo(S, S - 12); x.lineTo(S - 12, S); x.lineTo(0, S); x.lineTo(0, 12); x.closePath(); x.clip(); x.fillStyle = 'rgba(10,13,18,.82)'; x.fillRect(0, 0, S, S);
    x.translate(S / 2, S / 2); x.scale(sc, sc); if (!full) x.translate(-focus.pos.x, -focus.pos.z);
    x.globalAlpha = 0.95; x.drawImage(this.mcv, -m.size[0] / 2, -m.size[1] / 2, m.size[0], m.size[1]); x.globalAlpha = 1;
    this.miniObjs(x, full ? 1.7 : 1);
    x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(12, 1); x.lineTo(S - 1, 1); x.lineTo(S - 1, S - 12); x.lineTo(S - 12, S - 1); x.lineTo(1, S - 1); x.lineTo(1, 12); x.closePath(); x.stroke();
    if (this.bigMap) this.drawBig();
  },
  miniObjs(x, k) {
    const p = Pl, now = G.now, c = Tac.core;
    for (const w of Abil.walls) { x.fillStyle = 'rgba(160,240,255,.9)'; x.fillRect(w.b.x0, w.b.z0, w.b.x1 - w.b.x0, w.b.z1 - w.b.z0); }
    for (const s of Abil.smokes) { x.beginPath(); x.arc(s.x, s.z, s.r, 0, 6.3); x.fillStyle = 'rgba(210,220,230,.6)'; x.fill(); }
    if (c.state === 'dropped' || c.state === 'planted') { x.fillStyle = c.state === 'planted' ? (Math.sin(now * 10) > 0 ? '#ff4a3d' : '#ffd84a') : '#c06bff'; x.beginPath(); x.moveTo(c.x, c.z - 1.8 * k); x.lineTo(c.x + 1.5 * k, c.z); x.lineTo(c.x, c.z + 1.8 * k); x.lineTo(c.x - 1.5 * k, c.z); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 0.3; x.stroke(); }
    if (typeof PREP !== 'undefined') PREP.mini(x, k);
    // cono de visión del jugador
    if (p.alive) { x.save(); x.translate(p.pos.x, p.pos.z); x.rotate(-p.yaw); const g = x.createRadialGradient(0, 0, 0, 0, 0, 16); g.addColorStop(0, 'rgba(255,70,85,.35)'); g.addColorStop(1, 'rgba(255,70,85,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 16, -Math.PI / 2 - 0.68, -Math.PI / 2 + 0.68); x.closePath(); x.fill(); x.restore(); }
    const allies = G.soldiers.filter(s => s.alive && s.team === p.team); this.lastSeen = this.lastSeen || {};
    for (const s of G.soldiers) {
      if (s === p) continue; const ally = s.team === p.team;
      if (!s.alive) { if (ally && s.deadPos) { x.strokeStyle = '#3FD9C3'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(s.deadPos[0] - 0.9, s.deadPos[1] - 0.9); x.lineTo(s.deadPos[0] + 0.9, s.deadPos[1] + 0.9); x.moveTo(s.deadPos[0] + 0.9, s.deadPos[1] - 0.9); x.lineTo(s.deadPos[0] - 0.9, s.deadPos[1] + 0.9); x.stroke(); } continue; }
      if (!ally) {
        let seen = (s.revealT > 0 && s.revealBy === p.team) || now - s.lastShotT < 1.2;
        if (!seen) for (const a of allies) { const ay = a.pos.y + (a.isPlayer ? a.eyeH : 1.5); if (Math.hypot(a.pos.x - s.pos.x, a.pos.z - s.pos.z) < 45 && World.visible(a.pos.x, ay, a.pos.z, s.pos.x, s.pos.y + 1.3, s.pos.z) && !Abil.smoked(a.pos.x, ay, a.pos.z, s.pos.x, s.pos.y + 1.3, s.pos.z)) { seen = true; break; } }
        if (seen) this.lastSeen[s.id] = { x: s.pos.x, z: s.pos.z, t: now };
        else { const ls = this.lastSeen[s.id]; if (ls && now - ls.t < 4) { x.globalAlpha = 1 - (now - ls.t) / 4; x.fillStyle = '#FF4655'; x.font = '700 3px Barlow Condensed,Arial'; x.textAlign = 'center'; x.fillText('?', ls.x, ls.z + 1); x.globalAlpha = 1; } continue; }
      }
      const a = D.agentById[s.agent], r = 1.25 * k;
      if (ally) { x.strokeStyle = 'rgba(63,217,195,.55)'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(s.pos.x, s.pos.z); x.lineTo(s.pos.x - Math.sin(s.yaw) * 4, s.pos.z - Math.cos(s.yaw) * 4); x.stroke(); }
      x.beginPath(); x.arc(s.pos.x, s.pos.z, r, 0, 6.3); x.fillStyle = ally ? (a ? hex6(a.col) : '#3FD9C3') : '#FF4655'; x.fill(); x.lineWidth = 0.45; x.strokeStyle = ally ? '#3FD9C3' : '#2a0a08'; x.stroke();
      if (c.holder === s && ally) { x.fillStyle = '#c06bff'; x.fillRect(s.pos.x - 0.6, s.pos.z - 2.8, 1.2, 1.2); }
    }
    if (p.alive) { x.save(); x.translate(p.pos.x, p.pos.z); x.rotate(-p.yaw); x.fillStyle = '#ECE8E1'; x.strokeStyle = '#0F1923'; x.lineWidth = 0.3; x.beginPath(); x.moveTo(0, -2.4 * k); x.lineTo(1.6 * k, 1.7 * k); x.lineTo(0, 0.8 * k); x.lineTo(-1.6 * k, 1.7 * k); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  },
  // mapa grande (M): todo el mapa con nombres de zonas
  toggleBig() { this.bigMap = !this.bigMap; let e = $('tbig'); if (!e) { e = document.createElement('canvas'); e.id = 'tbig'; $('hud').appendChild(e); } e.classList.toggle('hidden', !this.bigMap); if (this.bigMap) this.drawBig(); },
  drawBig() {
    const e = $('tbig'), m = Match.map; if (!e || !this.mcvBig) return; const H = Math.min(innerHeight * 0.78, 760), W = H * m.size[0] / m.size[1]; if (e.width !== Math.round(W)) { e.width = Math.round(W); e.height = Math.round(H); }
    const x = e.getContext('2d'), sc = W / m.size[0]; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(10,13,18,.86)'; x.fillRect(0, 0, W, H);
    x.drawImage(this.mcvBig, 0, 0, W, H); x.translate(W / 2, H / 2); x.scale(sc, sc); this.miniObjs(x, 1.4); x.setTransform(1, 0, 0, 1, 0, 0);
  },
});
{ const ti = HUD.tacInit; HUD.tacInit = function () { const r = ti.apply(this, arguments); this._mcvMap = null; this.lastSeen = {}; if (this.bigMap) this.toggleBig(); return r; }; }
// números de daño flotantes sobre el enemigo (blanco normal, amarillo a la cabeza, rojo si muere)
{ const dmg = Combat.damage; Combat.damage = function (v, d, a, info) {
  const b = v ? (v.hp || 0) + (v.armor || 0) : 0, alive = v && v.alive; const r = dmg.apply(this, arguments);
  if (a === Pl && v && v !== Pl && alive && G.tacish && P.settings.dmgNums !== 0) { const done = Math.round(b - ((v.hp || 0) + (v.armor || 0))); if (done > 0) HUD.dmgNum(v.pos.x, v.pos.y + (info && info.head ? 2.0 : 1.6), v.pos.z, done, info && info.head, !v.alive, info); }
  return r; }; }
Object.assign(HUD, {
  nums: [],
  dmgNum(x, y, z, n, head, kill) {
    let box = $('dnums'); if (!box) { box = document.createElement('div'); box.id = 'dnums'; $('hud').appendChild(box); }
    const e = document.createElement('b'); e.className = 'dn' + (head ? ' hd' : '') + (kill ? ' kl' : ''); e.textContent = n; box.appendChild(e);
    this.nums.push({ e, x: x + rnd(-0.3, 0.3), y, z, t: 0 }); if (this.nums.length > 12) { const o = this.nums.shift(); o.e.remove(); }
  },
  numsUpdate(dt) {
    if (!this.nums.length) return; const c = Game.cam, v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (let i = this.nums.length - 1; i >= 0; i--) { const n = this.nums[i]; n.t += dt; if (n.t > 0.85) { n.e.remove(); this.nums.splice(i, 1); continue; }
      v.set(n.x, n.y + n.t * 0.6, n.z).project(c); const vis = v.z < 1; n.e.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(0)}px,${((1 - v.y) / 2 * H).toFixed(0)}px) translate(-50%,-50%) scale(${(1.15 - n.t * 0.4).toFixed(2)})`; n.e.style.opacity = vis ? (1 - Math.max(0, n.t - 0.55) / 0.3).toFixed(2) : 0; }
  },
});
{ const up = HUD.update; HUD.update = function (dt) { const r = up.apply(this, arguments); this.numsUpdate(dt); return r; }; }
