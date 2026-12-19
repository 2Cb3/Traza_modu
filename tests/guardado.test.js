/* Guardar y cargar: los archivos de ejemplo de tests/fixtures/ (v1 y v2) cargan, reproducen el torneo,
   y exportar + importar devuelve exactamente lo mismo. También se comprueba el arranque real de la
   aplicación (clave de localStorage `traza.torneo.v1`) con cada archivo.

   Los archivos los generó tests/fixtures/generar.js con el motor original. Las expectativas de abajo
   están escritas a mano (campeón, partidos jugados…) y NO se derivan del cargador que se prueba.
   Los «v1» son una reconstrucción a partir del código, no exportaciones reales de la primera entrega. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { cargarMotor, cargarPagina, CLAVE_GUARDADO } from './helpers/traza.js';

const E = cargarMotor();
const DIR = new URL('./fixtures/', import.meta.url);
const leer = archivo => readFileSync(new URL(archivo, DIR), 'utf8');

const FIXTURES = [
  { archivo: 'v1-simple-equipos-completo.json', versionArchivo: 1, n: 8, mode: 'teams', format: 'single', jugados: 7, total: 7, campeon: 'Cota Norte', subcampeon: 'Meridiano' },
  { archivo: 'v1-simple-solitario-a-medias.json', versionArchivo: 1, n: 5, mode: 'solo', format: 'single', jugados: 3, total: 5, campeon: null, thirdPlace: true, bestOf: 3 },
  { archivo: 'v2-doble-equipos-a-medias.json', versionArchivo: 2, n: 6, mode: 'teams', format: 'double', jugados: 4, total: 10, campeon: null, bestOf: 3 },
  { archivo: 'v2-doble-solitario-completo-con-reinicio.json', versionArchivo: 2, n: 5, mode: 'solo', format: 'double', jugados: 9, total: 9, campeon: 'Kestrel', subcampeon: 'Bruma', tercero: 'Nómada', reinicioJugado: true },
  { archivo: 'v2-simple-equipos-completo.json', versionArchivo: 2, n: 8, mode: 'teams', format: 'single', jugados: 7, total: 7, campeon: 'Brújula', subcampeon: 'Paralelo 28', tema: 'dark' },
  { archivo: 'v2-simple-solitario-a-medias.json', versionArchivo: 2, n: 7, mode: 'solo', format: 'single', jugados: 5, total: 7, campeon: null, thirdPlace: true, bestOf: 3, bestOfFinal: 5 },
  { archivo: 'v2-sin-llave.json', versionArchivo: 2, n: 4, mode: 'solo', format: 'single', sinLlave: true }
];

const nombreDe = (s, id) => (id ? s.participants.find(p => p.id === id).name : null);

it('hay una expectativa para cada archivo de ejemplo (y viceversa)', () => {
  const enDisco = readdirSync(DIR).filter(f => f.endsWith('.json')).sort();
  expect(FIXTURES.map(f => f.archivo).sort()).toEqual(enDisco);
  expect(enDisco.some(f => f.startsWith('v1-')) && enDisco.some(f => f.startsWith('v2-'))).toBe(true);
});

describe.each(FIXTURES)('$archivo', f => {
  const texto = leer(f.archivo), crudo = JSON.parse(texto);

  it('el archivo es de la versión que dice ser', () => {
    expect(crudo.version).toBe(f.versionArchivo);
    if (f.versionArchivo === 1) {
      // la primera entrega no tenía formato ni reinicio
      expect(crudo.config).not.toHaveProperty('format');
      expect(crudo.config).not.toHaveProperty('reset');
      expect(crudo.tournament).not.toHaveProperty('format');
    } else {
      expect(crudo.config).toHaveProperty('format');
      expect(crudo.config).toHaveProperty('reset');
    }
  });

  it('carga y reconstruye el torneo guardado', () => {
    const s = E.deserialize(texto);
    expect(s.app).toBe('traza');
    expect(s.version, 'al cargar, siempre queda en el formato actual (2)').toBe(2);
    expect(s.participants).toHaveLength(f.n);
    expect(s.config.mode).toBe(f.mode);
    expect(s.config.format).toBe(f.format);
    expect(s.config.reset, 'v1 sin «reset» se completa con el valor por defecto').toBe(f.versionArchivo === 1 ? true : crudo.config.reset);
    if (f.tema) expect(s.config.theme).toBe(f.tema);
    if (f.sinLlave) { expect(s.tournament).toBeNull(); return; }
    const t = s.tournament, st = E.stats(t);
    expect(t.format).toBe(f.format);
    expect(t.entrants).toHaveLength(f.n);
    expect(st.played, 'partidos jugados').toBe(f.jugados);
    expect(st.total, 'partidos en total').toBe(f.total);
    expect(nombreDe(s, st.champion), 'campeón').toBe(f.campeon);
    if (f.subcampeon) expect(nombreDe(s, st.runnerUp), 'subcampeón').toBe(f.subcampeon);
    if (f.tercero) expect(nombreDe(s, st.third), 'tercer puesto').toBe(f.tercero);
    if (f.thirdPlace) expect(t.thirdPlace).toBe(true);
    if (f.bestOf) expect(t.bestOf).toBe(f.bestOf);
    if (f.bestOfFinal) expect(t.bestOfFinal).toBe(f.bestOfFinal);
    if (f.reinicioJugado) expect(E.findMatch(t, 'gfr').result, 'el reinicio debe conservar su resultado').not.toBeNull();
    // cada resultado del archivo está en la llave reconstruida, idéntico
    for (const m of crudo.tournament.matches.filter(x => x.result)) {
      expect(E.findMatch(t, m.id).result, 'resultado del partido ' + m.id).toEqual(m.result);
    }
  });

  it('exportar e importar reproduce el mismo torneo', () => {
    const a = E.deserialize(texto);
    const exportado = E.serialize(a);
    const b = E.deserialize(exportado);
    expect(JSON.stringify(b), 'importar lo exportado cambia el torneo').toBe(JSON.stringify(a));
    expect(E.serialize(b), 'exportar de nuevo cambia el texto').toBe(exportado);
    // un archivo v2 se escribió con la misma función: el texto es idéntico, byte a byte
    if (f.versionArchivo === 2) expect(exportado, 'el archivo v2 no se reproduce igual').toBe(texto.trimEnd());
  });

  it('la aplicación arranca con este archivo en localStorage y lo guarda en el formato actual', () => {
    const { window, Engine, Torneo, errores } = cargarPagina({ almacenamiento: { [CLAVE_GUARDADO]: texto } });
    expect(errores, 'errores al arrancar').toEqual([]);
    const esperado = Engine.serialize(Engine.deserialize(texto));
    expect(Engine.serialize(Torneo.state), 'el estado cargado no coincide').toBe(esperado);
    // al arrancar, la aplicación vuelve a guardar: un archivo v1 queda convertido a v2
    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_GUARDADO));
    expect(guardado.version).toBe(2);
    expect(window.localStorage.getItem(CLAVE_GUARDADO)).toBe(esperado);
    window.close();
  });
});

describe('archivos que se rechazan', () => {
  it('texto que no es JSON', () => {
    expect(() => E.deserialize('esto no es json')).toThrow('El texto no es un JSON válido.');
  });
  it('JSON de otra aplicación', () => {
    expect(() => E.deserialize('{"app":"otra","version":2}')).toThrow('El archivo no es un torneo guardado con esta herramienta.');
  });
  it('copia de una versión más nueva', () => {
    expect(() => E.deserialize('{"app":"traza","version":3,"participants":[]}')).toThrow('Esta copia viene de una versión más nueva de Traza.');
  });
});
