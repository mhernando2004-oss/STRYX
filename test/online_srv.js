// Partida en grupo contra el servidor propio (wrangler dev en 127.0.0.1:8787): enlace de invitación, mismo equipo,
// partida ejecutada por el Durable Object, movimiento, compras, impacto tramposo rechazado, corte de conexión y recarga.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '..', 'node_modules/three/build/three.min.js'), 'utf8');
const URLB = process.env.URLB || 'http://127.0.0.1:8787/';
const OUT = process.env.OUT || '/tmp/srv';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  let errs = 0;
  const open = async (name, q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage();
    page.on('pageerror', e => { errs++; console.log(name, 'PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 3).join(' | ')); });
    page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/ERR_FAILED|ERR_CONNECTION_REFUSED|WebSocket/.test(t)) { errs++; console.log(name, 'CONSOLE', t.slice(0, 200)); } if (m.type() === 'warning' && /red|orden|estado|suceso|servidor/.test(t)) console.log(name, 'WARN', t.slice(0, 300)); });
    await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1') || u.startsWith('ws://127.0.0.1')) return r.continue(); return r.abort(); });
    await page.goto(URLB + (q || '')); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
    await page.evaluate(n => { const P = __stryx.P; P.name = n; P.settings.quality = 0; __stryx.Game.applyQuality(); __stryx.G.noLock = true; Menu.render(); }, name);
    return page;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const A = await open('Kaiser');
  await A.waitForFunction(() => NET.srv && NET.room && NET.room.connected(), null, { timeout: 20000 });
  const code = await ev(A, () => NET.partyCode()), link = await ev(A, () => NET.link());
  console.log('A conectado al servidor', code, link);
  const B = await open('Amigo', '?grupo=' + code);
  await A.waitForFunction(() => NET.members().length === 1, null, { timeout: 25000 });
  console.log('grupo', await ev(A, () => NET.members().map(m => m.n).join(',') + ' lider=' + NET.isLead()), '|', await ev(B, () => 'pt=' + NET.pt + ' de ' + (NET.leader() || {}).n));
  await ev(A, () => { P.sel.mode = 'unrated'; Menu.find(); });
  await A.waitForSelector('#agsel:not(.hidden)', { timeout: 30000 }); await B.waitForSelector('#agsel:not(.hidden)', { timeout: 30000 });
  console.log('nombres', await ev(B, () => AgentSel.ro.names.join('/')));
  await ev(A, () => { AgentSel.hover('marea'); AgentSel.lock(); }); await ev(B, () => { AgentSel.hover('zenit'); AgentSel.lock(); });
  await A.waitForFunction(() => __stryx.G.state === 'playing', null, { timeout: 60000 }); await B.waitForFunction(() => __stryx.G.state === 'playing', null, { timeout: 60000 });
  await sleep(2500);
  const st = p => ev(p, () => { const G = __stryx.G; return { rol: NM.role, srv: NM.srvMode, host: NM.hostPeer, gi: NM.gi, n: NM.lastN, eq: Pl.team, me: Pl.name + ' ' + Pl.agent + ' hp' + Pl.hp + ' cr' + Pl.cr, ronda: Tac.round, fase: Tac.phase, t: Tac.t.toFixed(1), sc: Match.scores.join('-'), otros: G.soldiers.slice(0, 3).map(s => s.name + '(' + s.team + ')').join(' ') }; });
  console.log('A', JSON.stringify(await st(A))); console.log('B', JSON.stringify(await st(B)));
  await A.screenshot({ path: OUT + '_A.png' }); await B.screenshot({ path: OUT + '_B.png' });
  // B se mueve: A lo ve (interpolado)
  const p0 = await ev(A, () => { const s = __stryx.G.soldiers[1]; return [s.pos.x, s.pos.z]; });
  await B.bringToFront(); await B.keyboard.down('KeyW'); await sleep(1200); await B.keyboard.up('KeyW'); await sleep(700);
  console.log('mov B', await ev(B, () => Pl.pos.x.toFixed(2) + ',' + Pl.pos.z.toFixed(2)), 'visto en A', await ev(A, () => { const s = __stryx.G.soldiers[1]; return s.pos.x.toFixed(2) + ',' + s.pos.z.toFixed(2); }), 'antes', p0.map(v => v.toFixed(2)).join(','));
  // B compra: el servidor descuenta los créditos
  const cr0 = await ev(B, () => Pl.cr);
  await ev(B, () => { Tac.buyWeapon(Pl, 'silbido'); }); await sleep(1200);
  console.log('compra B', cr0, '→', await ev(B, () => Pl.sec + ' cr' + Pl.cr), '| A ve', await ev(A, () => { const s = __stryx.G.soldiers[1]; return s.sec + ' cr' + s.cr; }));
  // B intenta un impacto imposible (999 de daño a un enemigo que no ve): el servidor lo rechaza
  const vic = await ev(B, () => { const e = __stryx.G.soldiers.find(s => s.team !== Pl.team && s.alive); Combat.damage(e, 999, Pl, { head: true, wid: 'silbido', dist: 3 }); return e.name; });
  await sleep(1800);
  console.log('trampa contra', vic, '→ A:', await ev(A, n => { const s = __stryx.G.soldiers.find(x => x.name === n); return s.alive ? 'vivo ' + s.hp : 'MUERTO'; }, vic), '| B:', await ev(B, n => { const s = __stryx.G.soldiers.find(x => x.name === n); return s.alive ? 'vivo ' + s.hp : 'MUERTO'; }, vic));
  // B intenta teletransportarse a la otra punta: el servidor le devuelve a su sitio
  const tp0 = await ev(B, () => { const x = Pl.pos.x, z = Pl.pos.z; Pl.pos.x += 30; return [x, z]; }); await sleep(1500);
  console.log('teletransporte B', tp0.map(v => v.toFixed(1)).join(','), '→', await ev(B, () => Pl.pos.x.toFixed(1) + ',' + Pl.pos.z.toFixed(1)));
  // se corta la conexión de B con la partida: se reconecta sola y sigue recibiendo el estado
  const n0 = await ev(B, () => NM.lastN); await ev(B, () => NM.ch.cortar()); await sleep(3500);
  console.log('tras el corte B', n0, '→', await ev(B, () => NM.lastN + ' conectado=' + NM.ch.estado().conectado + ' caídas=' + NM.ch.estado().caidas + ' estado=' + __stryx.G.state));
  // pasa la fase de compra en el servidor (ya no se puede forzar desde un cliente): esperamos
  await A.waitForFunction(() => Tac.phase !== 'buy', null, { timeout: 40000 }).catch(() => {});
  await sleep(4000);
  console.log('A', JSON.stringify(await st(A))); console.log('B', JSON.stringify(await st(B)));
  // B recarga la página en mitad de la partida: vuelve a ella
  const tr0 = Date.now(); await B.reload(); await B.waitForFunction(() => window.__stryx && (__stryx.G.state === 'menu' || __stryx.G.state === 'playing'), null, { timeout: 120000 }); console.log('B cargada en', ((Date.now() - tr0) / 1000).toFixed(1), 's');
  await B.evaluate(() => { __stryx.G.noLock = true; });
  await B.waitForFunction(() => __stryx.G.state === 'playing' && NM.srvMode && NM.lastN > 0, null, { timeout: 90000 }).catch(() => {});
  console.log('B de vuelta en', ((Date.now() - tr0) / 1000).toFixed(1), 's');
  await sleep(2000); console.log('B tras recargar', JSON.stringify(await st(B)));
  await B.screenshot({ path: OUT + '_B_vuelve.png' });
  // el líder abandona: la partida sigue en el servidor para B
  await ev(A, () => Game.quit()); await sleep(3000);
  const nB = await ev(B, () => NM.lastN); await sleep(1500);
  console.log('líder fuera: A', await ev(A, () => __stryx.G.state), '| B sigue', await ev(B, () => __stryx.G.state + ' n ' + NM.lastN), 'antes', nB);
  console.log('errors', errs); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
