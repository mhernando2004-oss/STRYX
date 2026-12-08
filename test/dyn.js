const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  console.log(await page.evaluate(() => {
    const { Game } = __stryx, P = __stryx.P, log = []; Game.frame = () => {}; P.settings.dynres = 1; Game.dyn.scale = 1; Game.dyn.cool = 0;
    const run = (ms, secs) => { for (let t = 0; t < secs; t += ms / 1000) Game.dynUpdate(ms / 1000); log.push(ms + 'ms x' + secs + 's -> ' + Game.dyn.scale + ' (pr ' + Game.renderer.getPixelRatio().toFixed(2) + ')'); };
    run(33, 3); run(33, 3); run(16.7, 6); run(16.7, 12); run(16.7, 30);
    return log.join(' | ') + ' | quality ' + P.settings.quality + ' dynres ' + P.settings.dynres;
  }));
  await browser.close();
})();
