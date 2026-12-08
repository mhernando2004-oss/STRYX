/* ===== Selección sin repetir dentro del equipo + pantalla de carga con fondo de cada mapa =====
   REGLA: dos jugadores del mismo equipo no pueden llevar el mismo patrocinador (el equipo rival sí puede).
   - En la selección, lo que ya tiene un compañero sale en gris con candado y su nombre, y no se puede elegir ni confirmar.
   - Los bots eligen solo entre los libres de su equipo.
   - En grupo online decide el líder (anfitrión): las confirmaciones se atienden por orden de llegada; si dos confirman el
     mismo a la vez, se lo queda el primero y al otro se le avisa y se le desbloquea para que elija otro.
   - Al presentar los equipos se vuelve a validar la lista (y Tac.start también lo hace al crear la partida).
   PANTALLA DE CARGA: tarjetas con busto uniforme (cabeza a pecho) y de fondo una panorámica desenfocada del mapa que toca,
   con su paleta, niebla que se mueve, partículas, un barrido de luz, viñeta y degradado oscuro abajo. */
AGIMG.busto = id => `assets/agentes/${id}_busto.webp`;
{ const a1 = agentArt; agentArt = function (a, big) { if (big && a && AGIMG.ok[a.id]) return `<span class="agart face big bst" style="--c:${hex6(a.col)}"><span class="fimg"><img src="${AGIMG.busto(a.id)}" alt="" draggable="false"></span></span>`; return a1.apply(this, arguments); }; }

Object.assign(AgentSel, {
  // patrocinadores ya cogidos por el equipo (incluye el tuyo si ya has confirmado)
  taken(team) { const s = new Set(); if (!this.ro) return s; for (let i = 0; i < this.n; i++) if ((i < this.half ? 0 : 1) === team && this.ro.agents[i]) s.add(this.ro.agents[i]); return s; },
  // nombre del compañero que tiene ese patrocinador (sin contarte a ti)
  owner(id) { if (!this.ro) return null; for (let i = 1; i < this.half; i++) if (this.ro.agents[i] === id) return this.ro.names[i]; return null; },
  freeOwned() { const tk = this.taken(0); return D.agents.filter(a => Spons.owned(a.id) && !tk.has(a.id)); },
  // validación final: cada equipo sin repetidos (gana el primero de la lista: tú, luego tus compañeros por orden)
  uniq() {
    for (const team of [0, 1]) { const seen = new Set(); for (let i = team * this.half; i < (team + 1) * this.half; i++) { const a = this.ro.agents[i]; if (!a) continue; if (seen.has(a)) { const f = D.agents.filter(x => !seen.has(x.id) && !this.ro.agents.slice(team * this.half, (team + 1) * this.half).includes(x.id)); this.ro.agents[i] = (f[0] || D.agents.find(x => !seen.has(x.id))).id; } seen.add(this.ro.agents[i]); } }
  },
  // conflicto con una confirmación de un compañero online que llegó antes y aún no se ha atendido
  pendingFor(id) { if (NM.role !== 'host' || !(this.party > 1)) return null; for (let i = 1; i < this.party; i++) { if (this.ro.agents[i]) continue; const o = NET.find(NM.peers[i]), s = o && o.s.sel; if (s && s.m === NM.id && s.l && s.a === id) return this.ro.names[i]; } return null; },
});
{ const hv = AgentSel.hover; AgentSel.hover = function (id) { const who = this.owner(id); if (!this.locked && who) { Snd.deny(); HUD.toast(`${who} ya tiene a ${D.agentById[id].short}`); return; } return hv.apply(this, arguments); }; }
AgentSel.lock = function () {
  if (this.locked || !this.sel) { Snd.deny(); return; }
  if (!Spons.owned(this.sel) && !this.loan) { Snd.deny(); return; }
  const who = this.owner(this.sel) || this.pendingFor(this.sel); if (who) { Snd.deny(); HUD.toast(`${who} ha bloqueado a ${D.agentById[this.sel].short} antes que tú`); return; }
  this.locked = true; this.lockT = Date.now(); this.ro.agents[0] = this.sel; if (Spons.owned(this.sel)) P.tac.agent = this.sel; Save.save(); Snd.streak(); this.render();
  if (this.net) NET.set({ sel: { m: NM.id, a: this.sel, l: 1, t: this.lockT } });
};
{ const tk = AgentSel.tick; AgentSel.tick = function () {
    // anfitrión de un grupo online: atiende las confirmaciones de sus compañeros por orden de llegada
    if (!this.net && NM.role === 'host' && this.party > 1 && NM.mt) {
      const req = []; for (let i = 1; i < this.party; i++) { if (this.ro.agents[i]) continue; const o = NET.find(NM.peers[i]), s = o && o.s.sel; if (s && s.m === NM.id && s.l && D.agentById[s.a]) req.push({ i, a: s.a, t: s.t || 0, peer: NM.peers[i] }); }
      req.sort((x, y) => x.t - y.t); const rej = Object.assign({}, NM.mt.rej || {}); let ch = false;
      for (const r of req) {
        if (this.taken(0).has(r.a)) { const k = r.a + '|' + r.t; if (rej[r.peer] !== k) { rej[r.peer] = k; ch = true; } continue; }
        this.ro.agents[r.i] = r.a;
        if (this.sel === r.a && !this.locked) { HUD.toast(`${this.ro.names[r.i]} ha bloqueado a ${D.agentById[r.a].short}`); const f = this.freeOwned(); this.sel = f.length ? f[0].id : null; this._built = false; }
      }
      if (ch) { NM.mt = Object.assign({}, NM.mt, { rej }); NET.set({ mt: NM.mt }); }
    }
    // se acaba el tiempo: si lo que tienes seleccionado está cogido o no es tuyo, entra con uno libre
    if (!this.net && this.t - 0.25 <= 0 && !this.locked && (!this.sel || !Spons.owned(this.sel) || this.owner(this.sel))) {
      const f = this.freeOwned(); if (f.length) this.sel = f[0].id; else { const g = D.agents.filter(a => !this.taken(0).has(a.id)); this.sel = g[0].id; this.loan = true; }
    }
    const r = tk.apply(this, arguments);
    // invitado: el líder ha rechazado tu confirmación porque otro llegó antes
    if (this.net && this.locked) {
      const L = NET.leader(), mt = L && L !== 'me' ? L.s.mt : null, me = NET.myPeer(), rj = mt && mt.rej && mt.rej[me];
      if (rj && rj === this.sel + '|' + this.lockT) { const who = this.owner(this.sel) || 'Un compañero'; this.locked = false; this.ro.agents[0] = null; HUD.toast(`${who} ha bloqueado a ${D.agentById[this.sel].short} antes que tú. Elige otro.`); Snd.deny(); const f = this.freeOwned(); this.sel = f.length ? f[0].id : null; this._built = false; NET.set({ sel: { m: NM.id, a: this.sel, l: 0 } }); this.render(); }
    }
    return r;
  }; }
// las casillas de la selección marcan en gris con candado lo que ya tiene un compañero
{ const r0 = AgentSel.render; AgentSel.render = function () {
    const r = r0.apply(this, arguments), el = $('agsel'); if (!el) return r;
    for (const b of el.querySelectorAll('.as-tile')) {
      const who = this.owner(b.dataset.id); b.classList.toggle('tk', !!who); let t = b.querySelector('.as-tk');
      if (who) { if (!t) { t = document.createElement('b'); t.className = 'as-tk'; b.appendChild(t); } t.innerHTML = `<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="10" rx="2"/></svg><span>${esc(who)}</span>`; } else if (t) t.remove();
    }
    const lb = el.querySelector('.as-lock'); if (lb && !this.locked && this.sel && this.owner(this.sel)) { lb.disabled = true; lb.textContent = 'YA ELEGIDO'; }
    return r;
  }; }

// ---------- pantalla de carga ----------
const LOADBG = {
  P: { linterna: { a1: '#ff4fc3', a2: '#7a5cff', t: 'rgba(28,8,48,.55)' }, darsena: { a1: '#4fd8ff', a2: '#2a6cff', t: 'rgba(4,22,40,.5)' }, cuspide: { a1: '#ffb35a', a2: '#ff7a3d', t: 'rgba(40,16,8,.5)' } },
  html(map) {
    const p = this.P[map] || this.P.linterna; let pts = ''; for (let i = 0; i < 22; i++) pts += `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(-Math.random() * 12).toFixed(1)}s;--s:${(8 + Math.random() * 8).toFixed(1)}s;--z:${(0.5 + Math.random()).toFixed(2)}"></i>`;
    return `<div class="ldbg" style="--a1:${p.a1};--a2:${p.a2};--t:${p.t}"><div class="ld-img" style="background-image:url(assets/mapas/${map}_fondo.webp)"></div><div class="ld-tint"></div><div class="ld-fog f1"></div><div class="ld-fog f2"></div><div class="ld-sweep"></div><div class="ld-pt">${pts}</div><div class="ld-vig"></div></div>`;
  },
};
{ const pr = AgentSel.present; AgentSel.present = function () {
    if (this.ro) this.uniq();
    const r = pr.apply(this, arguments), el = $('agsel'), map = Game.nextMap;
    if (el && map) { el.classList.add('ldmode'); el.insertAdjacentHTML('afterbegin', LOADBG.html(map)); }
    return r;
  }; }
{ const ao = AgentSel.open; AgentSel.open = function () { this.loan = false; const el = $('agsel'); if (el) el.classList.remove('ldmode'); return ao.apply(this, arguments); }; }
{ const no = AgentSel.netOpen; AgentSel.netOpen = function () { this.loan = false; const el = $('agsel'); if (el) el.classList.remove('ldmode'); return no.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `
/* casillas cogidas por un compañero */
.as-tile.tk{cursor:not-allowed}.as-tile.tk .fimg{filter:grayscale(1) brightness(.35)}.as-tile.tk:hover{transform:none}
.as-tk{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 9px var(--hd);letter-spacing:.04em;color:#fff;text-shadow:0 1px 2px #000;pointer-events:none}
.as-tk svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2}.as-tk span{max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 3px;background:rgba(0,0,0,.55);border-radius:2px}
/* tarjetas de la presentación: busto uniforme, cristal oscuro */
#agsel.ldmode{background:#05060a!important}
#agsel.ldmode .prs{position:relative;z-index:2}
#agsel.ldmode .pres{width:min(16vw,210px,21vh);max-width:none;background:linear-gradient(180deg,rgba(10,14,24,.86),rgba(6,8,14,.92));border-radius:4px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.pres .agart.big.bst{display:block;width:100%;aspect-ratio:4/5}.pres .agart.big.bst .fimg{width:100%;height:100%}.pres .agart.big.bst img{object-position:50% 0}
#agsel.ldmode .vs b{color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.6)}#agsel.ldmode .vs small{color:var(--acc)}
/* fondo del mapa */
.ldbg{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none;animation:ldIn .8s ease both}@keyframes ldIn{from{opacity:0}}
.ld-img{position:absolute;inset:-4%;background-size:cover;background-position:center;animation:ldPan 26s ease-in-out infinite alternate;will-change:transform}
@keyframes ldPan{from{transform:scale(1.04) translate3d(-1.2%,0,0)}to{transform:scale(1.1) translate3d(1.2%,-1%,0)}}
.ld-tint{position:absolute;inset:0;background:linear-gradient(180deg,var(--t),transparent 40%,var(--t)),radial-gradient(60% 50% at 50% 50%,color-mix(in srgb,var(--a2) 18%,transparent),transparent 70%)}
.ld-fog{position:absolute;width:70vw;height:40vh;border-radius:50%;opacity:.2;background:radial-gradient(closest-side,color-mix(in srgb,var(--a1) 60%,#fff),transparent);will-change:transform}
.ld-fog.f1{left:-20vw;top:30vh;animation:ldFog 22s ease-in-out infinite alternate}.ld-fog.f2{right:-25vw;top:8vh;opacity:.16;background:radial-gradient(closest-side,var(--a2),transparent);animation:ldFog 28s -9s ease-in-out infinite alternate-reverse}
@keyframes ldFog{to{transform:translate3d(18vw,4vh,0)}}
.ld-sweep{position:absolute;top:-20%;bottom:-20%;width:22vw;left:-30vw;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--a1) 14%,transparent),transparent);transform:skewX(-18deg);animation:ldSweep 7s 1s ease-in-out infinite;will-change:transform}
@keyframes ldSweep{0%{transform:translateX(0) skewX(-18deg)}60%,100%{transform:translateX(160vw) skewX(-18deg)}}
.ld-pt i{position:absolute;left:var(--x);bottom:-10px;width:3px;height:3px;border-radius:50%;background:var(--a1);box-shadow:0 0 6px var(--a1);opacity:0;animation:ldPt var(--s) var(--d) linear infinite;transform:scale(var(--z))}
@keyframes ldPt{0%{opacity:0;transform:translate3d(0,0,0) scale(var(--z))}15%{opacity:.8}100%{opacity:0;transform:translate3d(30px,-90vh,0) scale(var(--z))}}
.ld-vig{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,transparent 45%,rgba(0,0,0,.7)),linear-gradient(0deg,rgba(3,4,8,.85),transparent 35%)}
`; document.head.appendChild(st); }
