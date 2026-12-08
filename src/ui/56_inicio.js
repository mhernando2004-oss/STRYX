/* ===== Paso 2.6: menú principal más competitivo =====
   Se conserva el menú (columna de secciones, JUGAR, modo, contratos y el personaje en la azotea) pero pasa de revista de cómic
   a interfaz competitiva: paneles oscuros de cristal con borde fino, acento amarillo al pasar el ratón, JUGAR en degradado
   amarillo con rayas animadas, tipografía más limpia. La tarjeta de jugador se potencia: estandarte grande en 3D detrás del
   personaje (con el arte de la tarjeta equipada, nombre, título, nivel y rango), tira de identidad arriba y panel del grupo con
   la placa de cada miembro (tarjeta, nivel y título) y huecos para invitar. */
const HOME3 = {
  grp: null, key: '',
  banner() {
    const S = Stage; if (!S.scene) return;
    if (!this.grp) {
      const g = this.grp = new THREE.Group(), W = 1.3, H = W * 1.6, pl = this.plane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      g.add(pl); const fm = this.frameMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), t = 0.022;
      for (const [w, h, x, y] of [[W + t * 2, t, 0, H / 2 + t / 2], [W + t * 2, t, 0, -H / 2 - t / 2], [t, H, -W / 2 - t / 2, 0], [t, H, W / 2 + t / 2, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm); m.position.set(x, y, 0.002); g.add(m); }
      const glow = this.glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, H * 1.35), new THREE.MeshBasicMaterial({ map: FX.softTex ? FX.softTex() : null, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      glow.position.z = -0.02; g.add(glow); g.position.set(-0.3, H / 2 + 0.06, -1.35); S.scene.add(g);
    }
    const c = Cards.get(P.tac.card), key = c.id + '|' + P.name + '|' + P.tac.title + '|' + Prog.level().l + '|' + D.rankName(P.tac.rank) + '|' + P.tac.placed;
    if (key !== this.key) { this.key = key; this.plane.material.map = Cards.tex(c.id); this.plane.material.needsUpdate = true; this.frameMat.color.set(D.RARC[c.rar || 0]).multiplyScalar(1.6); this.glow.material.color.set(c.c[2]); }
  },
  update(t) { if (!this.grp) return; const on = Stage.kind === 'home' && !(typeof Revista !== 'undefined' && Revista.pose); this.grp.visible = on; if (on) { this.grp.position.y = 1.1 + Math.sin(t * 0.7) * 0.015; this.grp.rotation.y = -0.18 + Math.sin(t * 0.25) * 0.03; } },
  // tira de identidad y panel del grupo
  idStrip() {
    const t = P.tac, ag = D.agentById[t.agent] || D.agents[0], title = (D.titles.find(x => x.id === t.title) || D.titles[0]).n, ok = Rank.placed();
    return `<div class="h2id">${Rank.icon(ok ? t.rank : null, 34, { still: true })}<div><b>${esc(P.name)}</b><small>${esc(title.toUpperCase())} · NIVEL ${Prog.level().l}</small></div><span class="h2sp" style="--c:${hex6(ag.col)}">${spLogo(ag)}${esc(ag.short)}</span></div>`;
  },
  party() {
    const M = Menu, ps = P.tac.party.map(id => M.friend(id)).filter(Boolean), tl = f => D.titles[(f.id * 7 + f.lv) % D.titles.length].n;
    const card = f => { const c = Cards.byId[f.card]; return c && Cards.mine(c) && !c.owner ? f.card : 'base'; };
    const rows = [`<div class="h2gm me">${Cards.wide(P.tac.card, null)}<i>TÚ</i></div>`].concat(ps.map(f => `<div class="h2gm">${Cards.wide(card(f), { n: f.n, title: tl(f), lv: f.lv, rank: f.rank })}<button data-act="kick" data-id="${f.id}" title="Sacar del grupo">✕</button></div>`));
    for (let i = ps.length; i < 4; i++) rows.push(`<button class="h2gm add" data-act="friends"><span>+</span>INVITAR</button>`);
    return `<div class="h2grp"><h4>GRUPO <small>${ps.length + 1} / 5</small></h4>${rows.join('')}</div>`;
  },
};
{ const h0 = Menu.home; Menu.home = function () {
    let h = h0.apply(this, arguments);
    h = h.replace(/<div class="h2name">[\s\S]*?<\/span><\/div>/, HOME3.idStrip()).replace(/<div class="h2party">[\s\S]*?<small>[^<]*<\/small><\/div>/, '');
    return h.replace(/<\/div>\s*$/, HOME3.party() + '</div>');
  }; }
{ const sh = Stage.home; Stage.home = function () { const r = sh.apply(this, arguments); try { HOME3.banner(); } catch (e) { console.warn('estandarte', e); } return r; }; }
{ const su = Stage.update; Stage.update = function (t) { const r = su.apply(this, arguments); HOME3.update(t); return r; }; }
{ const st = document.createElement('style'); st.textContent = `
#menu.home .h3nav{filter:none!important;gap:6px!important}
#menu.home .h3b{background:linear-gradient(90deg,rgba(11,14,20,.92),rgba(11,14,20,.7))!important;color:var(--hueso)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)!important;clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)!important;height:48px!important;backdrop-filter:blur(5px);transition:transform .18s,background .18s!important}
#menu.home .h3b:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--rojo);transform:scaleY(0);transition:transform .18s}
#menu.home .h3b:hover{transform:translateX(8px)!important;background:linear-gradient(90deg,rgba(255,70,85,.2),rgba(11,14,20,.82))!important}#menu.home .h3b:hover:before{transform:none}
#menu.home .h3b .n{color:var(--rojo)!important;font:700 13px var(--hd)!important;letter-spacing:.1em;border-right:1px solid rgba(255,255,255,.15)!important}
#menu.home .h3b b{font:400 30px/1 var(--dp)!important;letter-spacing:.08em!important}#menu.home .h3b .kana{color:#6d7784!important;font-size:11px!important}
#menu.home .h3nav .h2go{background:linear-gradient(100deg,var(--rojo),#ff9d1f)!important;color:#141414!important;box-shadow:0 0 0 1px rgba(255,255,255,.22),0 12px 34px rgba(255,170,30,.28)!important;clip-path:polygon(0 0,100% 0,100% 72%,calc(100% - 24px) 100%,0 100%)!important;text-shadow:none!important;-webkit-text-stroke:0!important;height:96px!important;font-size:78px!important;overflow:hidden}
#menu.home .h3nav .h2go:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 20px,rgba(255,255,255,.16) 20px 23px);background-size:200% 100%;opacity:0;transition:opacity .2s}
#menu.home .h3nav .h2go:hover{filter:brightness(1.06)}#menu.home .h3nav .h2go:hover:after{opacity:1;animation:h3go 1.2s linear infinite}@keyframes h3go{to{background-position:-46px 0}}
#menu.home .h3nav .h2go .kana{background:#141414!important;color:var(--rojo)!important;transform:none!important;font-size:13px!important}
#menu.home .h3nav .h2go.on{background:linear-gradient(100deg,#3a4350,#56606d)!important;color:#fff!important}
#menu.home .h3mode{background:rgba(11,14,20,.85)!important;clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}#menu.home .h3mode b{background:none!important;text-shadow:0 2px 8px rgba(0,0,0,.6)}#menu.home .h3mode small{background:var(--rojo)!important;color:#141414!important}
#menu.home .h3chip{background:rgba(11,14,20,.85)!important;color:var(--hueso)!important;font:700 13px var(--hd)!important;letter-spacing:.16em!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);clip-path:none!important;padding:8px 14px!important}#menu.home .h3chip:hover{background:rgba(255,70,85,.2)!important}
#menu.home .h2ct section{background:rgba(10,12,18,.82)!important;border:1px solid rgba(255,255,255,.08)!important;box-shadow:0 10px 24px rgba(0,0,0,.35)!important;backdrop-filter:blur(6px)}
#menu.home .h2ct h4{font:700 14px var(--hd)!important;letter-spacing:.22em!important;color:#c3cbd4!important}#menu.home .h2ct h4 .kana{display:none}
.h2id{position:absolute;left:50%;top:2.4vh;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:5px 12px 5px 6px;background:rgba(10,12,18,.8);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(6px);pointer-events:none;white-space:nowrap}
.h2id b{display:block;font:400 26px/1 var(--dp);letter-spacing:.06em;color:#fff}.h2id small{font:700 10.5px var(--hd);letter-spacing:.18em;color:var(--gris)}.h2id .h2sp{display:inline-flex;align-items:center;gap:6px;font:700 12px var(--hd);letter-spacing:.14em;color:#111;background:var(--c);padding:3px 10px 3px 5px}.h2id .h2sp svg{width:16px;height:16px}
.h2grp{position:absolute;right:16px;bottom:20px;width:min(360px,30vw);box-sizing:border-box;display:flex;flex-direction:column;gap:5px;padding:10px;background:rgba(10,12,18,.8);border:1px solid rgba(255,255,255,.08);backdrop-filter:blur(6px)}
.h2grp h4{font:700 13px var(--hd);letter-spacing:.22em;color:#c3cbd4;margin:0 0 2px;display:flex;justify-content:space-between}.h2grp h4 small{color:var(--rojo)}
.h2gm{position:relative;transition:transform .15s}.h2gm:hover{transform:translateX(-4px)}.h2gm i{position:absolute;right:46px;top:50%;transform:translateY(-50%);z-index:2;font:700 11px var(--hd);font-style:normal;letter-spacing:.14em;color:#111;background:var(--rojo);padding:1px 6px}
.h2gm>button{position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:3;width:22px;height:22px;border-radius:50%;background:var(--rojo);color:#fff;font-size:10px;display:none;cursor:pointer;border:0}.h2gm:hover>button{display:block}.h2gm:hover .pw-rk{opacity:0}
.h2gm.add{height:40px;display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(255,255,255,.02);border:1px dashed rgba(255,255,255,.18);color:#7d8794;font:700 12px var(--hd);letter-spacing:.16em;cursor:pointer}.h2gm.add span{font-size:18px;color:var(--rojo)}.h2gm.add:hover{border-color:var(--rojo);color:var(--hueso);transform:none}
#menu.home .h2news{display:none!important}
@media (max-height:820px){.h2grp{gap:4px;padding:8px}.h2gm .pwide{height:36px}.h2gm .pwide b{font-size:17px;grid-row:1/3;align-self:center}.h2gm .pwide em{display:none}.h2gm .pw-rk svg{width:24px;height:24px}.h2gm.add{height:28px}}
@media (max-height:600px){.h2grp{display:none}}
`; document.head.appendChild(st); }
