const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h] of [[900, 560], [1366, 768]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', e => console.log('PAGEERROR', e.message));
    await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('file:')) return r.continue(); return r.abort(); });
    await page.goto('file://' + path.join(root, 'dist/index.html')); await page.waitForTimeout(500);
    await page.click('#tabs [data-id="arm"]'); await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(__dirname, 'shots', `50_arm_${w}.png`) });
    console.log(w, await page.evaluate(() => { const p = document.getElementById('panel').getBoundingClientRect(), t = document.getElementById('tabs').getBoundingClientRect(); return { panelBottom: Math.round(p.bottom), vh: innerHeight, tabsH: Math.round(t.height), scroll: document.getElementById('panel').scrollHeight > document.getElementById('panel').clientHeight }; }));
    await page.close();
  }
  await browser.close();
})();
