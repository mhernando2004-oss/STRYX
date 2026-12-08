/* ===== Tema STRYX (dic 2026): paleta, tipografía y animaciones centralizadas =====
   Todos los colores de la interfaz salen de estas variables. Rojo para la acción, azul marino de fondo, blanco hueso
   para el texto y cian (poco) para aliados y estados. Este archivo va después de todos los estilos anteriores: redefine
   sus variables antiguas (--acc, --yel, --ink, --paper…) para que apunten a la paleta nueva y quita la decoración de
   cómic (katakana, sombras desplazadas, bordes gruesos e inclinaciones). */
const TEMA = {
  rojo: '#FF4655', rojo2: '#FF6B77', fondo: '#0F1923', fondo2: '#111823', panel: '#1F2731', hueso: '#ECE8E1', gris: '#8B978F', cian: '#3FD9C3',
  css: `
:root{
  --rojo:#FF4655;--rojo-2:#FF6B77;--rojo-osc:#C7303F;--fondo:#0F1923;--fondo-2:#111823;--panel-1:#1F2731;--hueso:#ECE8E1;--gris:#8B978F;--cian:#3FD9C3;
  --linea:rgba(236,232,225,.12);--linea-2:rgba(236,232,225,.24);--velo:rgba(15,25,35,.86);
  --t-r:160ms;--t-m:220ms;--ease:cubic-bezier(.2,.7,.2,1);
  --f-tit:"Bebas Neue","Oswald","Arial Narrow",sans-serif;--f-sub:"Oswald","Bebas Neue","Arial Narrow",sans-serif;--f-txt:"Inter",system-ui,"Segoe UI",Arial,sans-serif;
  /* nombres antiguos → paleta nueva */
  --bg:var(--fondo);--panel:rgba(17,24,35,.94);--line:var(--linea);--txt:var(--hueso);--mut:var(--gris);--acc:var(--rojo);--ally:var(--cian);--enemy:var(--rojo);
  --ink:var(--fondo-2);--paper:var(--hueso);--paper2:var(--hueso);--yel:var(--rojo);--org:var(--rojo-2);--red:var(--rojo);--cya:var(--cian);--pnk:var(--rojo);--vio:var(--gris);
  --hd:var(--f-sub);--dp:var(--f-tit);--bd:var(--f-txt)}
#hv{--y:var(--rojo);--yl:rgba(255,70,85,.7);--al:var(--cian);--en:var(--hueso)}
html,body{background:var(--fondo);color:var(--hueso);font-family:var(--f-txt);font-weight:400}
::selection{background:var(--rojo);color:#fff}
/* ---- fuera la decoración de cómic ---- */
.kana,.lb-mark,#rvwipe{display:none!important}
.page{background:rgba(17,24,35,.92)!important;border:1px solid var(--linea)!important;box-shadow:none!important;border-radius:0!important}
.page h2{font:400 clamp(34px,3vw,50px)/1 var(--f-tit)!important;letter-spacing:.03em!important;color:var(--hueso)}
.page h2::before{display:none!important}
h3{font:500 12px var(--f-sub)!important;letter-spacing:.22em!important;color:var(--gris)!important}
.cta{font:400 30px/1 var(--f-tit)!important;letter-spacing:.14em!important;background:var(--rojo)!important;color:#fff!important;box-shadow:none!important;clip-path:none!important;border-radius:0!important;transition:background var(--t-r) var(--ease),transform var(--t-r) var(--ease)!important}
.cta:hover{background:var(--rojo-2)!important;color:#fff!important}
.seg button{font:500 13px var(--f-sub)!important;letter-spacing:.14em;border:1px solid var(--linea)!important;background:transparent!important;color:var(--gris);transition:color var(--t-r),border-color var(--t-r),background var(--t-r)!important}
.seg button:hover{color:var(--hueso);border-color:var(--linea-2)!important;background:rgba(236,232,225,.04)!important}
.seg button.sel{background:var(--rojo)!important;color:#fff!important;border-color:var(--rojo)!important}
.ghost,.back{font:500 13px var(--f-sub)!important;letter-spacing:.16em;border:1px solid var(--linea-2)!important;transition:background var(--t-r),color var(--t-r)}
.ghost:hover,.back:hover{background:var(--hueso)!important;color:var(--fondo)!important}
.sel{border-color:var(--rojo)!important}
.buy,.spb{box-shadow:none!important;background:var(--rojo)!important;color:#fff!important}
.card,.slot,.wc,.it,.ch,.crate,.stats div{background:rgba(236,232,225,.035)!important;border:1px solid var(--linea)!important;box-shadow:none!important}
.h2ct section,.h2news,.rs.rvc .sbw,.rs.rvc .rx,.spr{box-shadow:none!important;border-width:1px!important;border-color:var(--linea)!important}
#toast div{background:var(--fondo-2)!important;color:var(--hueso)!important;border-left:3px solid var(--rojo)!important;box-shadow:none!important;font:500 13px var(--f-txt)!important;letter-spacing:.01em}
/* ---- barra superior ---- */
#menu.v3{zoom:var(--uiz,1)}
#toast{zoom:var(--uiz,1)}
body:not(.play) #toast{top:78px!important;bottom:auto!important;right:64px!important}
#menu.v3 #lhead{position:fixed;left:0;right:0;top:0;height:64px!important;z-index:6;display:flex!important;align-items:stretch;gap:0;padding:0 24px!important;background:rgba(15,25,35,.94)!important;border-bottom:1px solid var(--linea)!important;box-shadow:none!important;backdrop-filter:blur(8px)}
#menu.v3 #lmain{top:64px!important}
#menu.v3.sub #lmain{top:106px!important}
.t3logo{display:flex;align-items:center;gap:10px;margin-right:auto;min-width:220px;color:var(--hueso);cursor:pointer}
.t3logo svg{width:30px;height:30px;fill:var(--rojo)}
.t3logo b{font:400 30px/1 var(--f-tit);letter-spacing:.16em}
.t3nav{display:flex;align-items:stretch;gap:clamp(4px,1vw,18px)}
.t3nav button{position:relative;display:flex;align-items:center;padding:0 clamp(10px,1.2vw,20px);font:400 clamp(18px,1.45vw,23px)/1 var(--f-tit);letter-spacing:.14em;color:var(--gris);background:none;border:0;cursor:pointer;transition:color var(--t-r) var(--ease)}
.t3nav button::after{content:'';position:absolute;left:clamp(10px,1.2vw,20px);right:clamp(10px,1.2vw,20px);bottom:0;height:2px;background:var(--rojo);transform:scaleX(0);transform-origin:left center;transition:transform var(--t-m) var(--ease)}
.t3nav button:hover{color:var(--hueso)}
.t3nav button:hover::after{transform:scaleX(1)}
.t3nav button.sel{color:var(--hueso)}
.t3nav button.sel::after{transform:scaleX(1)}
.t3nav button.play{margin:9px clamp(6px,1vw,16px);padding:0 clamp(26px,2.6vw,46px);font-size:clamp(24px,1.9vw,30px);letter-spacing:.2em;color:#fff;background:var(--rojo);transition:background var(--t-r) var(--ease),transform var(--t-r) var(--ease)}
.t3nav button.play::after{display:none}
.t3nav button.play:hover{background:var(--rojo-2);transform:translateY(-1px)}
.t3nav button.play.sel{box-shadow:inset 0 -3px 0 rgba(15,25,35,.35)}
.t3right{display:flex;align-items:center;justify-content:flex-end;gap:14px;margin-left:auto;min-width:220px}
.t3party{display:flex;align-items:center;gap:4px}
.t3party span,.t3party button{width:30px;height:30px;display:grid;place-items:center;border:1px solid var(--linea-2);background:rgba(236,232,225,.05);color:var(--hueso);font:400 15px var(--f-tit);cursor:pointer;transition:border-color var(--t-r),background var(--t-r)}
.t3party span{border-color:var(--c,var(--linea-2))}
.t3party span svg{width:20px;height:20px;color:var(--c,var(--hueso))}
.t3party button{font-size:20px;color:var(--gris)}
.t3party button:hover{border-color:var(--rojo);color:var(--hueso)}
.t3lv{display:flex;align-items:center;gap:8px;color:var(--gris);font:500 11px var(--f-sub);letter-spacing:.18em}
.t3lv b{display:grid;place-items:center;min-width:34px;height:30px;padding:0 6px;border:1px solid var(--hueso);color:var(--hueso);font:400 19px/1 var(--f-tit);letter-spacing:.04em}
.t3cr{display:flex;align-items:center;gap:7px;font:400 22px/1 var(--f-tit);letter-spacing:.05em;color:var(--hueso)}
.t3cr svg{width:16px;height:16px;fill:none;stroke:var(--rojo);stroke-width:2}
.t3ic{width:34px;height:34px;display:grid;place-items:center;border:1px solid transparent;color:var(--gris);cursor:pointer;transition:color var(--t-r),border-color var(--t-r)}
.t3ic:hover,.t3ic.sel{color:var(--hueso);border-color:var(--linea-2)}
.t3ic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7}
.t3ic small{position:absolute;margin:20px 0 0 22px;font:600 10px var(--f-txt);color:var(--cian)}
/* subsecciones (ARSENAL y CARRERA) */
#lsub{position:fixed;left:0;right:0;top:64px;height:42px;z-index:5;display:none;align-items:stretch;gap:6px;padding:0 24px;background:rgba(17,24,35,.9);border-bottom:1px solid var(--linea)}
#menu.v3.sub #lsub{display:flex}
#lsub button{position:relative;padding:0 14px;font:500 13px var(--f-sub);letter-spacing:.2em;color:var(--gris);background:none;border:0;cursor:pointer;transition:color var(--t-r)}
#lsub button::after{content:'';position:absolute;left:14px;right:14px;bottom:0;height:2px;background:var(--rojo);transform:scaleX(0);transform-origin:left;transition:transform var(--t-m) var(--ease)}
#lsub button:hover{color:var(--hueso)}#lsub button:hover::after,#lsub button.sel::after{transform:scaleX(1)}#lsub button.sel{color:var(--hueso)}
/* transición entre pantallas: fundido + desplazamiento corto */
@keyframes t3in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
#lmain.t3in>*{animation:t3in var(--t-m) var(--ease) both}
/* ---- JUGAR: sala del grupo ---- */
#menu.v3.lob2 #lmain{top:0!important}
.lb-bg{background:var(--fondo)!important}
.lb-bg i{animation:none!important}
.lb-bg .s1{width:70vw!important;height:150vh!important;left:-28vw!important;top:-30vh!important;transform:rotate(32deg)!important;background:linear-gradient(90deg,rgba(255,70,85,0),rgba(255,70,85,.16) 70%,rgba(255,70,85,.3))!important;border:0!important}
.lb-bg .s2{width:58vw!important;height:150vh!important;right:-30vw!important;left:auto!important;top:-30vh!important;transform:rotate(32deg)!important;background:linear-gradient(270deg,rgba(255,70,85,0),rgba(255,70,85,.12) 65%,rgba(255,70,85,.24))!important;border:0!important}
.lb-bg .s3{width:1px!important;height:160vh!important;left:30vw!important;top:-30vh!important;transform:rotate(32deg)!important;background:rgba(255,70,85,.5)!important;border:0!important}
.lb-bg .s4{width:1px!important;height:160vh!important;left:78vw!important;top:-30vh!important;transform:rotate(32deg)!important;background:rgba(236,232,225,.12)!important}
.lb-bg .s5{background:radial-gradient(70% 60% at 50% 45%,rgba(15,25,35,0),rgba(15,25,35,.72))!important}
.lb-bg u{background:linear-gradient(180deg,rgba(15,25,35,.5),rgba(15,25,35,0) 22%,rgba(15,25,35,0) 70%,rgba(15,25,35,.85))!important}
.lb-left{top:calc(64px + 7vh)!important}
.lb-mode{background:var(--fondo-2)!important;clip-path:none!important;border:1px solid var(--linea)!important;border-left:3px solid var(--rojo)!important;height:clamp(104px,15vh,150px)!important}
.lb-mode::after{display:none!important}
.lb-mode .lb-mi{color:var(--rojo)!important;opacity:.18!important}
.lb-mode small{display:none!important}
.lb-mode b{color:var(--hueso)!important;font:400 clamp(30px,4.2vh,44px)/1 var(--f-tit)!important;letter-spacing:.05em!important}
.lb-mode em{background:none!important;color:var(--gris)!important;padding:0!important;font:500 11px var(--f-sub)!important;letter-spacing:.2em!important;transition:color var(--t-r)}
.lb-mode:hover{transform:none!important;filter:none!important;background:var(--panel-1)!important}.lb-mode:hover em{color:var(--rojo)!important}
.lb-opt{background:rgba(17,24,35,.84)!important;box-shadow:inset 0 0 0 1px var(--linea)!important;color:var(--hueso)!important;font:500 11.5px var(--f-sub)!important;letter-spacing:.18em!important;position:relative}
.lb-opt::before{content:'';position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--rojo);transform:scaleY(0);transition:transform var(--t-r) var(--ease)}
.lb-opt:hover{background:var(--panel-1)!important;transform:none!important}.lb-opt:hover::before{transform:scaleY(1)}
.lb-tog{background:rgba(236,232,225,.14)!important}.lb-tog.on{background:var(--rojo)!important}
.lb-daily button{background:rgba(17,24,35,.88)!important;border:1px solid var(--linea)!important;box-shadow:none!important;clip-path:none!important}
.lb-dia{border-color:var(--rojo)!important}.lb-dia b{color:var(--hueso)!important}
.lb-ctl{background:var(--fondo-2)!important;border:1px solid var(--linea)!important;box-shadow:none!important}
.lb-ct u{background:var(--rojo)!important}.lb-ct.done u{background:var(--cian)!important}
.lb-go{background:var(--rojo)!important;clip-path:none!important;border:0!important;box-shadow:none!important;transition:background var(--t-r) var(--ease),transform var(--t-r) var(--ease)!important}
.lb-go b{font:400 clamp(34px,4.6vh,50px)/1 var(--f-tit)!important;letter-spacing:.16em!important;color:#fff!important;text-shadow:none!important}
.lb-go small{color:rgba(255,255,255,.82)!important;font:500 11px var(--f-sub)!important;letter-spacing:.22em!important}
.lb-go:hover{background:var(--rojo-2)!important;transform:translateY(-2px)!important}
.lb-go.dis{background:#4a525c!important}
.lb-q{background:var(--fondo-2)!important;border:1px solid var(--rojo)!important;clip-path:none!important}
.lb-q b{color:var(--hueso)!important;font-family:var(--f-tit)!important}.lb-q.found{background:var(--rojo)!important}
.lb-rail{background:rgba(17,24,35,.88)!important;border-left:1px solid var(--linea)!important;top:64px!important}
.lb-addf{border:1px solid var(--linea-2)!important;background:none!important;color:var(--hueso)!important}.lb-addf:hover{border-color:var(--rojo)!important}
.lb-frn{color:var(--cian)!important}
/* tarjetas del grupo: marco fino */
.lb-slot{border-radius:0!important}
.lb-empty{background:rgba(17,24,35,.55)!important;border:1px solid var(--linea)!important;box-shadow:none!important;clip-path:none!important;transition:border-color var(--t-r),background var(--t-r)!important}
.lb-empty:hover{border-color:var(--rojo)!important;background:rgba(31,39,49,.7)!important}
.lb-plus{border-color:var(--linea-2)!important}.lb-plus i{color:var(--hueso)!important}.lb-empty:hover .lb-plus{border-color:var(--rojo)!important}
.lb-empty b{color:var(--gris)!important;font-family:var(--f-tit)!important;letter-spacing:.2em!important}.lb-empty small{color:rgba(139,151,143,.7)!important}
.lb-card{box-shadow:none!important;clip-path:none!important;border:1px solid var(--linea-2)!important}
.lb-card.me{border-color:var(--hueso)!important}
.lb-card .lb-info{background:linear-gradient(180deg,rgba(15,25,35,0),var(--fondo) 38%)!important}
.lb-card .lb-ready{color:var(--cian)!important;border-color:var(--cian)!important;background:none!important}
.lb-card b{font-family:var(--f-tit)!important;color:var(--hueso)!important}
.lb-lv span{background:var(--fondo)!important;border:1px solid var(--linea-2)!important;color:var(--hueso)!important}
.lb-corner{display:none!important}
/* hay una regla global ".sel" con fondo: en la barra superior solo queremos el subrayado */
.t3nav button.sel,#lsub button.sel{background:none!important}
.t3nav button.play,.t3nav button.play.sel{background:var(--rojo)!important}
.t3nav button.play:hover{background:var(--rojo-2)!important}
/* BUSCAR PARTIDA en una sola línea y con el tamaño de un botón principal */
.lb-go{width:auto!important;min-width:min(400px,32vw)!important;height:clamp(60px,7.2vh,76px)!important;padding:0 clamp(28px,3vw,52px)!important;white-space:nowrap!important}
.lb-go b{font-size:clamp(28px,3.6vh,40px)!important;letter-spacing:.14em!important;white-space:nowrap!important}
/* fuera el katakana decorativo del estilo cómic */
.tc-top i,.ars-rar i,.ars-set span,.shf-bg,.rkn i{display:none!important}
.spx-card .kn,.spx-info .spx-hd small{font:500 11px var(--f-sub)!important;letter-spacing:.24em!important;margin-bottom:2px}
/* PERSONAJES: fondo limpio (sin bandas que tiñan de morado) y bloqueados en gris neutro */
.spbg .s1{background:linear-gradient(180deg,rgba(255,70,85,.045),rgba(255,70,85,0))!important;border-left:1px solid rgba(255,70,85,.26)!important}
.spbg .s2{background:none!important;border-right:1px solid rgba(236,232,225,.07)!important}
.spbg .s3{display:none!important}
.spx-card{border-color:var(--linea)!important}
.spx-card.lock .ch.art img,.spx-card.lock .bg{filter:grayscale(1) brightness(.5)!important}
.spx-card.lock:hover .ch.art img,.spx-card.lock:hover .bg{filter:grayscale(.6) brightness(.72)!important}
.spx-card .bot b{font-family:var(--f-tit)!important}
.spx-h h2,.spx-info h2{font-family:var(--f-tit)!important}
.spx-main{clip-path:none!important;font-family:var(--f-tit)!important}
/* selección de patrocinador: botón de confirmar recto */
.lockin{clip-path:none!important;font-family:var(--f-tit)!important;font-weight:400!important;letter-spacing:.24em!important;transition:background var(--t-r) var(--ease)}
.lockin:not([disabled]):hover{background:var(--rojo-2)!important}
/* resultado de la partida: titular limpio (sin explosión de cómic ni sombras desplazadas) */
.rvburst,.rvburst2{display:none!important}
.rvhead{height:auto!important;margin:10px 0 18px!important;padding:2px 0 4px 18px;border-left:3px solid var(--cian)}
.rvhead.loss{border-left-color:var(--rojo)}
.rvono{display:block!important;font:400 clamp(72px,9vh,112px)/.92 var(--f-tit)!important;letter-spacing:.06em!important;color:var(--hueso)!important;-webkit-text-stroke:0!important;text-shadow:none!important;margin:0!important;animation:t3in var(--t-m) var(--ease) both!important}
.rvsc{position:static!important;margin-top:8px;gap:14px!important}
.rvsc b{font:400 44px/1 var(--f-tit)!important;background:none!important;color:var(--cian)!important;box-shadow:none!important;padding:0!important}
.rvsc b.th{color:var(--rojo)!important}.rvsc b.th::before{content:'–';color:var(--gris);margin-right:14px}
.rvsc small{text-shadow:none!important;color:var(--gris)!important;font:500 12px/1.6 var(--f-sub)!important;letter-spacing:.2em!important;margin-left:10px}
`,
  // escenario 3D del menú (fondo del arsenal y de las fichas): mismo azul noche, luces roja y cian en vez de lima y azul
  stage() {
    const S = typeof Stage !== 'undefined' ? Stage : null; if (!S || !S.scene) return; const F = new THREE.Color(this.fondo);
    if (!S.scene.background || S.scene.background.isColor) S.scene.background = F.clone(); if (S.scene.fog) S.scene.fog.color.copy(F);
    S.scene.traverse(o => {
      if (o.isPointLight) { const h = o.color.getHex(); if (h === 0xd9f74a) o.color.set(this.rojo); else if (h === 0x4db8ff) o.color.set(this.cian); }
      else if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.toneMapped === false) {
        const c = o.material.color; if (c.g > c.r && c.g > c.b) { if (o.geometry && o.geometry.type === 'RingGeometry') c.setRGB(1.9, 0.42, 0.5); else c.setRGB(0.9, 0.2, 0.25); }
      }
    });
  },
  init() {
    const st = document.createElement('style'); st.id = 'temacss'; st.textContent = this.css; document.head.appendChild(st);
    // colores de equipo del juego: aliados en cian y enemigos en rojo de la paleta
    if (typeof ESTILO !== 'undefined') ESTILO.pal.equipo = { aliado: 0x3FD9C3, enemigo: 0xFF4655 };
    if (typeof D !== 'undefined' && D.outlines) D.outlines.rojo = this.rojo;
    // el subtítulo en katakana de cada patrocinador pasa a ser su rol
    if (typeof SPX !== 'undefined') SPX.KANA = { zenit: 'DUELISTA', ascua: 'DUELISTA', marea: 'CONTROLADORA', ferro: 'INICIADOR', lince: 'INICIADOR', vertex: 'CENTINELA', kobalt: 'CENTINELA', halo: 'SANADORA' };
    if (typeof Revista !== 'undefined') { Revista.SK = {};
      if (Revista.results) { const rr = Revista.results; Revista.results = function (r) { const out = rr.apply(this, arguments); const h = document.querySelector('#results .rvono'); if (h && r) h.textContent = r.res === 'win' ? 'VICTORIA' : 'DERROTA'; return out; }; } }
    { const si = Stage.init; Stage.init = function () { const r = si.apply(this, arguments); try { TEMA.stage(); } catch (e) { console.warn('tema escenario', e); } return r; }; }
    if (typeof SPX !== 'undefined') { const sl = SPX.leave; SPX.leave = function () { const r = sl.apply(this, arguments); try { TEMA.stage(); } catch (e) { } return r; }; }
  },
};
TEMA.init();
