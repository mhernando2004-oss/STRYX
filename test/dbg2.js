const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('file:')) return r.continue(); return r.abort(); });
  await page.goto('file://' + path.join(root, 'dist/index.html')); await page.waitForTimeout(500);
  for (const mode of ['ffa', 'zom']) {
    const r = await page.evaluate((mode) => {
      const { G, Pl, Match, Game } = __stryx, P = __stryx.P; Game.frame = () => {};
      if (G.state !== 'menu') Menu.show();
      G.noLock = true; P.sel.mode = mode; P.sel.map = 'astillero'; Game.deploy(); HUD.countdown(null); G.state = 'playing';
      const log = []; const s0 = P.stats.shots;
      for (let i = 0; i < 600; i++) {
        let best = null, bd = 1e9; for (const e of G.soldiers) { if (!e.alive || e.team === Pl.team) continue; const d = Math.hypot(e.pos.x - Pl.pos.x, e.pos.z - Pl.pos.z); if (d < bd && World.visible(Pl.pos.x, 1.6, Pl.pos.z, e.pos.x, 1.2, e.pos.z)) { bd = d; best = e; } }
        if (best) { const dx = best.pos.x - Pl.pos.x, dz = best.pos.z - Pl.pos.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = Math.atan2(1.3 - Pl.eyeH, Math.hypot(dx, dz)); Input.lmb = true; Input.lmbP = true; }
        else { Input.lmb = false; Input.keys.KeyW = true; }
        Game.step(1 / 30);
        if (i % 60 === 0) log.push({ i, best: !!best, bd: +bd.toFixed(1), alive: Pl.alive, ammo: Pl.slot().ammo, shots: P.stats.shots - s0, hits: P.stats.hits, sprint: Pl.sprint, so: +Pl.sprintOut.toFixed(2), reload: +Pl.reloadT.toFixed(2), swap: +Pl.swapT.toFixed(2), wave: Match.wave, zb: +Match.zBreak.toFixed(1), zalive: G.soldiers.filter(s => s.zombie && s.alive).length });
      }
      return log;
    }, mode);
    console.log(mode, JSON.stringify(r));
  }
  await browser.close();
})();
