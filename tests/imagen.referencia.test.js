/* Prueba de referencia del SVG que genera shotSVG() (exportar la llave como imagen).

   QUÉ PROTEGE Y QUÉ NO. jsdom no tiene canvas y la medición real de texto depende de las fuentes
   instaladas, así que aquí la medición es FALSA y determinista (tests/helpers/traza.js → medirTextoFalso).
   Estas referencias protegen la ESTRUCTURA del SVG: qué elementos hay, sus posiciones, el orden de dibujo,
   los recortes con «…», el centrado y los colores. NO protegen la tipografía real (anchos y alturas de
   las fuentes del navegador).

   Cada referencia es un archivo .svg en tests/__snapshots__/imagen/: se puede abrir en un navegador. Se
   generó con el código ORIGINAL; si falla no se actualiza para que pase (regla 3 de CLAUDE.md). */
import { describe, it, expect } from 'vitest';
import { cargarPagina, personas, ids, medirTextoFalso, jugarConSorpresas } from './helpers/traza.js';

const NOMBRES_SOLO = ['Kestrel', 'Bruma', 'Vector', 'Nómada', 'Halcón', 'Tundra', 'Eco', 'Zafiro', 'Lince', 'Orión', 'Ráfaga'];
const NOMBRES_EQUIPOS = ['Cota Norte', 'Meridiano', 'Azimut', 'Isobara', 'Asociación Deportiva Universitaria del Altiplano', 'Delta', 'Brújula', 'Paralelo 28'];

/* Crea una página nueva (así la caché de métricas de fuente no depende del orden de las pruebas),
   arma el torneo, juega los partidos que `jugar` permita y devuelve el SVG de shotSVG(t, 2). */
function dibujar({ mode, nombre, tagline, n, nombres, opciones, jugar }) {
  const { window, Engine: E, gancho } = cargarPagina();
  const gente = personas(n, nombres);
  if (mode === 'teams') for (const p of gente) p.tag = E.makeTag(p.name);
  const t = E.create(ids(n), opciones);
  jugarConSorpresas(E, t, 'imagen:' + nombre, jugar);
  const s = E.defaults();
  Object.assign(s.config, { name: nombre, tagline, mode, format: opciones.format || 'single' });
  s.participants = gente; s.tournament = t;
  gancho.setState(s);
  return { pic: gancho.shotSVG(t, 2), t, E, window, gente }; // quien llama cierra la ventana
}

function analizarXml(window, svg) {
  const doc = new window.DOMParser().parseFromString(svg, 'image/svg+xml');
  return { doc, errores: doc.getElementsByTagName('parsererror').length };
}

const ESCENARIOS = [
  { archivo: 'simple-11-solitario-a-medias', mode: 'solo', nombre: 'Copa Meridiano', tagline: 'Torneo abierto, primera edición', n: 11, nombres: NOMBRES_SOLO,
    opciones: { thirdPlace: true, bestOf: 3, bestOfFinal: 5 }, jugar: m => m.round <= 1 },
  { archivo: 'simple-8-equipos-a-medias', mode: 'teams', nombre: 'Liga Ñandú de Otoño', tagline: '', n: 8, nombres: NOMBRES_EQUIPOS,
    opciones: { bestOf: 1 }, jugar: m => m.round === 0 || m.index === 0 },
  { archivo: 'simple-4-solitario-completo', mode: 'solo', nombre: 'Final de Barrio', tagline: 'Cuatro en liza', n: 4, nombres: NOMBRES_SOLO,
    opciones: { thirdPlace: true, bestOf: 3 }, jugar: () => true },
  { archivo: 'doble-6-equipos-a-medias', mode: 'teams', nombre: 'Copa Doble', tagline: 'Dos vidas', n: 6, nombres: NOMBRES_EQUIPOS,
    opciones: { format: 'double', reset: true, bestOf: 3 }, jugar: m => (m.kind === 'wb' && m.round <= 1) || (m.kind === 'lb' && m.round === 0) },
  { archivo: 'doble-2-solitario-reinicio-vivo', mode: 'solo', nombre: 'Duelo', tagline: 'Gran final y reinicio', n: 2, nombres: NOMBRES_SOLO,
    opciones: { format: 'double', reset: true, bestOf: 1 }, jugar: m => m.kind === 'wb' || m.kind === 'gf' }
];

describe('shotSVG(): SVG de la llave exportada (medición de texto falsa)', () => {
  it.each(ESCENARIOS)('$archivo', async esc => {
    const { pic, window } = dibujar(esc);
    const { doc, errores } = analizarXml(window, pic.svg);
    // estructura mínima: es un SVG bien formado, con la hoja de tamaño L.w × L.h a escala 2
    expect(errores, 'el SVG no es XML bien formado').toBe(0);
    expect(doc.documentElement.tagName).toBe('svg');
    expect(Number(doc.documentElement.getAttribute('width'))).toBe(Math.round(pic.w * 2 * 100) / 100);
    expect(doc.getElementsByTagName('text').length).toBeGreaterThan(10);
    await expect(pic.svg).toMatchFileSnapshot('./__snapshots__/imagen/' + esc.archivo + '.svg');
    window.close();
  });

  it('el torneo completo muestra al campeón; el de a medias, «Por definir»', () => {
    const completo = dibujar(ESCENARIOS[2]), medias = dibujar(ESCENARIOS[0]);
    const idCampeon = completo.E.stats(completo.t).champion;
    expect(idCampeon, 'el torneo completo debe tener campeón').toBeTruthy();
    const campeon = completo.gente.find(p => p.id === idCampeon);
    expect(completo.pic.svg.includes('>' + campeon.name.toLocaleUpperCase('es') + '<'), 'falta el campeón «' + campeon.name + '» en el SVG').toBe(true);
    expect(completo.pic.svg.includes('Por definir'), 'el torneo completo no debería decir «Por definir»').toBe(false);
    expect(medias.pic.svg.includes('Por definir'), 'el torneo a medias debería decir «Por definir»').toBe(true);
    completo.window.close(); medias.window.close();
  });

  it('un nombre largo en modo equipos se recorta con «…» según la medición falsa', () => {
    const { pic, window } = dibujar(ESCENARIOS[1]);
    expect(pic.svg.includes('>Asociaci…<'), 'el nombre largo debía recortarse como «Asociaci…»').toBe(true);
    expect(pic.svg.includes('Asociación Deportiva'), 'el nombre largo no debe aparecer completo').toBe(false);
    window.close();
  });

  it('la medición falsa es determinista y depende solo de texto, tamaño y grosor', () => {
    const a = medirTextoFalso('Cota Norte', '700 16px sans-serif'), b = medirTextoFalso('Cota Norte', '700 16px sans-serif');
    expect(a).toEqual(b);
    expect(medirTextoFalso('Cota Norte', '700 32px sans-serif').width).toBeCloseTo(2 * a.width, 9);
    expect(medirTextoFalso('Cota Norte', '800 16px sans-serif').width).toBeGreaterThan(a.width);
    expect(medirTextoFalso('', '700 16px sans-serif').width).toBe(0);
  });
});
