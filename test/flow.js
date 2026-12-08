// Flujo real con clics: lobby → buscar → elegir operativo → confirmar → partida → comprar → pausa → abandonar.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '..', 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
  await page.evaluate(() => { __stryx.P.settings.quality = 0; __stryx.Game.applyQuality(); });
  await page.click('.frb'); await page.waitForTimeout(300); console.log('panel grupo', await page.evaluate(() => document.querySelector('#lsoc .cpy b').textContent + ' conectados=' + NET.online().length));
  await page.fill('#chatin', 'hola equipo'); await page.press('#chatin', 'Enter');
  await page.click('.frb'); await page.click('.lb-go'); await page.waitForSelector('#agsel:not(.hidden)', { timeout: 20000 }); console.log('agent select');
  await page.click('.as-tile[data-id="marea"]'); await page.click('.lockin'); console.log('locked', await page.evaluate(() => AgentSel.locked));
  await page.waitForFunction(() => __stryx.G.state === 'playing' || __stryx.G.state === 'paused', null, { timeout: 60000 });
  await page.waitForTimeout(1500); console.log('state', await page.evaluate(() => __stryx.G.state + ' ' + Tac.phase + ' agent=' + __stryx.Pl.agent + ' map=' + __stryx.Match.map.id + ' names=' + Tac.roster.names.slice(0, 5).join('/')));
  await page.screenshot({ path: '/tmp/shots/flow1.png' });
  if (await page.evaluate(() => __stryx.G.state) === 'paused') { await page.click('[data-act="resume"]'); await page.waitForTimeout(500); }
  await page.evaluate(() => { __stryx.G.noLock = true; if (__stryx.G.state === 'paused') __stryx.Game.unpause(); });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(400); console.log('buy open', await page.evaluate(() => HUD.buyOpen));
  await page.click('.bw2[data-id="silbido"]'); await page.click('.bab[data-id="light"]'); console.log('bought', await page.evaluate(() => __stryx.Pl.sec + ' armor=' + __stryx.Pl.armor + ' cr=' + __stryx.Pl.cr));
  await page.keyboard.press('KeyB'); await page.waitForTimeout(300);
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1500); await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE'); await page.keyboard.press('KeyY'); await page.keyboard.down('Tab'); await page.waitForTimeout(400); await page.screenshot({ path: '/tmp/shots/flow2.png' }); await page.keyboard.up('Tab');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); console.log('menú de partida', await page.evaluate(() => __stryx.G.state + ' abierto=' + IGM.open));
  await page.click('[data-act="igview"][data-id="set"]'); await page.waitForTimeout(300); await page.click('[data-act="igtab"][data-id="video"]'); await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.click('[data-act="igview"][data-id="quit"]'); await page.waitForTimeout(300);
  await page.click('[data-act="igquitok"]'); await page.waitForTimeout(800); console.log('after quit', await page.evaluate(() => __stryx.G.state + ' tab=' + Menu.tab));
  await page.screenshot({ path: '/tmp/shots/flow3.png' });
  console.log('errors', errs); await browser.close();
})();
