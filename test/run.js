// Prueba en navegador real (Chrome headless): carga, menús, simulación de partidas y capturas.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
const shots = path.join(__dirname, 'shots'); fs.mkdirSync(shots, { recursive: true });
const only = process.argv[2] || 'all';

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html');
  await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 }); await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(shots, '01_menu.png') });
  console.log('state', await page.evaluate(() => __stryx.G.state), 'errors so far', errors.length);

  if (only === 'all' || only === 'menu') {
    for (const [tab, n] of [['cls', '02'], ['arm', '03'], ['op', '04'], ['pass', '05'], ['shop', '06'], ['chal', '07'], ['prof', '08'], ['set', '09']]) {
      await page.click(`#tabs [data-id="${tab}"]`); await page.waitForTimeout(250); await page.screenshot({ path: path.join(shots, `${n}_${tab}.png`) });
    }
    await page.click('#tabs [data-id="cls"]'); await page.click('[data-act="pick"][data-id="primary"]'); await page.waitForTimeout(150); await page.screenshot({ path: path.join(shots, '10_pick.png') });
    await page.click('[data-act="setw"][data-id="vibora"]'); await page.click('[data-act="perk"][data-id="carronero"]');
    await page.click('#tabs [data-id="play"]');
  }

  // validación de mapas: puntos libres y conectados
  const mapRep = await page.evaluate(() => {
    const { World } = __stryx, out = [];
    for (const id in D.maps) {
      const m = D.maps[id]; World.build(m, G.scene); const pts = [].concat(m.spawns[0], m.spawns[1], m.ffa, m.hot); let bad = [];
      for (const p of pts) if (World.blocked(p[0], p[1])) bad.push(p.join(','));
      let unreach = 0; const a = m.spawns[0][0];
      for (const p of pts) { const path = World.path(a[0], a[1], p[0], p[1]); const e = path[path.length - 1]; if (path.length === 1 && Math.hypot(a[0] - p[0], a[1] - p[1]) > 2 && !World.walkLine(a[0], a[1], p[0], p[1])) unreach++; }
      let free = 0; for (const v of World.grid) if (!v) free++;
      out.push({ id, blockedPoints: bad, unreach, free, total: World.grid.length });
    }
    return out;
  });
  console.log('maps', JSON.stringify(mapRep));

  const sim = async (mode, map, diff, seconds, playerPlays) => {
    return page.evaluate(({ mode, map, diff, seconds, playerPlays }) => {
      const { G, Pl, Match, Game } = __stryx, P = __stryx.P;
      G.noLock = true; P.sel.mode = mode; P.sel.map = map; P.settings.diff = diff; Game.deploy(); G.state = 'playing'; HUD.countdown(null);
      const dt = 1 / 30; let steps = 0, pk = 0; const t0 = performance.now();
      for (let t = 0; t < seconds && !Match.over; t += dt) {
        if (playerPlays && Pl.alive) {
          // IA simple para el jugador: apunta al enemigo visible más cercano y dispara
          let best = null, bd = 1e9; for (const e of G.soldiers) { if (!e.alive || e.team === Pl.team) continue; const d = Math.hypot(e.pos.x - Pl.pos.x, e.pos.z - Pl.pos.z); if (d < bd && World.visible(Pl.pos.x, 1.6, Pl.pos.z, e.pos.x, 1.2, e.pos.z)) { bd = d; best = e; } }
          Input.keys.KeyW = !best; Input.keys.ShiftLeft = !best && (steps % 200 < 120); Input.keys.Space = steps % 90 === 0;
          if (best) { const dx = best.pos.x - Pl.pos.x, dz = best.pos.z - Pl.pos.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = Math.atan2(1.25 - 1.6, Math.hypot(dx, dz)); Input.lmb = true; Input.rmb = bd > 8; if (steps % 3 === 0) Input.lmbP = true; }
          else { Input.lmb = false; Input.rmb = false; if (steps % 150 === 0) Pl.yaw += 1.3; if (steps % 400 === 10) Pl.slide(); if (steps % 700 === 50) Pl.nade(); }
          if (Pl.ready.radar) Pl.useStreak('radar'); if (Pl.ready.air) Pl.useStreak('air'); if (Pl.ready.swarm) Pl.useStreak('swarm');
        }
        Game.step(dt); steps++;
        if (steps % 15 === 0) { Game.render(dt); }
      }
      const ms = performance.now() - t0;
      return { mode, map, over: Match.over, state: G.state, simT: +Match.t.toFixed(1), scores: Match.scores, msPerStep: +(ms / steps).toFixed(3),
        player: { k: Pl.kills, d: Pl.deaths, score: Pl.score, tier: Pl.tier, xp: Match.xp, streak: P.stats.bestStreak },
        bots: G.soldiers.slice(1).map(b => b.name + ' ' + b.wid + ' ' + b.kills + '/' + b.deaths + (mode === 'gun' ? ' t' + b.tier : '')).join(' | '),
        level: Prog.level().l, credits: P.credits };
    }, { mode, map, diff, seconds, playerPlays });
  };

  if (only === 'all' || only === 'sim') {
    for (const [mode, map, diff, pp] of [['tdm', 'astillero', 1, true], ['dom', 'zoco', 1, true], ['ffa', 'zoco', 2, true], ['gun', 'astillero', 1, true], ['tdm', 'zoco', 3, false]]) {
      const r = await sim(mode, map, diff, 500, pp); console.log(JSON.stringify(r));
      await page.waitForTimeout(600); await page.screenshot({ path: path.join(shots, `20_end_${mode}_${map}.png`) });
      if (errors.length) break;
    }
  }
  if (only === 'all' || only === 'view') {
    // capturas de juego en directo
    await page.evaluate(() => { const { G, Game } = __stryx, P = __stryx.P; G.noLock = true; P.settings.quality = 1; Game.applyQuality(); P.sel.mode = 'dom'; P.sel.map = 'astillero'; if (G.state !== 'menu') Menu.show(); Game.deploy(); });
    await page.waitForTimeout(1200); await page.screenshot({ path: path.join(shots, '30_countdown.png') });
    await page.waitForTimeout(3200);
    await page.evaluate(() => { Input.keys.KeyW = true; Input.keys.ShiftLeft = true; }); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(shots, '31_sprint.png') });
    await page.evaluate(() => { Input.keys.ShiftLeft = false; Input.keys.KeyW = false; Input.lmb = true; }); await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(shots, '32_fire.png') });
    await page.evaluate(() => { Input.lmb = false; Input.rmb = true; }); await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(shots, '33_ads.png') });
    await page.evaluate(() => { Input.rmb = false; Input.keys.Tab = true; HUD.scoreboard(true); }); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shots, '34_scoreboard.png') });
    await page.evaluate(() => { HUD.scoreboard(false); const { Pl, G } = __stryx; const e = G.soldiers.find(s => s.team !== Pl.team && s.alive); Pl.pos.x = e.pos.x + 6; Pl.pos.z = e.pos.z; Pl.yaw = Math.atan2(6, 0); Pl.pitch = -0.05; });
    await page.waitForTimeout(200); await page.screenshot({ path: path.join(shots, '35_enemy.png') });
    await page.evaluate(() => { __stryx.Game.pause(); }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, '36_pause.png') });
    const fps = await page.evaluate(() => new Promise(res => { __stryx.Game.unpause(); let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 2000) res(n / 2); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    console.log('fps (software GL, headless):', fps);
  }
  console.log('ERRORS:', errors.length); for (const e of errors.slice(0, 12)) console.log(e);
  await browser.close();
})().catch(e => { console.error('TEST FAIL', e); process.exit(1); });
