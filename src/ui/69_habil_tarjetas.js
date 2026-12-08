/* ===== Habilidades con identidad propia + ficha de patrocinador con su póster =====
   Las habilidades se presentan como tarjetas verticales (icono, nombre, tipo y precio). La habilidad de firma (E,
   gratuita y recargable) va aparte, más ancha y con borde de luz del color del patrocinador. Al pasar el ratón o
   pulsar una tarjeta, el panel de detalle muestra una vista previa animada del icono, la descripción y sus datos
   (cargas, coste y enfriamiento). Se usa igual en la ficha del patrocinador y en la selección antes de la partida. */
const ABC = {
  ROLE: { frag: 'OFENSIVA', molly: 'OFENSIVA', concuss: 'CONTROL', flash: 'CONTROL', slow: 'CONTROL', smoke: 'VISIÓN', wall: 'BLOQUEO', reveal: 'INFORMACIÓN', trap: 'INFORMACIÓN', heal: 'APOYO', shield: 'APOYO', stim: 'APOYO', dash: 'MOVILIDAD' },
  tipo(ab) { return ab.key === 'E' ? 'FIRMA' : 'TÁCTICA'; },
  stats(ab) { return [['CARGAS', ab.max || 1], ['COSTE', ab.cost ? '◈ ' + ab.cost : 'GRATIS'], ab.key === 'E' ? ['RECARGA', Abil.regen(ab) + ' s'] : ['ENFRIAMIENTO', Abil.cd(ab) + ' s']]; },
  card(ab, i, on) {
    const sig = ab.key === 'E';
    return `<div class="abc ${sig ? 'sig' : ''} ${on ? 'on' : ''}" data-i="${i}" role="button" tabindex="0" style="--d:${i * 70}ms">${sig ? '<em class="abc-rb">FIRMA</em>' : ''}<span class="abc-k">${ab.key}</span>
      <span class="abc-ic">${abIcon(ab.kind)}</span><b>${esc(ab.name)}</b><small>${this.ROLE[ab.kind] || 'UTILIDAD'}</small><span class="abc-pr ${ab.cost ? '' : 'fr'}">${ab.cost ? '◈ ' + ab.cost : 'GRATIS'}</span></div>`;
  },
  det(ab) {
    return `<div class="abd"><div class="abd-pv"><i></i><i></i>${abIcon(ab.kind)}</div><div class="abd-tx"><small>${this.tipo(ab)} · ${this.ROLE[ab.kind] || 'UTILIDAD'} · TECLA ${ab.key}</small><b>${esc(ab.name)}</b><p>${esc(ab.desc)}</p>
      <div class="abd-st">${this.stats(ab).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div></div></div>`;
  },
  block(a, compact) {
    const i0 = 0; return `<div class="abx ${compact ? 'cp' : ''}" data-ag="${a.id}" style="--c:${hex6(a.col)}"><div class="abx-row">${a.ab.map((ab, i) => this.card(ab, i, i === i0)).join('')}</div>${this.det(a.ab[i0])}</div>`;
  },
  pick(c, sound) {
    const box = c.closest('.abx'), a = box && D.agentById[box.dataset.ag], i = +c.dataset.i; if (!a || box._i === i && !sound) return;
    if (box._i !== i) { box._i = i; box.querySelectorAll('.abc').forEach((x, k) => x.classList.toggle('on', k === i)); const d = box.querySelector('.abd'); if (d) d.outerHTML = this.det(a.ab[i]); }
    if (sound) try { Snd.ui(); } catch (e) { }
  },
};
document.addEventListener('mouseover', e => { const c = e.target.closest && e.target.closest('.abc'); if (c) ABC.pick(c, false); });
document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('.abc'); if (c) ABC.pick(c, true); });
// al volver a la galería, la próxima ficha que se abra entra con animación
{ const g0 = SPX.gallery; SPX.gallery = function () { SPX._an = null; return g0.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `
/* ---- marcos de cara: siempre cuadrados y con la cabeza entera ---- */
.agart.face{aspect-ratio:1}.agart.face .fimg,.as-mf .fimg,.as-tile .fimg{width:100%;height:100%}
.as-mf,.as-tile{border-radius:4px}
/* ---- ficha del patrocinador: póster grande fundido con la interfaz ---- */
.spx-pst{position:absolute;inset:0;overflow:hidden;z-index:0;isolation:isolate}.spx-pst .bg{z-index:-2}
.spx-pst .bg{position:absolute;inset:-30px;width:calc(100% + 60px);height:calc(100% + 60px);object-fit:cover;object-position:50% 30%;filter:blur(14px) brightness(.5) saturate(1.2)}
.spx-pst .fg{position:absolute;left:50%;top:22px;height:calc(100% - 132px);width:auto;aspect-ratio:.31;max-width:90%;transform:translateX(-50%);object-fit:cover;object-position:50% 12%!important;border-radius:6px;
  border:1px solid color-mix(in srgb,var(--c) 70%,rgba(255,255,255,.2));box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 40px color-mix(in srgb,var(--c) 30%,transparent)}
.spx-pst:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(7,8,12,.55),transparent 22%,transparent 72%,rgba(8,9,13,.9)),linear-gradient(0deg,rgba(7,8,12,.85),transparent 26%)}
.spx-pst.anim .bg{animation:pstBg .6s ease both}.spx-pst.anim .fg{animation:pstIn .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes pstBg{from{opacity:0}}@keyframes pstIn{from{opacity:0;transform:translate(calc(-50% - 26px),10px) scale(1.02)}}
.spx-stage>*:not(.spx-pst){z-index:1}
.spx-info:not(.anim){animation:none!important}.spx-info.anim{animation:infIn .5s .08s cubic-bezier(.2,.8,.2,1) both!important}@keyframes infIn{from{opacity:0;transform:translateX(18px)}}
/* ---- tarjetas de habilidad ---- */
.abx{--r:6px;font-family:var(--hd);color:#eef1f4}
.abx-row{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:8px;align-items:stretch}
.abc{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;padding:22px 8px 10px;min-height:136px;border-radius:var(--r);cursor:pointer;outline:0;
  background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015));border:1px solid rgba(255,255,255,.08);transition:transform .18s cubic-bezier(.2,.8,.2,1),box-shadow .18s,border-color .18s,background .18s;animation:abcIn .4s var(--d) cubic-bezier(.2,.8,.2,1) both}
@keyframes abcIn{from{opacity:0;transform:translateY(8px)}}
.abc:hover,.abc:focus-visible{transform:translateY(-4px);border-color:color-mix(in srgb,var(--c) 55%,transparent);box-shadow:0 8px 22px rgba(0,0,0,.45),0 0 18px color-mix(in srgb,var(--c) 25%,transparent)}
.abc.on{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 18%,transparent),rgba(255,255,255,.02));border-color:color-mix(in srgb,var(--c) 70%,transparent)}
.abc-k{position:absolute;left:7px;top:7px;min-width:18px;height:18px;padding:0 4px;display:flex;align-items:center;justify-content:center;border-radius:3px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18);font:700 11px var(--hd)}
.abc-ic{width:46px;height:46px;display:flex;align-items:center;justify-content:center;margin-bottom:4px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--c) 22%,transparent),transparent 70%)}
.abc-ic svg{width:32px;height:32px;fill:none;stroke:#fff;stroke-width:1.6;transition:transform .25s}.abc:hover .abc-ic svg{transform:scale(1.1)}
.abc>b{font:700 13.5px/1.1 var(--hd);letter-spacing:.04em;text-transform:uppercase;min-height:30px;display:flex;align-items:center}
.abc>small{font:700 9.5px var(--hd);letter-spacing:.2em;color:#8e99a6}
.abc-pr{margin-top:auto;padding-top:6px;font:700 12px var(--hd);color:var(--rojo)}.abc-pr.fr{color:#5fe08a}
.abc.sig{min-height:150px;margin-top:-8px;border:1px solid transparent;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 20%,#0c0e14),var(--fondo)) padding-box,linear-gradient(160deg,var(--c),rgba(255,255,255,.08) 45%,var(--c)) border-box;box-shadow:0 0 22px color-mix(in srgb,var(--c) 28%,transparent)}
.abc.sig .abc-ic{width:58px;height:58px}.abc.sig .abc-ic svg{width:40px;height:40px;stroke:var(--c);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--c) 70%,transparent))}
.abc.sig .abc-k{border-color:var(--c);color:var(--c)}
.abc.sig:hover{box-shadow:0 10px 26px rgba(0,0,0,.5),0 0 30px color-mix(in srgb,var(--c) 45%,transparent)}
.abc-rb{position:absolute;right:7px;top:8px;font:700 9px var(--hd);font-style:normal;letter-spacing:.24em;color:var(--c)}
.abd{display:grid;grid-template-columns:84px 1fr;gap:14px;margin-top:10px;padding:12px;border-radius:var(--r);background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);animation:abdIn .3s cubic-bezier(.2,.8,.2,1) both}
@keyframes abdIn{from{opacity:0;transform:translateY(4px)}}
.abd-pv{position:relative;width:84px;height:84px;display:flex;align-items:center;justify-content:center;border-radius:var(--r);background:radial-gradient(circle,color-mix(in srgb,var(--c) 26%,var(--fondo)),#090a0f 72%);overflow:hidden}
.abd-pv i{position:absolute;width:40px;height:40px;border-radius:50%;border:1.5px solid var(--c);opacity:0;animation:abdRing 2.2s ease-out infinite}.abd-pv i+i{animation-delay:1.1s}
@keyframes abdRing{0%{transform:scale(.6);opacity:.8}100%{transform:scale(2.2);opacity:0}}
.abd-pv svg{position:relative;width:44px;height:44px;fill:none;stroke:#fff;stroke-width:1.6;stroke-dasharray:120;animation:abdDraw .9s ease both,abdBob 2.2s 0.9s ease-in-out infinite}
@keyframes abdDraw{from{stroke-dashoffset:120;opacity:.3}}@keyframes abdBob{50%{transform:translateY(-3px)}}
.abd-tx small{font:700 9.5px var(--hd);letter-spacing:.2em;color:var(--c)}.abd-tx>b{display:block;font:700 17px var(--hd);letter-spacing:.04em;text-transform:uppercase;margin:2px 0 3px}
.abd-tx p{margin:0 0 8px;font:400 12.5px/1.4 var(--bd);color:#b3bdc8}
.abd-st{display:flex;gap:6px}.abd-st span{flex:1;padding:4px 6px;border-radius:4px;background:rgba(0,0,0,.3)}.abd-st small{display:block;font:700 8.5px var(--hd);letter-spacing:.14em;color:#7f8a97}.abd-st b{font:700 13px var(--hd)}
/* versión compacta (selección de patrocinador) */
.abx.cp .abc{min-height:112px;padding-top:20px}.abx.cp .abc.sig{min-height:122px}.abx.cp .abc>b{font-size:12px;min-height:26px}.abx.cp .abd{grid-template-columns:64px 1fr;gap:10px;padding:10px}.abx.cp .abd-pv{width:64px;height:64px}.abx.cp .abd-pv svg{width:34px;height:34px}.abx.cp .abd-tx p{font-size:12px}
.as-info .abx{margin-top:4px}
`; document.head.appendChild(st); }
