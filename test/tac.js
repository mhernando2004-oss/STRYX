// Simula partidas tácticas completas con un jugador automático y comprueba rondas, plantados, economía y errores.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
const list = (process.argv[2] || 'unrated:linterna').split(',');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 6).join('\n')); });
  page.on('console', m => { if (m.type() === 'error') { errs++; console.log('CONSOLE', m.text()); } });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  await page.evaluate(() => { __stryx.Game.frame = () => {}; __stryx.P.settings.quality = 0; __stryx.Game.applyQuality(); });
  for (const spec of list) {
    const [mode, map, maxT] = spec.split(":"); console.log("SPEC", spec);
    const r = await page.evaluate(({ mode, map, maxT }) => {
      const { G, Pl, Match, Game } = __stryx, P = __stryx.P;
      if (G.state !== 'menu') Menu.show();
      G.noLock = true; P.sel.mode = mode; Game.nextMap = map; P.settings.diff = 1; Tac.roster = null; try { Game.deploy(); } catch (e) { return { err: e.message, st: e.stack.split('\n').slice(0, 4).join(' | '), mode: Match.mode.id, teams: G.soldiers.map(s => s.team).join(','), sp: Match.map.spawns.map(a => a.length).join(','), ffa: Match.map.ffa.length, map: Match.map.id }; } HUD.countdown(null); G.state = 'playing';
      const dt = 1 / 30; let steps = 0, stuck = 0, abil = 0, buys = 0; const t0 = performance.now(), reasons = {}, plants = { n: 0 }, ends = [];
      const L = Math.min(+maxT || 4000, 4000);
      for (let t = 0; t < L && !Match.over; t += dt) {
        if (Pl.alive) {
          if (Tac.on && Tac.phase === 'buy' && Tac.t < 28 && !Pl._b) { Pl._b = 1; if (Tac.buyWeapon(Pl, Pl.cr >= 2900 ? 'kestrel' : Pl.cr >= 1600 ? 'vibora' : 'silbido')) buys++; Tac.buyArmor(Pl, Pl.cr >= 1000 ? 'heavy' : 'light'); Tac.buyAbility(Pl, 'C'); }
          if (Tac.on && Tac.phase !== 'buy') Pl._b = 0;
          let best = null, bd = 1e9; for (const e of G.soldiers) { if (!e.alive || e.team === Pl.team) continue; const d = Math.hypot(e.pos.x - Pl.pos.x, e.pos.z - Pl.pos.z); if (d < bd && World.visible(Pl.pos.x, 1.6, Pl.pos.z, e.pos.x, 1.2, e.pos.z)) { bd = d; best = e; } }
          Input.keys.KeyW = !best && steps % 160 < 110; Input.keys.ShiftLeft = false;
          if (best) { const dx = best.pos.x - Pl.pos.x, dz = best.pos.z - Pl.pos.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = Math.atan2(1.4 - Pl.eyeH, Math.hypot(dx, dz)); Input.lmb = steps % 12 < 4; Input.lmbP = steps % 12 === 0; if (steps % 240 === 0 && Abil.use(Pl, 'Q')) abil++; }
          else { Input.lmb = false; if (steps % 150 === 0) Pl.yaw += 1.1; if (steps % 400 === 30 && Abil.use(Pl, 'E')) abil++; }
          if (!World.free(Pl.pos.x, Pl.pos.z, 0.34)) stuck++;
        } else { Input.lmb = false; Input.keys = {}; }
        const ph = Tac.phase, rd = Tac.round;
        Game.step(dt); steps++;
        if (Tac.on && ph !== 'end' && Tac.phase === 'end') { const h = Tac.hist[Tac.hist.length - 1]; reasons[h.reason] = (reasons[h.reason] || 0) + 1; ends.push(h.reason[0] + (h.win === Tac.atk ? 'A' : 'D')); }
        if (Tac.on && ph !== 'planted' && Tac.phase === 'planted') plants.n++;
      }
      const ms = performance.now() - t0, bs = G.soldiers;
      return { mode, map: Match.map.id, over: Match.over, t: Math.round(Match.t), rounds: Tac.round, scores: Match.scores, reasons, plants: plants.n, ends: ends.join(' '), abil, buys, stuck,
        pl: Pl.kills + '/' + Pl.deaths + '/' + Pl.as, msStep: +(ms / steps).toFixed(2), cr: bs.map(b => b.cr).join(','), bots: bs.map(b => b.agent + ':' + b.kills + '/' + b.deaths).join(' '), state: G.state, hist: (P.tac.history[0] || {}).score, rank: JSON.stringify(P.tac.rank), placed: P.tac.placed, walls: Abil.walls.length };
    }, { mode, map, maxT });
    console.log(JSON.stringify(r));
    await page.waitForTimeout(1000);
  }
  console.log('errors', errs); await browser.close();
})();
