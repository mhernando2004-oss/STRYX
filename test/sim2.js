// Simula partidas completas de todos los modos con un "jugador" automático.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
const list = (process.argv[2] || 'tdm:astillero,dom:zoco,ffa:refineria,kc:refineria,gun:astillero,zom:zoco,zom:refineria').split(',');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 5).join('\n')); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  await page.evaluate(() => { __stryx.Game.frame = () => {}; __stryx.P.settings.quality = 0; __stryx.Game.applyQuality(); });
  for (const spec of list) {
    const [mode, map] = spec.split(':');
    const r = await page.evaluate(({ mode, map }) => {
      const { G, Pl, Match, Game } = __stryx, P = __stryx.P;
      if (G.state !== 'menu') Menu.show();
      G.noLock = true; P.sel.mode = mode; P.sel.map = map; P.settings.diff = 1; Game.deploy(); HUD.countdown(null); G.state = 'playing';
      const dt = 1 / 30; let steps = 0, bought = 0, maxSp = 0, stuckOn = 0, minY = 0, maxY = 0; const t0 = performance.now();
      for (let t = 0; t < 900 && !Match.over; t += dt) {
        if (Pl.alive) {
          let best = null, bd = 1e9; for (const e of G.soldiers) { if (!e.alive || e.team === Pl.team) continue; const d = Math.hypot(e.pos.x - Pl.pos.x, e.pos.z - Pl.pos.z); if (d < bd && World.visible(Pl.pos.x, 1.6, Pl.pos.z, e.pos.x, 1.2, e.pos.z)) { bd = d; best = e; } }
          Input.keys.KeyW = !best || (mode === 'zom' && bd > 6); Input.keys.KeyS = mode === 'zom' && best && bd < 3; Input.keys.ShiftLeft = !best && (steps % 200 < 120); if (steps % 70 === 0) Input.jumpP = true;
          if (best) { const dx = best.pos.x - Pl.pos.x, dz = best.pos.z - Pl.pos.z; Pl.yaw = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 0.03; Pl.pitch = Math.atan2(1.3 - Pl.eyeH, Math.hypot(dx, dz)); Input.lmb = true; Input.rmb = bd > 8; if (steps % 3 === 0) Input.lmbP = true; }
          else { Input.lmb = false; Input.rmb = false; if (steps % 150 === 0) Pl.yaw += 1.3; if (steps % 300 === 10) Pl.slide(); if (steps % 700 === 50) Pl.nade(); if (steps % 900 === 80) Pl.tac(); }
          if (Pl.ready.radar) Pl.useStreak('radar'); if (Pl.ready.air) Pl.useStreak('air'); if (Pl.ready.swarm) Pl.useStreak('swarm');
          if (mode === 'zom') { const b = Match.buys.find(b => Match.pts >= Match.buyCost(b) && !Pl.slots.some(s => s.wid === b.wid)); if (b && Match.zBreak > 0) { Pl.pos.x = b.x + 0.9; Pl.pos.z = b.z; const before = Match.pts; Match.buy(); if (Match.pts < before) bought++; } if (Pl.slot().ammo === 0 && Pl.slot().reserve === 0) Pl.swap(); }
          if (!World.free(Pl.pos.x, Pl.pos.z, 0.34)) stuckOn++;
          maxY = Math.max(maxY, Pl.pos.y); maxSp = Math.max(maxSp, Pl.speedNow);
        }
        Game.step(dt); steps++;
      }
      const ms = performance.now() - t0, bs = G.soldiers.slice(1);
      return { mode, map, over: Match.over, t: Math.round(Match.t), scores: Match.scores, wave: Match.wave, zk: Match.zKills, pts: Match.pts, bought, tagsLeft: Match.tags.length,
        pl: Pl.kills + '/' + Pl.deaths, xp: Match.xp, maxY: +maxY.toFixed(2), maxSp: +maxSp.toFixed(1), insideWall: stuckOn, msStep: +(ms / steps).toFixed(2),
        bots: mode === 'zom' ? '' : bs.map(b => b.kills + '/' + b.deaths + (b.tags ? 't' + b.tags : '')).join(' '), lvl: Prog.level().l, pass: P.pass.tier, state: G.state };
    }, { mode, map });
    console.log(JSON.stringify(r));
    await page.waitForTimeout(2600);
  }
  console.log('errors', errs); await browser.close();
})();
