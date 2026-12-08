const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('C', m.type(), m.text().slice(0, 600)); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  console.log(await page.evaluate(() => {
    const A = __stryx.Assets, out = {}; const ms = []; A.soldier.traverse(o => { if (o.isSkinnedMesh) ms.push(o); });
    out.meshes = ms.map(o => ({ n: o.name, v: o.geometry.attributes.position.count, idx: o.geometry.index && o.geometry.index.count, bs: o.geometry.boundingSphere && [o.geometry.boundingSphere.center.toArray().map(x => +x.toFixed(2)), +o.geometry.boundingSphere.radius.toFixed(2)], vis: o.visible, p: o.parent && o.parent.name }));
    const lp = A._soldier.scene; const parts = []; 
    // matrices de enlace originales
    out.bi = []; out.pos0 = [];
    return JSON.stringify(out);
  }));
  await browser.close();
})();
