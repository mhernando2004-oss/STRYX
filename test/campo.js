// Campo de tiro (fase 6): recorre las zonas y las pruebas con un jugador automático y comprueba que todo termina bien.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  let errs = 0; page.on('pageerror', e => { errs++; console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 5).join('\n')); });
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) { errs++; console.log('CONSOLE', m.text()); } });
  await page.route('**/*', r => { const u = r.request().url(); if (u.includes('three.min.js')) return r.fulfill({ contentType: 'application/javascript', body: three }); if (u.startsWith('http://127.0.0.1')) return r.continue(); return r.abort(); });
  await page.goto('http://127.0.0.1:8780/index.html'); await page.waitForFunction(() => window.__stryx && __stryx.G.state === 'menu', null, { timeout: 120000 });
  const r = await page.evaluate(() => {
    const { G, Pl, Game, P } = __stryx, out = {}, dt = 1 / 30;
    Game.frame = () => {}; P.settings.quality = 0; Game.applyQuality(); G.noLock = true; P.sel.mode = 'range'; Tac.roster = null; Game.deploy();
    const step = n => { for (let i = 0; i < n; i++) Game.step(dt); };
    const aimAt = (x, y, z) => { const dx = x - Pl.pos.x, dz = z - Pl.pos.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = Math.atan2(y - (Pl.pos.y + Pl.eyeH), Math.hypot(dx, dz)); Pl.kick = 0; Pl.kickY = 0; };
    const cd0 = Combat.damage; Combat.damage = function (v) { if (v === Pl && window.__god) return false; return cd0.apply(this, arguments); };
    step(20); out.start = { map: Match.map.id, bots: G.soldiers.filter(b => !b.isPlayer && b.alive).map(b => b.station && b.station.n).join(','), picks: RG.picks.length, targets: RG.targets.length };
    // armería: coger un arma de la pared y un escudo
    const gp = RG.picks.find(p => p.kind === 'gun' && p.id === 'vibora'); RG.use(gp); const ap = RG.picks.find(p => p.kind === 'armor' && p.id === 'light'); Pl.armor = 0; RG.use(ap);
    out.armory = { prim: Pl.prim, slots: Pl.slots.map(s => s.wid).join(','), armor: Pl.armor };
    Tac.buyWeapon(Pl, 'kestrel');
    // galería: dispara a las dianas fijas
    RG.tp('galeria'); step(5); let shots = 0;
    for (let k = 0; k < 120; k++) { const t = RG.targets.filter(q => q.kind !== 'pop' && q.st === 'up')[0]; if (t) { aimAt(t.x, 1.62, t.z); Input.lmb = k % 4 < 2; shots++; } step(1); }
    Input.lmb = false; out.gallery = Object.assign({}, RG.gs);
    // muro de retroceso
    RG.tp('retroceso'); step(3); Pl.pitch = Math.atan2(1.62 - (Pl.pos.y + Pl.eyeH), 10); Input.lmb = true; step(40); Input.lmb = false; step(5); out.recoil = { dots: RG.rc.cur.length, wid: RG.rc.wid };
    // prueba de precisión (fácil)
    RG.opt.diff = 0; RG.precStart(); let guard = 0;
    while (RG.drill && guard++ < 2400) { Pl.hp = 100; const b = G.soldiers.find(s => !s.isPlayer && s.alive && s.station && s.station.test); if (b && RG.drill.phase === 'live') { aimAt(b.pos.x, b.pos.y + (b.crouch ? 1.05 : 1.5), b.pos.z); Input.lmb = guard % 6 < 3; } else Input.lmb = false; step(1); }
    Input.lmb = false; out.prec = { res: RG.result && RG.result.title, rows: RG.result && RG.result.rows.map(q => q.join(':')).join(' | '), rec: JSON.stringify(RG.rec.prec[0]), stations: G.soldiers.filter(b => !b.isPlayer && b.alive && b.station).length };
    // reflejos (medio)
    RG.opt.diff = 1; RG.reflStart(); guard = 0;
    while (RG.drill && guard++ < 3000) { const d = RG.drill, t = d && d.cur; if (t && t.fall < 0.4) { aimAt(t.x, 1.25, t.z); Input.lmb = guard % 4 < 2; } else Input.lmb = false; step(1); }
    Input.lmb = false; out.refl = { res: RG.result && RG.result.title, rows: RG.result && RG.result.rows.map(q => q.join(':')).join(' | '), targetsUp: RG.targets.filter(t => t.kind !== 'pop' && !t.hold).length };
    // parkour: recorre los controles colocándose encima de cada plataforma
    RG.tp('parkour'); step(3); const P0 = RG.PK, put = (r, y) => { const q = RG.pkRect(r); Pl.pos.x = (q[0] + q[2]) / 2; Pl.pos.z = (q[1] + q[3]) / 2; Pl.pos.y = y; Pl.vel.x = Pl.vel.y = Pl.vel.z = 0; };
    put(P0.start, 0); step(3); put([5, 23, 8, 24], 0.4); step(3); const run0 = RG.pk.run;
    for (const c of P0.cps) { put(c, c[4]); step(3); }
    put([30, 24, 33, 24], 0.4); step(2); put(P0.finish, 0); step(3);
    out.parkour = { started: run0, res: RG.result && RG.result.title, rec: RG.rec.pk };
    // fallo: tocar el suelo a mitad
    put(P0.start, 0); step(3); put([5, 23, 8, 24], 0.4); step(3); put([15, 15, 15, 15], 0); step(4); out.parkourFail = { run: RG.pk.run, armed: RG.pk.armed };
    // ataque: planta en A y aguanta (el jugador no muere en la prueba automática)
    window.__god = true; RG.opt.diff = 0; RG.siteStart('atk'); step(100); const S = Match.map.sites.A;
    const cell = [...S.cells][0].split(',').map(Number), px = (cell[0] + 0.5) * 1.5 - 75, pz = (cell[1] + 0.5) * 1.5 - 57;
    out.atkBots = G.soldiers.filter(b => !b.isPlayer && b.alive && b.prac).map(b => b.prac + '@' + b.pos.x.toFixed(0) + ',' + b.pos.z.toFixed(0)).join(' ');
    RG.tpXY(px + 0.75, pz + 0.75, 0); guard = 0; let planted = false;
    while (RG.drill && guard++ < 3000) {
      Pl.hp = 100; if (!planted) { Input.keys.KeyF = true; if (Tac.phase === 'planted') { planted = true; Input.keys.KeyF = false; } }
      const e = G.soldiers.filter(b => !b.isPlayer && b.alive && b.prac).sort((a, b) => Math.hypot(a.pos.x - Pl.pos.x, a.pos.z - Pl.pos.z) - Math.hypot(b.pos.x - Pl.pos.x, b.pos.z - Pl.pos.z))[0];
      if (planted && e && World.visible(Pl.pos.x, Pl.pos.y + 1.6, Pl.pos.z, e.pos.x, e.pos.y + 1.4, e.pos.z)) { aimAt(e.pos.x, e.pos.y + 1.45, e.pos.z); Input.lmb = guard % 6 < 3; } else Input.lmb = false;
      step(1);
    }
    Input.keys = {}; Input.lmb = false; out.atk = { planted, res: RG.result && RG.result.title, rows: RG.result && RG.result.rows.map(q => q.join(':')).join(' | '), atkVal: Tac.atk, core: Tac.core.state + ':' + (Tac.core.holder === Pl) };
    // defensa: deja que planten y luego desactiva
    RG.siteStart('def'); guard = 0; let seenPlant = false, defStart = 0; step(95); RG.tpXY(0, 47, 0); const trace = [];
    while (RG.drill && guard++ < 6000) {
      Pl.hp = 100; Input.lmb = false;
      if (Tac.phase === 'planted' && !seenPlant) { seenPlant = true; defStart = guard; for (const b of G.soldiers) if (!b.isPlayer && b.alive && b.prac) { b.hp = 0; Combat.damage(b, 999, Pl, { head: true, wid: 'kestrel', dist: 5 }); } }
      if (guard % 150 === 0) { const c = G.soldiers.find(b => b === Tac.core.holder); trace.push(c ? (c.pos.x.toFixed(0) + ',' + c.pos.z.toFixed(0) + (c.planting ? 'P' : '') + (c.vis ? 'V' : '') + (c.path ? c.pi + '/' + c.path.length : 'np') + ' ' + (c.tkey || '')) : Tac.core.state); }
      if (seenPlant && guard - defStart > 20) { const c = Tac.core; if (Math.hypot(Pl.pos.x - c.x, Pl.pos.z - c.z) > 1) RG.tpXY(c.x + 0.4, c.z + 0.4, 0); Input.keys.KeyF = true; }
      step(1);
    }
    window.__god = false; Input.keys = {}; out.def = { seenPlant, trace: trace.join(' | '), steps: guard, res: RG.result && RG.result.title, rows: RG.result && RG.result.rows.map(q => q.join(':')).join(' | '), atkVal: Tac.atk, diff: G.diff };
    // ajustes: hitboxes y bots que disparan
    RG.opt.hitbox = true; RG.opt.fire = true; RG.tp('arena'); step(60); out.hb = { caps: RG.hbC.count, sph: RG.hbS.count, hp: Math.round(Pl.hp), alive: Pl.alive, bots: G.soldiers.filter(b => !b.isPlayer).map(b => (b.alive ? 'A' : 'd') + (b.mesh.visible ? 'v' : 'h') + (b.mesh.userData.rig && b.mesh.userData.rig.hb ? b.mesh.userData.rig.hb.length / 8 : 'x')).join(' ') };
    RG.opt.hitbox = false; RG.opt.fire = false; RG.save();
    // panel K
    RGUI.panel(true); out.panel = { open: RGUI.open, ui: G.uiOpen, html: document.getElementById('rgpanel').innerText.slice(0, 80).replace(/\n/g, ' / ') }; RGUI.panel(false);
    out.ls = (localStorage.getItem('stryx_campo_v1') || '').slice(0, 160);
    return out;
  });
  for (const k in r) console.log(k.padEnd(12), JSON.stringify(r[k]));
  console.log('errors', errs); await browser.close();
})();
