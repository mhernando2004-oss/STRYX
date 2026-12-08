// Partida online con dos navegadores (sala simulada con BroadcastChannel): invitar, grupo, selección, partida en el mismo equipo.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '..', 'node_modules/three/build/three.min.js'), 'utf8');
const OUT = process.env.OUT || '/tmp/onl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  let errs = 0;
  const open = async (name) => {
    const page = await ctx.newPage();
    page.on('pageerror', e => { errs++; console.log(name, 'PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 3).join(' | ')); });
    page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ERR_FAILED')) console.log(name, 'CONSOLE', t.slice(0, 200)); if (m.type() === 'warning' && /red|orden|estado|suceso/.test(t)) console.log(name, 'WARN', t.slice(0, 300)); });
    const FR = fs.existsSync('/tmp/fontroute.js') ? require('/tmp/fontroute.js') : null;
    await page.route('**/*', r => { const u = r.request().url(); if (FR && FR(r, u)) return; if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
    await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
    await page.evaluate(n => { const P = __stryx.P; P.name = n; P.settings.quality = 0; __stryx.Game.applyQuality(); __stryx.G.noLock = true; Menu.render(); }, name);
    return page;
  };
  const A = await open('Kaiser'), B = await open('Amigo');
  const ev = (p, f, a) => p.evaluate(f, a);
  await A.waitForFunction(() => NET.room && NET.online().length >= 1, null, { timeout: 20000 });
  await B.waitForFunction(() => NET.room && NET.online().length >= 1, null, { timeout: 20000 });
  console.log('conectados', await ev(A, () => NET.online().map(o => o.n).join(',')), '|', await ev(B, () => NET.online().map(o => o.n).join(',')));
  // invitación
  const pb = await ev(B, () => NET.myPeer());
  await ev(A, p => NET.invite(p), pb);
  await B.waitForSelector('#ninv.on', { timeout: 10000 }); await B.screenshot({ path: OUT + '_inv.png' });
  await B.click('#ninv [data-act="invacc"]');
  await A.waitForFunction(() => NET.members().length === 1, null, { timeout: 10000 });
  console.log('grupo', await ev(A, () => NET.members().map(m => m.n).join(',') + ' lider=' + NET.isLead()), '|', await ev(B, () => 'pt=' + NET.pt + ' lider=' + NET.isLead() + ' de ' + (NET.leader() || {}).n));
  await sleep(800); await A.screenshot({ path: OUT + '_lobbyA.png' }); await B.screenshot({ path: OUT + '_lobbyB.png' });
  // chat
  await ev(B, () => Menu.say(P.name, 'vamos!', true)); await sleep(800); console.log('chat A', await ev(A, () => P.tac.chat.slice(-1).map(m => m.w + ':' + m.t).join('')));
  // el líder busca
  await ev(A, () => { P.sel.mode = 'unrated'; Menu.find(); });
  await sleep(600); console.log('cola B', await ev(B, () => !!Menu.q));
  await A.waitForSelector('#agsel:not(.hidden)', { timeout: 20000 }); await B.waitForSelector('#agsel:not(.hidden)', { timeout: 20000 });
  await sleep(700); await A.screenshot({ path: OUT + '_selA.png' }); await B.screenshot({ path: OUT + '_selB.png' });
  await ev(A, () => { AgentSel.hover('marea'); AgentSel.lock(); });
  await ev(B, () => { AgentSel.hover('zenit'); AgentSel.lock(); });
  await sleep(1500); console.log('sel', await ev(A, () => AgentSel.ro.agents.join(',')), '|', await ev(B, () => AgentSel.ro.agents.join(',')));
  for (let i = 0; i < 12; i++) { const a = await ev(A, () => __stryx.G.state + ' t=' + AgentSel.t.toFixed(1) + ' ' + AgentSel.ro.agents.join(',') + ' lk=' + AgentSel.locked + ' goT=' + AgentSel.goT + ' party=' + AgentSel.party); console.log('A sel', a); if (a.startsWith('playing')) break; await sleep(4000); }
  await A.waitForFunction(() => __stryx.G.state === 'playing', null, { timeout: 60000 }); await B.waitForFunction(() => __stryx.G.state === 'playing', null, { timeout: 60000 }).catch(async e => { console.log('B atascado', await ev(B, () => JSON.stringify({ st: __stryx.G.state, role: NM.role, net: AgentSel.net, go: !!AgentSel.netGo, t: AgentSel.t, ag: AgentSel.ro.agents, L: (NET.leader() || {}).n, mt: (NET.leader() || {}).s && NET.leader().s.mt && { id: NET.leader().s.mt.id, go: NET.leader().s.mt.go }, nmid: NM.id, done: NM.done, hid: $('agsel').className }))); throw e; });
  await sleep(2500);
  const st = p => ev(p, () => { const G = __stryx.G; return { role: NM.role, me: Pl.name + '@' + Pl.pos.x.toFixed(1) + ',' + Pl.pos.z.toFixed(1) + ' hp' + Pl.hp + ' cr' + Pl.cr + ' ' + Pl.agent, s1: G.soldiers[1].name + '@' + G.soldiers[1].pos.x.toFixed(1) + ',' + G.soldiers[1].pos.z.toFixed(1) + (G.soldiers[1].remote ? ' remoto' : '') + (G.soldiers[1].puppet ? ' titere' : ''), round: Tac.round, phase: Tac.phase, t: Tac.t.toFixed(1), atk: Tac.atk, sc: Match.scores.join('-'), team: G.soldiers.map(s => s.name.slice(0, 6) + (s.alive ? '' : '✝')).join(' ') }; });
  console.log('A', JSON.stringify(await st(A))); console.log('B', JSON.stringify(await st(B)));
  // el invitado se mueve: el anfitrión lo ve
  await B.bringToFront(); await B.keyboard.down('KeyW'); await sleep(1200); await B.keyboard.up('KeyW'); await sleep(600);
  console.log('mov B', await ev(B, () => Pl.pos.x.toFixed(2) + ',' + Pl.pos.z.toFixed(2)), 'visto en A', await ev(A, () => { const s = __stryx.G.soldiers[1]; return s.pos.x.toFixed(2) + ',' + s.pos.z.toFixed(2); }));
  // compra del invitado
  await ev(B, () => { Pl.cr = Math.max(Pl.cr, 800); Tac.buyWeapon(Pl, 'silbido'); Tac.buyArmor(Pl, 'light'); }); await sleep(900);
  console.log('compra', await ev(B, () => Pl.sec + ' cr' + Pl.cr + ' ar' + Pl.armor), '| en A', await ev(A, () => { const s = __stryx.G.soldiers[1]; return s.sec + ' cr' + s.cr + ' ar' + s.armor; }));
  // habilidad del invitado (E gratuita)
  const ab0 = await ev(A, () => { window.__casts = []; const rc = NM.replayCast; NM.replayCast = function (s, k) { window.__casts.push(s.name + ':' + k); return rc.apply(this, arguments); }; return 0; });
  await ev(B, () => { Tac.phase = 'live'; const k = D.agentById[Pl.agent].ab.find(a => a.key === 'E') ? 'E' : 'Q'; Pl.ch[k] = 2; return Abil.use(Pl, k); });
  await sleep(1500);
  console.log('habilidad en A:', await ev(A, () => window.__casts.join(',') + ' proj=' + Abil.proj.length));
  // fin de la fase de compra en el anfitrión
  await A.bringToFront(); await ev(A, () => { Tac.t = 0.05; }); await sleep(1200);
  console.log('fase', await ev(A, () => Tac.phase + ' sn' + NM.sn), await ev(B, () => Tac.phase + ' visto' + NM.lastN));
  await B.screenshot({ path: OUT + '_juegoB.png' }); await A.screenshot({ path: OUT + '_juegoA.png' });
  // el anfitrión dispara: el invitado ve el fogonazo
  const ls0 = await ev(B, () => __stryx.G.soldiers[1].lastShotT || 0); await ev(A, () => { VM.fire('ar'); VM.fire('ar'); }); await B.waitForFunction(l => (__stryx.G.soldiers[1].lastShotT || 0) !== l, ls0, { timeout: 15000 }).catch(() => {});
  console.log('disparo de A visto en B', await ev(B, l => (__stryx.G.soldiers[1].lastShotT || 0) !== l, ls0));
  // el invitado dispara a un enemigo (daño en el anfitrión)
  const r1 = await ev(B, () => { const e = __stryx.G.soldiers.find(s => s.team !== Pl.team && s.alive); Combat.damage(e, 160, Pl, { head: true, wid: 'kestrel', dist: 10 }); return e.name; });
  await B.waitForFunction(() => Pl.kills > 0, null, { timeout: 15000 }).catch(() => {});
  console.log('baja de B a', r1, '| A:', await ev(A, n => { const s = __stryx.G.soldiers.find(x => x.name === n); return (s.alive ? 'vivo ' + s.hp : 'muerto') + ' bajas remoto=' + __stryx.G.soldiers[1].kills; }, r1), '| B:', await ev(B, n => { const s = __stryx.G.soldiers.find(x => x.name === n); return (s.alive ? 'vivo' : 'muerto') + ' mis bajas=' + Pl.kills + ' feed=' + document.querySelectorAll('#feed .fr').length; }, r1));
  // un bot enemigo hiere al invitado
  await ev(A, () => { const G = __stryx.G, e = G.soldiers.find(s => s.team !== Pl.team && s.alive); Combat.damage(G.soldiers[1], 30, e, { wid: 'kestrel', dist: 12 }); });
  await sleep(900); console.log('vida B', await ev(B, () => Pl.hp + ' ar' + Pl.armor), 'en A', await ev(A, () => __stryx.G.soldiers[1].hp));
  // el anfitrión gana la ronda
  await ev(A, () => { for (const e of __stryx.G.soldiers.filter(s => s.team !== Pl.team && s.alive)) Combat.damage(e, 999, Pl, { wid: 'kestrel', dist: 5 }); });
  await sleep(1500); console.log('ronda', JSON.stringify(await st(A)), JSON.stringify(await st(B)));
  await ev(A, () => { Tac.t = 0.05; }); await sleep(2500);
  console.log('ronda 2', JSON.stringify(await st(A)), JSON.stringify(await st(B)));
  await B.screenshot({ path: OUT + '_r2B.png' });
  // el anfitrión abandona: el invitado vuelve al menú
  await ev(A, () => Game.quit()); await sleep(2500);
  console.log('tras salir', await ev(B, () => __stryx.G.state + ' rol=' + NM.role), await ev(A, () => __stryx.G.state));
  await B.screenshot({ path: OUT + '_finB.png' });
  console.log('errors', errs); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
