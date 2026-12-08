const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 500 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message, e.stack.split('\n').slice(0, 3).join('|')));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  const mode = process.argv[2] || 'soldier';
  await page.evaluate((mode) => {
    const { Game, Rig, Stage } = __stryx; Game.frame = () => {}; document.getElementById('menu').style.display = 'none';
    const r = Game.renderer, sc = new THREE.Scene(); sc.background = new THREE.Color(0x40464f); sc.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(2, 4, 3); sc.add(dl);
    const rigs = [];
    for (let i = 0; i < 4; i++) {
      const z = mode === 'zombie', rg = Rig.make(z ? { uni: 0x3c3b2f, vest: 0x2b2820, pants: 0x29251f, skin: 0x6f8a58, acc: 0 } : { uni: 0x3a5068, vest: 0x26313d, helm: 0x2d3b49, pants: 0x2a2f36, acc: 0x4db8ff }, { zombie: z });
      if (!z) Rig.setGun(rg, ['kestrel', 'bastion', 'trueno', 'aguijon'][i]);
      rg.outer.position.set(-3.3 + i * 2.2, 0, 0); rg.outer.rotation.y = [0, Math.PI / 2, Math.PI, -0.6][i] + Math.PI; sc.add(rg.outer); rigs.push(rg);
    }
    const cam = new THREE.PerspectiveCamera(30, 1200 / 500, 0.1, 100); cam.position.set(0, 1.3, 9.5); cam.lookAt(0, 1.0, 0);
    window.__draw = (spd, anim) => { G.now = anim; rigs.forEach((rg, i) => Rig.pose(rg, { speed: spd, anim: anim + i })); r.setRenderTarget(null); r.setViewport(0, 0, 1200, 500); r.setScissorTest(false); r.clear(); r.render(sc, cam); };
  }, mode);
  for (const [n, spd, an] of [['idle', 0, 0], ['walk', 5, 0.8]]) { await page.evaluate(([s, a]) => window.__draw(s, a), [spd, an]); await page.screenshot({ path: path.join(__dirname, 'shots', `rig_${mode}_${n}.png`) }); }
  await browser.close();
})();
