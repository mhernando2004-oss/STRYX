// Capturas de ambiente en los mapas tácticos (calidad media y alta).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '..', 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
  for (const spec of (process.argv[2] || 'linterna:1:0:20:0,darsena:1:-30:-20:0,cuspide:2:-30:-15:0').split(',')) {
    const [map, q, cx, cz, yaw] = spec.split(':');
    await page.evaluate(({ map, q, cx, cz, yaw }) => { const { G, Pl, Game, P } = __stryx; P.settings.quality = +q; P.settings.shadows = -1; P.settings.post = -1; Game.applyQuality(); G.noLock = true; P.sel.mode = 'unrated'; Game.nextMap = map; Tac.roster = null; Game.deploy(); G.state = 'playing';
      for (let i = 0; i < 60 * 31; i++) Game.step(1 / 60); const m = Match.map, x = (+cx + 0.5) * m.cell - m.size[0] / 2, z = (+cz + 0.5) * m.cell - m.size[1] / 2; Pl.pos.x = x; Pl.pos.z = z; Pl.yaw = +yaw; Pl.pitch = 0; Pl.alive = true; G.state = 'paused'; G.state = 'playing'; Game.step = () => {}; }, { map, q, cx, cz, yaw });
    await page.waitForTimeout(4000); await page.screenshot({ timeout: 90000, path: `/tmp/shots/look_${map}_${q}.png` }); console.log('ok', spec);
  }
  await browser.close();
})();
