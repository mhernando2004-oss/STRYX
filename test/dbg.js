const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message, (e.stack||'').split('\n').slice(0,5).join('\n')));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('file:')) return r.continue(); return r.abort(); });
  await page.goto('file://' + path.join(root, 'dist/index.html'));
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const { G, Pl, Match, Game } = __stryx, P = __stryx.P;
    G.noLock = true; P.sel.mode = 'dom'; P.sel.map = 'zoco'; Game.deploy(); G.state = 'playing';
    const dt = 1/30; for (let t = 0; t < 600 && !Match.over; t += dt) Game.step(dt);
    return { t: Match.t, scores: Match.scores, state: G.state, bots: G.soldiers.slice(1).map(b => b.wid + ' ' + b.kills + '/' + b.deaths + ' c' + b.caps).join(' | '), zones: Match.zones.map(z => z.owner) };
  });
  console.log(JSON.stringify(r));
  const t = await page.evaluate(() => new Promise(res => { const a = []; let last = performance.now(); let n = 0; const f = () => { const now = performance.now(); a.push(Math.round(now - last)); last = now; if (++n < 8) requestAnimationFrame(f); else res(a); }; requestAnimationFrame(f); }));
  console.log('frame ms', t.join(','));
  const info = await page.evaluate(() => ({ toasts: document.querySelectorAll('#toast div').length, resultsLen: document.getElementById('results').innerHTML.length, calls: __stryx.Game.renderer.info.render.calls, tris: __stryx.Game.renderer.info.render.triangles }));
  console.log(JSON.stringify(info));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'dbg.png'), timeout: 20000 }).then(() => console.log('shot ok')).catch(e => console.log('shot fail', e.message.split('\n')[0]));
  await browser.close();
})();
