const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
const list = (process.argv[2] || 'kestrel,bastion,trueno,lince,aguijon,cobre,vibora').split(',');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  await page.evaluate(() => { const { G, Game, Pl } = __stryx, P = __stryx.P; Game.frame = () => {}; P.settings.quality = 1; Game.applyQuality(); G.noLock = true; P.sel.mode = 'tdm'; P.sel.map = 'astillero'; Game.deploy(); HUD.countdown(null); G.state = 'playing'; for (const s of G.soldiers) if (!s.isPlayer) { s.alive = false; s.mesh.visible = false; s.respawnT = 1e9; } Pl.pos.x = -20; Pl.pos.z = 0; Pl.yaw = -Math.PI / 2; document.getElementById('hud').style.display = 'none'; });
  for (const wid of list) for (const ads of [0, 1]) {
    await page.evaluate(([wid, ads]) => { const { Pl, Game } = __stryx; Pl.slots = [Pl.mkSlot(wid)]; Pl.cur = 0; VM.set(Pl.slot()); Pl.swapT = 0; Input.rmb = !!ads; Pl.ads = ads; for (let i = 0; i < 20; i++) Game.step(1 / 60); Pl.ads = ads; Pl.pitch = 0; Pl.kick = 0; VM.kz = 0; VM.update(0.016); VM.update(0.016); for (let i = 0; i < 3; i++) Game.render(1 / 60); }, [wid, ads]);
    await page.screenshot({ path: path.join(__dirname, 'shots', `g_${wid}_${ads}.png`) });
  }
  await browser.close();
})();
