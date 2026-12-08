/* ===== Perfil, guardado y progresión ===== */
const KEY = 'stryx_profile_v1';
let P = null;
const Save = {
  mem: null,
  defaults() {
    const weapons = {};
    for (const id in D.weapons) weapons[id] = { kills: 0, hs: 0, camo: 'base', att: [] };
    return {
      v: 1, name: 'Recluta', xp: 0, prestige: 0, credits: 300, activeClass: 0,
      classes: [
        { name: 'Asalto', primary: 'kestrel', secondary: 'pnueve', perks: ['ligero', 'manos', 'firme'] },
        { name: 'Asaltante', primary: 'vibora', secondary: 'pnueve', perks: ['ligero', 'vigor', 'sigilo'] },
        { name: 'Apoyo', primary: 'kestrel', secondary: 'pnueve', perks: ['acorazado', 'manos', 'granadero'] },
      ],
      weapons, owned: { camos: [], ops: ['recluta'] }, operator: 'recluta',
      stats: { kills: 0, deaths: 0, hs: 0, shots: 0, hits: 0, wins: 0, losses: 0, matches: 0, time: 0, bestStreak: 0 },
      settings: { sens: 1, adsSens: 1, fov: 90, vol: 0.6, quality: 2, diff: 1, dynres: 1, showFps: 0, v2: 1 },
      daily: { date: '', list: [] }, firstWin: '', sel: { mode: 'tdm', map: 'astillero' }, pass: { xp: 0, tier: 0 }, best: { wave: 0 },
    };
  },
  load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = this.mem; }
    const def = this.defaults();
    if (raw) {
      try {
        const p = JSON.parse(raw);
        P = Object.assign(def, p);
        P.stats = Object.assign(this.defaults().stats, p.stats || {});
        P.settings = Object.assign(this.defaults().settings, p.settings || {});
        P.weapons = Object.assign(this.defaults().weapons, p.weapons || {});
        P.owned = Object.assign({ camos: [], ops: ['recluta'] }, p.owned || {});
        P.pass = Object.assign({ xp: 0, tier: 0 }, p.pass || {}); P.best = Object.assign({ wave: 0 }, p.best || {});
        for (const id in P.weapons) if (!D.weapons[id]) delete P.weapons[id];
      } catch (e) { P = def; }
    } else P = def;
    Prog.refreshDaily();
  },
  save() {
    const s = JSON.stringify(P);
    this.mem = s;
    try { localStorage.setItem(KEY, s); } catch (e) { /* sin almacenamiento: queda en memoria */ }
  },
};
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

const Prog = {
  MAX: 55,
  need(l) { return 600 + (l - 1) * 260; },
  level(xp = P.xp) { let l = 1, x = xp; while (l < this.MAX && x >= this.need(l)) { x -= this.need(l); l++; } return { l, into: x, need: this.need(l), max: l >= this.MAX }; },
  wLevel(id) { const k = P.weapons[id].kills; let l = 1; for (let i = 1; i < D.WLVL.length; i++) if (k >= D.WLVL[i]) l = i + 1; return l; },
  wNext(id) { const l = this.wLevel(id); return l >= D.WLVL.length ? null : D.WLVL[l]; },
  stats(id, att) {
    const b = D.weapons[id], s = Object.assign({}, b); s.id = id;
    for (const a of (att || P.weapons[id].att)) { const m = D.attachments[a] && D.attachments[a].mod; if (!m) continue; for (const k in m) s[k] = s[k] * m[k]; }
    s.mag = Math.round(s.mag);
    return s;
  },
  camoOwned(wid, cid) { const c = D.camos[cid]; return c.price || c.pass ? P.owned.camos.includes(cid) : P.weapons[wid].kills >= c.need; },
  refreshDaily() {
    const t = today();
    if (P.daily.date === t && P.daily.list.length) return;
    let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const idx = []; while (idx.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const i = h % D.challenges.length; if (!idx.includes(i)) idx.push(i); }
    P.daily = { date: t, list: idx.map(i => ({ id: D.challenges[i].id, prog: 0, done: false })) };
  },
  // registra un evento; devuelve los desafíos completados ahora
  event(ev, n = 1) {
    const out = [];
    for (const c of P.daily.list) {
      if (c.done) continue; const def = D.challenges.find(x => x.id === c.id); if (!def || def.ev !== ev) continue;
      c.prog = Math.min(def.n, c.prog + n);
      if (c.prog >= def.n) { c.done = true; P.credits += def.cr; out.push(def); }
    }
    return out;
  },
  // suma XP y devuelve info de subida de nivel
  addXp(n) {
    const before = this.level().l; P.xp += Math.round(n); const after = this.level().l;
    const unlocks = [];
    if (after > before) { P.credits += 100 * (after - before); for (const id in D.weapons) { const L = D.weapons[id].lvl; if (L > before && L <= after) unlocks.push(D.weapons[id].name); } }
    return { before, after, unlocks };
  },
  // pase de batalla: suma XP y entrega las recompensas de los niveles alcanzados
  passAdd(n) {
    const got = []; P.pass.xp += Math.round(n * 0.5);
    while (P.pass.tier < D.pass.length && P.pass.xp >= (P.pass.tier + 1) * D.PASS_XP) {
      const r = D.pass[P.pass.tier]; P.pass.tier++;
      if (r.t === 'cr') { P.credits += r.n; got.push('◈ ' + r.n); }
      else if (r.t === 'camo') { if (!P.owned.camos.includes(r.id)) P.owned.camos.push(r.id); got.push('Camuflaje ' + D.camos[r.id].name); }
      else if (r.t === 'op') { if (!P.owned.ops.includes(r.id)) P.owned.ops.push(r.id); got.push('Operador ' + D.ops[r.id].name); }
    }
    return got;
  },
  passRewardName(r) { return r.t === 'cr' ? '◈ ' + r.n : r.t === 'camo' ? D.camos[r.id].name : D.ops[r.id].name; },
  unlocked(wid) { return P.prestige > 0 || this.level().l >= D.weapons[wid].lvl; },
};
