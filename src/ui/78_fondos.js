/* ===== Arte nuevo: fondo del menú principal y fondo completo de cada patrocinador al entrar en su ficha ===== */
{ const d0 = SPX.detail; SPX.detail = function (id) { const a = D.agentById[id] || D.agents[0]; return d0.apply(this, arguments).replace('<div class="spx-d" style="', `<div class="spx-d spx-full" style="--fondo:url(assets/agentes/${a.id}_fondo.webp);`); }; }
{ const st = document.createElement('style'); st.textContent = `
#menu.v3.fondo{background:#05070c url(assets/agentes/ui_menu.webp) center/cover no-repeat!important}
#menu.v3 .lb-bg{background:#05070c url(assets/agentes/ui_menu.webp) center/cover no-repeat!important}#menu.v3 .lb-bg .s2{display:none}
.spx-d.spx-full{background:linear-gradient(90deg,rgba(4,6,10,0) 34%,rgba(4,6,10,.55) 58%,rgba(4,6,10,.9) 76%),var(--fondo) 38% 50%/cover no-repeat!important}
.spx-d.spx-full .spx-pst{display:none!important}.spx-d.spx-full .spx-stage{background:none!important}
`; document.head.appendChild(st); }
// en la ficha del patrocinador el menú no deja ver la escena 3D: se ve el fondo completo
{ const r0 = Menu.render; Menu.render = function () { const r = r0.apply(this, arguments); const m = $('menu'); if (m) { const sp = !!document.querySelector('.spx-d.spx-full'); m.classList.toggle('spfull', sp); m.classList.toggle('fondo', !sp && !['arms', 'coll'].includes(Menu.tab)); } return r; }; }
