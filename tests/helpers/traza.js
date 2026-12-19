// Carga del código original (legacy/traza.html) para las pruebas. No se copia nada a mano:
// los scripts se leen del HTML cada vez que corren las pruebas.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const RUTA_HTML = new URL('../../legacy/traza.html', import.meta.url);

export const CLAVE_GUARDADO = 'traza.torneo.v1';

export const leerHtml = () => readFileSync(RUTA_HTML, 'utf8');

// Los <script> del HTML, en orden, leídos con el analizador de HTML de jsdom (sin ejecutarlos).
export function extraerScripts(html = leerHtml()) {
  const dom = new JSDOM(html);
  const scripts = Array.from(dom.window.document.querySelectorAll('script')).map(s => s.textContent);
  dom.window.close();
  if (scripts.length !== 2) throw new Error('Se esperaban 2 <script> en legacy/traza.html y hay ' + scripts.length + '.');
  return scripts;
}

/* Motor: se ejecuta el PRIMER <script> en un contexto de `vm` vacío, sin `window` ni `document`.
   Si el motor tocara el DOM (regla de CLAUDE.md: «el Engine no toca el DOM»), fallaría aquí. */
export function cargarMotor() {
  const [codigoMotor] = extraerScripts();
  const contexto = vm.createContext({});
  return vm.runInContext(codigoMotor + '\n;Engine;', contexto, { filename: 'legacy/traza.html (script 1: Engine)' });
}

/* Medición de texto falsa y determinista. jsdom no tiene canvas, y la medición real depende de las
   fuentes instaladas. Esta simulación solo depende del texto, el tamaño y el grosor de la fuente
   (cadena CSS tipo «700 16px familia»): protege la ESTRUCTURA del SVG (posiciones, recortes,
   centrado), no la tipografía real. */
export function medirTextoFalso(texto, fuente) {
  const tam = Number((/(\d+(?:\.\d+)?)px/.exec(fuente) || [])[1]) || 16;
  const peso = Number((/^\s*(\d{3})\b/.exec(fuente) || [])[1]) || 400;
  let ancho = 0;
  for (const c of Array.from(String(texto))) {
    const base = c === ' ' ? 0.3 : /[A-ZÁÉÍÓÚÑ0-9]/.test(c) ? 0.62 : /[ilj.,:;'|!]/.test(c) ? 0.28 : 0.52;
    ancho += tam * base * (1 + (peso - 400) / 4000);
  }
  return { width: ancho, fontBoundingBoxAscent: tam * 0.92, fontBoundingBoxDescent: tam * 0.24 };
}
function contextoFalso() {
  let font = '';
  return { get font() { return font; }, set font(v) { font = v; }, measureText: s => medirTextoFalso(s, font) };
}

/* Página completa: el HTML original ejecutado en jsdom, igual que en un navegador.
   Devuelve `Engine` y `Torneo` de la página, el punto de acceso de pruebas (`gancho`:
   layout, layoutDouble, shotSVG y setState) y los errores que jsdom haya notificado.
   `almacenamiento` precarga localStorage antes de que arranque la aplicación. */
export function cargarPagina({ almacenamiento = {} } = {}) {
  const gancho = {}, errores = [];
  const consola = new VirtualConsole();
  consola.on('jsdomError', e => errores.push(String(e && e.message || e)));
  const dom = new JSDOM(leerHtml(), {
    runScripts: 'dangerously', url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: consola,
    beforeParse(w) {
      w.__TRAZA_TEST__ = gancho; // activa el punto de acceso que el HTML añade al final del segundo script
      const original = w.HTMLCanvasElement.prototype.getContext;
      w.HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
        return tipo === '2d' ? contextoFalso() : original.call(this, tipo, ...resto);
      };
      for (const [k, v] of Object.entries(almacenamiento)) w.localStorage.setItem(k, v);
    }
  });
  const w = dom.window;
  return { window: w, Engine: w.eval('Engine'), Torneo: w.eval('Torneo'), gancho, errores };
}

// Identificadores de sembrado como en Engine.selfTest(): s1, s2… (s1 es el mejor sembrado).
export const ids = n => Array.from({ length: n }, (_, i) => 's' + (i + 1));
export const seedOf = id => Number(id.slice(1));

// Participantes de relleno con nombres y siglas legibles (para las pruebas de imagen y de guardado).
export function personas(n, nombres = []) {
  const COLORES = ['#b3126b', '#1f6f8b', '#d49b1e', '#3c5a99', '#4e8b3a', '#7a4e9b', '#c2571a', '#2f8f83'];
  return ids(n).map((id, i) => {
    const name = nombres[i] || 'Jugador ' + (i + 1);
    return { id, name, tag: '', color: COLORES[i % COLORES.length], players: [], captain: 0 };
  });
}

/* Juega los partidos que se puedan jugar ahora, en orden, con la regla `pick`. Es la misma
   función `autoplay` de Engine.selfTest() (no está exportada por el motor). */
export function autoplay(E, t, pick) {
  for (const m of t.matches) {
    if (m.bye || m.result || !m.p[0] || !m.p[1]) continue;
    const [a, b] = pick(m, t);
    const r = E.setResult(t, m.id, a, b);
    if (!r.ok) throw new Error(r.error);
  }
}

/* Juega los partidos que `jugar(m)` permita, en orden, con resultados repetibles: gana el mejor
   sembrado salvo «sorpresas» (30 %) decididas por una semilla fija. Sirve para armar torneos
   «a medias» (jugar solo algunas rondas) en las pruebas de imagen y en los archivos de ejemplo. */
export function jugarConSorpresas(E, t, semilla, jugar = () => true) {
  const azar = E.rng(semilla);
  const pick = m => {
    const o = E.scoreOptions(E.bestOfFor(t, m));
    const mejorEsA = seedOf(m.p[0]) < seedOf(m.p[1]), sorpresa = azar() < 0.3;
    const gana0 = mejorEsA !== sorpresa;
    const mitad = o.filter(([a, b]) => (a > b) === gana0);
    return mitad[Math.floor(azar() * mitad.length)];
  };
  for (const m of t.matches) {
    if (m.bye || m.dead || m.result || !m.p[0] || !m.p[1] || !jugar(m)) continue;
    const [a, b] = pick(m);
    const r = E.setResult(t, m.id, a, b);
    if (!r.ok) throw new Error(r.error);
  }
}
