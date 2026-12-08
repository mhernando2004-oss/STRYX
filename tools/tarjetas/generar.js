// Genera las ilustraciones de las tarjetas (SVG → PNG con Chrome → WebP) y el catálogo tarjetas.json.
// Uso: node tools/tarjetas/generar.js   (necesita Playwright con Chrome y python3 con Pillow)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ARTE, S } = require('./arte.js');
const OUT = path.join(__dirname, '..', '..', 'assets_src', 'tarjetas'), TMP = '/tmp/tarjetas_png';
// rareza: común · rara · épica · legendaria · mítica. Desbloqueo: nivel (de cuenta), precio (créditos en la taquilla) o rango (tier).
// foco: punto de la imagen (0-1) en el que se centran los recortes alto, ancho y cuadrado.
const CATALOGO = [
  { id: 'base', nombre: 'Recluta', rareza: 'común', foco: [0.5, 0.42], nivel: 1, cita: 'Todos empiezan aquí' },
  { id: 'circuito', nombre: 'Circuito', rareza: 'común', foco: [0.5, 0.44], nivel: 3 },
  { id: 'marea', nombre: 'Marea alta', rareza: 'rara', foco: [0.5, 0.36], nivel: 5, cita: 'La ola no avisa' },
  { id: 'cumbre', nombre: 'Cumbre', rareza: 'rara', foco: [0.5, 0.42], nivel: 8 },
  { id: 'ceniza', nombre: 'Ceniza', rareza: 'rara', foco: [0.5, 0.4], precio: 300 },
  { id: 'cobalto', nombre: 'Muro de cobalto', rareza: 'rara', foco: [0.5, 0.45], precio: 300, cita: 'Por aquí no se pasa' },
  { id: 'neokaigan', nombre: 'Neo-Kaigan', rareza: 'épica', foco: [0.5, 0.5], precio: 450, cita: 'La ciudad nunca duerme' },
  { id: 'lince', nombre: 'Ojo de lince', rareza: 'épica', foco: [0.5, 0.42], nivel: 15 },
  { id: 'halo', nombre: 'Segundo aliento', rareza: 'épica', foco: [0.5, 0.38], precio: 450 },
  { id: 'ascua', nombre: 'Ascua', rareza: 'épica', foco: [0.5, 0.52], nivel: 20 },
  { id: 'nucleo', nombre: 'Núcleo', rareza: 'legendaria', foco: [0.5, 0.43], rango: 3, cita: 'Energía pura' },
  { id: 'tormenta', nombre: 'Tormenta', rareza: 'legendaria', foco: [0.52, 0.38], precio: 650, cita: 'Cuando cae el rayo, ya es tarde' },
];
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), pg = await b.newPage({ viewport: { width: S, height: S } });
  for (const c of CATALOGO) {
    const svg = ARTE[c.id](); await pg.setContent(`<html><body style="margin:0;background:#000">${svg}</body></html>`); await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(TMP, c.id + '.png'), clip: { x: 0, y: 0, width: S, height: S } }); console.log('dibujada', c.id);
  }
  await b.close();
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
for n in sys.argv[1:]:
    im = Image.open('${TMP}/' + n + '.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
    im.save('${OUT}/' + n + '.webp', 'WEBP', quality=84, method=6)
`, ...CATALOGO.map(c => c.id)]);
  const json = CATALOGO.map(c => Object.assign({ id: c.id, nombre: c.nombre, imagen: 'assets/tarjetas/' + c.id + '.webp', rareza: c.rareza }, c.foco ? { foco: c.foco } : {}, c.nivel ? { nivel: c.nivel } : {}, c.precio ? { precio: c.precio } : {}, c.rango !== undefined ? { rango: c.rango } : {}, c.cita ? { cita: c.cita } : {}));
  fs.writeFileSync(path.join(OUT, 'tarjetas.json'), JSON.stringify(json, null, 2) + '\n');
  console.log('catálogo con', json.length, 'tarjetas');
})().catch(e => { console.error(e); process.exit(1); });
