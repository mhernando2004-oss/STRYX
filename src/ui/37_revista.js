/* ===== Interfaz estilo revista / cómic japonés de los 90 (guía de estilo, apartado 7) =====
   Tipos condensados y en mayúsculas (Bebas Neue, Oswald, Rajdhani), katakana decorativo, esquinas cortadas en diagonal,
   bloques de color planos, bordes gruesos de tinta, pegatinas y sellos. Menú principal con botones grandes a un lado y
   barrido diagonal al cambiar de sección; patrocinadores como cartas coleccionables; "splash" de ascenso
   (las insignias y los rangos están en src/ranks/27_ranks.js); pantalla de victoria/derrota como viñeta con onomatopeya y personajes posando.
   HUD mínimo: vida y escudo abajo a la izquierda, munición abajo a la derecha, ronda y marcador arriba, bajas arriba a la derecha. */
const Revista = {
  K: [['PASE DE BATALLA', 'バトルパス'], ['PATROCINADORES', 'スポンサー'], ['PATROCINADOR', 'スポンサー'], ['ESTILO CÓMIC', 'マンガ'], ['CONTRATOS', 'ケイヤク'], ['AJUSTES', 'セッテイ'], ['PERFIL', 'プロフィール'],
    ['CARRERA', 'キャリア'], ['TIENDA', 'ショップ'], ['ARSENAL', 'アーセナル'], ['ARMAS', 'ブキ'], ['TAQUILLA', 'ロッカー'], ['JUGAR', 'プレイ'], ['MODO', 'モード'], ['RANGOS', 'ランク'], ['VÍDEO', 'ガメン'],
    ['CONTROLES', 'ソウサ'], ['MIRA', 'ショウジュン'], ['EXPERIENCIA', 'ケイケン'], ['PAUSA', 'ポーズ'], ['NOVEDADES', 'ニュース'], ['AMIGOS', 'ナカマ'], ['COLECCIÓN', 'コレクション']],
  SK: { zenit: 'ゼニト', marea: 'マレア', vertex: 'ヴェルテクス', kobalt: 'コバルト', halo: 'ハロ', ascua: 'アスクア', lince: 'リンセ', ferro: 'フェッロ' },
  kanaOf(t) { t = (t || '').trim().toUpperCase(); for (const [k, v] of this.K) if (t.startsWith(k)) return v; return null; },
  // añade el katakana a los títulos que lo tengan
  kana(root) {
    if (!root) return; root.querySelectorAll('.page h2, .h2ct h4, #pause h2, .spl h1, .rkpage h2').forEach(h => { if (h.querySelector('.kana')) return; const k = this.kanaOf(h.textContent); if (k) h.insertAdjacentHTML('beforeend', `<i class="kana">${k}</i>`); });
  },
  wipe() { const w = $('rvwipe'); if (!w) return; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); },
  burst(n, r0, r1, seed) { let s = seed || 7; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? r0 : r1 * (0.8 + R() * 0.2); p.push((50 + Math.cos(a) * r).toFixed(1) + '% ' + (50 + Math.sin(a) * r).toFixed(1) + '%'); } return 'polygon(' + p.join(',') + ')'; },

  css: `
:root{--ink:var(--fondo-2);--paper:var(--hueso);--paper2:var(--hueso);--yel:var(--rojo);--org:var(--rojo-2);--red:var(--rojo);--cya:var(--cian);--pnk:#ff4fa3;--vio:#6a4bc4;
  --acc:var(--rojo);--ally:var(--cian);--enemy:var(--rojo);--panel:rgba(17,24,35,.93);--line:rgba(236,232,225,.15);--txt:var(--hueso);--mut:var(--gris);
  --hd:"Oswald","Barlow Condensed","Arial Narrow",sans-serif;--dp:"Bebas Neue","Impact","Oswald","Barlow Condensed","Arial Narrow",sans-serif;--bd:"Rajdhani","Barlow",system-ui,Arial,sans-serif;--jp:"Noto Sans JP","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif}
html,body{font-weight:500}
.kana{font:900 .4em/1 var(--jp);letter-spacing:.12em;color:var(--pnk);margin-left:.6em;display:inline-block;transform:translateY(-.12em);white-space:nowrap;font-style:normal}
h3{font:600 15px var(--hd);letter-spacing:.2em;text-transform:uppercase;color:var(--yel)}
.page{background:var(--panel)!important;border:3px solid var(--ink)!important;box-shadow:inset 0 0 0 2px rgba(236,232,225,.08),10px 10px 0 rgba(8,13,19,.6)!important;backdrop-filter:none!important}
.page h2{font:400 54px/1 var(--dp)!important;letter-spacing:.05em!important;border-left:0!important;padding-left:0!important;display:flex;align-items:center;text-transform:uppercase}
.page h2::before{content:'';flex:none;width:12px;height:40px;background:var(--yel);transform:skewX(-16deg);box-shadow:6px 0 0 var(--org),12px 0 0 var(--red);margin-right:24px}
.cta{font:400 36px/1 var(--dp)!important;letter-spacing:.12em!important;background:var(--yel)!important;color:var(--ink)!important;box-shadow:inset 0 0 0 3px var(--ink)!important}
.cta:hover{background:var(--org)!important;color:var(--paper)!important;filter:none!important}
.seg button{font:600 14px var(--hd)!important;letter-spacing:.1em;text-transform:uppercase;border:2px solid rgba(236,232,225,.18)!important;background:rgba(236,232,225,.06)!important}
.seg button:hover{background:rgba(255,70,85,.18)!important}
.seg button.sel{background:var(--yel)!important;color:var(--ink)!important;border-color:var(--ink)!important}
.ghost,.back{font:600 15px var(--hd)!important;text-transform:uppercase;letter-spacing:.14em;border:2px solid var(--paper)!important}
.ghost:hover,.back:hover{background:var(--paper)!important;color:var(--ink)!important}
.sel{border-color:var(--yel)!important}
.buy,.spb{font-family:var(--dp)!important;font-weight:400!important;font-size:19px!important;letter-spacing:.12em!important;box-shadow:inset 0 0 0 2px var(--ink)}
/* ---- barra superior ---- */
#menu.v2 #lhead{height:64px!important;background:var(--ink)!important;border-bottom:4px solid var(--yel)!important;box-shadow:0 4px 0 var(--org),0 9px 0 rgba(8,13,19,.35)}
#menu.v2 #lmain{top:73px!important}
#menu.v2 .lg3{background:var(--yel)!important}
#menu.v2 .nv3 button{font:400 24px var(--dp)!important;letter-spacing:.1em!important;color:var(--paper)!important;padding:0 15px!important}
#menu.v2 .nv3 button:hover{color:var(--yel)!important;background:none!important}
#menu.v2 .nv3 button.sel{background:var(--yel)!important;color:var(--ink)!important;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
#menu.v2 .nv3 button.sel:after{display:none}
#menu.v2 .nv3 button.play{font-size:28px!important}
#menu.v2.home .nv3{display:none!important}#menu.v2.home #ltop{margin-left:auto}
#menu.v2.home #lhead{background:linear-gradient(180deg,rgba(15,25,35,.9),rgba(15,25,35,.55))!important;border-bottom-color:transparent!important;box-shadow:none}
#ltop .lv{background:var(--yel)!important;color:var(--ink)!important;font-family:var(--dp)!important;font-weight:400!important}
#ltop .crd{font-family:var(--dp)!important;font-weight:400!important;font-size:23px!important;color:var(--yel)!important;letter-spacing:.04em}
/* ---- menú principal: botones grandes a la izquierda ---- */
.h3nav{position:absolute;left:2.4vw;top:14px;bottom:20px;width:min(430px,34vw);display:flex;flex-direction:column;justify-content:flex-end;gap:9px;filter:drop-shadow(6px 6px 0 var(--fondo-2));pointer-events:auto}
.h3sec{display:flex;gap:8px;margin-bottom:auto;flex-wrap:wrap}
.h3chip{font:400 19px var(--dp);letter-spacing:.1em;background:var(--ink);color:var(--paper);padding:6px 14px;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);transition:background .12s}
.h3chip:hover{background:var(--pnk)}
.h3b{position:relative;display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:12px;height:52px;padding:0 22px 0 8px;background:var(--paper);color:var(--ink);box-shadow:inset 0 0 0 3px var(--ink);clip-path:polygon(0 0,100% 0,100% 62%,calc(100% - 18px) 100%,0 100%);transition:transform .12s ease,background .12s;text-align:left}
.h3b .n{font:400 25px/1 var(--dp);color:var(--red);text-align:center;border-right:2px solid rgba(15,25,35,.22);padding-right:6px}
.h3b b{font:400 34px/1 var(--dp);letter-spacing:.07em}
.h3b .kana{font-size:13px;color:var(--vio);margin:0}
.h3b:hover{transform:translateX(12px);background:var(--yel)}
.h3b:active{transform:translateX(12px) translateY(2px)}
.h3mode{position:relative;display:flex;align-items:flex-end;justify-content:space-between;height:64px;padding:8px 22px 8px 14px;overflow:hidden;background:var(--ink);color:var(--paper);clip-path:polygon(0 0,100% 0,100% 64%,calc(100% - 18px) 100%,0 100%);text-align:left}
.h3mode .h2art{position:absolute;inset:0;opacity:.85}
.h3mode b{position:relative;font:400 30px/1 var(--dp);letter-spacing:.06em;background:var(--ink);padding:2px 10px}
.h3mode small{position:relative;font:600 12px var(--hd);letter-spacing:.18em;background:var(--yel);color:var(--ink);padding:2px 8px}
.h3nav .h2go{position:relative;height:104px!important;width:100%;font:400 84px/1 var(--dp)!important;letter-spacing:.06em!important;text-align:left;padding:4px 0 0 22px;background:var(--org)!important;color:var(--paper)!important;box-shadow:inset 0 0 0 4px var(--ink)!important;clip-path:polygon(0 0,100% 0,100% 70%,calc(100% - 24px) 100%,0 100%)!important;text-shadow:4px 4px 0 var(--ink)!important;-webkit-text-stroke:2px var(--ink)}
.h3nav .h2go .kana{font-size:18px;color:var(--ink);-webkit-text-stroke:0;text-shadow:none;background:var(--yel);padding:4px 8px;position:absolute;right:30px;top:14px;transform:rotate(4deg)}
.h3nav .h2go:hover{background:var(--red)!important}
.h3nav .h2go.on{background:#4b3f5c!important}
.h3nav .h2party{filter:none}
.h2party .pm{background:var(--ink)!important;border:2px solid var(--paper)!important;font-family:var(--dp)!important;font-weight:400!important;font-size:17px!important}
.h2party small{font:600 12px var(--hd)!important;color:var(--paper)!important;text-shadow:none!important;background:var(--ink);padding:3px 8px}
.h2name b{font:400 36px var(--dp)!important;letter-spacing:.06em!important;background:var(--paper)!important;color:var(--ink)!important;box-shadow:inset 0 0 0 3px var(--ink),5px 5px 0 var(--ink);transform:rotate(-3deg);padding:2px 18px!important}
.h2name small{display:inline-block!important;font:600 12px var(--hd)!important;color:var(--paper)!important;text-shadow:none!important;background:var(--ink);padding:2px 8px;margin-top:10px!important}
.h2name .h2sp{transform:rotate(2deg);box-shadow:inset 0 0 0 2px var(--ink),3px 3px 0 var(--ink);font:400 19px var(--dp)!important;letter-spacing:.08em!important}
.h2ct section{background:var(--panel)!important;border:3px solid var(--ink)!important;box-shadow:6px 6px 0 rgba(8,13,19,.6)}
.h2ct h4{font:400 23px var(--dp)!important;letter-spacing:.08em!important;color:var(--yel)!important;white-space:nowrap}
.ct u{background:var(--cya)!important}.ct.done u{background:var(--yel)!important}.ct em{color:var(--yel)!important}.ct b{font-weight:600}
.h2news{background:var(--paper)!important;color:var(--ink);border:3px solid var(--ink)!important;box-shadow:6px 6px 0 var(--ink)}
.h2news small{color:var(--red)!important}.h2news b{color:var(--ink)!important;font:400 25px var(--dp)!important;letter-spacing:.04em}.h2news em{color:#4b3f5c!important}
.h2news::after{content:'¡NUEVO!';position:absolute;right:-10px;top:-16px;font:400 19px var(--dp);letter-spacing:.08em;background:var(--pnk);color:#fff;padding:2px 10px;transform:rotate(8deg);box-shadow:inset 0 0 0 2px var(--ink),3px 3px 0 var(--ink)}
/* ---- barrido diagonal entre secciones ---- */
#rvwipe{position:fixed;top:-20%;bottom:-20%;left:-60%;width:220%;z-index:60;pointer-events:none;display:none;background:linear-gradient(90deg,transparent 0 18%,var(--ink) 18% 22%,var(--yel) 22% 46%,var(--ink) 46% 49%,var(--org) 49% 66%,var(--ink) 66% 69%,var(--red) 69% 80%,var(--ink) 80% 82%,transparent 82%);transform:translateX(-100%) skewX(-24deg)}
#rvwipe.go{display:block;animation:rvw .44s cubic-bezier(.7,0,.3,1) both}
@keyframes rvw{0%{transform:translateX(-90%) skewX(-24deg)}100%{transform:translateX(70%) skewX(-24deg)}}
/* ---- patrocinadores: cartas coleccionables ---- */
.spgrid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important}
.sptile.tc{aspect-ratio:auto!important;display:grid!important;grid-template-rows:auto auto auto auto auto;place-items:stretch!important;padding:0!important;background:var(--paper)!important;color:var(--ink)!important;border:3px solid var(--ink)!important;box-shadow:4px 4px 0 var(--ink);text-align:center;overflow:hidden;transition:transform .12s}
.sptile.tc:hover{transform:translateY(-4px) rotate(-1deg)!important}
.sptile.tc.sel{background:var(--paper)!important;border-color:var(--ink)!important;outline:3px solid var(--yel);outline-offset:2px;transform:translateY(-5px) rotate(-1.5deg)!important}
.sptile.tc.lock{filter:grayscale(.85) brightness(.78)}
.tc-top{display:flex;justify-content:space-between;align-items:center;padding:2px 6px;background:var(--ink);color:var(--paper);font:400 13px var(--dp);letter-spacing:.08em}
.tc-top i{font:900 9px var(--jp);font-style:normal;color:var(--yel)}
.tc-art{position:relative;display:grid;place-items:center;aspect-ratio:1.15;background:var(--c);color:#fff;background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.16) 0 5px,transparent 5px 13px),radial-gradient(circle at 30% 25%,rgba(255,255,255,.45),transparent 55%)}
.tc-art .splogo{width:56%!important;height:56%!important;filter:drop-shadow(2px 2px 0 rgba(15,25,35,.55))}
.tc-name{font:400 22px/1 var(--dp);letter-spacing:.06em;padding:5px 4px 0}
.tc-slogan{font:600 9.5px var(--hd);letter-spacing:.14em;color:var(--vio);padding-bottom:3px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc-load{display:flex;justify-content:center;gap:3px;padding:4px 0 6px;border-top:2px dashed rgba(15,25,35,.25)}
.tc-load em{font:400 13px var(--dp);font-style:normal;background:var(--ink);color:var(--paper);padding:0 5px;min-width:18px}
.sptile.tc .lk{right:6px!important;top:22px!important}
.sptile.tc.act::after{left:auto!important;right:7px!important;top:24px!important;background:var(--yel)!important;box-shadow:0 0 0 2px var(--ink)!important}
.spc h2{font-family:var(--dp)!important;font-style:normal!important;font-weight:400!important;-webkit-text-stroke:4px var(--ink)!important;text-shadow:8px 8px 0 var(--ink)!important}
.spr{background:var(--panel)!important;border:3px solid var(--ink)!important;border-top:6px solid var(--c)!important}
.spl h1{font-family:var(--dp)!important;font-style:normal!important;font-weight:400!important;letter-spacing:.06em!important}
/* ---- rangos ---- */
.rki{overflow:visible}
.rkpage h2{font-family:var(--dp)!important;font-style:normal!important;font-weight:400!important;font-size:54px!important}
#rvsplash{position:fixed;inset:0;z-index:80;display:none;place-items:center;overflow:hidden;cursor:pointer}
#rvsplash.on{display:grid;animation:rvfade 3s both}
#rvsplash .bg{position:absolute;inset:-60%;background:repeating-conic-gradient(from 0deg,var(--ink) 0 3deg,var(--yel) 3deg 10deg);animation:rvspin 3s linear both}
#rvsplash .bg::after{content:'';position:absolute;inset:0;background:radial-gradient(circle,var(--yel) 0 12%,rgba(255,70,85,0) 30%)}
#rvsplash .bd{position:relative;display:grid;justify-items:center;gap:10px}
#rvsplash .ic{animation:rvpop .7s cubic-bezier(.2,1.8,.4,1) .15s both;filter:drop-shadow(8px 8px 0 var(--ink))}
#rvsplash h1{font:400 118px/0.88 var(--dp);color:var(--paper);-webkit-text-stroke:5px var(--ink);paint-order:stroke fill;text-shadow:8px 8px 0 var(--red),14px 14px 0 var(--ink);animation:rvslam .45s cubic-bezier(.2,1.6,.4,1) .35s both}
#rvsplash b{font:400 46px var(--dp);letter-spacing:.06em;background:var(--ink);color:var(--yel);padding:2px 20px;transform:rotate(2deg)}
#rvsplash .kana{font-size:30px;color:var(--ink);background:var(--paper);padding:5px 12px;box-shadow:inset 0 0 0 3px var(--ink);margin:0;transform:rotate(-2deg)}
@keyframes rvpop{0%{transform:scale(.1) rotate(-30deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}
@keyframes rvslam{0%{transform:scale(2.4) rotate(-4deg);opacity:0}100%{transform:scale(1) rotate(-4deg);opacity:1}}
@keyframes rvslam2{0%{transform:scale(2.2) rotate(-5deg) skewX(-8deg);opacity:0}100%{transform:scale(1) rotate(-5deg) skewX(-8deg);opacity:1}}
@keyframes rvspin{0%{transform:rotate(0) scale(1.3)}100%{transform:rotate(22deg) scale(1)}}
@keyframes rvfade{0%{opacity:0}5%{opacity:1}88%{opacity:1}100%{opacity:0}}
/* ---- victoria / derrota: viñeta de cómic ---- */
#results.rvres{background:linear-gradient(96deg,rgba(15,25,35,.9) 0 52%,rgba(15,25,35,.25) 68%,rgba(15,25,35,0) 80%)!important;place-items:start!important;justify-content:start!important;padding:14px 0 14px 2vw!important}
.rs.rvc{background:none!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;width:min(860px,64vw)!important;padding:0!important}
.rs.rvc>h1,.rs.rvc>p{display:none}
.rvhead{position:relative;height:178px;margin:6px 0 12px;isolation:isolate}
.rvburst{position:absolute;left:-30px;top:-34px;width:560px;height:250px;z-index:-1;background:var(--red);background-image:radial-gradient(rgba(15,25,35,.28) 1.6px,transparent 1.9px);background-size:9px 9px}
.rvhead.loss .rvburst{background-color:#4b3f9a}
.rvburst2{position:absolute;left:-14px;top:-20px;width:528px;height:222px;z-index:-1;background:var(--ink)}
.rvono{display:inline-block;font:400 132px/0.86 var(--dp);letter-spacing:.01em;color:var(--yel);-webkit-text-stroke:6px var(--ink);paint-order:stroke fill;text-shadow:8px 8px 0 var(--org),14px 14px 0 var(--ink);animation:rvslam2 .5s cubic-bezier(.2,1.6,.4,1) both;margin:4px 0 0 18px}
.rvhead.loss .rvono{color:#c9d4ff;text-shadow:8px 8px 0 #6a4bc4,14px 14px 0 var(--ink)}
.rvhead .kana{position:absolute;left:30px;top:-12px;font-size:22px;color:var(--ink);background:var(--paper);padding:4px 10px;box-shadow:inset 0 0 0 3px var(--ink);transform:rotate(-6deg);margin:0}
.rvsc{position:absolute;left:24px;bottom:0;display:flex;align-items:center;gap:12px}
.rvsc b{font:400 58px/1 var(--dp);background:var(--paper);color:var(--ink);padding:0 14px;box-shadow:inset 0 0 0 3px var(--ink),5px 5px 0 var(--ink)}
.rvsc b.th{background:var(--ink);color:var(--paper);box-shadow:inset 0 0 0 3px var(--paper),5px 5px 0 rgba(0,0,0,.5)}
.rvsc small{font:600 13px var(--hd);letter-spacing:.16em;color:var(--paper);text-transform:uppercase;text-shadow:2px 2px 0 var(--ink);max-width:300px}
.rs.rvc .rgrid{gap:16px!important}
.rs.rvc .sbw,.rs.rvc .rx{background:var(--panel);border:3px solid var(--ink);box-shadow:8px 8px 0 rgba(8,13,19,.6);padding:12px}
.rs.rvc .xr b{font-family:var(--dp);font-weight:400;font-size:20px;color:var(--yel)}
.rrb{background:var(--paper)!important;color:var(--ink);border:3px solid var(--ink)!important}.rrb small{color:#4b3f5c!important}.rrb b{font-family:var(--dp)!important;font-weight:400!important}
/* ---- HUD de partida ---- */
body.tacish #thp,body.tacish #ammo{isolation:isolate;background:none!important;border:0!important;backdrop-filter:none!important}
body.tacish #thp::after,body.tacish #ammo::after{content:'';position:absolute;inset:0;z-index:-1;background:rgba(15,25,35,.88);transform:skewX(-10deg);box-shadow:inset 0 0 0 2px rgba(236,232,225,.16),5px 5px 0 rgba(8,13,19,.5)}
body.tacish #thp::before,body.tacish #ammo::before{position:absolute;top:-11px;font:900 10px/1 var(--jp);letter-spacing:.2em;color:var(--ink);background:var(--yel);padding:3px 7px;transform:skewX(-10deg)}
body.tacish #thp::before{content:'タイリョク';left:10px}body.tacish #ammo::before{content:'ダンヤク';right:10px}
body.tacish #thp{left:26px!important;right:auto!important;bottom:20px!important;padding:8px 22px 10px 18px!important}
body.tacish #thp .hp b{font:400 62px/0.86 var(--dp)!important;color:var(--paper)}
body.tacish #thp .hp i{width:150px!important;height:7px!important;background:rgba(236,232,225,.16)!important;transform:skewX(-20deg);margin-top:5px}
body.tacish #thp .hp u{background:var(--paper)!important}
body.tacish #thp.low .hp b{color:var(--red)!important}body.tacish #thp.low .hp u{background:var(--red)!important}
body.tacish #thp .sh{font:400 34px var(--dp)!important;color:var(--cya)!important}
body.tacish #ammo{left:auto!important;right:26px!important;bottom:20px!important;padding:8px 18px 8px 22px!important;min-width:200px}
body.tacish #am{font:400 66px/0.86 var(--dp)!important;color:var(--paper)}
body.tacish #rs{font:400 26px var(--dp)!important;color:var(--mut)!important}
body.tacish #wn{font:400 20px var(--dp)!important;letter-spacing:.12em!important;color:var(--yel)!important}
body.tacish #toast{bottom:128px}
body.tacish .ab{background:rgba(15,25,35,.86)!important;border:2px solid rgba(236,232,225,.2)!important}
.tsc{background:var(--ink)!important;box-shadow:inset 0 0 0 2px rgba(236,232,225,.18);clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 100%,0 100%)!important}
.tsc>b{font:400 42px var(--dp)!important}
#tclock{font:400 34px/1 var(--dp)!important;letter-spacing:.04em}
.tmid small{font:600 10px var(--hd)!important;letter-spacing:.2em!important;color:var(--yel)!important}
.tmid{border-color:rgba(236,232,225,.18)!important}
.tp{border-bottom-width:4px!important}
#feed .fr{background:rgba(15,25,35,.86)!important;font:600 15px var(--hd)!important;letter-spacing:.04em;clip-path:polygon(10px 0,100% 0,100% 100%,0 100%);padding:3px 12px 3px 16px!important;border-right:4px solid rgba(236,232,225,.25)}
#feed .fr.hl{background:var(--paper)!important;color:var(--ink);border-right-color:var(--yel)!important}
#feed .fr.hl em{color:#4b3f5c!important}
#toast div{background:var(--paper)!important;color:var(--ink);border-left:6px solid var(--org)!important;font:600 14px var(--hd);letter-spacing:.04em;box-shadow:4px 4px 0 var(--ink)}
#tround,#banner{font-family:var(--dp)}
#dnums .dn{font:400 26px var(--dp)!important;-webkit-text-stroke:3px var(--ink);paint-order:stroke fill;text-shadow:3px 3px 0 var(--ink)!important}
#dnums .dn.hd{color:var(--yel)!important;font-size:32px!important}#dnums .dn.kl{color:var(--red)!important;font-size:34px!important}
#pause .pw h2{font:400 64px var(--dp)!important;letter-spacing:.08em}
/* ---- tienda de ronda (ARSENAL) ---- */
#tbuy.v2{background:linear-gradient(180deg,rgba(15,25,35,.94),rgba(15,25,35,.88))!important}
.b2h{border-bottom:4px solid var(--yel)!important;box-shadow:0 4px 0 var(--org)}
.b2h>div:first-child b{font:400 56px/1 var(--dp)!important;font-style:normal!important;letter-spacing:.06em!important}
.b2cr b{font:400 44px/1 var(--dp)!important}
.b2c h5,.b2side h5{font:400 20px var(--dp)!important;letter-spacing:.12em!important;color:var(--yel)!important}
.bw2{background:rgba(236,232,225,.06)!important;border:2px solid rgba(236,232,225,.14)!important;clip-path:polygon(0 0,100% 0,100% 82%,calc(100% - 12px) 100%,0 100%)}
.bw2:hover{background:rgba(255,70,85,.16)!important;border-color:var(--yel)!important}
.bw2 b{font:400 22px var(--dp)!important;letter-spacing:.05em!important}
.bw2 em{font:400 19px var(--dp)!important}
.bw2.own{background:rgba(255,70,85,.18)!important;border-color:var(--yel)!important}
.bab{background:rgba(236,232,225,.06)!important;border:2px solid rgba(236,232,225,.14)!important}.bab:hover{background:rgba(255,70,85,.16)!important}.bab b{font:400 20px var(--dp)!important;letter-spacing:.04em}
.bx2{font:400 18px var(--dp)!important;background:var(--paper)!important;color:var(--ink)!important}
`,
  init() {
    const st = document.createElement('style'); st.id = 'rvcss'; st.textContent = this.css; document.head.appendChild(st);
    const w = document.createElement('div'); w.id = 'rvwipe'; document.body.appendChild(w); w.addEventListener('animationend', () => w.classList.remove('go'));
    const sp = document.createElement('div'); sp.id = 'rvsplash'; document.body.appendChild(sp); sp.addEventListener('click', () => sp.classList.remove('on')); sp.addEventListener('animationend', e => { if (e.target === sp) sp.classList.remove('on'); });
    this.hooks();
  },

  // "splash" anime al subir de rango
  ascenso(r, title) {
    const sp = $('rvsplash'); if (!sp) return;
    sp.innerHTML = `<div class="bg"></div><div class="bd"><div class="ic">${Rank.icon(r, 190)}</div><h1>${esc(title || '¡ASCENSO!')}</h1><i class="kana">ショウカク！</i><b>${esc(D.rankName(r).toUpperCase())}</b></div>`;
    sp.classList.remove('on'); void sp.offsetWidth; sp.classList.add('on');
  },

  // ---------- menú principal ----------
  home() {
    const M = Menu, md = D.modes[P.sel.mode] || D.modes.unrated, pen = P.tac.penaltyUntil > Date.now() && md.ranked, t = P.tac, title = (D.titles.find(x => x.id === t.title) || D.titles[0]).n;
    const daily = P.daily.list.map(k => { const d = D.challenges.find(x => x.id === k.id); return d ? `<div class="ct ${k.done ? 'done' : ''}"><div><b>${esc(d.text)}</b><i><u style="width:${Math.min(100, k.prog / d.n * 100)}%"></u></i></div><span>${k.done ? '✓' : k.prog + ' / ' + d.n}</span><em>+${d.cr} ◈</em></div>` : ''; }).join('');
    const week = M.weekly().map(o => `<div class="ct ${o.done ? 'done' : ''}"><div><b>${esc(o.c.text)}</b><i><u style="width:${o.v / o.c.n * 100}%"></u></i></div><span>${o.done ? '✓' : o.v + ' / ' + o.c.n}</span><em>+${o.c.cr} ◈</em></div>`).join('');
    const party = P.tac.party.map(id => M.friend(id)), ag = D.agentById[t.agent] || D.agents[0];
    const nav = [['spons', 'PATROCINADORES', 'スポンサー'], ['arms', 'ARSENAL', 'アーセナル'], ['prof', 'CARRERA', 'キャリア'], ['shop', 'TIENDA', 'ショップ'], ['set', 'AJUSTES', 'セッテイ']];
    const go = M.q ? 'CANCELAR' : pen ? 'SANCIÓN' : md.ranked ? 'COMPETIR' : md.id === 'range' ? 'ENTRAR' : 'JUGAR';
    return `<div class="home2">
      <div class="h2name"><b>${esc(P.name)}</b><small>${esc(title.toUpperCase())} · NIVEL ${Prog.level().l}</small><span class="h2sp" style="--c:${hex6(ag.col)}">${spLogo(ag)}${esc(ag.name)}</span></div>
      <aside class="h2ct"><section><h4>CONTRATOS DIARIOS</h4>${daily}</section><section><h4>CONTRATOS SEMANALES</h4>${week}</section></aside>
      <nav class="h3nav">
        <div class="h3sec"><button class="h3chip" data-act="tab" data-id="coll">TAQUILLA</button><button class="h3chip" data-act="tab" data-id="prog">PASE DE BATALLA</button><button class="h3chip" data-act="friends">AMIGOS</button></div>
        <div class="h2party">${party.map(f => `<span class="pm" title="${esc(f.n)}">${esc(f.n.slice(0, 2).toUpperCase())}<button data-act="kick" data-id="${f.id}">✕</button></span>`).join('')}${party.length < 4 ? `<button class="pm add" data-act="friends">+</button>` : ''}<small>${party.length + 1}/5 EN EL GRUPO</small></div>
        <button class="h3mode" data-act="tab" data-id="play"><span class="h2art m-${md.id}"></span><b>${esc(md.name.toUpperCase())}</b><small>CAMBIAR MODO ›</small></button>
        <button class="h2go ${M.q ? 'on' : ''}" data-act="${M.q ? 'qcancel' : 'find'}" ${pen ? 'disabled' : ''}>${go}<i class="kana">${M.q ? 'キャンセル' : 'プレイ'}</i></button>
        ${nav.map(([id, n, k], i) => `<button class="h3b" data-act="tab" data-id="${id}"><span class="n">0${i + 2}</span><b>${n}</b><i class="kana">${k}</i></button>`).join('')}
      </nav>
      <a class="h2news" data-act="tab" data-id="spons"><div class="h2nart" style="--c:${hex6(D.agents[4].col)}">${spLogo(D.agents[4])}</div><div><small>NOVEDADES · TEMPORADA ${t.season}</small><b>Nuevo patrocinador: ${esc(D.agents[4].name)}</b><em>Cura a tu equipo y aguanta el sitio</em></div></a>
    </div>`;
  },

  // ---------- cartas coleccionables de patrocinador ----------
  cards(html, mode) {
    return html.replace(/<div class="spgrid">[\s\S]*?<\/div><\/div>/, () => {
      const sel = (html.match(/class="sptile sel[^"]*"[^>]*data-id="([a-z]+)"/) || [])[1];
      const tiles = D.agents.map((x, i) => { const o = Spons.owned(x.id); return `<button class="sptile tc ${x.id === sel ? 'sel' : ''} ${o ? '' : 'lock'} ${P.tac.agent === x.id ? 'act' : ''}" data-act="${mode === 'pick' ? 'agent' : 'spsel'}" data-id="${x.id}" style="--c:${hex6(x.col)}">
        <span class="tc-top">No.${String(i + 1).padStart(2, '0')}<i>${this.SK[x.id] || ''}</i></span><span class="tc-art">${spLogo(x)}</span><b class="tc-name">${esc(x.short)}</b><small class="tc-slogan">${esc(x.slogan)}</small>
        <span class="tc-load">${x.ab.map(a => `<em title="${esc(a.name)}">${a.key}</em>`).join('')}</span>${o ? '' : '<i class="lk">🔒</i>'}</button>`; }).join('');
      return `<div class="spgrid">${tiles}</div></div>`;
    });
  },

  // ---------- victoria / derrota ----------
  results(r) {
    const el = $('results'), rs = el && el.querySelector('.rs'); if (!rs || !r.tac) return;
    const won = r.res === 'win', ono = won ? '¡VICTORIA!' : 'DERROTA…', k = won ? 'ショウリ！' : 'ハイボク…';
    el.classList.add('rvres'); rs.classList.add('rvc');
    rs.insertAdjacentHTML('afterbegin', `<div class="rvhead ${won ? 'win' : 'loss'}"><div class="rvburst" style="clip-path:${this.burst(13, 30, 52, won ? 3 : 9)}"></div><div class="rvburst2" style="clip-path:${this.burst(13, 27, 47, won ? 3 : 9)}"></div>
      <i class="kana">${k}</i><h1 class="rvono">${ono}</h1><div class="rvsc"><b>${r.my}</b><b class="th">${r.th}</b><small>${esc(Match.mode.name)} · ${esc(Match.map.name)}<br>MVP: ${esc(r.mvp || '—')}</small></div></div>`);
    this.pose = won ? 'win' : 'loss'; this.poseT = 0;
    try { Stage.home(); } catch (e) { this.pose = null; }
  },
  // personajes posando detrás de la viñeta (el escenario de la azotea, con dos compañeros)
  poseSetup() {
    if (this.mates || !Stage.rig) return; this.mates = [];
    const ops = Object.keys(D.ops).filter(id => id !== P.operator), al = '#' + new THREE.Color(ESTILO.pal.equipo.aliado).getHexString();
    for (let i = 0; i < 2 && ops.length; i++) {
      const r = Rig.make(Rig.palFor(ops[(i * 3 + 1) % ops.length], al)), w = ['vibora', 'silbido', 'kestrel'].find(id => D.weapons[id]) || 'kestrel';
      try { r.gun = Models.weapon(w, 'base'); r.holder.add(r.gun); } catch (e) { }
      if (Rig.repal) { const ags = D.agents.filter(a => a.id !== (P.tac && P.tac.agent)); if (ags.length) Rig.repal(r, ags[(i * 3 + 1) % ags.length].id); }
      r.outer.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.outer.position.set(i ? 0.62 : -0.6, 0, -1.15); r.outer.rotation.y = Math.PI + (i ? -0.42 : 0.38); Stage.scene.add(r.outer); this.mates.push(r);
    }
  },
  poseClear() { if (this.mates) { for (const r of this.mates) { if (r.outer.parent) r.outer.parent.remove(r.outer); try { Rig.dispose(r); } catch (e) { } } } this.mates = null; this.pose = null; const el = $('results'); if (el) el.classList.remove('rvres'); },

  hooks() {
    const self = this;
    // menú: portada nueva, katakana y barrido diagonal al cambiar de sección
    Menu.home = function () { return self.home(); };
    const rnd0 = Menu.render.bind(Menu);
    Menu.render = function () { const prev = self._tab; const r = rnd0.apply(null, arguments); if (prev !== undefined && prev !== Menu.tab) self.wipe(); self._tab = Menu.tab; self.kana($('menu')); return r; };
    const pui = Game.pauseUI.bind(Game); Game.pauseUI = function () { const r = pui(); self.kana($('pause')); return r; };
    // cartas de patrocinador (menú y selección al entrar)
    const pan = Spons.panel.bind(Spons); Spons.panel = function (sel, mode) { return self.cards(pan(sel, mode), mode); };
    // resultados como viñeta de cómic con personajes posando; ascenso con "splash"
    const res0 = Menu.results.bind(Menu); Menu.results = function (r) { self.poseClear(); const out = res0(r); try { self.results(r); } catch (e) { console.warn(e); } self.kana($('results'));
      return out; };
    const show0 = Menu.show.bind(Menu); Menu.show = function () { self.poseClear(); return show0.apply(null, arguments); };
    const dep0 = Game.deploy.bind(Game); Game.deploy = function () { self.poseClear(); return dep0.apply(null, arguments); };
    // la portada: cámara baja y un poco inclinada (pose dinámica), personaje a la derecha de los botones
    const su0 = Stage.update.bind(Stage);
    Stage.update = function (t) {
      const r = su0(t), S = Stage; if (S.kind !== 'home' || !S.rig) return r;
      const c = S.cam, wide = innerWidth / innerHeight;
      if (self.pose) {
        self.poseSetup(); const win = self.pose === 'win';
        Rig.pose(S.rig, { speed: 0, anim: 0, pitch: win ? 0.95 + Math.sin(t * 2.2) * 0.04 : -0.62 }); S.holder.rotation.y = Math.PI + (win ? 0.18 : 0.5);
        if (self.mates) self.mates.forEach((m, i) => Rig.pose(m, { speed: 0, anim: 0, crouch: win ? i === 0 : false, pitch: win ? (i ? 0.55 : 0.15) : -0.5 }));
        c.position.set(Math.sin(t * 0.3) * 0.05, win ? 0.8 : 2.4, win ? 5.4 : 5.8); c.lookAt(-1.6 * Math.min(1.3, wide / 1.6), win ? 1.25 : 0.85, -0.5); c.rotateZ(win ? -0.07 : 0.04);
      } else {
        Rig.pose(S.rig, { speed: 0, anim: 0, pitch: 0.16 + Math.sin(t * 0.6) * 0.03 }); S.holder.rotation.y = Math.PI + 0.55 + Math.sin(t * 0.25) * 0.04;
        c.position.set(Math.sin(t * 0.11) * 0.08 - 0.15, 0.92 + Math.sin(t * 0.17) * 0.02, 4.4); c.lookAt(-0.62 * Math.min(1.4, wide / 1.5), 1.28, 0); c.rotateZ(-0.06);
      }
      return r;
    };
    // durante los resultados se dibuja la azotea con los personajes posando
    const ren0 = Game.render.bind(Game);
    Game.render = function (dt) {
      if (G.state === 'ended' && self.pose && Stage.kind === 'home' && Ink.mat) { const r = Game.renderer, t = performance.now() / 1000; Stage.update(t); r.shadowMap.needsUpdate = true; const u = Ink.mat.uniforms; u.hurt.value = 0; u.ca.value = 0; Ink.render(r, Stage.scene, Stage.cam, VM.scene, VM.cam, false, Game.bloom, dt); return; }
      return ren0(dt);
    };
  },
};
Revista.init();
