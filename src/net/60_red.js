/* ===== Red: jugadores conectados de verdad, grupo por invitación o código y chat del grupo =====
   Usa la sala en tiempo real del artefacto (claude.use('room')): cada página publica su "presencia" (nombre, nivel,
   tarjeta, grupo, cola…) y lee la de los demás. Nada se guarda en servidores: si cierras la pestaña, desapareces.
   En local (127.0.0.1 o ?mock) se simula la sala con BroadcastChannel para probar con dos pestañas. */
const MockRoom = (() => {
  let inst = null;
  return () => {
    if (inst) return inst;
    const bc = new BroadcastChannel('stx-sala'), me = 'p' + Math.random().toString(36).slice(2, 12), rooms = {};
    const mk = name => {
      const R = { name, mine: {}, others: new Map(), subs: new Set(), dirty: false, sendT: 0, left: false };
      const snap = () => { const a = [{ peer: me, isMe: true, sameTab: true, kind: 'viewer', guest: false, by: null, presence: R.mine, updatedAt: Date.now() }]; for (const [p, o] of R.others) a.push({ peer: p, isMe: false, sameTab: false, kind: 'viewer', guest: false, by: null, presence: o.pr, updatedAt: o.t }); return a; };
      const fire = () => { if (R.dirty) return; R.dirty = true; requestAnimationFrame(() => { R.dirty = false; const p = snap(); for (const f of R.subs) try { f({ peers: p, joined: [], left: [], updated: p }); } catch (e) { console.warn(e); } }); };
      const send = () => { if (R.left) return; bc.postMessage({ r: name, p: me, pr: R.mine }); };
      R.fire = fire;
      R.api = {
        name,
        presence(patch) { for (const k in patch) { if (patch[k] === null) delete R.mine[k]; else R.mine[k] = patch[k]; } const now = performance.now(); if (!R.sendQ) { R.sendQ = true; setTimeout(() => { R.sendQ = false; send(); }, Math.max(0, 33 - (now - R.sendT))); R.sendT = now; } fire(); return Promise.resolve(); },
        peers: () => snap(),
        onPeers(fn) { R.subs.add(fn); setTimeout(fire, 0); return () => R.subs.delete(fn); },
        connected: () => true,
        onConnection(fn) { setTimeout(() => fn(true), 0); return () => { }; },
        emit: () => Promise.reject({ code: 'not_permitted' }), on: () => () => { },
        leave() { R.left = true; bc.postMessage({ r: name, p: me, bye: 1 }); delete rooms[name]; return Promise.resolve(); },
      };
      setInterval(send, 1000);
      setInterval(() => { const now = Date.now(); let ch = false; for (const [p, o] of R.others) if (now - o.t > 3500) { R.others.delete(p); ch = true; } if (ch) fire(); }, 700);
      return R;
    };
    bc.onmessage = e => { const m = e.data, R = rooms[m.r]; if (!R || m.p === me) return; if (m.bye) { R.others.delete(m.p); R.fire(); return; } const isNew = !R.others.has(m.p); R.others.set(m.p, { pr: m.pr, t: Date.now() }); R.fire(); if (isNew) bc.postMessage({ r: m.r, p: me, pr: R.mine }); };
    addEventListener('pagehide', () => { for (const k in rooms) bc.postMessage({ r: k, p: me, bye: 1 }); });
    rooms[''] = mk('');
    const lobby = rooms[''].api;
    inst = Object.assign({}, lobby, { join(name) { if (!rooms[name]) rooms[name] = mk(name); return Promise.resolve(rooms[name].api); } });
    return inst;
  };
})();

const NET = {
  room: null, ok: false, tried: false, me: null, mock: false,
  code: Array.from({ length: 4 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 32) | 0]).join(''),
  pt: null, pj: 0, closed: false, st: 'menu', inv: null, kk: null, chatN: 0, chatL: [], seenInv: {}, seenChat: {}, prompt: null, _pub: {},
  init() {
    this.pt = this.code; this.pj = Date.now();
    const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) || /[?&]mock\b/.test(location.search);
    const go = r => { this.tried = true; if (!r) { Menu.tab === 'home' && G.state === 'menu' && Menu.render(); return; } this.attach(r); };
    const useReal = () => { try { return window.claude && typeof window.claude.use === 'function'; } catch (e) { return false; } };
    if (useReal()) window.claude.use('room').then(r => go(r || (local ? MockRoom() : null)), () => go(local ? MockRoom() : null));
    else if (local) { this.mock = true; setTimeout(() => go(MockRoom()), 300); }
    else {
      // la API de la sala puede aparecer un poco después de cargar la página
      let n = 0; const iv = setInterval(() => { if (useReal()) { clearInterval(iv); window.claude.use('room').then(go, () => go(null)); } else if (++n > 40) { clearInterval(iv); go(null); } }, 250);
    }
    setInterval(() => this.tick(), 200);
  },
  attach(r) {
    this.room = r; this.ok = true;
    r.onPeers(() => { }, e => { this.ok = false; this.err = e && e.code; this.dirty = true; });
    r.onConnection(c => { this.conn = c; this.dirty = true; });
    this.pub(true); this.dirty = true;
  },
  // ---- presencia propia ----
  mine() {
    const t = P.tac, rk = Rank.placed() ? [t.rank.tier, t.rank.div] : null;
    return { v: 1, n: P.name.slice(0, 16), lv: Prog.level().l, cd: t.card, ti: t.title, rk, ag: t.agent, code: this.code, pt: this.pt, pj: this.pj, cl: this.closed ? 1 : 0, st: this.st, inv: this.inv, kk: this.kk, ch: this.chatL };
  },
  pub(force) {
    if (!this.room) return; const m = this.mine(), j = JSON.stringify(m); if (!force && j === this._pj) return; this._pj = j;
    this.room.presence(m).catch(e => { this.err = e && e.code; });
  },
  set(patch) { if (!this.room) return; this.room.presence(patch).catch(() => { }); },
  peers() { if (!this.room) return []; try { return this.room.peers(); } catch (e) { return []; } },
  myPeer() { if (this.me) return this.me; const p = this.peers().find(x => x.isMe && x.sameTab); if (p) this.me = p.peer; return this.me; },
  // jugadores conectados ahora (otras pestañas y otras personas con el juego abierto)
  online() {
    const me = this.myPeer(), out = [];
    for (const p of this.peers()) { if (p.peer === me || p.kind !== 'viewer' || p.sameTab) continue; const s = p.presence || {}; if (!s.v || typeof s.n !== 'string') continue; out.push(this.wrap(p)); }
    return out;
  },
  wrap(p) {
    const s = p.presence || {}, rk = Array.isArray(s.rk) ? { tier: clamp(s.rk[0] | 0, 0, 8), div: clamp(s.rk[1] | 0, 0, 2), rr: 0 } : null;
    return { id: p.peer, peer: p.peer, n: String(s.n || 'Jugador').slice(0, 16), lv: s.lv | 0, card: typeof s.cd === 'string' ? s.cd : 'base', ti: s.ti, rank: rk, ag: s.ag, on: true, st: s.st || 'menu', pt: s.pt, pj: s.pj || 0, code: s.code, cl: !!s.cl, guest: p.guest, s };
  },
  find(peer) { return this.online().find(o => o.peer === peer) || null; },
  // ---- grupo ----
  members() { return this.online().filter(o => o.pt === this.pt).sort((a, b) => a.pj - b.pj); },
  leader() { if (this.pt === this.code) return 'me'; return this.online().find(o => o.code === this.pt) || null; },
  isLead() { return this.pt === this.code; },
  inParty() { return this.members().length > 0; },
  size() { return this.members().length + 1; },
  // orden común a todos: el líder primero y luego por hora de entrada
  order() {
    const me = { peer: this.myPeer(), n: P.name, pj: this.pj, me: true }, all = [me, ...this.members()];
    const lead = this.isLead() ? me.peer : (this.leader() || {}).peer;
    return all.sort((a, b) => (a.peer === lead ? -1 : b.peer === lead ? 1 : a.pj - b.pj || (a.peer < b.peer ? -1 : 1)));
  },
  invite(peer) {
    const o = this.find(peer); if (!o) { HUD.toast('Ese jugador ya no está conectado'); return; }
    if (o.pt === this.pt) { HUD.toast(o.n + ' ya está en tu grupo'); return; }
    if (this.size() >= 5) { HUD.toast('El grupo está lleno (5 jugadores)'); return; }
    this.inv = { to: peer, c: this.pt, t: Date.now() }; this.pub(); HUD.toast('Invitación enviada a ' + o.n); Snd.ui();
  },
  joinCode(c, invited) {
    c = String(c || '').toUpperCase().replace(/^STX-?/, '').replace(/[^0-9A-Z]/g, '').slice(0, 5);
    if (!c) return; if (c === this.pt) { HUD.toast('Ya estás en ese grupo'); return; }
    if (c === this.code) { this.leave(true); return; }
    const own = this.online().find(o => o.code === c);
    if (!own) { HUD.toast('No hay nadie conectado con el código STX-' + c); Snd.deny(); return; }
    if (own.pt !== c) { HUD.toast(own.n + ' está ahora en otro grupo'); Snd.deny(); return; }
    if (own.cl && !invited) { HUD.toast('El grupo de ' + own.n + ' está cerrado: pídele una invitación'); Snd.deny(); return; }
    if (own.st === 'partida' || own.st === 'sel') { HUD.toast(own.n + ' está jugando una partida; prueba al acabar'); Snd.deny(); return; }
    const n = this.online().filter(o => o.pt === c).length; if (n >= 5) { HUD.toast('Ese grupo está lleno'); Snd.deny(); return; }
    this.pt = c; this.pj = Date.now(); this.leadSeen = Date.now(); this.inv = null; this.kk = null; Menu.q = null; this.pub(); Snd.ok(); HUD.toast('Te has unido al grupo de ' + own.n);
    Menu.say('', own.n + ' es el líder del grupo', false, true); Menu.render();
  },
  leave(quiet) { if (this.isLead() && !this.members().length) { if (!quiet) HUD.toast('No estás en ningún grupo'); return; } const was = !this.isLead(); this.pt = this.code; this.pj = Date.now(); this.kk = null; this.pub(); if (!quiet) HUD.toast(was ? 'Has dejado el grupo' : 'Has disuelto tu grupo'); Menu.q = null; Menu.render(); },
  kick(peer) { if (!this.isLead()) return; const o = this.find(peer); this.kk = { l: [peer], t: Date.now() }; this.pub(); if (o) HUD.toast(o.n + ' ya no está en el grupo'); },
  partyCode() { return 'STX-' + this.pt; },
  // ---- chat del grupo ----
  say(text) { this.chatN++; this.chatL = this.chatL.concat([[this.chatN, String(text).slice(0, 120)]]).slice(-6); this.pub(); },
  // ---- bucle: invitaciones, expulsiones, grupo disuelto, chat entrante ----
  tick() {
    if (!this.room) return;
    const me = this.myPeer(); if (!me) return;
    const on = this.online();
    // invitación recibida
    for (const o of on) { const iv = o.s.inv; if (iv && iv.to === me && typeof iv.c === 'string' && iv.t && !this.seenInv[o.peer + ':' + iv.t] && Date.now() - iv.t < 60000) { this.seenInv[o.peer + ':' + iv.t] = 1; if (iv.c !== this.pt) this.showInvite(o, iv.c); } }
    // expulsado o grupo disuelto
    if (!this.isLead()) {
      const L = on.find(o => o.code === this.pt);
      if (L && L.pt === this.pt) this.leadSeen = Date.now();
      if (!L && Date.now() - (this.leadSeen || Date.now()) < 8000) { /* puede ser una reconexión breve */ }
      else if (!L || L.pt !== this.pt) { this.pt = this.code; this.pj = Date.now(); Menu.q = null; HUD.toast(L ? 'El líder ha deshecho el grupo' : 'El líder del grupo se ha desconectado'); this.pub(); this.dirty = true; }
      else if (L.s.kk && Array.isArray(L.s.kk.l) && L.s.kk.l.includes(me) && L.s.kk.t > this.pj) { this.pt = this.code; this.pj = Date.now(); Menu.q = null; HUD.toast('El líder te ha sacado del grupo'); this.pub(); this.dirty = true; }
    }
    // chat del grupo
    for (const o of on) { if (o.pt !== this.pt || !Array.isArray(o.s.ch)) continue; const last = this.seenChat[o.peer]; for (const [n, t] of o.s.ch) { if (typeof n !== 'number' || typeof t !== 'string') continue; if (last === undefined) continue; if (n > last) Menu.say(o.n, t.slice(0, 120)); } const mx = o.s.ch.reduce((a, c) => Math.max(a, c[0] | 0), 0); this.seenChat[o.peer] = Math.max(last || 0, mx); }
    // estado público
    this.st = G.state === 'menu' ? (Menu.q ? 'cola' : 'menu') : $('agsel') && !$('agsel').classList.contains('hidden') ? 'sel' : Tac.on && Tac.mode && Tac.mode.range ? 'campo' : 'partida';
    this.pub();
    // la cola del líder se ve en la sala de los demás
    if (!this.isLead() && G.state === 'menu') { const L = on.find(o => o.code === this.pt); const q = L && L.s.q; if (q && !Menu.q) { Menu.q = { t0: performance.now() - (Date.now() - q.t), need: 1e9, mirror: 1 }; this.dirty = true; } else if (!q && Menu.q && Menu.q.mirror) { Menu.q = null; this.dirty = true; } }
    // solo se repinta la sala si cambia algo que se ve (no por el tráfico de las partidas)
    const sig = JSON.stringify([this.pt, this.closed, !!Menu.q, !!this.room, on.map(o => [o.peer, o.n, o.lv, o.card, o.ti, o.s.rk, o.s.fr, o.ag, o.pt, o.st, o.cl, o.code])]);
    if (sig !== this._sig) { this._sig = sig; this.dirty = true; }
    if (this.dirty) { this.dirty = false; if (G.state === 'menu' && (Menu.tab === 'home' || Menu.socOpen)) { const f = document.activeElement; if (!(f && (f.id === 'chatin' || f.id === 'jcode'))) { LOBBY.quiet = true; try { Menu.render(); } finally { LOBBY.quiet = false; } } else if (Menu.socOpen) { Menu.social(); } } }
  },
  showInvite(o, c) {
    let el = $('ninv'); if (!el) { el = document.createElement('div'); el.id = 'ninv'; document.body.appendChild(el); }
    this.prompt = { c, n: o.n, t: Date.now() };
    el.innerHTML = `<small>INVITACIÓN DE GRUPO</small><b></b><p>te invita a jugar en su grupo</p><div><button data-act="invacc">ACEPTAR</button><button data-act="invrej">RECHAZAR</button></div><i></i>`;
    el.querySelector('b').textContent = o.n; el.className = 'on'; Snd.streak && Snd.streak();
    clearTimeout(this._invT); this._invT = setTimeout(() => { el.className = ''; this.prompt = null; }, 20000);
  },
};
// ---- el menú usa los conectados de verdad (sin amigos inventados) ----
Object.assign(Menu, {
  friends() { return NET.online(); },
  friend(id) { return NET.find(id); },
  status(f) { if (f.pt === NET.pt) return 'En tu grupo'; return { menu: 'En el menú', cola: 'Buscando partida', sel: 'Eligiendo patrocinador', partida: 'En partida', campo: 'En el campo de tiro' }[f.st] || 'Conectado'; },
  social() {
    const el = $('lsoc'); if (!el) return; const on = NET.online(), mem = NET.order(), lead = NET.isLead();
    const rk = o => Rank.icon(o.rank, 26, { still: true });
    const row = o => `<div class="fr">${rk(o)}<div><b>${esc(o.n)}</b><small>${esc(this.status(o))}</small></div>${o.pt !== NET.pt ? `<button data-act="inv" data-id="${esc(o.peer)}" title="Invitar al grupo">+</button>` : ''}</div>`;
    const mrow = o => { const f = o.me ? null : NET.find(o.peer), isL = o.peer === (lead ? NET.myPeer() : (NET.leader() || {}).peer); return `<div class="fr ${o.me ? 'me' : ''}">${o.me ? Rank.icon(Rank.placed() ? P.tac.rank : null, 26, { still: true }) : rk(f || {})}<div><b>${esc(o.me ? P.name : (f ? f.n : o.n))}</b><small>${isL ? 'Líder del grupo' : 'En el grupo'}${o.me ? ' · tú' : ''}</small></div>${lead && !o.me ? `<button data-act="kick" data-id="${esc(o.peer)}" title="Sacar del grupo">✕</button>` : ''}</div>`; };
    const off = !NET.room;
    el.innerHTML = `<h4>GRUPO <b>${mem.length}/5</b></h4>${mem.map(mrow).join('')}
      <div class="jc"><small>TU CÓDIGO DE GRUPO</small><button class="cpy" data-act="lobcode"><b>${esc(NET.partyCode())}</b><em>COPIAR</em></button>
      <small>UNIRSE CON UN CÓDIGO</small><div class="jrow"><input id="jcode" maxlength="9" placeholder="STX-XXXX" autocomplete="off" spellcheck="false"><button data-act="joincode">UNIRSE</button></div></div>
      <h4>CONECTADOS AHORA <b>${on.length}</b></h4>${on.filter(o => o.pt !== NET.pt).map(row).join('') || `<p class="nonet">${off ? (NET.tried ? 'El juego online no está disponible en esta página.' : 'Conectando…') : 'No hay nadie más con el juego abierto.'}</p>`}
      <p class="nonet hint">Para jugar con un amigo: compártele el juego desde <b>Compartir</b> en Claude, que lo abra con su cuenta y le invitas desde aquí o le pasas tu código.</p>`;
  },
  chat() {
    const c = $('lchat'); if (!c) return; const L = P.tac.chat.slice(-8);
    c.innerHTML = `<div class="ch-h">CHAT DEL GRUPO</div><div class="ch-l">${L.length ? L.map(m => m.sys ? `<p class="sys">${esc(m.t)}</p>` : `<p class="${m.me ? 'me' : ''}"><b>${esc(m.w)}:</b> ${esc(m.t)}</p>`).join('') : '<p class="sys">Escribe aquí y pulsa Intro: lo leerá tu grupo.</p>'}</div><input id="chatin" maxlength="120" placeholder="Escribe un mensaje…" autocomplete="off">`;
    const l = c.querySelector('.ch-l'); l.scrollTop = l.scrollHeight;
  },
  say(who, txt, me, sys) { P.tac.chat.push({ w: who, t: txt, me: !!me, sys: !!sys }); P.tac.chat = P.tac.chat.slice(-30); if (me && !sys) NET.say(txt); if (G.state === 'menu') this.chat(); },
});
// los antiguos amigos generados desaparecen de la partida guardada; el grupo ya no se guarda
{ const ld = Save.load.bind(Save); Save.load = function () { const r = ld(); try { delete P.tac.friends; P.tac.party = []; P.tac.chat = (P.tac.chat || []).filter(m => m.me); } catch (e) { } return r; }; }
{ const a0 = Menu.act; Menu.act = function (a, d, el) {
    if (a === 'inv') { NET.invite(d.id); this.render(); return; }
    if (a === 'kick') { NET.kick(d.id); this.render(); return; }
    if (a === 'lobleave') { NET.leave(); return; }
    if (a === 'lobclose') { if (!NET.isLead()) { HUD.toast('Solo el líder puede abrir o cerrar el grupo'); Snd.deny(); return; } NET.closed = !NET.closed; NET.pub(); HUD.toast(NET.closed ? 'Grupo cerrado: solo entra quien invites' : 'Grupo abierto: entra cualquiera con tu código'); this.render(); return; }
    if (a === 'lobcode') { const c = NET.partyCode(); try { navigator.clipboard && navigator.clipboard.writeText(c); } catch (e) { } HUD.toast('Código de grupo ' + c + ' copiado'); Snd.ui(); return; }
    if (a === 'joincode') { const i = $('jcode'); if (i) NET.joinCode(i.value); return; }
    if (a === 'invacc') { const p = NET.prompt; $('ninv').className = ''; NET.prompt = null; if (p) NET.joinCode(p.c, true); return; }
    if (a === 'invrej') { $('ninv').className = ''; NET.prompt = null; Snd.ui(); return; }
    if (a === 'qcancel' && this.q && this.q.mirror) { HUD.toast('Solo el líder puede cancelar la búsqueda'); Snd.deny(); return; }
    return a0.apply(this, arguments);
  }; }
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'jcode' && e.key === 'Enter') NET.joinCode(e.target.value); });
// sala: tarjetas del grupo real y lista de conectados
Object.assign(LOBBY, {
  slots() { const fr = NET.order().filter(o => !o.me).map(o => NET.find(o.peer)).filter(Boolean), s = [null, null, 'me', null, null], order = [1, 3, 0, 4]; fr.slice(0, 4).forEach((f, i) => { s[order[i]] = f; }); return s; },
  friendsRail() {
    const fs = NET.online().sort((a, b) => (b.pt === NET.pt) - (a.pt === NET.pt) || a.n.localeCompare(b.n));
    const av = f => { const ag = D.agentById[f.ag] || D.agents[0], inP = f.pt === NET.pt; return `<button class="lb-fr on ${inP ? 'inp' : ''}" data-act="${inP ? 'friends' : 'inv'}" data-id="${esc(f.peer)}" style="--c:${hex6(ag.col)}"><span>${spLogo(ag)}</span><i></i><em><b>${esc(f.n)}</b><small>${esc(inP ? 'En tu grupo' : Menu.status(f) + ' · clic para invitar')}</small></em></button>`; };
    const st = !NET.room ? (NET.tried ? 'SIN CONEXIÓN' : 'CONECTANDO') : fs.length + (fs.length === 1 ? ' CONECTADO' : ' CONECTADOS');
    return `<aside class="lb-rail"><button class="lb-addf" data-act="friends" title="Grupo, código e invitaciones"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg></button><div class="lb-frs">${fs.map(av).join('')}</div><small class="lb-frn ${NET.room ? 'ok' : ''}">${st}</small></aside>`;
  },
});
{ const c0 = LOBBY.card.bind(LOBBY); LOBBY.card = function (o, i) {
    if (!o || o === 'me') { let h = c0(o, i); if (o === 'me' && NET.inParty()) h = h.replace('<i class="lb-ready">LISTO</i>', `<i class="lb-ready">${NET.isLead() ? 'LÍDER' : 'LISTO'}</i>`); return h; }
    const t = D.titles.find(x => x.id === o.ti) || D.titles[0], c = Cards.get(Cards.byId[o.card] && !Cards.byId[o.card].owner ? o.card : 'base'), ag = D.agentById[o.ag] || D.agents[0], isL = (NET.leader() || {}).peer === o.peer;
    return `<div class="lb-slot lb-card an-${c.anim}" style="--d:${i * 0.06}s;--r:${D.RARC[c.rar || 0]};--k:${c.c[2]}">
      <div class="lb-lv"><span>${o.lv}</span></div><div class="lb-art">${Cards.svg(c, 'lb-svg')}</div>
      <div class="lb-info"><i class="lb-ready">${isL ? 'LÍDER' : 'LISTO'}</i><b>${esc(o.n)}</b><small>${esc(t.n)}</small>
        <div class="lb-foot"><span class="lb-sp" style="--c:${hex6(ag.col)}" title="${esc(ag.name)}">${spLogo(ag)}</span><span class="lb-rk" title="${esc(o.rank ? D.rankName(o.rank) : 'Sin clasificar')}">${Rank.icon(o.rank, 40, { still: true })}</span></div></div>
      ${NET.isLead() ? `<button class="lb-kick" data-act="kick" data-id="${esc(o.peer)}" title="Sacar del grupo">✕</button>` : ''}<em class="lb-corner l"></em><em class="lb-corner r"></em></div>`;
  }; }
// opciones del grupo según el papel: el código es el del grupo actual
{ const h0 = LOBBY.html.bind(LOBBY); LOBBY.html = function () {
    const sv = P.tac.party, sc = P.tac.partyClosed; P.tac.party = NET.members().map(m => m.peer); P.tac.partyClosed = NET.isLead() ? NET.closed : !!(NET.leader() || {}).cl;
    let h; try { h = h0(); } finally { P.tac.party = sv; P.tac.partyClosed = sc; }
    if (!NET.isLead()) h = h.replace(/<button class="lb-go[^"]*" data-act="find">[\s\S]*?<\/button>/, `<div class="lb-q wait"><b>ESPERANDO AL LÍDER</b><small>${esc((NET.leader() || {}).n || '')} elige el modo y busca la partida</small></div>`);
    h = h.replace('CÓDIGO DE GRUPO</b>', 'CÓDIGO ' + esc(NET.partyCode()) + '</b>');
    if (!NET.isLead()) h = h.replace('<button data-act="qcancel">CANCELAR</button>', '');
    if (LOBBY.quiet) h = h.replace('<div class="lob">', '<div class="lob q">');
    return h;
  }; }
// buscar partida: solo el líder; con grupo, solo modos tácticos
{ const f0 = Menu.find; Menu.find = function () {
    if (!NET.isLead()) { HUD.toast('Solo el líder del grupo puede buscar partida'); Snd.deny(); return; }
    const md = D.modes[P.sel.mode] || {};
    if (NET.inParty()) { if (!md.tac) { HUD.toast('En grupo solo se pueden jugar los modos tácticos'); Snd.deny(); return; } if (NET.size() > md.players / 2) { HUD.toast('Tu grupo no cabe en un equipo de ' + md.name); Snd.deny(); return; } }
    const r = f0.apply(this, arguments); if (this.q) NET.set({ q: { m: P.sel.mode, t: Date.now() } }); return r;
  }; }
{ const a1 = Menu.act; Menu.act = function (a) { const r = a1.apply(this, arguments); if (a === 'qcancel' && NET.isLead()) NET.set({ q: null }); return r; }; }
{ const st = document.createElement('style'); st.textContent = `
#ninv{position:fixed;z-index:60;right:24px;top:84px;width:300px;padding:14px 16px 16px;background:rgba(10,12,18,.96);box-shadow:inset 0 0 0 1px var(--rojo),0 18px 40px rgba(0,0,0,.5);font-family:var(--hd);color:var(--hueso);transform:translateX(120%);transition:transform .3s cubic-bezier(.2,.8,.2,1);pointer-events:none}
#ninv.on{transform:none;pointer-events:auto}#ninv small{font:700 10px var(--hd);letter-spacing:.22em;color:var(--rojo)}#ninv b{display:block;font:400 28px/1.1 var(--dp);letter-spacing:.04em;margin-top:4px}#ninv p{margin:2px 0 12px;font:600 12px var(--bd);color:var(--gris)}
#ninv div{display:flex;gap:8px}#ninv button{flex:1;height:34px;border:0;cursor:pointer;font:700 12px var(--hd);letter-spacing:.16em}#ninv button[data-act=invacc]{background:var(--rojo);color:#141414}#ninv button[data-act=invrej]{background:#2a313c;color:var(--hueso)}
#ninv i{position:absolute;left:0;bottom:0;height:3px;background:var(--rojo);width:100%;transform-origin:left;animation:ninvT 20s linear forwards}#ninv:not(.on) i{animation:none}@keyframes ninvT{to{transform:scaleX(0)}}
#lsoc .jc{margin:10px 0 6px;padding:10px;background:rgba(255,255,255,.03);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}#lsoc .jc small{display:block;font:700 10px var(--hd);letter-spacing:.18em;color:var(--gris);margin:2px 0 6px}
#lsoc .cpy{display:flex;width:100%;align-items:center;justify-content:space-between;height:34px;padding:0 10px;margin-bottom:10px;border:0;cursor:pointer;background:rgba(255,70,85,.12);color:var(--rojo)}#lsoc .cpy b{font:700 15px var(--hd);letter-spacing:.14em}#lsoc .cpy em{font:700 10px var(--hd);font-style:normal;letter-spacing:.18em;color:var(--hueso)}
#lsoc .jrow{display:flex;gap:6px}#lsoc .jrow input{flex:1;min-width:0;height:32px;padding:0 8px;border:0;background:#0b0e14;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);font:700 13px var(--hd);letter-spacing:.12em;text-transform:uppercase}#lsoc .jrow button{height:32px;padding:0 12px;border:0;cursor:pointer;background:var(--cian);color:#071013;font:700 11px var(--hd);letter-spacing:.16em}
#lsoc .nonet{font:600 12px var(--bd);color:var(--gris);margin:6px 2px;line-height:1.45}#lsoc .nonet.hint{margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,.06)}#lsoc .nonet b{color:var(--hueso)}
#lchat p.sys{color:var(--gris);font-style:italic}
.lb-q.wait{box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}.lb-q.wait b{color:var(--hueso);font-size:22px}.lb-q.wait b:after{display:none}
.lb-frn.ok{color:var(--cian)}
.lob.q .lb-slot,.lob.q .lb-left,.lob.q .lb-daily,.lob.q .lb-gow,.lob.q .lb-rail{animation:none}
#lchat .ch-l p.sys{color:var(--gris);font-style:italic}
`; document.head.appendChild(st); }
