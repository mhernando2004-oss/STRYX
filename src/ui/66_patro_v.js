/* ===== Fase 7: patrocinadores con el lenguaje del menú nuevo =====
   Ficha: debajo del personaje, una fila con los ocho patrocinadores (logo, nombre, si es tu respaldo, si está
   bloqueado y su precio) para saltar de uno a otro sin volver a la galería. Títulos de sección en ámbar con rombo,
   franjas diagonales y líneas finas como en la sala; la galería gana el mismo fondo de esquirlas. */
{ const d0 = SPX.detail.bind(SPX); SPX.detail = function (id) {
    const h = d0(id), t = P.tac, own = a => t.spons && t.spons.owned.includes(a.id);
    const row = `<div class="spr">${D.agents.map((a, i) => `<button class="spr-c ${a.id === id ? 'on' : ''} ${own(a) ? '' : 'lock'}" data-act="spxopen" data-id="${a.id}" style="--c:${hex6(a.col)};--d:${i * 0.03}s"><span class="spr-l">${spLogo(a)}</span><b>${esc((a.short || a.name).toUpperCase())}</b>${t.agent === a.id ? '<em>RESPALDO</em>' : own(a) ? '' : `<em class="pr">${a.price ? '◈ ' + a.price : 'BLOQUEADO'}</em>`}</button>`).join('')}</div>`;
    return h + row;
  }; }
{ const g0 = SPX.gallery.bind(SPX); SPX.gallery = function () { return `<div class="spbg"><i class="s1"></i><i class="s2"></i><i class="s3"></i><u></u></div>` + g0(); }; }
{ const st = document.createElement('style'); st.textContent = `
.spr{position:fixed;left:140px;right:620px;bottom:18px;display:flex;gap:6px;justify-content:center;z-index:4;pointer-events:auto}
.spr-c{position:relative;flex:0 1 112px;height:62px;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:var(--hueso);background:rgba(10,12,18,.78);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);clip-path:polygon(0 8px,8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%);transition:transform .15s,background .15s;animation:lbIn .4s ease both;animation-delay:var(--d)}
.spr-c:hover{transform:translateY(-4px);background:rgba(20,24,34,.92)}.spr-c.on{background:linear-gradient(180deg,var(--c),rgba(10,12,18,.9));box-shadow:inset 0 0 0 2px var(--rojo)}
.spr-l{width:26px;height:26px;display:flex;align-items:center;justify-content:center;color:var(--c)}.spr-c.on .spr-l{color:#fff}.spr-l svg{width:22px;height:22px}
.spr-c b{font:700 11px var(--hd);letter-spacing:.14em}.spr-c em{position:absolute;top:3px;right:5px;font:700 8px var(--hd);font-style:normal;letter-spacing:.12em;color:var(--rojo)}.spr-c em.pr{color:var(--gris)}
.spr-c.lock .spr-l,.spr-c.lock b{opacity:.45}
.sppage h4,.spx h4,#lmain.pg-spons h4{position:relative;padding-left:16px;color:var(--rojo)!important;letter-spacing:.24em}
.sppage h4:before,.spx h4:before,#lmain.pg-spons h4:before{content:"";position:absolute;left:0;top:50%;width:8px;height:8px;margin-top:-4px;transform:rotate(45deg);background:var(--rojo)}
.spbg{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:-1}.spbg i{position:absolute;display:block}
.spbg .s1{width:46vw;height:130vh;right:-10vw;top:-15vh;transform:skewX(-24deg);background:linear-gradient(180deg,rgba(255,70,85,.08),rgba(255,70,85,0));border-left:2px solid rgba(255,70,85,.22)}
.spbg .s2{width:18vw;height:130vh;left:4vw;top:-15vh;transform:skewX(-24deg);background:linear-gradient(180deg,rgba(42,212,200,.07),transparent);border-right:1px solid rgba(42,212,200,.18)}
.spbg .s3{inset:0;background:repeating-linear-gradient(-66deg,rgba(255,255,255,.02) 0 2px,transparent 2px 22px)}
#lmain.pg-spons{isolation:isolate}
`; document.head.appendChild(st); }
