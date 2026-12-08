// Mide llamadas de dibujo, triángulos y tiempo de CPU por fotograma en una vista típica.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  for (const map of (process.argv[2] || 'astillero,zoco,refineria').split(',')) {
    const r = await page.evaluate((map) => {
      const { G, Pl, Game, Match } = __stryx, P = __stryx.P; Game.frame = () => {}; P.settings.quality = 2; Game.applyQuality();
      if (G.state !== 'menu') Menu.show(); G.noLock = true; P.sel.mode = 'tdm'; P.sel.map = map; Game.deploy(); HUD.countdown(null); G.state = 'playing';
      for (let i = 0; i < 120; i++) Game.step(1 / 60);
      Pl.pos.x = 0; Pl.pos.z = Match.map.size[1] / 2 - 3; Pl.yaw = 0; Pl.pitch = -0.05;
      const info = Game.renderer.info; info.autoReset = false;
      Game.render(1 / 60); Game.render(1 / 60); info.reset(); Game.render(1 / 60);
      const calls = info.render.calls, tris = info.render.triangles; let n = 0; G.scene.traverse(o => { if (o.isMesh && o.visible) n++; });
      const t0 = performance.now(); for (let i = 0; i < 5; i++) Game.render(1 / 60); const rms = (performance.now() - t0) / 5;
      const t1 = performance.now(); for (let i = 0; i < 60; i++) Game.step(1 / 60); const sms = (performance.now() - t1) / 60;
      info.autoReset = true;
      return { map, calls, tris, meshes: n, renderMs: +rms.toFixed(1), stepMs: +sms.toFixed(2), geoms: info.memory.geometries, tex: info.memory.textures, programs: info.programs.length };
    }, map);
    console.log(JSON.stringify(r));
  }
  await browser.close();
})();
