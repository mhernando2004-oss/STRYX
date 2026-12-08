// Rendimiento en los mapas tácticos a calidad media y alta: llamadas de dibujo, triángulos y tiempos.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  const t0 = Date.now(); await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 }); console.log('lobby en', Date.now() - t0, 'ms (swiftshader, servidor local)');
  for (const spec of (process.argv[2] || 'linterna:1,darsena:1,cuspide:1,linterna:2,cuspide:2').split(',')) {
    const [map, q] = spec.split(':');
    const r = await page.evaluate(({ map, q }) => {
      const { G, Pl, Game, Match } = __stryx, P = __stryx.P; Game.frame = () => {}; P.settings.quality = +q; P.settings.shadows = -1; P.settings.post = -1; Game.applyQuality();
      if (G.state !== 'menu') Menu.show(); G.noLock = true; P.sel.mode = 'unrated'; Game.nextMap = map; Tac.roster = null; Game.deploy(); G.state = 'playing';
      for (let i = 0; i < 60 * 32; i++) Game.step(1 / 60);
      const views = [[0, 18, 0], [0, -14, Math.PI], [-20, 0, -1.57], [20, 0, 1.57], [0, 0, 0]]; let calls = 0, tris = 0;
      const info = Game.renderer.info; info.autoReset = false;
      for (const [x, z, yaw] of views) { const f = World.freeNear(x, z); Pl.pos.x = f[0]; Pl.pos.z = f[1]; Pl.yaw = yaw; Pl.pitch = -0.03; Game.render(1 / 60); info.reset(); Game.render(1 / 60); calls = Math.max(calls, info.render.calls); tris = Math.max(tris, info.render.triangles); }
      const t0 = performance.now(); for (let i = 0; i < 5; i++) Game.render(1 / 60); const rms = (performance.now() - t0) / 5;
      const t1 = performance.now(); for (let i = 0; i < 120; i++) Game.step(1 / 60); const sms = (performance.now() - t1) / 120;
      info.autoReset = true; const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1;
      return { map, q, maxCalls: calls, maxTris: tris, renderMs: +rms.toFixed(1), stepMs: +sms.toFixed(2), geoms: info.memory.geometries, tex: info.memory.textures, programs: info.programs.length, heapMB: mem, boxes: World.boxes.length };
    }, { map, q });
    console.log(JSON.stringify(r));
  }
  await browser.close();
})();
