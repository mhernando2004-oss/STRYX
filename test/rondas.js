// Diagnóstico de rondas tácticas: dónde mueren los atacantes y cuánto se acercan a cada sitio (uso: node test/rondas.js mapa rondas)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => __stryx.G.state === 'menu', null, { timeout: 120000 });
  const map = process.argv[2] || 'cuspide', rounds = +(process.argv[3] || 4);
  const r = await page.evaluate(({ map, rounds }) => {
    const { G, Pl, Match, Game } = __stryx, P = __stryx.P; Game.frame = () => {}; P.settings.quality = 0; Game.applyQuality();
    G.noLock = true; P.sel.mode = 'unrated'; Game.nextMap = map; P.settings.diff = 1; Tac.roster = null; Game.deploy(); HUD.countdown(null); G.state = 'playing';
    const m = Match.map, cell = m.cell, toC = (x, z) => [Math.round((x + m.size[0] / 2) / cell - 0.5), Math.round((z + m.size[1] / 2) / cell - 0.5)];
    const out = []; let cur = null, lastR = -1; const dt = 1 / 30;
    const deaths = []; const k0 = Match.kill.bind(Match); Match.kill = function (v, k, ...a) { try { if (v && k) deaths.push({ r: Tac.round, atk: v.team === Tac.atk, v: toC(v.pos.x, v.pos.z), k: toC(k.pos.x, k.pos.z), kt: k.team === Tac.atk ? 'atk' : 'def', t: +Tac.t.toFixed(0), ph: Tac.phase }); } catch (e) { } return k0(v, k, ...a); };
    for (let t = 0; t < 2000 && Tac.round < rounds + 1; t += dt) {
      // el jugador se queda quieto en su base y no dispara
      Input.keys = {}; Input.lmb = false; if (Pl.alive) { Pl.hp = 9999; }
      if (Tac.round !== lastR) { if (cur) out.push(cur); lastR = Tac.round; cur = { r: Tac.round, site: TacAI.plan && TacAI.plan.site, best: {} }; }
      for (const b of G.soldiers) { if (b.isPlayer || !b.alive || b.team !== Tac.atk) continue; for (const s of ['A', 'B']) { const c = m.sites[s].center, d = Math.hypot(b.pos.x - c[0], b.pos.z - c[1]); if (!(s in cur.best) || d < cur.best[s]) cur.best[s] = +d.toFixed(0); } }
      Game.step(dt);
    }
    if (cur) out.push(cur);
    return { atkTeam: Tac.atk, plTeam: Pl.team, out, deaths: deaths.slice(0, 60), hist: Tac.hist.map(h => h.reason + (h.win === Tac.atk ? 'A' : 'D')) };
  }, { map, rounds });
  console.log(JSON.stringify(r.out)); console.log(r.hist.join(' '));
  for (const d of r.deaths) console.log('ronda', d.r, d.atk ? 'muere ATK en' : 'muere def en', d.v.join(','), 'por', d.kt, 'desde', d.k.join(','), 't', d.t, d.ph);
  await browser.close();
})();
