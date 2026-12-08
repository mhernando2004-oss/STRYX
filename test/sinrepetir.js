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
  await A.waitForSelector('#agsel:not(.hidden)', { timeout: 20000 }); await B.waitForSelector('#agsel:not(.hidden)', { timeout: 20000 }); await sleep(800);
  const toastOf = p => ev(p, () => (document.getElementById('toast') || {}).textContent || '');
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLO') + ' ' + m); if (!c) errs++; };
  // 1) el líder confirma primero y el invitado intenta el mismo justo después → al invitado se le rechaza y se le avisa
  await ev(A, () => { AgentSel.hover('ascua'); AgentSel.lock(); });
  await ev(B, () => { AgentSel.locked = false; AgentSel.sel = 'ascua'; AgentSel.lock(); });
  await sleep(1800);
  let a = await ev(A, () => ({ ag: AgentSel.ro.agents.slice(0, 5), lk: AgentSel.locked })), b = await ev(B, () => ({ ag: AgentSel.ro.agents.slice(0, 5), lk: AgentSel.locked, sel: AgentSel.sel }));
  const tb = await toastOf(B); console.log('1)', JSON.stringify(a), JSON.stringify(b), '| aviso invitado:', tb);
  ok(a.lk && a.ag[0] === 'ascua' && !b.lk && b.ag[1] === 'ascua' && /antes que tú/.test(tb), 'gana el primero que llega al líder y al otro se le avisa');
  // 2) el invitado confirma otro; en el líder la casilla sale bloqueada con su nombre y no se puede usar
  await ev(B, () => { AgentSel.hover('marea'); AgentSel.lock(); }); await sleep(1500);
  const tile = await ev(A, () => { AgentSel.render(true); const t = document.querySelector('.as-tile[data-id="marea"]'); return t ? t.className + ' ' + (t.querySelector('.as-tk') || {}).textContent : 'sin casilla'; });
  ok(/tk/.test(tile) && /Amigo/.test(tile), 'el líder ve la casilla en gris con candado y "Amigo": ' + tile);
  const tl = await ev(B, () => { AgentSel.render(true); const t = document.querySelector('.as-tile[data-id="ascua"]'); return t ? t.className + ' ' + (t.querySelector('.as-tk') || {}).textContent : ''; });
  ok(/tk/.test(tl) && /Kaiser/.test(tl), 'el invitado ve "ascua" bloqueada con "Kaiser": ' + tl);
  // 3) se juega: ningún equipo repite
  for (let i = 0; i < 30; i++) { if (await ev(A, () => __stryx.G.state === 'playing')) break; await ev(A, () => { AgentSel.t = Math.min(AgentSel.t, 0.5); }); await sleep(2000); }
  const fin = await ev(A, () => { const S = __stryx.G.soldiers, t0 = S.filter(s => s.team === 0).map(s => s.agent), t1 = S.filter(s => s.team === 1).map(s => s.agent); return { t0, t1 }; });
  console.log('2)', JSON.stringify(fin));
  ok(new Set(fin.t0).size === fin.t0.length && new Set(fin.t1).size === fin.t1.length, 'en la partida ningún equipo repite patrocinador');
  console.log('errors', errs); await browser.close(); process.exit(errs ? 1 : 0);
})();
