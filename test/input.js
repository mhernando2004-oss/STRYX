const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 520 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack||'').split('\n').slice(0,5).join('\n')); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html');
  await page.waitForTimeout(400);
  const st = () => page.evaluate(() => ({ state: __stryx.G.state, locked: !!document.pointerLockElement, noLock: __stryx.G.noLock, x: +__stryx.Pl.pos.x.toFixed(2), z: +__stryx.Pl.pos.z.toFixed(2), yaw: +__stryx.Pl.yaw.toFixed(2), ammo: __stryx.Pl.slots[0] && __stryx.Pl.slots[__stryx.Pl.cur].ammo, cur: __stryx.Pl.cur, pauseShown: !document.getElementById('pause').classList.contains('hidden') }));
  await page.evaluate(() => { __stryx.P.settings.quality = 0; __stryx.Game.applyQuality(); });
  await page.click('[data-act="deploy"]');
  await page.waitForTimeout(1000); console.log('after deploy', JSON.stringify(await st()));
  await page.waitForFunction(() => __stryx.G.state === 'playing', null, { timeout: 90000 }); await page.waitForTimeout(500); console.log('after countdown', JSON.stringify(await st()));
  // si quedó en pausa por no poder capturar el ratón, pulsar CONTINUAR varias veces
  for (let i = 0; i < 5; i++) { const s = await st(); if (s.state !== 'paused') break; await page.click('[data-act="resume"]'); await page.waitForTimeout(1700); console.log('resume try', i, JSON.stringify(await st())); }
  await page.mouse.move(450, 260); await page.keyboard.down('KeyW'); await page.waitForTimeout(1200); await page.keyboard.up('KeyW');
  console.log('after W', JSON.stringify(await st()));
  await page.mouse.move(520, 250, { steps: 4 }); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  console.log('after fire', JSON.stringify(await st()));
  await page.keyboard.press('KeyR'); await page.waitForTimeout(2600); console.log('after reload', JSON.stringify(await st()));
  await page.keyboard.press('Digit2'); await page.waitForTimeout(600); console.log('after swap', JSON.stringify(await st()));
  await page.keyboard.press('KeyG'); await page.keyboard.press('KeyF'); await page.keyboard.down('Tab'); await page.waitForTimeout(300);
  console.log('sb shown', await page.evaluate(() => !document.getElementById('sb').classList.contains('hidden'))); await page.keyboard.up('Tab');
  await page.keyboard.press('KeyP'); await page.waitForTimeout(500); console.log('after esc', JSON.stringify(await st()));
  const s2 = await st(); if (s2.state === 'paused') { await page.click('[data-act="quit"]'); await page.waitForTimeout(300); console.log('after quit', JSON.stringify(await st())); }
  await page.click('#tabs [data-id="shop"]'); await page.evaluate(() => { __stryx.P.credits = 5000; }); await page.click('[data-act="crate"]'); await page.waitForTimeout(1100);
  await page.screenshot({ path: path.join(__dirname, 'shots', '40_crate.png') }); await page.click('[data-act="closerv"]');
  await page.click('[data-act="buy"]'); await page.waitForTimeout(200); await page.screenshot({ path: path.join(__dirname, 'shots', '41_shop.png') });
  await page.click('#tabs [data-id="cls"]'); await page.waitForTimeout(200); await page.screenshot({ path: path.join(__dirname, 'shots', '42_cls.png') });
  console.log('owned', await page.evaluate(() => JSON.stringify(__stryx.P.owned)), 'credits', await page.evaluate(() => __stryx.P.credits));
  console.log('saved?', await page.evaluate(() => { try { return (localStorage.getItem('stryx_profile_v1') || '').length; } catch (e) { return 'no-ls'; } }));
  console.log('errors', errs);
  await browser.close();
})();
