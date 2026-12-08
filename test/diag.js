const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('file:')) return r.continue(); return r.abort(); });
  await page.goto('file://' + path.join(root, 'dist/index.html')); await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const { G, Pl, Game, FX } = __stryx, P = __stryx.P; Game.frame = () => {};
    G.noLock = true; P.sel.mode = 'tdm'; P.sel.map = 'astillero'; Game.deploy(); HUD.countdown(null); G.state = 'playing';
    for (const s of G.soldiers) if (!s.isPlayer) { s.alive = false; s.mesh.visible = false; s.respawnT = 999; }
    Pl.pos.x = -31; Pl.pos.z = 0; Pl.yaw = Math.PI / 2; Pl.pitch = 0.0; // mirando a la pared oeste
    Input.lmb = true; for (let i = 0; i < 20; i++) Game.step(1 / 60); Input.lmb = false; for (let i = 0; i < 30; i++) Game.step(1 / 60);
    for (let i = 0; i < 3; i++) Game.render(1 / 60);
    const vis = FX.decals.filter(d => d.visible).length, d0 = FX.decals.find(d => d.visible);
    return { vis, pos: d0 && d0.position.toArray().map(v => +v.toFixed(2)), mat: d0 && { tr: d0.material.transparent, map: !!d0.material.map } };
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'diag_wall.png') });
  await page.evaluate(() => { const { Pl, Game } = __stryx; Pl.pos.x = 0; Pl.pos.z = 21; Pl.yaw = 0; Pl.pitch = 0.25; for (let i = 0; i < 3; i++) Game.render(1 / 60); });
  await page.screenshot({ path: path.join(__dirname, 'shots', 'diag_sky.png') });
  await browser.close();
})();
