/* ===== Entorno de navegador falso para ejecutar la simulación del juego sin pantalla =====
   El servidor (Durable Object de Cloudflare, o Node en las pruebas) carga el mismo código del juego que el navegador.
   Todo lo que es pantalla, sonido o DOM se sustituye por objetos "elásticos" que aceptan cualquier propiedad y cualquier
   llamada sin hacer nada; así el código de menús y HUD no rompe y la simulación (bots, rondas, economía, daño) funciona igual. */
export function crearEntorno(g) {
  const FN = function () { };
  const cache = new WeakMap();
  // objeto comodín: cualquier propiedad devuelve otro comodín (o un valor razonable), cualquier llamada devuelve un comodín
  const comodin = (nombre) => {
    const datos = Object.create(null);
    const p = new Proxy(FN, {
      get(t, k) {
        if (k in datos) return datos[k];
        if (k === Symbol.toPrimitive) return h => (h === 'number' ? 0 : '');
        if (k === Symbol.iterator) return function* () { };
        if (k === 'then') return undefined;           // que no parezca una promesa
        if (k === 'toString' || k === 'valueOf') return () => '';
        if (k === 'length') return 0;
        if (k === 'style' || k === 'dataset') return (datos[k] = comodin(k));
        if (k === 'classList') return (datos[k] = { add: FN, remove: FN, toggle: () => false, contains: () => false, replace: FN });
        if (k === 'children' || k === 'childNodes') return [];
        if (k === 'querySelectorAll' || k === 'getElementsByTagName' || k === 'getElementsByClassName') return () => [];
        if (k === 'getBoundingClientRect') return () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 });
        if (k === 'getContext') return () => contexto2d();
        if (k === 'textContent' || k === 'innerHTML' || k === 'value' || k === 'className' || k === 'id') return '';
        if (k === 'offsetWidth' || k === 'offsetHeight' || k === 'clientWidth' || k === 'clientHeight' || k === 'width' || k === 'height' || k === 'scrollTop' || k === 'scrollHeight') return 0;
        if (k === 'parentElement' || k === 'parentNode' || k === 'firstChild' || k === 'nextSibling' || k === 'activeElement') return null;
        if (k === 'closest') return () => null;
        if (k === 'querySelector' || k === 'getElementById') return () => elemento('q');
        if (typeof k === 'symbol') return undefined;
        return (datos[k] = comodin(k));
      },
      set(t, k, v) { datos[k] = v; return true; },
      apply() { return comodin(nombre + '()'); },
      construct() { return comodin('new ' + nombre); },
      has() { return true; },
    });
    return p;
  };
  const contexto2d = () => new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return s => ({ width: String(s || '').length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
      if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0) * 4)), width: w | 0, height: h | 0 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop: FN });
      if (k === 'canvas') return elemento('canvas');
      return FN;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  // elementos "reales" mínimos: los que el juego crea con createElement (canvas para texturas, style, div…)
  const elemento = (tag) => {
    const e = comodin(tag);
    e.tagName = String(tag || 'div').toUpperCase(); e.width = 300; e.height = 150; e.style = comodin('style');
    e.appendChild = c => c; e.removeChild = c => c; e.insertAdjacentHTML = FN; e.addEventListener = FN; e.removeEventListener = FN;
    e.setAttribute = FN; e.getAttribute = () => null; e.remove = FN; e.focus = FN; e.blur = FN; e.click = FN; e.toDataURL = () => 'data:,';
    e.getContext = () => contexto2d(); e.querySelector = () => elemento('q'); e.querySelectorAll = () => []; e.closest = () => null;
    return e;
  };
  const porId = new Map();
  const documento = comodin('document');
  Object.assign(documento, {
    createElement: elemento, createElementNS: (ns, t) => elemento(t), createTextNode: () => elemento('#text'),
    getElementById: id => porId.get(id) || (porId.set(id, elemento('div')), porId.get(id)), querySelector: () => elemento('q'), querySelectorAll: () => [],
    addEventListener: FN, removeEventListener: FN, hidden: false, visibilityState: 'visible', readyState: 'complete',
    head: elemento('head'), body: elemento('body'), documentElement: elemento('html'), fonts: { ready: Promise.resolve(), load: () => Promise.resolve() },
    exitPointerLock: FN, pointerLockElement: null, activeElement: null, cookie: '',
  });
  const almacen = new Map();
  const ventana = {
    document: documento, navigator: { userAgent: 'stryx-servidor', language: 'es-ES', languages: ['es-ES'], hardwareConcurrency: 1, clipboard: { writeText: () => Promise.resolve() }, getGamepads: () => [] },
    location: { hostname: 'servidor', search: '', hash: '', href: 'https://servidor/', origin: 'https://servidor', pathname: '/', protocol: 'https:' },
    history: { replaceState: FN, pushState: FN },
    localStorage: { getItem: k => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: k => almacen.delete(k), clear: () => almacen.clear() },
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, screen: { width: 1280, height: 720 },
    addEventListener: FN, removeEventListener: FN, dispatchEvent: FN, matchMedia: () => ({ matches: false, addEventListener: FN, removeEventListener: FN }),
    getComputedStyle: () => comodin('computedStyle'), scrollTo: FN, focus: FN, open: FN, alert: FN, confirm: () => true,
    requestAnimationFrame: () => 0, cancelAnimationFrame: FN,   // el servidor lleva su propio bucle
    Image: function () { return elemento('img'); }, HTMLCanvasElement: function () { }, HTMLImageElement: function () { }, HTMLElement: function () { },
    AudioContext: function () { return comodin('audio'); }, webkitAudioContext: function () { return comodin('audio'); }, Audio: function () { return comodin('audio'); },
    Worker: function () { throw new Error('sin workers en el servidor'); }, BroadcastChannel: function () { return { postMessage: FN, close: FN, set onmessage(v) { } }; },
    Blob: function () { }, FileReader: function () { return comodin('reader'); },
    ResizeObserver: function () { return { observe: FN, disconnect: FN }; }, MutationObserver: function () { return { observe: FN, disconnect: FN }; }, IntersectionObserver: function () { return { observe: FN, disconnect: FN }; },
    KeyboardEvent: function () { }, MouseEvent: function () { }, Event: function () { }, CustomEvent: function () { },
    createImageBitmap: () => Promise.reject(new Error('sin imágenes en el servidor')),
    claude: undefined,
  };
  try { if (g.URL) { g.URL.createObjectURL = () => 'blob:'; g.URL.revokeObjectURL = FN; } } catch (e) { }
  for (const k in ventana) { try { g[k] = ventana[k]; } catch (e) { } }
  g.window = g; g.self = g; g.globalThis = g;
  return { comodin, elemento };
}
