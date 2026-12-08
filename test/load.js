const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log('CONSOLE', m.type(), t.slice(0, 300)); } });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  const t0 = Date.now(); await page.goto('http://127.0.0.1:8780/index.html');
  await page.waitForTimeout(400); await page.screenshot({ path: path.join(__dirname, 'shots', 'L0_loading.png') });
  await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 }); console.log('loaded in', Date.now() - t0, 'ms');
  console.log(JSON.stringify(await page.evaluate(() => ({ ready: __stryx.Assets.ready, props: Object.keys(__stryx.Assets.props).length, w: Object.keys(__stryx.Assets.wtpl), icons: Object.keys(__stryx.Icons).filter(k => typeof __stryx.Icons[k] === 'string').length }))));
  await page.waitForTimeout(1500); await page.screenshot({ path: path.join(__dirname, 'shots', 'L1_menu.png') });
  for (const t of ['cls', 'arm']) { await page.click(`#tabs [data-id="${t}"]`); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(__dirname, 'shots', `L_${t}.png`) }); }
  await browser.close();
})();
