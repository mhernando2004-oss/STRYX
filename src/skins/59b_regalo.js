/* ===== Regalo: colección Cénit 2100 completa para probarla =====
   Una sola vez por partida guardada: aspecto mítico del Bastión con los cinco niveles y las cuatro variantes,
   llavero Halo, cuchillo, tarjeta y grafiti de la colección. Se equipan el aspecto, el llavero y el cuchillo. */
const REGALO = {
  cenit() {
    const s = SKS(), t = P.tac, o = t.owned, id = 'cenit_bastion';
    if (s.cenitGift || !D.camos[id]) return false; s.cenitGift = 1;
    if (!P.owned.camos.includes(id)) P.owned.camos.push(id); s.lv[id] = 5;
    if (P.weapons && P.weapons.bastion) P.weapons.bastion.camo = id;
    if (!s.charms.includes('halo')) s.charms.push('halo'); s.charm.bastion = 'halo';
    o.knives = o.knives || []; if (!o.knives.includes('k_cenit')) o.knives.push('k_cenit'); t.knife = 'k_cenit';
    o.cards = o.cards || []; if (!o.cards.includes('cenit')) o.cards.push('cenit');
    o.sprays = o.sprays || []; if (!o.sprays.includes('s_cenit')) o.sprays.push('s_cenit');
    Save.save(); return true;
  },
};
{ const ld = Save.load.bind(Save); Save.load = function () {
    const r = ld(); let nuevo = false; try { nuevo = REGALO.cenit(); } catch (e) { console.warn(e); }
    if (nuevo) setTimeout(() => { try { HUD.toast('Regalo: colección Cénit 2100 completa, equipada en el Bastión'); } catch (e) { } }, 2500);
    return r;
  }; }
