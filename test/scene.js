// Capturas controladas: avanza la simulación a mano y renderiza cada escena.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
const Q = +(process.env.Q || 1), W = +(process.env.W || 1280), H = +(process.env.H || 720);
const shots = (process.argv[2] || 'astillero:tdm').split(',');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')); });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 200)); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  await page.evaluate(q => { const { Game } = __stryx; __stryx.P.settings.quality = q; Game.applyQuality(); Game.frame = () => {}; }, Q);
  for (const spec of shots) {
    const [map, mode, view] = spec.split(':');
    const info = await page.evaluate(({ map, mode, view }) => {
      const { G, Pl, Match, Game, FX } = __stryx, P = __stryx.P;
      G.noLock = true; P.sel.mode = mode; P.sel.map = map; Game.deploy(); HUD.countdown(null); G.state = 'playing';
      for (let i = 0; i < 60 * 4; i++) Game.step(1 / 60);
      if (view === 'fight') { const e = G.soldiers.find(s => s.team !== Pl.team && s.alive && !s.zombie) || G.soldiers.find(s => s.alive && s.zombie); if (e) { Pl.pos.x = e.pos.x + 7; Pl.pos.z = e.pos.z + 1; const f = World.freeNear(Pl.pos.x, Pl.pos.z); Pl.pos.x = f[0]; Pl.pos.z = f[1]; Pl.yaw = Math.atan2(-(e.pos.x - Pl.pos.x), -(e.pos.z - Pl.pos.z)); Pl.pitch = -0.04; e.stunT = 9; } Input.lmb = true; for (let i = 0; i < 9; i++) Game.step(1 / 60); Input.lmb = false; }
      if (view === 'ads') { Input.rmb = true; for (let i = 0; i < 30; i++) Game.step(1 / 60); }
      if (view === 'boom') { const d = Pl.aimDir(); FX.explode(Pl.pos.x + d.x * 9, 0, Pl.pos.z + d.z * 9, 6.5); for (let i = 0; i < 5; i++) Game.step(1 / 60); }
      if (view === 'slide') { Input.keys.KeyW = true; Input.keys.ShiftLeft = true; for (let i = 0; i < 40; i++) Game.step(1 / 60); Pl.slide(); for (let i = 0; i < 12; i++) Game.step(1 / 60); Input.keys = {}; }
      for (let i = 0; i < 4; i++) Game.render(1 / 60);
      const r = Game.renderer.info.render; return { calls: r.calls, tris: r.triangles, slots: Pl.slots.length, vm: !!VM.model, alive: Pl.alive, comp: !!Game.composer };
    }, { map, mode, view });
    await page.screenshot({ path: path.join(__dirname, 'shots', `s_${map}_${mode}_${view || 'idle'}_q${Q}.png`) });
    console.log(spec, JSON.stringify(info));
  }
  console.log('errors', errs); await browser.close();
})();
