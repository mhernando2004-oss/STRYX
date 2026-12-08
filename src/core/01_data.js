'use strict';
/* ===== STRYX — datos del juego ===== */
const G = { state: 'menu', now: 0, soldiers: [], noLock: false, diff: 1, shake: 0 };
const D = {};
D.TITLE = 'STRYX';
D.CLS = { ar: 'Fusil de asalto', smg: 'Subfusil', sg: 'Escopeta', lmg: 'Ametralladora ligera', mr: 'Fusil de tirador', sr: 'Francotirador', pi: 'Pistola' };

D.weapons = {
  kestrel: { name: 'Kestrel-7', cls: 'ar', dmg: 27, min: 18, rpm: 720, range: 22, mag: 30, reload: 2.0, hip: 2.6, ads: 0.25, rec: 0.016, recH: 0.006, adsT: 0.22, adsFov: 55, mob: 1, auto: 1, lvl: 1, sh: { len: 0.42, bar: 0.28, stock: 0.22, mag: 0.16, h: 0.085 } },
  bastion: { name: 'Bastión AR', cls: 'ar', dmg: 35, min: 24, rpm: 540, range: 28, mag: 25, reload: 2.3, hip: 3.0, ads: 0.2, rec: 0.022, recH: 0.007, adsT: 0.26, adsFov: 52, mob: 0.96, auto: 1, lvl: 5, sh: { len: 0.46, bar: 0.32, stock: 0.24, mag: 0.15, h: 0.095 } },
  vibora: { name: 'Víbora-9', cls: 'smg', dmg: 23, min: 13, rpm: 880, range: 12, mag: 32, reload: 1.7, hip: 1.9, ads: 0.5, rec: 0.012, recH: 0.007, adsT: 0.16, adsFov: 62, mob: 1.08, auto: 1, lvl: 1, sh: { len: 0.32, bar: 0.12, stock: 0.16, mag: 0.2, h: 0.08 } },
  colibri: { name: 'Colibrí', cls: 'smg', dmg: 19, min: 11, rpm: 1100, range: 10, mag: 40, reload: 1.9, hip: 2.2, ads: 0.6, rec: 0.011, recH: 0.009, adsT: 0.15, adsFov: 62, mob: 1.1, auto: 1, lvl: 9, sh: { len: 0.28, bar: 0.08, stock: 0, mag: 0.22, h: 0.085 } },
  trueno: { name: 'Trueno 12', cls: 'sg', dmg: 15, min: 4, pellets: 8, rpm: 80, range: 6, mag: 6, reload: 2.6, hip: 4.5, ads: 3.2, rec: 0.06, recH: 0.01, adsT: 0.22, adsFov: 62, mob: 1.02, auto: 0, lvl: 3, sh: { len: 0.4, bar: 0.42, stock: 0.24, mag: 0, h: 0.08, pump: 1 } },
  goliat: { name: 'Goliat', cls: 'lmg', dmg: 31, min: 24, rpm: 600, range: 30, mag: 75, reload: 4.2, hip: 3.6, ads: 0.3, rec: 0.017, recH: 0.006, adsT: 0.38, adsFov: 52, mob: 0.88, auto: 1, lvl: 12, sh: { len: 0.5, bar: 0.36, stock: 0.24, mag: 0.13, magW: 0.1, h: 0.1 } },
  lince: { name: 'Lince', cls: 'mr', dmg: 55, min: 40, rpm: 260, range: 40, mag: 12, reload: 2.2, hip: 3.4, ads: 0.08, rec: 0.035, recH: 0.006, adsT: 0.26, adsFov: 38, mob: 0.97, auto: 0, lvl: 7, scope: 1, sh: { len: 0.46, bar: 0.4, stock: 0.26, mag: 0.1, h: 0.085, optic: 1 } },
  aguijon: { name: 'Aguijón .50', cls: 'sr', dmg: 120, min: 95, rpm: 48, range: 80, mag: 5, reload: 3.0, hip: 7, ads: 0, rec: 0.09, recH: 0.01, adsT: 0.36, adsFov: 16, mob: 0.92, auto: 0, lvl: 4, scope: 1, sh: { len: 0.5, bar: 0.55, stock: 0.28, mag: 0.08, h: 0.09 } },
  tempestad: { name: 'Tempestad', cls: 'ar', dmg: 24, min: 17, rpm: 840, range: 18, mag: 35, reload: 2.1, hip: 2.4, ads: 0.3, rec: 0.014, recH: 0.009, adsT: 0.2, adsFov: 56, mob: 1.02, auto: 1, lvl: 15, sh: { len: 0.38, bar: 0.22, stock: 0.2, mag: 0.18, h: 0.09 } },
  yunque: { name: 'Yunque S-8', cls: 'sg', dmg: 12, min: 3, pellets: 8, rpm: 220, range: 5, mag: 8, reload: 2.8, hip: 5, ads: 3.6, rec: 0.045, recH: 0.01, adsT: 0.24, adsFov: 62, mob: 1, auto: 0, lvl: 18, sh: { len: 0.42, bar: 0.36, stock: 0.22, mag: 0.14, h: 0.09 } },
  pnueve: { name: 'P-Nueve', cls: 'pi', dmg: 30, min: 17, rpm: 420, range: 12, mag: 12, reload: 1.3, hip: 1.8, ads: 0.35, rec: 0.02, recH: 0.006, adsT: 0.12, adsFov: 65, mob: 1.1, auto: 0, lvl: 1, sh: { len: 0.2, bar: 0, stock: 0, mag: 0, h: 0.05 } },
  cobre: { name: 'Revólver Cobre', cls: 'pi', dmg: 62, min: 35, rpm: 170, range: 16, mag: 6, reload: 2.2, hip: 2.4, ads: 0.2, rec: 0.06, recH: 0.01, adsT: 0.15, adsFov: 62, mob: 1.08, auto: 0, lvl: 10, sh: { len: 0.16, bar: 0.12, stock: 0, mag: 0, h: 0.055, rev: 1 } },
};
D.primaries = ['kestrel', 'vibora', 'trueno', 'aguijon', 'bastion', 'lince', 'colibri', 'goliat', 'tempestad', 'yunque'];
D.secondaries = ['pnueve', 'cobre'];
D.gunOrder = ['vibora', 'kestrel', 'yunque', 'bastion', 'colibri', 'tempestad', 'lince', 'goliat', 'pnueve', 'cobre', 'trueno', 'aguijon'];
D.botGuns = ['kestrel', 'kestrel', 'vibora', 'vibora', 'bastion', 'colibri', 'trueno', 'goliat', 'lince', 'kestrel', 'vibora', 'aguijon', 'tempestad', 'yunque'];

D.attachments = {
  reflex: { name: 'Mira réflex', desc: 'Apuntado más limpio y preciso', lvl: 2, mod: { ads: 0.6, adsT: 0.95 } },
  canon: { name: 'Cañón largo', desc: '+25 % de alcance', lvl: 3, mod: { range: 1.25, mob: 0.98 } },
  cargador: { name: 'Cargador ampliado', desc: '+40 % de munición', lvl: 5, mod: { mag: 1.4, reload: 1.08 } },
  empu: { name: 'Empuñadura', desc: '−22 % de retroceso', lvl: 7, mod: { rec: 0.78, recH: 0.78 } },
  culata: { name: 'Culata ligera', desc: 'Apuntas y te mueves más rápido', lvl: 9, mod: { adsT: 0.8, mob: 1.04 } },
};
D.WLVL = [0, 4, 10, 18, 28, 40, 55, 72, 92, 115];

D.perks = [
  { ligero: ['Peso ligero', '+7 % de velocidad de movimiento'], acorazado: ['Acorazado', '+15 de vida máxima'], carronero: ['Carroñero', 'Recuperas munición con cada baja'] },
  { manos: ['Manos rápidas', 'Recargas y cambias de arma un 30 % más rápido'], vigor: ['Vigor', 'La vida empieza a regenerarse antes'], racha: ['Línea dura', 'Las rachas cuestan una baja menos'] },
  { sigilo: ['Sigilo', 'Los enemigos tardan más en detectarte'], firme: ['Pulso firme', '30 % menos dispersión desde la cadera'], granadero: ['Granadero', 'Llevas una granada letal y una táctica extra'] },
];

D.RAR = ['Común', 'Rara', 'Épica', 'Legendaria'];
D.RARC = ['#9aa4b1', '#3fa7ff', '#b36bff', '#ffb52e'];
D.camos = {
  base: { name: 'Estándar', rar: 0, c: ['#3a3f47', '#2b2f36', '#4b525b'], need: 0 },
  arena: { name: 'Arena', rar: 0, c: ['#b9a27a', '#8c7a58', '#d6c49c'], need: 15 },
  selva: { name: 'Selva', rar: 0, c: ['#3e5a34', '#26381f', '#6b7d3c'], need: 40 },
  artico: { name: 'Ártico', rar: 1, c: ['#dfe8ee', '#9fb4c2', '#ffffff'], need: 80 },
  carmesi: { name: 'Carmesí', rar: 2, c: ['#8e1b24', '#3d0b10', '#d83a45'], need: 130 },
  oro: { name: 'Oro', rar: 3, c: ['#e2b53c', '#a87a12', '#fff0a8'], need: 200, shiny: 1 },
  neon: { name: 'Neón', rar: 1, c: ['#12131a', '#00e5ff', '#ff2bd6'], price: 600, glow: '#0b5a66' },
  magma: { name: 'Magma', rar: 2, c: ['#1a0d08', '#ff5a1f', '#ffc23d'], price: 1500, glow: '#7a2408' },
  vacio: { name: 'Vacío', rar: 2, c: ['#0b0718', '#5b2bd9', '#a98bff'], price: 1500, glow: '#2a1470' },
  tigre: { name: 'Tigre', rar: 1, c: ['#d8862a', '#1b1310', '#f0b45a'], pass: 1 },
  digital: { name: 'Digital', rar: 1, c: ['#5d6b74', '#2a3238', '#93a4ae'], pass: 1 },
  cobalto: { name: 'Cobalto', rar: 2, c: ['#0d2a6b', '#081633', '#3f7bff'], pass: 1, glow: '#0a1e55' },
  fantasma: { name: 'Fantasma', rar: 3, c: ['#0b0c0f', '#1c2026', '#d9f74a'], pass: 1, glow: '#2c3a05' },
  aurora: { name: 'Aurora', rar: 3, c: ['#f2f2f2', '#bdbdbd', '#ffffff'], price: 3000, anim: 1 },
};
D.ops = {
  recluta: { name: 'Recluta', rar: 0, uni: 0x4a5560, vest: 0x2c333b, acc: 0xd9f74a },
  sombra: { name: 'Sombra', rar: 1, uni: 0x1c1f26, vest: 0x0f1115, acc: 0x3fa7ff, price: 500 },
  brasa: { name: 'Brasa', rar: 2, uni: 0x5a2a1c, vest: 0x2a1410, acc: 0xff5a1f, price: 1200 },
  vigia: { name: 'Vigía', rar: 2, uni: 0x3d4a2f, vest: 0x232b1b, acc: 0x9cff3a, pass: 1 },
  nomada: { name: 'Nómada', rar: 3, uni: 0xb79a6b, vest: 0x5b4426, acc: 0xff8a2a, pass: 1 },
  aureo: { name: 'Áureo', rar: 3, uni: 0xe8e2d0, vest: 0x8a6a1c, acc: 0xffc93a, price: 2500 },
};

D.modes = {
  tdm: { id: 'tdm', name: 'Duelo por equipos', desc: 'Elimina al equipo rival. Gana el primero que llegue a 75 bajas.', teams: 1, limit: 75, players: 12 },
  dom: { id: 'dom', name: 'Dominio', desc: 'Captura y defiende las zonas A, B y C. Gana quien sume 150 puntos.', teams: 1, limit: 150, players: 12 },
  ffa: { id: 'ffa', name: 'Todos contra todos', desc: 'Sin aliados. Gana el primero que consiga 25 bajas.', teams: 0, limit: 25, players: 8 },
  kc: { id: 'kc', name: 'Baja confirmada', desc: 'Recoge las placas de los caídos para que cuenten. Gana el primero en llegar a 50.', teams: 1, limit: 50, players: 12 },
  zom: { id: 'zom', name: 'Supervivencia zombi', desc: 'Oleadas sin fin. Gana puntos, compra armas en las paredes (E) y aguanta lo que puedas.', teams: 1, limit: 999, players: 1, solo: 1 },
  gun: { id: 'gun', name: 'Juego de armas', desc: 'Cada baja te da un arma nueva. Completa las 12 para ganar.', teams: 0, limit: 12, players: 8 },
};
D.MATCH_TIME = 480;

const C_ = { PLAT: 0x8a8f96, CONC: 0x8d939b, LOW: 0x777d86, CR: 0x9b7a4c, R: 0xb5483a, B: 0x2f6f9f, Gn: 0x3f8f5f, O: 0xd08a2e, S1: 0xd2b98a, S2: 0xc4a373, S3: 0xe0cfa8, ST: 0xa8977a, WD: 0x8a5a3a, CA: 0x4a6a8a, CB: 0x9a3a2a };
D.maps = {
  astillero: {
    id: 'astillero', name: 'Astillero', desc: 'Contenedores y líneas de tiro largas. Mediodía.', size: [68, 46], sky: 0xbcd0de, skyTop: 0x3c74c4, ground: 0x6a6e74, wall: 0x6f757d, sun: 0xfff1d6, sunI: 2.3, sunDir: [0.5, 0.85, 0.28], hemiI: 0.7, crane: 1, decor: [0x6f757d, 0x5a6068, 0x8a6d4b], decorKind: 'cont',
    boxes: [
      [-17, -8, 10, 2, 3.2, C_.R], [0, -8, 12, 2, 3.2, C_.CONC], [17, -8, 10, 2, 3.2, C_.B],
      [-17, 8, 10, 2, 3.2, C_.Gn], [0, 8, 12, 2, 3.2, C_.CONC], [17, 8, 10, 2, 3.2, C_.O],
      [0, 0, 3, 3, 3.6, C_.CONC], [-9, 0, 1, 5, 1.3, C_.LOW], [9, 0, 1, 5, 1.3, C_.LOW], [-16, 3, 2, 2, 1.2, C_.CR], [16, -3, 2, 2, 1.2, C_.CR], [-4, -4.5, 1.5, 1.5, 1.2, C_.CR], [4, 4.5, 1.5, 1.5, 1.2, C_.CR],
      [0, -17, 2.6, 6, 2.6, C_.B], [-10, -15, 2, 2, 1.2, C_.CR], [10, -15, 2, 2, 1.2, C_.CR], [-20, -13, 1, 4, 1.3, C_.LOW], [20, -17, 1, 4, 1.3, C_.LOW], [-5, -12, 1.5, 1.5, 1.5, C_.CR], [5, -20, 1.5, 1.5, 1.5, C_.CR], [-14, -20, 6, 2.6, 2.6, C_.O], [14, -12.5, 6, 2.6, 2.6, C_.Gn],
      [0, 17, 2.6, 6, 2.6, C_.R], [-11, 14, 2, 2, 1.2, C_.CR], [11, 18, 2, 2, 1.2, C_.CR], [-20, 17, 1, 4, 1.3, C_.LOW], [20, 13, 1, 4, 1.3, C_.LOW], [-6, 20, 1.5, 1.5, 1.5, C_.CR], [6, 12, 1.5, 1.5, 1.5, C_.CR], [14, 20, 6, 2.6, 2.6, C_.B], [-14, 12.5, 6, 2.6, 2.6, C_.O],
      [-27, -5, 1, 6, 3, C_.CONC], [-27, 5, 1, 6, 3, C_.CONC], [27, -5, 1, 6, 3, C_.CONC], [27, 5, 1, 6, 3, C_.CONC], [-24, -17, 2, 2, 1.2, C_.CR], [24, 17, 2, 2, 1.2, C_.CR],
    ],
    spawns: [[[-31, -19], [-31, -13], [-31, -3], [-31, 3], [-31, 13], [-31, 19]], [[31, -19], [31, -13], [31, -3], [31, 3], [31, 13], [31, 19]]],
    ffa: [[-31, -19], [-31, 19], [31, -19], [31, 19], [-31, 0], [31, 0], [-8, -21], [8, 21], [0, -11.5], [0, 11.5], [-22, 0], [22, 0]],
    zones: [[-21, 0], [0, 0], [21, 0]],
    hot: [[-9, -8], [9, -8], [-9, 8], [9, 8], [0, -12], [0, 12], [-6, 0], [6, 0], [-15, -16], [15, 16], [15, -17], [-15, 17], [-24, -10], [24, 10]],
  },
  zoco: {
    id: 'zoco', name: 'Zoco', desc: 'Calles estrechas y combate cercano. Tarde de calor.', size: [60, 44], sky: 0xf0cf9f, skyTop: 0x5d8fcf, ground: 0xb39a6e, wall: 0xb8a078, sun: 0xffd9a0, sunI: 2.4, sunDir: [-0.55, 0.62, 0.4], hemiI: 0.8, decor: [0xc9ad82, 0xb59a70, 0xd8c39d],
    boxes: [
      [-18, -8, 8, 4, 4.5, C_.S1], [-6, -8, 6, 4, 3.5, C_.S2], [7, -8, 8, 4, 5, C_.S3], [19, -8, 6, 4, 3.5, C_.S1],
      [-19, 8, 6, 4, 3.5, C_.S2], [-7, 8, 8, 4, 5, C_.S1], [6, 8, 6, 4, 3.5, C_.S3], [18, 8, 8, 4, 4.5, C_.S2],
      [0, 0, 3, 3, 1, C_.ST], [-10, 1.5, 3, 1.5, 1.2, C_.WD], [10, -1.5, 3, 1.5, 1.2, C_.WD], [-5, -3.5, 1.2, 1.2, 1.2, C_.WD], [5, 3.5, 1.2, 1.2, 1.2, C_.WD], [-17, -2, 2, 4.2, 1.4, C_.CA], [17, 2, 2, 4.2, 1.4, C_.CB],
      [-10, -16, 4, 3, 3, C_.S3], [8, -15, 1, 5, 1.3, C_.ST], [0, -19, 2, 2, 1.2, C_.WD], [18, -17, 3, 3, 3, C_.S2], [-21, -14, 1.5, 1.5, 1.2, C_.WD],
      [10, 16, 4, 3, 3, C_.S1], [-8, 15, 1, 5, 1.3, C_.ST], [0, 19, 2, 2, 1.2, C_.WD], [-18, 17, 3, 3, 3, C_.S3], [21, 14, 1.5, 1.5, 1.2, C_.WD],
      [-24, 0, 1, 8, 3, C_.ST], [24, 0, 1, 8, 3, C_.ST],
    ],
    spawns: [[[-27.5, -18], [-27.5, -12], [-27.5, -6], [-27.5, 6], [-27.5, 12], [-27.5, 18]], [[27.5, -18], [27.5, -12], [27.5, -6], [27.5, 6], [27.5, 12], [27.5, 18]]],
    ffa: [[-27.5, -18], [-27.5, 18], [27.5, -18], [27.5, 18], [-27.5, 0], [27.5, 0], [0, -13], [0, 13], [-12, -20], [12, 20], [-13, 4], [13, -4]],
    zones: [[-20, 3], [0, 0], [20, -3]],
    hot: [[-11.5, -8], [0, -8], [13.5, -8], [-13.5, 8], [0, 8], [11.5, 8], [0, -14], [0, 14], [-5, 0], [5, 0], [-20, -18], [20, 18], [14, -18], [-14, 18]],
  },
};

D.maps.refineria = {
  id: 'refineria', name: 'Refinería', desc: 'Tuberías, tanques y suelo mojado. Atardecer.', size: [64, 48], sky: 0xf2905a, skyTop: 0x2c2a52, ground: 0x4a4d52, wall: 0x50545b, sun: 0xffa060, sunI: 2.6, sunDir: [-0.8, 0.28, -0.35], hemiI: 0.8, wet: 1, fogFar: 210, decor: [0x5b6068, 0x3d4148, 0x7a5a3a], decorKind: 'cont',
  boxes: [
    [0, 0, 4, 4, 4.5, C_.CONC], [-6, -5, 1, 6, 1.4, C_.LOW], [6, 5, 1, 6, 1.4, C_.LOW], [-5, 6, 2, 2, 1.2, C_.CR], [5, -6, 2, 2, 1.2, C_.CR],
    [-16, -10, 9, 3, 3.4, C_.O], [16, 10, 9, 3, 3.4, C_.O], [-16, 10, 3, 9, 3.4, C_.B], [16, -10, 3, 9, 3.4, C_.B],
    [-9, -18, 12, 1.2, 1.8, C_.LOW], [9, 18, 12, 1.2, 1.8, C_.LOW], [12, -18, 4, 4, 4, C_.CONC], [-12, 18, 4, 4, 4, C_.CONC], [3, -14, 2, 2, 1.2, C_.CR], [-3, 14, 2, 2, 1.2, C_.CR],
    [-24, 0, 2, 10, 2.4, C_.R], [24, 0, 2, 10, 2.4, C_.Gn], [-22, -18, 2.4, 2.4, 1.3, C_.CR], [22, 18, 2.4, 2.4, 1.3, C_.CR], [-25, 16, 4, 4, 3.6, C_.CONC], [25, -16, 4, 4, 3.6, C_.CONC],
    [-10, 2, 2, 2, 1.2, C_.CR], [10, -2, 2, 2, 1.2, C_.CR], [0, -9, 6, 1, 1.3, C_.LOW], [0, 9, 6, 1, 1.3, C_.LOW],
  ],
  spawns: [[[-29.5, -20], [-29.5, -13], [-29.5, -6], [-29.5, 6], [-29.5, 13], [-29.5, 20]], [[29.5, -20], [29.5, -13], [29.5, -6], [29.5, 6], [29.5, 13], [29.5, 20]]],
  ffa: [[-29.5, -20], [-29.5, 20], [29.5, -20], [29.5, 20], [-29.5, 0], [29.5, 0], [0, -21], [0, 21], [-8, -13], [8, 13], [-19, 2], [19, -2]],
  zones: [[-20, -16], [0, 5], [20, 16]],
  hot: [[-9, -5], [9, 5], [-4, -10], [4, 10], [-20, -4], [20, 4], [-15, -20], [15, 20], [6, -13], [-6, 13], [-10, 8], [10, -8], [0, -20], [0, 20]],
};
D.challenges = [
  { id: 'k25', text: 'Consigue 25 bajas', ev: 'kill', n: 25, xp: 1000, cr: 200 },
  { id: 'hs8', text: 'Consigue 8 tiros en la cabeza', ev: 'hs', n: 8, xp: 1000, cr: 200 },
  { id: 'win2', text: 'Gana 2 partidas', ev: 'win', n: 2, xp: 1200, cr: 250 },
  { id: 'm3', text: 'Juega 3 partidas', ev: 'match', n: 3, xp: 800, cr: 150 },
  { id: 'st5', text: 'Consigue una racha de 5 bajas', ev: 'streak5', n: 1, xp: 900, cr: 200 },
  { id: 'smg15', text: 'Consigue 15 bajas con subfusiles', ev: 'kill_smg', n: 15, xp: 900, cr: 200 },
  { id: 'ar15', text: 'Consigue 15 bajas con fusiles de asalto', ev: 'kill_ar', n: 15, xp: 900, cr: 200 },
  { id: 'cap4', text: 'Captura 4 zonas en Dominio', ev: 'cap', n: 4, xp: 1000, cr: 250 },
  { id: 'mel2', text: 'Consigue 2 bajas cuerpo a cuerpo', ev: 'kill_melee', n: 2, xp: 900, cr: 200 },
  { id: 'dbl3', text: 'Consigue 3 dobles bajas', ev: 'double', n: 3, xp: 1000, cr: 250 },
  { id: 'tag10', text: 'Recoge 10 placas en Baja confirmada', ev: 'tag', n: 10, xp: 1000, cr: 250 },
  { id: 'wave8', text: 'Llega a la oleada 8 en Zombis', ev: 'wave', n: 8, xp: 1200, cr: 300 },
  { id: 'zk60', text: 'Elimina 60 zombis', ev: 'zkill', n: 60, xp: 1000, cr: 250 },
];
D.botNames = ['Lobo_Gris', 'Kraken77', 'Saeta', 'Plomo_Fino', 'Rayo-X', 'Tormenta', 'ElZurdo', 'Cuervo', 'Mantis', 'Pólvora', 'Centinela', 'Fénix_09', 'Halcón', 'Víspera', 'Coloso', 'Bruma'];
D.tips = [
  'Mantén pulsado el botón derecho para apuntar: dispararás mucho más preciso.',
  'Pulsa C mientras corres para deslizarte. Salta al final para conservar la velocidad.',
  'Desliza (C mientras corres) y salta justo al acabar para salir disparado.',
  'Los enemigos aparecen en el minimapa cuando disparan.',
  'Con 3 bajas seguidas ganas el Radar; con 5, el Ataque aéreo.',
  'La granada aturdidora (T) deja a los enemigos sin poder disparar unos segundos.',
  'En Zombis, mantén E delante de un arma de la pared para comprarla.',
  'Los tiros en la cabeza hacen un 50 % más de daño.',
  'Cada arma sube de nivel con sus bajas y desbloquea accesorios y camuflajes.',
  'La vida se regenera sola si pasas unos segundos sin recibir daño.',
];
D.PASS_XP = 2500;
D.pass = (() => {
  const special = { 5: ['camo', 'tigre'], 12: ['camo', 'digital'], 20: ['op', 'vigia'], 28: ['camo', 'cobalto'], 36: ['camo', 'fantasma'], 50: ['op', 'nomada'] };
  const out = [];
  for (let i = 1; i <= 50; i++) out.push(special[i] ? { t: special[i][0], id: special[i][1] } : i % 10 === 0 ? { t: 'cr', n: 500 } : i % 3 === 0 ? { t: 'cr', n: 200 } : { t: 'cr', n: 100 });
  return out;
})();
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => { while (a > Math.PI) a -= 6.283185307; while (a < -Math.PI) a += 6.283185307; return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
