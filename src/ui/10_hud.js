/* ===== HUD ===== */
const HUD = {
  stunT: 0, stunMax: 1, mctx: null, miniT: 0, medalQ: [], medalT: 0, bannerT: 0, hitT: 0, popSum: 0, popT: 0, dmgEls: [],
  init() { this.mctx = $('mini').getContext('2d'); this.tacInit(); },
  show(v) { $('hud').classList.toggle('hidden', !v); },
  txt(id, t) { const e = $(id); if (e && e._t !== t) { e._t = t; e.textContent = t; } },
  setup() {
    const m = Match.mode, lim = m.limit;
    $('top').innerHTML = m.id === 'zom'
      ? `<div class="tb ally"><span>OLEADA</span><b id="s0">0</b><i><u id="b0"></u></i></div><div class="tm"><b id="tm">0</b><small>ZOMBIS RESTANTES</small></div><div class="tb enemy"><b id="s1">500</b><span>PUNTOS</span><i><u id="b1"></u></i></div>`
      : m.teams
      ? `<div class="tb ally"><span>ALIADOS</span><b id="s0">0</b><i><u id="b0"></u></i></div><div class="tm"><b id="tm">8:00</b><small>${esc(m.name)} · ${lim}</small></div><div class="tb enemy"><b id="s1">0</b><span>ENEMIGOS</span><i><u id="b1"></u></i></div>`
      : `<div class="tb ally"><span>${m.id === 'gun' ? 'TU ARMA' : 'TÚ'}</span><b id="s0">0</b><i><u id="b0"></u></i></div><div class="tm"><b id="tm">8:00</b><small>${esc(m.name)} · ${lim}</small></div><div class="tb enemy"><b id="s1">0</b><span>LÍDER</span><i><u id="b1"></u></i></div>`;
    const cm = []; for (let k = -1; k <= 1; k++) for (let d = 0; d < 360; d += 15) { const x = (d + k * 360 + 360) * 3, lab = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[d]; cm.push(lab ? `<span class="c" style="left:${x}px">${lab}</span>` : `<span class="t" style="left:${x}px"></span>`); }
    $('cmp').innerHTML = cm.join(''); $('wico').innerHTML = ''; this.wid = null;
    $('feed').innerHTML = ''; $('pops').innerHTML = ''; $('dmg').innerHTML = ''; this.dmgEls = []; this.medalQ = []; this.medalT = 0; $('medal').className = ''; $('banner').className = ''; this.popSum = 0;
    $('zones').innerHTML = m.id === 'dom' ? Match.zones.map((z, i) => `<div class="zn" id="zn${i}"><b>${z.n}</b><i><u></u></i></div>`).join('') : '';
    $('strk').innerHTML = `<div id="sk-radar"><kbd>3</kbd>Radar</div><div id="sk-air"><kbd>4</kbd>Ataque aéreo</div><div id="sk-swarm"><kbd>5</kbd>Enjambre</div><small id="sk-n"></small>`;
    $('sb').classList.add('hidden'); this.dead(false); this.stunT = 0; $('stun').style.opacity = 0;
    this.tacSetup();
  },
  feed(killer, victim, wname, head, wid) {
    const cls = s => s.isPlayer ? 'me' : s.team === Pl.team ? 'al' : 'en', f = $('feed'), r = document.createElement('div');
    r.className = 'fr' + ((killer && killer.isPlayer) || victim.isPlayer ? ' hl' : '');
    r.innerHTML = (killer ? `<span class="${cls(killer)}">${esc(killer.name)}</span>` : '') + `${Icons[wid] ? Icons.img(wid) + (head ? '<em>◎</em>' : '') : `<em>${esc(wname)}${head ? ' ◎' : ''}</em>`}<span class="${cls(victim)}">${esc(victim.name)}</span>`;
    f.appendChild(r); while (f.children.length > 5) f.removeChild(f.firstChild); setTimeout(() => r.remove(), 5500);
  },
  pop(label, pts) {
    const p = $('pops'), r = document.createElement('div'); r.className = 'pp'; r.innerHTML = `<b>+${pts}</b> ${esc(label)}`; p.appendChild(r);
    while (p.children.length > 5) p.removeChild(p.firstChild); setTimeout(() => r.remove(), 1700);
  },
  medal(t) { this.medalQ.push(t); },
  dnum(v, head) { const w = $('dnums'); if (w.children.length > 8) w.removeChild(w.firstChild); const e = document.createElement('b'); e.className = head ? 'h' : ''; e.textContent = Math.round(v); e.style.left = (14 + Math.random() * 18) + 'px'; e.style.top = (-30 - Math.random() * 14) + 'px'; e.style.setProperty('--dx', (10 + Math.random() * 20) + 'px'); w.appendChild(e); setTimeout(() => e.remove(), 700); },
  stun(t) { this.stunT = Math.max(this.stunT, t); this.stunMax = this.stunT; G.shake = Math.max(G.shake, 0.03); },
  hitmarker(kill, head) { const h = $('hitm'); h.className = 'on' + (kill ? ' kill' : head ? ' head' : ''); this.hitT = kill ? 0.28 : 0.12; },
  damageFrom(a) {
    let e = this.dmgEls.find(d => d.t <= 0); if (!e) { if (this.dmgEls.length >= 6) e = this.dmgEls[0]; else { e = { el: document.createElement('div'), t: 0, a: null }; e.el.className = 'dd'; $('dmg').appendChild(e.el); this.dmgEls.push(e); } }
    e.t = 1.1; e.a = a; $('vign').style.setProperty('--f', '0.55');
  },
  banner(t, sub) { const b = $('banner'); b.innerHTML = `<b>${esc(t)}</b><small>${esc(sub || '')}</small>`; b.className = 'on'; this.bannerT = 2.6; },
  toast(t) { const w = $('toast'), r = document.createElement('div'); r.textContent = t; w.appendChild(r); setTimeout(() => r.remove(), 3800); },
  dead(show, killer, wname) {
    const d = $('dead'); d.classList.toggle('hidden', !show);
    if (show) d.innerHTML = `<small>${killer ? 'TE HA ABATIDO' : 'HAS MUERTO'}</small><b>${killer ? esc(killer.name) : ''}</b><em>${esc(wname || '')}</em><span id="dt"></span>`;
  },
  tacSb() {
    const R = Math.max(1, Tac.round), row = s => { const a = D.agentById[s.agent], x = Abil.def(s, 'X'), mine = s.team === Pl.team;
      return `<tr class="${s.isPlayer ? 'me' : ''} ${s.alive ? '' : 'dead'}"><td class="ag" style="--c:${hex6(a.col)}">${agentArt(a)}</td><td>${esc(s.name)}<small>${esc(a.name)}</small></td><td>${Math.round(s.cs / R)}</td><td>${s.kills}</td><td>${s.deaths}</td><td>${s.as}</td><td>${mine ? '◈ ' + s.cr : '—'}</td><td>${s.armor > 0 ? '⛉ ' + Math.ceil(s.armor) : '—'}</td></tr>`; };
    const head = '<tr><th></th><th>Jugador</th><th>ACS</th><th>B</th><th>M</th><th>A</th><th>Créditos</th><th>Escudo</th></tr>', sort = t => G.soldiers.filter(s => s.team === t).sort((a, b) => b.cs - a.cs).map(row).join('');
    const hist = Tac.hist.map((h, i) => `<i class="${h.win === Pl.team ? 'w' : 'l'}" title="Ronda ${i + 1}">${{ elim: '✕', time: '◷', boom: '✸', defuse: '✓' }[h.reason]}</i>`).join('');
    return `<div class="sbt tsb"><h4 class="al">TU EQUIPO · ${Match.scores[Pl.team]}</h4><table>${head}${sort(Pl.team)}</table><h4 class="en">RIVALES · ${Match.scores[1 - Pl.team]}</h4><table>${head}${sort(1 - Pl.team)}</table><div class="rhist">${hist}</div><p class="note">${esc(Tac.mode.name)} · ${esc(Match.map.name)} · ronda ${Tac.round}${Tac.ot ? ' · prórroga' : ''}</p></div>`;
  },
  deadTimer(t) { if (Tac.on) return; this.txt('dt', t > 0 ? 'Reapareces en ' + Math.ceil(t) : ''); },
  countdown(n, text) { const c = $('cd'); c.classList.toggle('hidden', n === null); if (n !== null) c.innerHTML = `<small>${esc(text || '')}</small><b>${n}</b>`; },
  scoreboard(show) {
    const sb = $('sb'); sb.classList.toggle('hidden', !show); if (!show) return;
    sb.innerHTML = this.sbHtml();
  },
  sbHtml() {
    const m = Match.mode, gun = m.id === 'gun';
    if (Tac.on) return this.tacSb();
    if (m.id === 'zom') { const c = (a, b) => `<div><small>${a}</small><b>${b}</b></div>`; return `<div class="sbt wide"><h4>SUPERVIVENCIA ZOMBI</h4><div class="stats">${c('Oleada', Match.wave)}${c('Zombis abatidos', Pl.kills)}${c('Puntos', Match.pts)}${c('Récord', 'Oleada ' + Math.max(P.best.wave, Match.wave))}${c('Tiempo', Math.floor(Match.t / 60) + ':' + String(Math.floor(Match.t % 60)).padStart(2, '0'))}${c('Muertes', Pl.deaths)}</div></div>`; }
    const kc = m.id === 'kc', row = s => `<tr class="${s.isPlayer ? 'me' : ''}"><td>${esc(s.name)}</td><td>${gun ? Math.min(s.tier + 1, D.gunOrder.length) + '/' + D.gunOrder.length : s.score}</td><td>${s.kills}</td><td>${s.deaths}</td>${m.id === 'dom' ? `<td>${s.caps}</td>` : ''}${kc ? `<td>${s.tags}</td>` : ''}</tr>`;
    const head = `<tr><th>Jugador</th><th>${gun ? 'Arma' : 'Puntos'}</th><th>Bajas</th><th>Muertes</th>${m.id === 'dom' ? '<th>Capturas</th>' : ''}${kc ? '<th>Placas</th>' : ''}</tr>`, r = Match.ranking();
    if (m.teams) return `<div class="sbt"><h4 class="al">ALIADOS · ${Match.scores[0]}</h4><table>${head}${r.filter(s => s.team === 0).map(row).join('')}</table></div><div class="sbt"><h4 class="en">ENEMIGOS · ${Match.scores[1]}</h4><table>${head}${r.filter(s => s.team === 1).map(row).join('')}</table></div>`;
    return `<div class="sbt wide"><h4>${esc(m.name.toUpperCase())}</h4><table>${head}${r.map(row).join('')}</table></div>`;
  },
  update(dt) {
    const p = Pl, m = Match.mode, sl = p.slots[p.cur]; if (!sl) return; const st = sl.st;
    if (G.tacish) this.tacUpdate(dt);
    const hp = Math.max(0, Math.ceil(p.hp)); this.txt('hpn', '' + hp); $('hpb').style.width = (p.hp / p.maxHp * 100) + '%'; $('hpw').classList.toggle('low', hp < 35);
    const vg = $('vign'), f = Math.max(0, (parseFloat(vg.style.getPropertyValue('--f')) || 0) - dt * 1.5); vg.style.setProperty('--f', f.toFixed(2)); vg.style.opacity = Math.min(1, f + (p.alive && p.hp < 50 ? (1 - p.hp / 50) * 0.75 : 0));
    if (this.wid !== sl.wid) { this.wid = sl.wid; $('wico').innerHTML = Icons.img(sl.wid); }
    { const hd = ((-p.yaw * 57.2958) % 360 + 360) % 360; $('cmp').style.transform = `translateX(${220 - (hd + 360) * 3}px)`; }
    const hnd = p.hand && p.hand !== 'gun'; this.txt('am', hnd ? (p.hand === 'knife' ? '◆' : '◈') : '' + sl.ammo); this.txt('rs', hnd ? '' : '/ ' + sl.reserve); this.txt('wn', hnd ? (p.hand === 'knife' ? 'CUCHILLO' : D.CORE.toUpperCase()) : st.name + (st.burst ? ' · RÁFAGA' : '')); $('ammo').classList.toggle('low', sl.ammo <= st.mag * 0.25);
    this.txt('nd', ('◆'.repeat(p.nades) || '–') + ' · ' + ('✦'.repeat(p.tacs) || '–'));
    if (this.stunT > 0) { this.stunT -= dt; $('stun').style.opacity = clamp(this.stunT / this.stunMax * 1.4, 0, 1).toFixed(2); } else if ($('stun').style.opacity !== '0') $('stun').style.opacity = 0;
    const nb = Match.nearBuy(), hint = !p.alive ? '' : nb ? `E — ${p.slots.some(q => q.wid === nb.wid) ? 'Munición de ' + D.weapons[nb.wid].name : 'Comprar ' + D.weapons[nb.wid].name} (${Match.buyCost(nb)} puntos)` : p.reloadT > 0 ? 'Recargando…' : sl.ammo === 0 && sl.reserve === 0 ? 'Sin munición — pulsa 2 o F' : sl.ammo <= st.mag * 0.25 && sl.reserve > 0 ? 'R — Recargar' : '';
    this.txt('hint', hint);
    // mira
    const xh = $('xh'), scoped = st.scope && p.ads > 0.9; $('scope').classList.toggle('hidden', !scoped || !p.alive);
    xh.style.opacity = !p.alive || p.ads > 0.55 ? 0 : p.sprint ? 0.35 : 1;
    const gap = 5 + (st.hip * (p.speedNow > 1 ? 1.25 : 1) * (p.ground ? 1 : 1.8) * (p.crouch ? 0.8 : 1) + p.bloom) * 4.5; xh.style.setProperty('--g', gap.toFixed(1) + 'px');
    if (this.hitT > 0 && (this.hitT -= dt) <= 0) $('hitm').className = '';
    // marcador superior
    let a, b; const L = m.limit;
    if (m.id === 'zom') { this.txt('s0', '' + Match.wave); this.txt('s1', '' + Match.pts); this.txt('tm', Match.zBreak > 0 ? 'Descanso ' + Math.ceil(Match.zBreak) : '' + Math.max(0, Match.zLeft)); }
    else { const tl = Math.max(0, (m.time || D.MATCH_TIME) - Match.t); this.txt('tm', Math.floor(tl / 60) + ':' + String(Math.floor(tl % 60)).padStart(2, '0')); }
    if (m.id === 'zom') { a = 0; b = 0; }
    else if (m.teams) { a = Match.scores[0]; b = Match.scores[1]; }
    else { const gun = m.id === 'gun'; a = gun ? p.tier : p.kills; b = 0; for (const s of G.soldiers) if (s !== p) b = Math.max(b, gun ? s.tier : s.kills); }
    const GN = D.gunOrder.length;
    if (m.id !== 'zom') { this.txt('s0', m.id === 'gun' ? Math.min(a + 1, GN) + '/' + GN : '' + a); this.txt('s1', m.id === 'gun' ? Math.min(b + 1, GN) + '/' + GN : '' + b); }
    const b0 = $('b0'), b1 = $('b1'); if (b0 && m.id !== 'zom') { b0.style.width = Math.min(100, a / L * 100) + '%'; b1.style.width = Math.min(100, b / L * 100) + '%'; }
    // rachas
    for (const k of ['radar', 'air', 'swarm']) { const e = $('sk-' + k); if (e) e.classList.toggle('rdy', p.ready[k]); }
    this.txt('sk-n', p.streak > 0 ? 'Racha: ' + p.streak : '');
    if (m.id === 'dom') Match.zones.forEach((z, i) => { const e = $('zn' + i); if (!e) return; const c = z.owner === 0 ? 'al' : z.owner === 1 ? 'en' : ''; if (e._c !== c + z.plIn) { e._c = c + z.plIn; e.className = 'zn ' + c + (z.plIn ? ' in' : ''); } const u = e.querySelector('u'); u.style.width = (z.prog * 100) + '%'; u.className = z.capBy === 0 ? 'al' : 'en'; });
    // medallas y avisos
    if (this.medalT > 0) { if ((this.medalT -= dt) <= 0) $('medal').className = ''; }
    else if (this.medalQ.length) { const e = $('medal'); e.textContent = this.medalQ.shift(); e.className = 'on'; this.medalT = 1.3; }
    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) $('banner').className = '';
    for (const d of this.dmgEls) { if (d.t <= 0) { d.el.style.opacity = 0; continue; } d.t -= dt; const rel = wrapA(Math.atan2(-(d.a.pos.x - p.pos.x), -(d.a.pos.z - p.pos.z)) - p.yaw); d.el.style.opacity = Math.min(1, d.t * 1.6); d.el.style.transform = `rotate(${(-rel).toFixed(3)}rad)`; }
    if ((this.miniT -= dt) <= 0) { this.miniT = 0.06; if (Tac.on) this.tacMini(); else this.drawMini(); }
    if (!$('sb').classList.contains('hidden') && (this.sbT = (this.sbT || 0) - dt) <= 0) { this.sbT = 0.5; $('sb').innerHTML = this.sbHtml(); }
  },
  drawMini() {
    const x = this.mctx, S = 170, c = S / 2, sc = S / 52, p = Pl, now = G.now;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.fillStyle = 'rgba(10,14,18,.72)'; x.fillRect(0, 0, S, S);
    x.translate(c, c); x.rotate(p.yaw); x.scale(sc, sc); x.translate(-p.pos.x, -p.pos.z);
    for (const b of World.boxes) { x.fillStyle = b.y1 > 2 ? 'rgba(150,162,176,.75)' : 'rgba(110,120,132,.55)'; x.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
    for (const z of Match.zones) { x.beginPath(); x.arc(z.x, z.z, 4.4, 0, 6.3); x.fillStyle = z.owner === 0 ? 'rgba(77,184,255,.3)' : z.owner === 1 ? 'rgba(255,74,61,.3)' : 'rgba(255,255,255,.2)'; x.fill(); }
    for (const t of Match.tags) { x.fillStyle = t.team === 0 ? '#4db8ff' : '#ff4a3d'; x.fillRect(t.x - 0.5, t.z - 0.7, 1, 1.4); }
    for (const b of Match.buys) { x.beginPath(); x.arc(b.x, b.z, 1.1, 0, 6.3); x.strokeStyle = '#d9f74a'; x.lineWidth = 0.4; x.stroke(); }
    for (const s of G.soldiers) {
      if (s === p || !s.alive) continue; const ally = s.team === p.team;
      if (!ally && !s.zombie && !(Match.radarT > 0 || now - s.lastShotT < 1.6)) continue;
      x.beginPath(); x.arc(s.pos.x, s.pos.z, ally ? 0.9 : 1.05, 0, 6.3); x.fillStyle = ally ? '#4db8ff' : '#ff4a3d'; x.fill();
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#d9f74a'; x.beginPath(); x.moveTo(c, c - 7); x.lineTo(c + 5, c + 5); x.lineTo(c, c + 2); x.lineTo(c - 5, c + 5); x.closePath(); x.fill();
    if (Match.radarT > 0) { x.strokeStyle = 'rgba(255,70,85,.55)'; x.lineWidth = 2; x.strokeRect(1, 1, S - 2, S - 2); }
  },
};
