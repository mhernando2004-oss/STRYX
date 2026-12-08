const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await browser.newPage();
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  console.log(await page.evaluate(() => {
    const s = __stryx.Assets.soldier, out = []; let first = null;
    s.traverse(o => { if (o.isSkinnedMesh) { if (!first) first = o; out.push({ n: o.name, mat: o.material.name, v: o.geometry.attributes.position.count, tris: o.geometry.index.count / 3, sameSk: o.skeleton === first.skeleton, sameBones: o.skeleton.bones.length === first.skeleton.bones.length && o.skeleton.bones.every((b, i) => b === first.skeleton.bones[i]), bindEq: o.bindMatrix.equals(first.bindMatrix), attrs: Object.keys(o.geometry.attributes).join(','), parent: o.parent.name }); } });
    let bones = 0; s.traverse(o => { if (o.isBone) bones++; }); return JSON.stringify({ bones, out });
  }));
  await browser.close();
})();
