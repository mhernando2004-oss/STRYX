const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack||'').split('\n').slice(0,5).join('\n')); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('file:')) return r.continue(); return r.abort(); });
  await page.goto('file://' + path.join(root, 'dist/index.html'));
  await page.waitForTimeout(400);
  for (const [mode, map, diff] of [['tdm','astillero',1],['tdm','zoco',3],['ffa','astillero',1],['gun','zoco',1],['dom','astillero',2]]) {
    const r = await page.evaluate(({mode,map,diff}) => {
      const { G, Pl, Match, Game } = __stryx, P = __stryx.P;
      if (G.state !== 'menu') Menu.show();
      G.noLock = true; P.sel.mode = mode; P.sel.map = map; P.settings.diff = diff; Game.deploy(); G.state = 'playing';
      const dt = 1/30; let dmgT = 0, firstHit = -1; let maxStuck = 0;
      for (let t = 0; t < 600 && !Match.over; t += dt) Game.step(dt);
      const bs = G.soldiers.slice(1);
      return { mode, map, diff, t: Math.round(Match.t), scores: Match.scores, plDeaths: Pl.deaths, kills: bs.map(b => b.kills).join(','), deaths: bs.map(b => b.deaths).join(','), tiers: mode==='gun'? bs.map(b=>b.tier).join(','):'', byGun: Object.entries(bs.reduce((a,b)=>{a[b.wid]=(a[b.wid]||[0,0]); a[b.wid][0]+=b.kills; a[b.wid][1]+=b.deaths; return a;},{})).map(([k,v])=>k+':'+v[0]+'/'+v[1]).join(' ') };
    }, {mode,map,diff});
    console.log(JSON.stringify(r));
  }
  console.log('errors', errs);
  await browser.close();
})();
