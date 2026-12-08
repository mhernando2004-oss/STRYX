const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  console.log(await page.evaluate(() => {
    const { G, Game } = __stryx, P = __stryx.P; Game.frame = () => {}; const out = [];
    // registra qué texturas se crean y no se liberan
    const live = new Map(); const oInit = THREE.Texture.prototype.dispose; let n = 0;
    const orig = THREE.Texture; 
    for (let k = 0; k < 4; k++) {
      if (G.state !== 'menu') Menu.show(); G.noLock = true; P.sel.mode = k % 2 ? 'zom' : 'tdm'; P.sel.map = 'astillero'; Game.deploy(); HUD.countdown(null); G.state = 'playing';
      for (let i = 0; i < 30; i++) Game.step(1 / 60); for (let i = 0; i < 3; i++) Game.render(1 / 60);
      out.push(P.sel.mode + ':' + Game.renderer.info.memory.textures + '/' + Game.renderer.info.memory.geometries);
    }
    // inventario de texturas vivas en la escena
    const seen = new Set(); const kinds = {}; const add = (t, w) => { if (!t || seen.has(t)) return; seen.add(t); const k = (t.isDataTexture ? 'data' : t.isCanvasTexture ? 'canvas' : t.image && t.image.tagName ? t.image.tagName : 'other') + ':' + w; kinds[k] = (kinds[k] || 0) + 1; };
    G.scene.traverse(o => { if (o.material) { const m = o.material; ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'envMap'].forEach(s => add(m[s], o.isSprite ? 'sprite' : o.isSkinnedMesh ? 'skin' : 'mesh')); } if (o.isSkinnedMesh && o.skeleton.boneTexture) add(o.skeleton.boneTexture, 'bones'); });
    return JSON.stringify({ out, kinds });
  }));
  await browser.close();
})();
