const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
const V = { astillero: [-31, 20, 4.2, -0.8, -0.15], zoco: [-27, -19, 3.8, -2.3, -0.13], refineria: [27, 21, 4, 0.85, -0.14] };
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  await page.evaluate(() => { const { Game } = __stryx; Game.frame = () => {}; __stryx.P.settings.quality = 2; Game.applyQuality(); });
  for (const id in V) {
    await page.evaluate(([id, v]) => { const { G, Pl, Game } = __stryx, P = __stryx.P; G.noLock = true; P.sel.mode = 'tdm'; P.sel.map = id; Game.deploy(); HUD.countdown(null); G.state = 'playing'; for (let i = 0; i < 200; i++) Game.step(1 / 60); Pl.pos.x = v[0]; Pl.pos.z = v[1]; Pl.pos.y = v[2] - 1.62; Pl.yaw = v[3]; Pl.pitch = v[4]; Pl.alive = false; Pl.eyeH = 1.62; Pl.roll = 0; G.state = 'ended'; document.getElementById('hud').style.display = 'none'; for (let i = 0; i < 3; i++) Game.render(1 / 60); }, [id, V[id]]);
    await page.screenshot({ path: `/home/claude/assets/out/thumbs/map_${id}.png` });
  }
  await browser.close();
})();
