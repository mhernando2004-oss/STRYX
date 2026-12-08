/* ===== Menú principal v3 (dic 2026): barra superior limpia con cinco secciones =====
   PERSONAJES · ARSENAL · JUGAR · CARRERA · AJUSTES. JUGAR va en el centro, más grande y en rojo.
   ARSENAL agrupa armas, colección y tienda; CARRERA agrupa rango y perfil y el pase de batalla (subsecciones en una
   segunda barra). A la derecha: tu grupo (con botón para invitar), tu nivel y tus créditos.
   Al cambiar de pantalla, el contenido entra con un fundido y un desplazamiento corto (220 ms). */
const MENU3 = {
  NAV: [
    { id: 'spons', n: 'PERSONAJES', tabs: ['spons'] },
    { id: 'arms', n: 'ARSENAL', tabs: ['arms', 'coll', 'shop'] },
    { id: 'home', n: 'JUGAR', tabs: ['home', 'play', 'prac'], play: true },
    { id: 'prof', n: 'CARRERA', tabs: ['prof', 'prog'] },
    { id: 'set', n: 'AJUSTES', tabs: ['set'] },
  ],
  SUB: { arms: [['arms', 'ARMAS'], ['coll', 'COLECCIÓN'], ['shop', 'TIENDA']], prof: [['prof', 'RANGO Y PERFIL'], ['prog', 'PASE DE BATALLA']] },
  LOGO: '<svg viewBox="0 0 40 40"><path d="M7 6h26l-6 8H17l-3 4h17l-6 8-12 0-4 8H5l5-9 4-5H6l5-7z"/></svg>',
  last: null,
  group(tab) { return this.NAV.find(n => n.tabs.includes(tab)) || this.NAV[2]; },
  head() {
    const g = this.group(Menu.tab), lv = Prog.level(), fr = Menu.friends().filter(f => f.on).length;
    const nav = this.NAV.map(n => `<button class="${n.play ? 'play ' : ''}${g === n ? 'sel' : ''}" data-act="tab" data-id="${n.id}">${n.n}</button>`).join('');
    const party = P.tac.party.map(id => Menu.friend(id)).filter(Boolean).map(f => { const ag = D.agents[(f.id * 3) % D.agents.length]; return `<span title="${esc(f.n)}" style="--c:${hex6(ag.col)}">${spLogo(ag)}</span>`; }).join('');
    const me = D.agentById[P.tac.agent] || D.agents[0];
    return `<div class="t3logo" data-act="tab" data-id="home">${this.LOGO}<b>STRYX</b></div>
      <nav class="t3nav">${nav}</nav>
      <div class="t3right">
        <div class="t3party" title="Tu grupo"><span title="${esc(P.name)}" style="--c:${hex6(me.col)}">${spLogo(me)}</span>${party}${P.tac.party.length < 4 ? '<button data-act="friends" title="Invitar a un amigo">+</button>' : ''}</div>
        <div class="t3lv">NIVEL<b>${lv.l}</b></div>
        <div class="t3cr" title="Créditos"><svg viewBox="0 0 16 16"><path d="M8 1.5 14.5 8 8 14.5 1.5 8z"/></svg>${P.credits.toLocaleString('es')}</div>
        <button class="t3ic frb ${Menu.socOpen ? 'sel' : ''}" data-act="friends" title="Amigos"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-7 7-7s7 3 7 7M16 4.5a3.5 3.5 0 0 1 0 7M18 13c2.5 1 4 3.5 4 7"/></svg>${fr ? `<small>${fr}</small>` : ''}</button>
      </div>`;
  },
  sub() {
    const g = this.group(Menu.tab), s = this.SUB[g.id]; let el = $('lsub');
    if (!el) { el = document.createElement('nav'); el.id = 'lsub'; $('menu').appendChild(el); }
    el.innerHTML = s ? s.map(([id, n]) => `<button class="${Menu.tab === id ? 'sel' : ''}" data-act="tab" data-id="${id}">${n}</button>`).join('') : '';
    $('menu').classList.toggle('sub', !!s);
  },
  paint() {
    const m = $('menu'); if (!m) return; m.classList.add('v3');
    const h = $('lhead'); if (h) h.innerHTML = this.head();
    this.sub();
    if (this.last !== Menu.tab) { const lm = $('lmain'); if (lm) { lm.classList.remove('t3in'); void lm.offsetWidth; lm.classList.add('t3in'); } this.last = Menu.tab; }
  },
};
{ const r0 = Menu.render; Menu.render = function () {
    // al salir de la ficha de un patrocinador hacia otra sección (p. ej. ARSENAL) hay que devolver el escenario 3D a su estado normal
    if (typeof SPX !== 'undefined' && Stage.kind === 'sp' && !(this.tab === 'spons' && this.spView)) SPX.leave();
    const r = r0.apply(this, arguments); MENU3.paint(); return r; }; }
// escala de la interfaz: a 1080p o menos 1:1; en 1440p o 4K se agranda en proporción (Valorant hace lo mismo)
const UIZ = {
  z: 1,
  upd() { const z = Math.max(1, Math.min(2, Math.min(innerWidth / 1920, innerHeight / 1080))); this.z = Math.round(z * 100) / 100; document.documentElement.style.setProperty('--uiz', this.z); },
};
UIZ.upd(); addEventListener('resize', () => UIZ.upd());
// el menú del lobby tenía sus propios clics en la cabecera: los de la nueva barra usan data-act como el resto
