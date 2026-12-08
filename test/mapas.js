// Fase 8: comprueba los mapas nuevos.
// 1) Culling por zonas: si un rayo libre une la cámara con un enemigo, su sector tiene que estar marcado como visible.
// 2) Colisiones: el jugador, con el movimiento real, recorre rutas aleatorias entre puntos libres sin quedarse enganchado.
// 3) Superficies: lo que suena bajo los pies en puntos conocidos (agua, metal, madera, hierba, grava...).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) { errs++; console.log('CONSOLE', m.text().slice(0, 200)); } });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
  const SURF = {
    linterna: [[73, 20, 0, 'baldosa'], [65, 20, 0, 'agua'], [15, 18, 1.2, 'madera'], [43, 30, 0, 'madera'], [47, 37, 0, 'metal'], [30, 68, 0, 'conc']],
    darsena: [[35, 39, 0, 'agua'], [45, 39, 0.8, 'metal'], [82, 40, 0, 'madera'], [10, 50, 0, 'grava'], [74, 10, 1.6, 'metal'], [45, 30, 0, 'conc']],
    cuspide: [[70, 25, 0, 'hierba'], [16, 25, 0, 'metal'], [13, 50, 0, 'grava'], [43, 28, 0, 'baldosa'], [33, 40, 0, 'metal']],
  };
  let fails = 0;
  for (const map of (process.argv[2] || 'linterna,darsena,cuspide').split(',')) {
    const r = await page.evaluate(({ map, surf }) => {
      const { G, Pl, Game } = __stryx, P = __stryx.P; Game.frame = () => {}; P.settings.quality = 0; Game.applyQuality(); if (G.state !== 'menu') Menu.show();
      G.noLock = true; P.sel.mode = 'unrated'; Game.nextMap = map; Tac.roster = null; Game.deploy(); HUD.countdown(null); G.state = 'playing';
      const m = Match.map, C = m.cell, cx = i => (i + 0.5) * C - m.size[0] / 2, cz = j => (j + 0.5) * C - m.size[1] / 2;
      let sd = 12345; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      const free = []; for (let j = 0; j < m.CH; j++) for (let i = 0; i < m.CW; i++) if ('.aAdBo123456789'.includes(m.rows[j][i])) free.push([cx(i), cz(j)]);
      // 1) PVS: ningún falso negativo
      let pairs = 0, seen = 0, miss = 0; const missEx = [];
      for (let k = 0; k < 20000; k++) {
        const a = free[(rnd() * free.length) | 0], b = free[(rnd() * free.length) | 0], ya = World.hAt(a[0], a[1]) + 1.62, yb = World.hAt(b[0], b[1]) + 1.2; pairs++;
        if (!World.visible(a[0], ya, a[1], b[0], yb, b[1])) continue; seen++;
        const sa = Mapas.sec(a[0], a[1]), sb = Mapas.sec(b[0], b[1]); if (sa >= 0 && sb >= 0 && !Mapas.P.vis[sa * Mapas.P.N + sb]) { miss++; if (missEx.length < 4) missEx.push([a.map(v => +v.toFixed(1)), b.map(v => +v.toFixed(1))]); }
      }
      // 2) recorridos con el movimiento real (sin bots que molesten)
      G.soldiers.forEach(s => { if (!s.isPlayer) { s.alive = false; s.pos.y = -80; } }); Pl.hp = 1e6;
      let runs = 0, okRuns = 0, stuck = [], fixes = 0, corners = 0; const dt = 1 / 60;
      for (let k = 0; k < 60; k++) {
        const a = free[(rnd() * free.length) | 0], b = free[(rnd() * free.length) | 0], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 < 12 || d0 > 70) { k--; continue; }
        const path = World.path(a[0], a[1], b[0], b[1]); if (!path.length) continue; runs++;
        Pl.pos.x = a[0]; Pl.pos.z = a[1]; Pl.pos.y = World.hAt(a[0], a[1]); Pl.vel.x = Pl.vel.y = Pl.vel.z = 0; let wp = 0, t = 0, last = [a[0], a[1]], still = 0, L = 0, prev = a;
        for (const q of path) { L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
        let unstick = 0, side = 1;
        while (t < L / 3 + 8) {
          const q = path[wp]; const dx = q[0] - Pl.pos.x, dz = q[1] - Pl.pos.z; if (Math.hypot(dx, dz) < 0.6) { wp++; if (wp >= path.length) break; continue; }
          // como un jugador: si se queda pegado a una esquina, se aparta un poco de lado y sigue
          Pl.yaw = Math.atan2(-dx, -dz); const keys = { KeyW: true }; if (unstick > 0) { keys[side > 0 ? 'KeyA' : 'KeyD'] = true; unstick--; } Input.keys = keys; Tac.phase = 'live'; Game.step(dt); t += dt;
          if (Math.hypot(Pl.pos.x - last[0], Pl.pos.z - last[1]) < 0.002) still++; else still = 0; last = [Pl.pos.x, Pl.pos.z];
          if (still === 12) { unstick = 24; side = -side; fixes++; const np = World.path(Pl.pos.x, Pl.pos.z, b[0], b[1]); if (np.length) { path.length = 0; path.push(...np); wp = 0; } } if (still > 150) break;
        }
        Input.keys = {}; if (wp >= path.length) { okRuns++; continue; }
        // ¿atrapado de verdad? se prueba a andar en 8 direcciones: si alguna funciona, es una esquina del conductor, no un enganche
        let free8 = 0; const p0 = [Pl.pos.x, Pl.pos.z, Pl.pos.y];
        for (let d = 0; d < 8; d++) { Pl.pos.x = p0[0]; Pl.pos.z = p0[1]; Pl.pos.y = p0[2]; Pl.vel.x = Pl.vel.z = 0; Pl.yaw = d * Math.PI / 4; Input.keys = { KeyW: true }; for (let f = 0; f < 20; f++) Game.step(dt); if (Math.hypot(Pl.pos.x - p0[0], Pl.pos.z - p0[1]) > 0.3) free8++; }
        Input.keys = {}; if (free8 >= 3) { okRuns++; corners++; continue; }
        stuck.push({ from: a.map(v => +v.toFixed(1)), to: b.map(v => +v.toFixed(1)), at: [+Pl.pos.x.toFixed(1), +Pl.pos.y.toFixed(2), +Pl.pos.z.toFixed(1)], wp, of: path.length, cell: Mapas.cellAt(m, Pl.pos.x, Pl.pos.z) });
      }
      // 3) superficies
      const sres = surf.map(([i, j, y, want]) => { const got = Mapas.surfAt(cx(i), cz(j), y); return got === want ? null : [i, j, y, want, got]; }).filter(Boolean);
      return { map, stat: Mapas.stat, pvs: { pairs, seen, miss, missEx }, runs, okRuns, fixes, corners, stuck: stuck.slice(0, 5), surfBad: sres };
    }, { map, surf: SURF[map] });
    const bad = r.pvs.miss > 0 || r.okRuns < r.runs || r.surfBad.length; if (bad) fails++;
    console.log(map, bad ? '✗' : '✓', JSON.stringify({ pvs: r.pvs, rutas: r.okRuns + '/' + r.runs, correcciones: r.fixes, esquinasDelConductor: r.corners, enganches: r.stuck, superficies: r.surfBad, stat: r.stat }));
  }
  console.log('errores', errs, 'fallos', fails);
  await browser.close(); process.exit(fails || errs ? 1 : 0);
})();
