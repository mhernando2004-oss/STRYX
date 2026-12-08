const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  page.on('console', m => console.log('C', m.type(), m.text().slice(0, 400)));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html');
  await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  console.log(await page.evaluate(() => { const A = __stryx.Assets; return JSON.stringify({ p: !!A._props, w: !!A._weapons, s: !!A._soldier, gl: !!THREE.GLTFLoader, md: typeof MeshoptDecoder }); }));
  await browser.close();
})();
