/* ===== Fase 5: HUD táctico =====
   Abajo en el centro, un único bloque: vida y escudo pegados a las habilidades (tecla, cargas y enfriamiento).
   A la derecha, el arma equipada: icono, munición en cargador y reserva y nombre; con el cuchillo solo su icono y con
   el núcleo el icono del núcleo; al cambiar de arma el panel entra deslizándose. Arriba, retratos vivos/muertos y el
   marcador. Al empezar cada ronda, cartel de FASE DE COMPRA. */
const HUDT = {
  KNIFE: '<svg viewBox="0 0 120 40" class="hk"><path d="M4 22 L70 14 L96 16 Q108 18 116 22 Q104 26 92 26 L70 28 Z" fill="currentColor"/><rect x="58" y="12" width="6" height="18" rx="1" fill="currentColor" opacity=".55"/><path d="M4 22 L38 18 L38 26 Z" fill="currentColor" opacity=".35"/></svg>',
  CORE: '<svg viewBox="0 0 60 60" class="hc"><path d="M30 4 L52 17 L52 43 L30 56 L8 43 L8 17 Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M30 16 L41 22 L41 38 L30 44 L19 38 L19 22 Z" fill="currentColor"/><circle cx="30" cy="30" r="4" fill="#141414"/></svg>',
  key: '',
  update() {
    if (!G.tacish) return; const p = Pl, sl = p.slots[p.cur], hand = p.hand && p.hand !== 'gun' ? p.hand : 'gun', k = hand + '|' + (sl ? sl.wid : '');
    const a = $('ammo'); if (!a) return;
    if (k !== this.key) {
      this.key = k; a.classList.toggle('knife', hand === 'knife'); a.classList.toggle('core', hand === 'core');
      if (hand === 'knife') { $('wico').innerHTML = this.KNIFE; HUD.wid = sl ? sl.wid : null; } else if (hand === 'core') { $('wico').innerHTML = this.CORE; HUD.wid = sl ? sl.wid : null; } else if (sl) { HUD.wid = sl.wid; $('wico').innerHTML = Icons.img(sl.wid); }
      a.classList.remove('sw'); void a.offsetWidth; a.classList.add('sw');
    }
  },
};
{ const u0 = HUD.update; HUD.update = function (dt) { const r = u0.apply(this, arguments); try { HUDT.update(); } catch (e) { } return r; }; }
{ const s0 = HUD.tacSetup; HUD.tacSetup = function () { HUDT.key = ''; const r = s0.apply(this, arguments); if (Tac.on && !Tac.mode.range && Tac.phase === 'buy') setTimeout(() => { if (Tac.on && Tac.phase === 'buy' && G.state !== 'menu') HUD.tacRound(Tac.round, Tac.side(Pl.team)); }, 350); return r; }; }
// cartel de fase de compra al empezar cada ronda
{ const r0 = HUD.tacRound; HUD.tacRound = function (n, side, sub) {
    const r = r0.apply(this, arguments); const e = $('tround');
    if (Tac.on && !Tac.mode.range && Tac.phase === 'buy') { e.classList.add('buyph'); e.insertAdjacentHTML('beforeend', `<div class="bph"><i></i><span>FASE DE COMPRA</span><kbd>B</kbd><i></i></div>`); }
    return r;
  }; }
{ const st = document.createElement('style'); st.textContent = `
body.tacish #thp{left:auto!important;right:calc(50% + 150px)!important;bottom:20px!important}
body.tacish #tabs2{bottom:20px!important}
body.tacish #ammo{right:26px!important;left:auto!important}
body.tacish #ammo.sw{animation:hudSw .28s cubic-bezier(.2,.8,.2,1)}
@keyframes hudSw{from{transform:translateX(34px);opacity:0}}
body.tacish #ammo.knife #am,body.tacish #ammo.knife #rs,body.tacish #ammo.knife #wn,body.tacish #ammo.core #am,body.tacish #ammo.core #rs{display:none!important}
body.tacish #ammo.knife,body.tacish #ammo.core{min-width:0!important;display:flex!important;align-items:center;gap:12px}
body.tacish #ammo.knife #wico,body.tacish #ammo.core #wico{grid-row:auto}
#wico svg.hk{width:150px;height:52px;color:var(--hueso);filter:drop-shadow(0 1px 2px #000)}
#wico svg.hc{width:46px;height:46px;color:var(--rojo);filter:drop-shadow(0 0 6px rgba(255,70,85,.5))}
body.tacish #ammo.core #wn{color:var(--rojo)}
#tround .bph{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:10px;font:700 15px var(--hd);letter-spacing:.3em;color:var(--rojo)}
#tround .bph i{width:40px;height:2px;background:linear-gradient(90deg,transparent,var(--rojo))}#tround .bph i:last-child{transform:scaleX(-1)}
#tround .bph kbd{padding:2px 8px;background:var(--rojo);color:#141414;font:700 12px var(--hd);letter-spacing:0}
`; document.head.appendChild(st); }
