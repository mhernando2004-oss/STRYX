const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  console.log(await page.evaluate(() => {
    const { Rig } = __stryx; const rg = Rig.make({ uni: 1, vest: 1, acc: 1 }); Rig.setGun(rg, 'kestrel'); Rig.pose(rg, { speed: 0, anim: 0 });
    const v = n => rg.bones[n].getWorldPosition(new THREE.Vector3()).toArray().map(x => +x.toFixed(3));
    const u = rg.gun.userData, tr = new THREE.Vector3(0, u.gripY, 0.02), tl = new THREE.Vector3(0, u.leftY, u.leftZ * 0.72); rg.holder.localToWorld(tr); rg.holder.localToWorld(tl);
    const par = n => { let o = rg.bones[n], a = []; while (o && a.length < 4) { a.push(o.name); o = o.parent; } return a.join('<'); };
    return JSON.stringify({ hand_r: v('hand_r'), tr: tr.toArray().map(x => +x.toFixed(3)), hand_l: v('hand_l'), tl: tl.toArray().map(x => +x.toFixed(3)), up_r: v('upperarm_r'), lo_r: v('lowerarm_r'), up_l: v('upperarm_l'), par_r: par('hand_r'), par_l: par('hand_l'), la: rg.la, u });
  }));
  await browser.close();
})();
