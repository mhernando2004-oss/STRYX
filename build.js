const fs = require('fs'), path = require('path');
// modelos y texturas de origen (solo en el equipo donde se generan); si no están, se conservan los de dist/assets
const EXT = fs.existsSync('/home/claude/assets/out') ? '/home/claude/assets/out' : null;
const src = path.join(__dirname, 'src'), ex = path.join(__dirname, 'node_modules/three/examples/js');
// post-procesado de three.js r128 (MIT), incluido en el propio archivo para no depender de otra CDN
const post = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js', 'loaders/GLTFLoader.js', 'utils/SkeletonUtils.js', 'utils/BufferGeometryUtils.js', 'libs/meshopt_decoder.js']
  .map(f => '/* three.js r128 — ' + f + ' (MIT) */\n' + fs.readFileSync(path.join(ex, f), 'utf8')).join('\n');
// el código está ordenado por módulos (core, player, weapons, abilities, vfx, maps, ranks, skins, ui); el número del nombre de cada archivo fija el orden de carga
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const files = walk(src).sort((a, b) => path.basename(a) < path.basename(b) ? -1 : path.basename(a) > path.basename(b) ? 1 : 0);
// catálogo de tarjetas de jugador (assets_src/tarjetas/tarjetas.json): va dentro del código para que funcione sin conexión
const tarjetasJson = fs.readFileSync(path.join(__dirname, 'assets_src', 'tarjetas', 'tarjetas.json'), 'utf8');
const game = '/* catálogo de tarjetas (assets_src/tarjetas/tarjetas.json) */\nconst TARJETAS_JSON = ' + tarjetasJson.trim() + ';\n' + files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
const js = post + '\n' + game;
fs.writeFileSync(path.join(__dirname, 'dist', 'bundle.js'), js);
// servidor.json: dónde está el servidor multijugador. Por defecto ninguno ({"ok":false}); si el Worker sirve el juego, responde él.
// Para el juego en Pages con el Worker aparte: STRYX_SERVIDOR=wss://stryx.TU-SUBDOMINIO.workers.dev/ws node build.js
fs.writeFileSync(path.join(__dirname, 'dist', 'servidor.json'), JSON.stringify(process.env.STRYX_SERVIDOR ? { ok: true, ws: process.env.STRYX_SERVIDOR } : { ok: false }) + '\n');
// paquete del servidor (Durable Object): el mismo juego, sin pantalla, más el modo servidor dedicado (server/servidor_juego.js)
{
  const three = fs.readFileSync(path.join(__dirname, 'node_modules/three/build/three.min.js'), 'utf8');
  const srvJs = fs.readFileSync(path.join(__dirname, 'server', 'servidor_juego.js'), 'utf8');
  // el servidor no carga modelos: sin el descompresor meshopt (compila WebAssembly, que los Workers no permiten así)
  const postSrv = post.split('/* three.js r128 — ').filter(b => b && !b.startsWith('libs/meshopt_decoder.js')).map(b => '/* three.js r128 — ' + b).join('');
  const out = `// GENERADO por build.js a partir de src/ y server/servidor_juego.js: no editar a mano
import { crearEntorno } from './shim.js';
export function cargarJuego() {
  const __ENT = crearEntorno(globalThis), __timers = new Set();
  // temporizadores propios de esta partida: al terminar se paran todos (si no, el Durable Object no se dormiría nunca)
  const setInterval = (f, ms, ...a) => { const h = globalThis.setInterval(f, ms, ...a); __timers.add(h); return h; };
  const clearInterval = h => { __timers.delete(h); globalThis.clearInterval(h); };
  const setTimeout = (f, ms, ...a) => { const h = globalThis.setTimeout(() => { __timers.delete(h); f(...a); }, ms); __timers.add(h); return h; };
  const clearTimeout = h => { __timers.delete(h); globalThis.clearTimeout(h); };
  const requestAnimationFrame = () => 0, cancelAnimationFrame = () => { };
  const module = undefined, exports = undefined, define = undefined;   // que los archivos UMD no busquen CommonJS/AMD
  if (!globalThis.__STRYX_THREE) {
${three}
${postSrv}
    globalThis.__STRYX_THREE = 1;
  }
${game}
${srvJs}
  SRV.init(__ENT.comodin);
  SRV.destruir = () => { for (const h of __timers) { globalThis.clearInterval(h); globalThis.clearTimeout(h); } __timers.clear(); };
  return SRV;
}
`;
  fs.writeFileSync(path.join(__dirname, 'server', 'juego.gen.js'), out);
}
const html = fs.readFileSync(path.join(src, 'index.tpl.html'), 'utf8').replace('/*__JS__*/', () => js);
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
fs.mkdirSync(path.join(__dirname, 'dist', 'assets'), { recursive: true });
if (EXT) { fs.mkdirSync(path.join(__dirname, 'dist', 'assets', 'tex'), { recursive: true }); for (const f of fs.readdirSync(EXT + '/tex')) fs.copyFileSync(EXT + '/tex/' + f, path.join(__dirname, 'dist', 'assets', 'tex', f)); }
if (EXT) { for (const m of ['astillero', 'zoco', 'refineria']) fs.copyFileSync(EXT + '/thumbs/map_' + m + '.jpg', path.join(__dirname, 'dist', 'assets', 'map_' + m + '.jpg')); }
if (EXT) { for (const f of ['props', 'weapons', 'soldier', 'soldier_lod']) { const b = fs.readFileSync(EXT + '/' + (f === 'props' ? 'props_m' : f) + '.glb'); fs.writeFileSync(path.join(__dirname, 'dist', 'assets', f + '.b64.js'), b.toString('base64')); } }
console.log('built', (html.length / 1024).toFixed(1) + ' KB');
// arte de los patrocinadores (caras para el HUD y arte de las tarjetas)
fs.mkdirSync(path.join(__dirname, 'dist', 'assets', 'agentes'), { recursive: true }); for (const f of fs.readdirSync(path.join(__dirname, 'assets_src', 'agentes'))) if (f.endsWith('.webp')) fs.copyFileSync(path.join(__dirname, 'assets_src', 'agentes', f), path.join(__dirname, 'dist', 'assets', 'agentes', f));

// fondos de cada mapa para la pantalla de carga
fs.mkdirSync(path.join(__dirname, 'dist', 'assets', 'tarjetas'), { recursive: true }); for (const f of fs.readdirSync(path.join(__dirname, 'assets_src', 'tarjetas'))) if (/\.(webp|json)$/.test(f)) fs.copyFileSync(path.join(__dirname, 'assets_src', 'tarjetas', f), path.join(__dirname, 'dist', 'assets', 'tarjetas', f));
fs.mkdirSync(path.join(__dirname, 'dist', 'assets', 'fonts'), { recursive: true }); for (const f of fs.readdirSync(path.join(__dirname, 'assets_src', 'fonts'))) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(__dirname, 'assets_src', 'fonts', f), path.join(__dirname, 'dist', 'assets', 'fonts', f));
fs.mkdirSync(path.join(__dirname, 'dist', 'assets', 'mapas'), { recursive: true }); for (const f of fs.readdirSync(path.join(__dirname, 'assets_src', 'mapas'))) if (f.endsWith('.webp')) fs.copyFileSync(path.join(__dirname, 'assets_src', 'mapas', f), path.join(__dirname, 'dist', 'assets', 'mapas', f));
