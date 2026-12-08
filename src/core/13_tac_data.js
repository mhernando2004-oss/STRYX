/* ===== Datos del modo táctico: armas, economía, operativos, rangos, colección y modos ===== */
// --- Armas: daño táctico por zonas, penetración, precisión y patrón de retroceso ---
// head/leg = multiplicadores; base = dispersión parado (grados); move = dispersión extra al moverse; pen = metros de pared que atraviesa
const TACW = {
  pnueve: { dmg: 26, min: 22, head: 3.0, base: 0.35, move: 2.2, pen: 0.6, rpm: 400, mag: 12, res: 36 },
  silbido: { dmg: 22, min: 18, head: 2.8, base: 0.5, move: 2.4, pen: 0.6, rpm: 620, mag: 13, res: 39 },
  cobre: { dmg: 55, min: 50, head: 2.9, base: 0.25, move: 3.5, pen: 0.8, rpm: 170, mag: 6, res: 24 },
  colibri: { dmg: 21, min: 18, head: 2.5, base: 0.6, move: 1.2, pen: 0.8, rpm: 1000, mag: 30, res: 90 },
  vibora: { dmg: 26, min: 22, head: 2.6, base: 0.45, move: 1.3, pen: 0.9, rpm: 800, mag: 25, res: 75 },
  yunque: { dmg: 12, min: 3, head: 2, base: 3.6, move: 1, pen: 0.3, rpm: 220, mag: 8, res: 24 },
  trueno: { dmg: 15, min: 4, head: 2, base: 4.2, move: 1, pen: 0.3, rpm: 80, mag: 6, res: 18 },
  lince: { dmg: 75, min: 70, head: 2.6, base: 0.12, move: 5, pen: 1.6, rpm: 220, mag: 10, res: 30 },
  tempestad: { dmg: 33, min: 30, head: 3.5, base: 0.28, move: 3.8, pen: 1.6, rpm: 700, mag: 24, res: 72 },
  kestrel: { dmg: 39, min: 35, head: 4.0, base: 0.2, move: 4.2, pen: 1.6, rpm: 660, mag: 30, res: 90 },
  bastion: { dmg: 40, min: 40, head: 4.0, base: 0.25, move: 4.5, pen: 1.7, rpm: 585, mag: 25, res: 75 },
  goliat: { dmg: 36, min: 33, head: 3.0, base: 0.8, move: 3.2, pen: 2.2, rpm: 700, mag: 50, res: 100 },
  aguijon: { dmg: 150, min: 150, head: 1.7, base: 0.05, move: 9, pen: 2.2, rpm: 48, mag: 5, res: 10 },
};
D.weapons.silbido = { name: 'Silbido', cls: 'pi', dmg: 22, min: 18, rpm: 620, range: 10, mag: 13, reload: 1.5, hip: 1.9, ads: 0.4, rec: 0.017, recH: 0.009, adsT: 0.12, adsFov: 65, mob: 1.1, auto: 1, lvl: 1, sh: { len: 0.22, bar: 0.03, stock: 0, mag: 0.05, h: 0.055 } };
D.secondaries.push('silbido'); D.botGuns.push('silbido');
if (D.wm && D.wm.cobre) { D.wm.pnueve = Object.assign({}, D.wm.cobre, { L: 0.24 }); D.wm.silbido = Object.assign({}, D.wm.cobre, { L: 0.27 }); }
for (const id in TACW) { const w = D.weapons[id], t = TACW[id]; if (!w) continue; Object.assign(w, { dmg: t.dmg, min: t.min, head: t.head, leg: 0.85, base: t.base, move: t.move, pen: t.pen, rpm: t.rpm, mag: t.mag, res: t.res }); }
// patrón de retroceso fijo por arma: primeros disparos suben, luego oscila hacia los lados de forma aprendible
D.recoil = id => {
  let s = 0; for (const ch of id) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const ph = (s % 628) / 100, dir = s % 2 ? 1 : -1;
  return i => [i < 7 ? 1 : 0.35, i < 7 ? (i % 2 ? 0.08 : -0.06) : dir * Math.sin(ph + i * 0.55) * 1.05];
};
D.TAC = { buy: 30, live: 115, plant: 4, defuse: 7, fuse: 45, end: 7, start: 800, max: 9000, win: 3000, loss: [1900, 2400, 2900], kill: 200, plantBonus: 300, toWin: 13, half: 12, otCredits: 5000 };
D.tacPrice = { pnueve: 0, silbido: 450, cobre: 800, colibri: 950, vibora: 1600, yunque: 1600, trueno: 1850, lince: 2300, tempestad: 2500, kestrel: 2900, bastion: 3000, goliat: 3200, aguijon: 4700 };
D.tacCats = [['Pistolas', ['pnueve', 'silbido', 'cobre']], ['Subfusiles', ['colibri', 'vibora']], ['Escopetas', ['yunque', 'trueno']], ['Fusiles', ['tempestad', 'kestrel', 'bastion', 'lince']], ['Pesadas', ['goliat', 'aguijon']]];
D.armor = { light: { name: 'Escudo ligero', price: 400, v: 25 }, heavy: { name: 'Escudo pesado', price: 1000, v: 50 } };
D.CORE = 'Núcleo';   // el dispositivo que se planta

// --- Habilidades: tipos genéricos con parámetros (ver 15_abilities.js) ---
// key: C/Q = compradas, E = gratuita por ronda, X = definitiva (pts)
const AB = (key, name, kind, desc, o) => Object.assign({ key, name, kind, desc, cost: 0, max: 1, pts: 0 }, o || {});
D.agents = [
  { id: 'brasa', name: 'Brasa', role: 'Duelista', col: 0xff6a2a, col2: 0x5a1d0c, bio: 'Incendiaria de cuerpo a cuerpo. Entra la primera y deja el sitio en llamas.', ab: [
    AB('C', 'Charco ígneo', 'molly', 'Lanza una granada que deja fuego en el suelo durante 7 s.', { cost: 200 }),
    AB('Q', 'Zancada', 'dash', 'Te impulsa varios metros en la dirección en la que te mueves.', { cost: 150, max: 2 }),
    AB('E', 'Rescoldo', 'heal', 'Recuperas 50 de vida en 3 s.', { amt: 50 }),
    AB('X', 'Llamarada', 'strike', 'Tres explosiones de fuego caen donde apuntas.', { pts: 7 })] },
  { id: 'kaze', name: 'Kaze', role: 'Duelista', col: 0x9fe6ff, col2: 0x1b4a5e, bio: 'Viento y velocidad. Ciega, se escurre y desaparece.', ab: [
    AB('C', 'Bruma corta', 'smoke', 'Una nube pequeña de humo durante 6 s.', { cost: 100, max: 2, r: 3, dur: 6 }),
    AB('Q', 'Ráfaga cegadora', 'flash', 'Destello que ciega a quien lo mire.', { cost: 250 }),
    AB('E', 'Remolino', 'dash', 'Impulso rápido en la dirección de movimiento.', {}),
    AB('X', 'Tormenta', 'rampage', 'Durante 10 s: más velocidad, recarga al instante y cadencia +20 %.', { pts: 7 })] },
  { id: 'rafaga', name: 'Ráfaga', role: 'Duelista', col: 0xffd23a, col2: 0x5a4300, bio: 'Explosivos y aturdimiento para romper cualquier defensa.', ab: [
    AB('C', 'Onda', 'concuss', 'Granada que aturde a todo el que pille cerca.', { cost: 200 }),
    AB('Q', 'Estallido', 'flash', 'Destello cegador.', { cost: 250, max: 2 }),
    AB('E', 'Impulso', 'dash', 'Impulso rápido.', {}),
    AB('X', 'Martillo', 'strike', 'Un impacto devastador donde apuntas.', { pts: 8, n: 1, dmg: 300, r: 7 })] },
  { id: 'vigia', name: 'Vigía', role: 'Iniciador', col: 0x5ad07a, col2: 0x13401f, bio: 'Rastreadora. Nadie se esconde de sus dardos.', ab: [
    AB('C', 'Cable trampa', 'trap', 'Cable que revela y frena al enemigo que lo cruce.', { cost: 200 }),
    AB('Q', 'Destello', 'flash', 'Destello cegador.', { cost: 200 }),
    AB('E', 'Dardo sónico', 'reveal', 'Revela a los enemigos cercanos al impacto durante 4 s.', {}),
    AB('X', 'Cacería', 'revealAll', 'Revela a todo el equipo enemigo durante 8 s.', { pts: 8 })] },
  { id: 'halcon', name: 'Halcón', role: 'Iniciador', col: 0x7aa6ff, col2: 0x17264f, bio: 'Abre sitios con destellos y ondas de choque.', ab: [
    AB('C', 'Choque', 'concuss', 'Aturde la zona de impacto.', { cost: 250 }),
    AB('Q', 'Bengala', 'flash', 'Destello cegador.', { cost: 250, max: 2 }),
    AB('E', 'Ojo', 'reveal', 'Revela a los enemigos cercanos al impacto.', {}),
    AB('X', 'Apagón', 'blindAll', 'Ciega a todos los enemigos que te tengan a la vista.', { pts: 7 })] },
  { id: 'cardo', name: 'Cardo', role: 'Iniciador', col: 0xc06bff, col2: 0x3a1557, bio: 'Espinas que frenan y gas que revela.', ab: [
    AB('C', 'Zarzal', 'slow', 'Campo que frena a quien lo pise durante 5 s.', { cost: 150 }),
    AB('Q', 'Espora', 'reveal', 'Revela enemigos en la zona.', { cost: 200 }),
    AB('E', 'Púa', 'concuss', 'Aturde la zona de impacto.', {}),
    AB('X', 'Floración', 'strike', 'Cuatro estallidos de espinas en la zona.', { pts: 7, n: 4, dmg: 110, r: 5 })] },
  { id: 'niebla', name: 'Niebla', role: 'Controlador', col: 0xb7c2cc, col2: 0x2c3540, bio: 'Corta visiones con humo y castiga a quien lo cruza.', ab: [
    AB('C', 'Ascua', 'molly', 'Fuego en el suelo durante 7 s.', { cost: 200 }),
    AB('Q', 'Lodo', 'slow', 'Campo que frena.', { cost: 100 }),
    AB('E', 'Cortina', 'smoke', 'Nube de humo de 15 s donde apuntes.', { max: 2 }),
    AB('X', 'Encierro', 'lockdown', 'Tras 4 s, aturde a todos los enemigos en una gran zona.', { pts: 8 })] },
  { id: 'umbra', name: 'Umbra', role: 'Controlador', col: 0x8a5cff, col2: 0x22104a, bio: 'Sombras y destellos. Juega desde donde no la esperas.', ab: [
    AB('C', 'Velo', 'flash', 'Destello cegador.', { cost: 250 }),
    AB('Q', 'Penumbra', 'smoke', 'Nube de humo.', { cost: 100, max: 2 }),
    AB('E', 'Paso sombrío', 'dash', 'Te desplazas rápido unos metros.', {}),
    AB('X', 'Eclipse', 'blindAll', 'Ciega a los enemigos que te ven.', { pts: 7 })] },
  { id: 'ceniza', name: 'Ceniza', role: 'Controlador', col: 0xff8f6a, col2: 0x4a1f12, bio: 'Humo y estimulantes para su equipo.', ab: [
    AB('C', 'Humareda', 'smoke', 'Nube de humo.', { cost: 100 }),
    AB('Q', 'Estímulo', 'stim', 'Tú y tus aliados cercanos disparáis y os movéis más rápido 8 s.', { cost: 200 }),
    AB('E', 'Pantalla', 'smoke', 'Nube de humo.', {}),
    AB('X', 'Bombardeo', 'strike', 'Tres explosiones donde apuntas.', { pts: 7 })] },
  { id: 'muralla', name: 'Muralla', role: 'Centinela', col: 0x48c9b0, col2: 0x0f3a33, bio: 'Construye muros y cierra pasillos.', ab: [
    AB('C', 'Alambre', 'trap', 'Cable trampa que revela y frena.', { cost: 200, max: 2 }),
    AB('Q', 'Cemento', 'slow', 'Campo que frena.', { cost: 200 }),
    AB('E', 'Muro', 'wall', 'Levanta un muro de 15 s donde apuntes.', {}),
    AB('X', 'Fortaleza', 'wall', 'Un muro enorme de 25 s.', { pts: 6, len: 16, dur: 25 })] },
  { id: 'sutura', name: 'Sutura', role: 'Centinela', col: 0x7af0c9, col2: 0x0f4033, bio: 'Sanadora. Mantiene vivo al equipo y lo devuelve a la lucha.', ab: [
    AB('C', 'Barrera', 'wall', 'Muro corto de 12 s.', { cost: 300, len: 5, dur: 12 }),
    AB('Q', 'Gel', 'slow', 'Campo que frena.', { cost: 200 }),
    AB('E', 'Sutura', 'heal', 'Cura 60 a ti o al aliado más cercano que mires.', { amt: 60, ally: 1 }),
    AB('X', 'Resurgir', 'revive', 'Revive al aliado caído más cercano.', { pts: 7 })] },
  { id: 'cerrojo', name: 'Cerrojo', role: 'Centinela', col: 0xd0d6de, col2: 0x2a3038, bio: 'Defensa pura: trampas, escudos y cierre total.', ab: [
    AB('C', 'Cepo', 'trap', 'Cable trampa.', { cost: 200 }),
    AB('Q', 'Coraza', 'shield', 'Ganas 50 de escudo extra.', { cost: 200 }),
    AB('E', 'Sensor', 'trap', 'Cable trampa.', {}),
    AB('X', 'Cerrojazo', 'lockdown', 'Tras 4 s, aturde a todos los enemigos en una gran zona.', { pts: 8 })] },
];
D.agentById = {}; for (const a of D.agents) D.agentById[a.id] = a;
D.roles = { Duelista: 'Entra primero y gana duelos.', Iniciador: 'Revela y abre el camino.', Controlador: 'Corta visiones con humo.', Centinela: 'Cierra zonas y protege.' };

// --- Rangos: ver src/ranks/27_ranks.js (un solo sistema) ---

// --- Colección: tarjetas, títulos, grafitis, cuchillos ---
D.cards = [
  { id: 'base', name: 'Recluta', c: ['#1d2633', '#0b0f15', '#d9f74a'], p: 'lines' }, { id: 'amanecer', name: 'Amanecer', c: ['#ff8a3d', '#2a0f2a', '#ffd84a'], p: 'sun', price: 300 },
  { id: 'neon', name: 'Neón', c: ['#12131a', '#ff2bd6', '#00e5ff'], p: 'grid', price: 300 }, { id: 'bosque', name: 'Bosque', c: ['#183a26', '#07140c', '#9cff3a'], p: 'tri', price: 300 },
  { id: 'marea', name: 'Marea', c: ['#0d2a6b', '#040b1d', '#3fe0d0'], p: 'waves', price: 400 }, { id: 'ceniza', name: 'Ceniza', c: ['#3a3a3a', '#101010', '#ff6a2a'], p: 'shards', price: 400 },
  { id: 'nucleo', name: 'Núcleo', c: ['#2a1057', '#07030f', '#b36bff'], p: 'rings', price: 500 }, { id: 'dorada', name: 'Dorada', c: ['#6b4a12', '#140d02', '#ffd84a'], p: 'lines', price: 800 },
  { id: 'rango', name: 'Ascenso', c: ['#0f2a33', '#03090b', '#e04aff'], p: 'rings', rank: 3 }, { id: 'leyenda', name: 'Quásar', c: ['#2a1466', '#07051a', '#8fe9ff'], p: 'rings', rank: 8 },
];
D.titles = [
  { id: 'recluta', n: 'Recluta' }, { id: 'tirador', n: 'Tirador', req: ['hs', 100] }, { id: 'imparable', n: 'Imparable', req: ['kills', 300] },
  { id: 'veterano', n: 'Veterano', req: ['matches', 25] }, { id: 'ganador', n: 'Ganador', req: ['wins', 15] }, { id: 'clutch', n: 'Rey del clutch', req: ['clutch', 3] },
  { id: 'artificiero', n: 'Artificiero', req: ['plants', 20] }, { id: 'desactivador', n: 'Desactivador', req: ['defuses', 10] },
];
D.sprays = [
  { id: 'calavera', n: 'Calavera' }, { id: 'rayo', n: 'Rayo' }, { id: 'diana', n: 'Diana', price: 150 }, { id: 'corona', n: 'Corona', price: 250 },
  { id: 'gg', n: 'GG', price: 150 }, { id: 'ojo', n: 'Ojo', price: 200 }, { id: 'llama', n: 'Llama', price: 200 }, { id: 'estrella', n: 'Estrella', price: 150 },
];
D.knives = [
  { id: 'base', n: 'Estándar', c: 'base' }, { id: 'oro', n: 'Oro', c: 'oro', price: 1200 }, { id: 'neon', n: 'Neón', c: 'neon', price: 900 },
  { id: 'magma', n: 'Magma', c: 'magma', price: 1200 }, { id: 'vacio', n: 'Vacío', c: 'vacio', price: 1200 }, { id: 'aurora', n: 'Aurora', c: 'aurora', price: 2000 },
];
D.botNames.push('Quimera', 'Nébula', 'Sable', 'Trueno_7', 'Ícaro', 'Brújula', 'Zarpa', 'Onix', 'Kairo', 'Lince_Gris', 'Atlas', 'Mistral', 'Raijin', 'Selene', 'Vortex_K', 'Duna', 'Pixel', 'Granito', 'Neón_Rojo', 'Hidra', 'Rocío', 'Bastet', 'Orión', 'Fénix_Azul');

// --- Mapas tácticos: de celdas a la estructura que usa el mundo ---
const TACVIS = {
  // Linterna: noche. La luna es casi blanca (el cel solo usa su tono) y la oscuridad sale de la luz global (amb), los tintes y el cielo
  linterna: { skyline: 1, name: 'Linterna', desc: 'Mercado nocturno de Neo-Kaigan: farolillos, neón y puestos. Plaza con templete en A, lonja cubierta en B y quiosco en el medio.', theme: 'mercado', night: 1, amb: 0.6, dress: 'zoco', ciudad: { neon: 0.85, lan: 0.9, cable: 0.85, graf: 0.6, vend: 9 },
    sky: 0x3b2a63, skyTop: 0x0a0c2a, ground: 0x2b2742, wall: 0x5e5378, cols: [0x6a5d86, 0x5e5378, 0x72628c], sun: 0xdde4ff, sunI: 1, sunDir: [0.42, 0.7, -0.52], hemiI: 0.6, fogFar: 200, fogNear: 34,
    decor: [0x3a3550, 0x2e2a44, 0x4a4060], vcol: 0x7a5a48, grad: [0.3, 0.46],
    zonaPal: { A: { muro: 0xa8728a, muro2: 0x96637c, remate: 0x5a2a3c, bajo: 0x9a6a70 }, B: { muro: 0x5f8ea6, muro2: 0x527f98, remate: 0x1f3f5e, bajo: 0x5c8196 }, M: { muro: 0x8a7ea3, muro2: 0x7c7096, remate: 0x3a3352, bajo: 0x7e7290 } } },
  darsena: { skyline: 1, name: 'Dársena', desc: 'Puerto de contenedores a media mañana. Patio de contenedores con grúa en A, almacén cubierto con entreplanta en B y un canal con puente en el medio.', theme: 'puerto', openE: 1, dress: 'astillero', ciudad: { neon: 0.25, lan: 0.05, cable: 0.3, graf: 0.65, vend: 3, ivy: 0.2 },
    sky: 0xbdf2ec, skyTop: 0x0f9db5, ground: 0x9ba2a9, wall: 0xc9d1d9, cols: [0xd2564a, 0x3c7fb5, 0x4f9f6f, 0xe39a3c], kcols: [C_.R, C_.B, C_.Gn, C_.O, C_.CA, C_.CB], vcol: C_.CA,
    sun: 0xffe8c4, sunI: 2.3, sunDir: [0.5, 0.62, -0.38], hemiI: 0.85, decor: [0x6f757d, 0x5a6068, 0x8a6d4b],
    zonaPal: { A: { muro: 0xeea27a, muro2: 0xe08e66, remate: 0xb8452a, bajo: 0xd99470 }, B: { muro: 0x9fc2d8, muro2: 0x8ab2cc, remate: 0x245e8a, bajo: 0x8eb0c6 }, M: { muro: 0xf0dfa6, muro2: 0xe6d08c, remate: 0x6f7480, bajo: 0xd8c690 } } },
  cuspide: { skyline: 1, ccol: 0xaeb4bf, name: 'Cúspide', desc: 'Azotea de una torre corporativa al atardecer, con la ciudad a tus pies. Helipuerto en A, jardín en B y el núcleo de ascensores en el medio.', theme: 'azotea', dusk: 1, open: 1, dress: 'azotea', ciudad: { neon: 0.3, lan: 0, cable: 0.1, graf: 0.12, vend: 2, ivy: 0.6 }, groundSurf: 'baldosa',
    sky: 0xffb48c, skyTop: 0x3a3c8c, ground: 0x8a8fa0, wall: 0xd8d4cc, cols: [0xd8d4cc, 0xcac6c2, 0xe2ded6], sun: 0xffd6a8, sunI: 2.2, sunDir: [-0.74, 0.34, 0.58], hemiI: 0.8, fogFar: 420, fogNear: 60,
    decor: [0x5a5f78, 0x4a4f68, 0x6a6f88], vcol: 0xb8bcc6, grad: [0.16, 0.36], cloudBand: [0.3, 0.16],
    zonaPal: { A: { muro: 0xf2bf94, muro2: 0xe8ad80, remate: 0xc0582e, bajo: 0xe2a882 }, B: { muro: 0x9fd2c4, muro2: 0x8cc4b4, remate: 0x2a7a6e, bajo: 0x90c2b2 }, M: { muro: 0xe2dbe6, muro2: 0xd4ccda, remate: 0x6a6480, bajo: 0xcfc8d4 } } },
  campo: { name: 'Campo de tiro', desc: 'Entrena puntería, habilidades y el plantado.', theme: 'astillero', sky: 0xbcd0de, skyTop: 0x3c74c4, ground: 0x6a6e74, wall: 0x6f757d, cols: [0x6f757d], sun: 0xfff1d6, sunI: 2.3, sunDir: [0.5, 0.85, 0.28], hemiI: 0.7, decor: [0x6f757d, 0x5a6068] },
};
const CELL = 1.5;
D.tacMaps = {};
for (const id in D.tacRaw) {
  const r = D.tacRaw[id], v = TACVIS[id], rows = r.rows, CW = rows[0].length, CH = rows.length, W = CW * CELL, Dp = CH * CELL;
  const cx = x => (x + 0.5) * CELL - W / 2, cz = z => (z + 0.5) * CELL - Dp / 2, pt = p => [cx(p[0]), cz(p[1])];
  // une celdas iguales en rectángulos (muros, coberturas y cajas)
  const used = rows.map(row => row.split('').map(() => false)), boxes = [];
  // alturas: dígitos = suelo elevado (x0,4 m); coberturas y cajas se apoyan sobre el suelo más alto de alrededor
  const dg = (x, z) => { const c = rows[z] && rows[z][x]; return c >= '1' && c <= '9' ? +c : 0; };
  const base = (x, z) => { let m = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m = Math.max(m, dg(x + b, z + a)); return m; };
  const key = (x, z) => { const c = rows[z][x]; return c === 'h' ? 'q' : c === '#' || c === 'k' || c === 'v' || c === '~' ? c : c === 'l' || c === 'c' ? c + base(x, z) : c >= '1' && c <= '9' ? 'h' + c : null; };
  const H = { '#': 6.5, l: 1.1, c: 1.6, k: 2.6, v: 3.9 }, COL = { '#': null, l: C_.LOW, c: v.ccol || C_.CR }, KC = v.kcols || [C_.R, C_.B, C_.Gn, C_.O, C_.CA, C_.CB];
  for (let z = 0; z < CH; z++) for (let x = 0; x < CW; x++) {
    const k = key(x, z); if (!k || used[z][x]) continue; const ch = k[0];
    let x1 = x; while (x1 + 1 < CW && key(x1 + 1, z) === k && !used[z][x1 + 1]) x1++;
    let z1 = z; outer: while (z1 + 1 < CH) { for (let q = x; q <= x1; q++) if (key(q, z1 + 1) !== k || used[z1 + 1][q]) break outer; z1++; }
    for (let zz = z; zz <= z1; zz++) for (let q = x; q <= x1; q++) used[zz][q] = true;
    const bx = cx(x) + (x1 - x) * CELL / 2, bz = cz(z) + (z1 - z) * CELL / 2, w = (x1 - x + 1) * CELL, d = (z1 - z + 1) * CELL;
    if (ch === 'h') boxes.push([bx, bz, w, d, +k[1] * 0.4, C_.PLAT, 0, 1]);
    else if (ch === '#') boxes.push([bx, bz, w, d, H['#'], v.cols[(x * 7 + z * 3) % v.cols.length]]);
    // contenedores: dos apilados de colores distintos (5,2 m); vagón, quiosco o caseta: un bloque de 3,9 m
    else if (ch === 'k') { const a = (x * 5 + z * 3) % KC.length; boxes.push([bx, bz, w, d, H.k, KC[a], 0]); boxes.push([bx, bz, w * 0.98, d * 0.98, H.k, KC[(a + 2) % KC.length], H.k]); }
    else if (ch === 'v') boxes.push([bx, bz, w, d, H.v, v.vcol || v.cols[0], 0]);
    else if (ch === 'q') boxes.push([bx, bz, w, d, 3.6, v.vcol || v.cols[0], 0, 0, 'metal', 1]);   // vehículo (celda h): solo colisión
    else if (ch === '~') boxes.push([bx, bz, w, d, 0.1, C_.CONC, -0.7, 0, 'agua', 1]);   // agua: choca y recibe balas, no se dibuja
    else { const y0 = +k[1] * 0.4; boxes.push([bx, bz, w, d, H[ch], COL[ch], y0]); }
  }
  const cells = ch => { const o = []; rows.forEach((row, z) => { for (let x = 0; x < CW; x++) if (row[x] === ch) o.push([x, z]); }); return o; };
  const rect = (cl) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of cl) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [cx(x0) - CELL / 2, cz(z0) - CELL / 2, cx(x1) + CELL / 2, cz(z1) + CELL / 2]; };
  const atk = cells('a').map(pt), def = cells('d').map(pt), A = cells('A'), B = cells('B');
  const pick = (arr, n) => { const o = []; const step = Math.max(1, Math.floor(arr.length / n)); for (let i = 0; i < arr.length && o.length < n; i += step) o.push(arr[i]); return o; };
  const sites = {};
  for (const s of ['A', 'B']) { const cl = s === 'A' ? A : B, sd = r.sites[s]; sites[s] = { cells: new Set(cl.map(c => c[0] + ',' + c[1])), rect: rect(cl), center: pt(cl[Math.floor(cl.length / 2)] || [0, 0]), entries: sd.entries.map(pt), holds: sd.holds.map(pt), smokes: sd.smokes.map(pt), stage: (r.stage[s] || []).map(pt) }; }
  const free = []; rows.forEach((row, z) => { for (let x = 0; x < CW; x++) if ('.aAdBo'.includes(row[x])) free.push(pt([x, z])); });
  const heightAt = (x, z) => { const gx = Math.floor((x + W / 2) / CELL), gz = Math.floor((z + Dp / 2) / CELL); return gz >= 0 && gz < CH && gx >= 0 && gx < CW ? dg(gx, gz) * 0.4 : 0; };
  const ffa = pick(free.filter((_, i) => i % 7 === 3), 14);
  const box4 = q => [cx(q[0]) - CELL / 2, cz(q[1]) - CELL / 2, cx(q[2]) + CELL / 2, cz(q[3]) + CELL / 2];
  const surf = (r.surf || []).map(q => ({ s: q[0], r: box4(q.slice(1, 5)), up: q[5] }));
  const lights = (r.lights || []).map(q => ({ x: cx(q[0]), z: cz(q[1]), c: q[2], r: q[3] * CELL, y: q[4] || 3.2 }));
  const roofs = (r.roofs || []).map(q => ({ r: box4(q.slice(0, 4)), y: q[4], k: q[5] }));
  const props = {}; for (const k in r.props || {}) { const q = r.props[k]; props[k] = typeof q[0] === 'number' ? pt(q) : q.map(pt); }
  D.tacMaps[id] = Object.assign({}, v, {
    id, tac: true, heightAt, size: [W, Dp], boxes, rows, cell: CELL, CW, CH, fogFar: v.fogFar || 230, surf, lights, roofs, props, open: !!(r.open || v.open),
    spawns: [pick(atk, 6), def.length ? pick(def, 6) : pick(free.filter(p => p[1] < -Dp / 2 + 8), 6)], atkCells: atk, defCells: def, atkRect: rect(cells('a')), defRect: cells('d').length ? rect(cells('d')) : [-1, -Dp / 2 + 3, 1, -Dp / 2 + 5],
    doors: (r.doors || []).map(d => ({ x0: cx(d[0]) - CELL / 2, z0: cz(d[1]) - CELL / 2, x1: cx(d[2]) + CELL / 2, z1: cz(d[3]) + CELL / 2 })),
    ffa, zones: [sites.A.center, pt(r.mid[0]), sites.B.center], hot: [].concat(sites.A.holds, sites.B.holds, r.mid.map(pt)),
    sites, mid: r.mid.map(pt), orbs: cells('o').map(pt), callouts: r.zones.map(q => ({ n: q[0], x0: cx(q[1]) - CELL / 2, z0: cz(q[2]) - CELL / 2, x1: cx(q[3]) + CELL / 2, z1: cz(q[4]) + CELL / 2 })),
    siteAt(x, z) { const gx = Math.floor((x + W / 2) / CELL), gz = Math.floor((z + Dp / 2) / CELL), c = rows[gz] && rows[gz][gx]; return c === 'A' || c === 'B' ? c : null; },
    callout(x, z) { let best = null; for (const c of this.callouts) if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) { if (!best || (c.x1 - c.x0) * (c.z1 - c.z0) < (best.x1 - best.x0) * (best.z1 - best.z0)) best = c; } return best ? best.n : ''; },
  });
}

// --- Modos: tácticos y arcade ---
Object.assign(D.modes, {
  comp: { id: 'comp', name: 'Competitivo', desc: 'Partidas 5c5 por rondas con rango. Gana el primero en llegar a 13.', tac: 1, ranked: 1, teams: 1, players: 10, toWin: 13 },
  unrated: { id: 'unrated', name: 'No competitivo', desc: 'Las mismas reglas que el competitivo, sin rango.', tac: 1, teams: 1, players: 10, toWin: 13 },
  rush: { id: 'rush', name: 'Carrera rápida', desc: 'Gana 4 rondas. Armas iguales y aleatorias, habilidades gratis.', tac: 1, teams: 1, players: 10, toWin: 4, rush: 1 },
  duo: { id: 'duo', name: 'Escaramuza 2c2', desc: 'Rondas tácticas por parejas. Gana el primero en llegar a 5.', tac: 1, teams: 1, players: 4, toWin: 5 },
  dm: { id: 'dm', name: 'Combate a muerte', desc: 'Todos contra todos, 14 minutos o 40 bajas. Armas gratis.', teams: 0, limit: 40, players: 10, dm: 1, time: 840 },
  range: { id: 'range', name: 'Campo de tiro', desc: 'Armería, galería de dianas, arena de bots, pruebas con récord, retroceso, plantado y parkour.', teams: 1, players: 7, range: 1, limit: 1e9 },
});
D.lobbyModes = ['unrated', 'comp', 'dm', 'rush', 'duo', 'arcade'];
D.arcadeModes = ['tdm', 'dom', 'ffa', 'kc', 'zom', 'gun'];
D.tacMapIds = ['linterna', 'darsena', 'cuspide'];

// --- Perfil táctico (se guarda junto al resto del perfil) ---
D.tacDefaults = () => ({
  rank: { tier: 0, div: 0, rr: 0 }, peak: { tier: 0, div: 0 }, season: 1, placed: 0, placeW: 0, games: 0, history: [], agents: {}, agent: 'brasa',
  owned: { cards: ['base', 'amanecer'], sprays: ['calavera', 'rayo'], knives: ['base'] }, card: 'base', title: 'recluta', spray: 'calavera', knife: 'base',
  cross: { col: '#d9f74a', th: 2, len: 6, gap: 4, out: 1, dot: 0, inner: 1, alpha: 1 }, outline: 'rojo', abandons: 0, penaltyUntil: 0,
  store: { date: '', items: [] }, st: { plants: 0, defuses: 0, clutch: 0, rounds: 0, aces: 0, dmg: 0 }, party: [], friends: null, chat: [], seenIntro: 0,
});
D.outlines = { rojo: '#ff3b3b', amarillo: '#ffe23b', morado: '#c34bff' };
(function () {
  const L = Save.load.bind(Save);
  Save.load = function () {
    L(); const d = D.tacDefaults(), t = P.tac || {};
    P.tac = Object.assign(d, t); P.tac.cross = Object.assign(d.cross, t.cross || {}); P.tac.st = Object.assign(d.st, t.st || {}); P.tac.owned = Object.assign(d.owned, t.owned || {});
    for (const id in D.weapons) if (!P.weapons[id]) P.weapons[id] = { kills: 0, hs: 0, camo: 'base', att: [] };
    P.settings = Object.assign({ shadows: -1, post: -1, rscale: 1, fullscreen: 0, tac1: 0 }, P.settings);
    if (!P.settings.tac1) { P.settings.tac1 = 1; P.sel.mode = 'unrated'; P.sel.map = 'random'; P.settings.quality = Math.min(P.settings.quality, 1); }
    if (!D.modes[P.sel.mode]) P.sel.mode = 'unrated';
  };
})();
