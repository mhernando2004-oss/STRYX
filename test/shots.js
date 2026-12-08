// Capturas de las pantallas nuevas: lobby, páginas, selección de operativo, partida, compra y resultados.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '..', 'node_modules/three/build/three.min.js'), 'utf8');
const only = (process.argv[2] || '').split(',').filter(Boolean);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
  const out = '/tmp/shots'; fs.mkdirSync(out, { recursive: true });
  const shot = async (n, fn, wait, arg) => { if (only.length && !only.includes(n)) return; await page.evaluate(fn, arg); await page.waitForTimeout(wait || 600); await page.screenshot({ path: `${out}/${n}.png` }); console.log('shot', n); };
  await page.evaluate(() => { const P = __stryx.P; P.tac.party = [0, 2]; P.tac.chat = [{ w: 'Nébula', t: '¿una más?' }, { w: P.name, t: 'dale', me: true }]; P.settings.quality = 1; __stryx.Game.applyQuality(); });
  await shot('home', () => { Menu.go('home'); });
  await shot('queue', () => { Menu.find(); Menu.q.need = 99; });
  await shot('play', () => { Menu.q = null; Menu.go('play'); });
  await shot('prog', () => Menu.go('prog'));
  await shot('prof', () => Menu.go('prof'));
  await shot('coll', () => { Menu.csub = 'arm'; Menu.go('coll'); }, 1200);
  await shot('cards', () => { Menu.csub = 'cards'; Menu.go('coll'); });
  await shot('shop', () => Menu.go('shop'));
  await shot('set', () => Menu.go('set'));
  await shot('agsel', () => { __stryx.P.sel.mode = 'unrated'; AgentSel.open(); AgentSel.hover('niebla'); }, 2500);
  await shot('present', () => { AgentSel.lock(); for (let i = 1; i < 10; i++) if (!AgentSel.ro.agents[i]) AgentSel.ro.agents[i] = D.agents[i].id; Game.deploy = () => {}; AgentSel.present(); }, 1500);
  await page.evaluate(() => { location.reload(); });
  await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
  for (const [n, mode, map] of [['match_linterna', 'unrated', 'linterna'], ['match_darsena', 'unrated', 'darsena'], ['match_cuspide', 'comp', 'cuspide']]) {
    await shot(n, ({ mode, map }) => { const { G, Pl, Game, P } = __stryx; P.settings.quality = 1; Game.applyQuality(); G.noLock = true; P.sel.mode = mode; Game.nextMap = map; Tac.roster = null; Game.deploy(); G.state = 'playing'; for (let i = 0; i < 30 * 4; i++) Game.step(1 / 30); }, 2500, { mode, map });
  }
  await shot('buy', () => { const { G, Pl } = __stryx; HUD.buyMenu(true); }, 800);
  await shot('live', () => { const { G, Pl, Game } = __stryx; HUD.buyMenu(false); for (let i = 0; i < 30 * 30; i++) Game.step(1 / 30); Pl.yaw = 0; Pl.pitch = -0.02; HUD.scoreboard(false); }, 1500);
  await shot('sb', () => { HUD.scoreboard(true); }, 600);
  await shot('enemy', () => { const { G, Pl, Game } = __stryx; HUD.scoreboard(false); const e = G.soldiers.find(s => s.team !== Pl.team && s.alive); if (e) { Pl.pos.x = e.pos.x; Pl.pos.z = e.pos.z + 5; Pl.yaw = 0; Pl.pitch = -0.05; if (!World.free(Pl.pos.x, Pl.pos.z, 0.4)) { const f = World.freeNear(Pl.pos.x, Pl.pos.z); Pl.pos.x = f[0]; Pl.pos.z = f[1]; } Pl.yaw = Math.atan2(-(e.pos.x - Pl.pos.x), -(e.pos.z - Pl.pos.z)); G.soldiers.forEach(s => { s.stunT = 99; }); } }, 1500);
  await shot('abil', () => { const { G, Pl, Game } = __stryx; Abil.smoke(Pl.pos.x - Math.sin(Pl.yaw) * 8, Pl.pos.z - Math.cos(Pl.yaw) * 8, 4.6, 15, Pl); Abil.wall(Pl.pos.x - Math.sin(Pl.yaw) * 5 + 4, Pl.pos.z - Math.cos(Pl.yaw) * 5, Pl.yaw, 8, 15, Pl); Abil.fire(Pl.pos.x - Math.sin(Pl.yaw) * 4, Pl.pos.z - Math.cos(Pl.yaw) * 4, Pl); for (let i = 0; i < 20; i++) Game.step(1 / 30); }, 1500);
  await shot('round', () => { Tac.endRound(Pl.team, 'elim'); }, 900);
  await shot('results', () => { Tac.finish(); }, 1500);
  console.log('errors', errs); await browser.close();
})();
