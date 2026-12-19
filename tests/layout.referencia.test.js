/* Pruebas de referencia («snapshots») de layout(): geometría de la llave de eliminación simple.
   N = 2…64, en modo solitario y equipos (el ancho de cada casilla cambia: 168 px o 204 px),
   con y sin partido por el tercer puesto. 252 casos.

   Las referencias (tests/__snapshots__/) se generaron con el código ORIGINAL. Si una falla, el código
   cambió el dibujo de la llave o la referencia es incorrecta: no se actualiza para que pase
   (regla 3 de CLAUDE.md). La geometría no depende de los resultados jugados, solo de la estructura. */
import { describe, it, expect } from 'vitest';
import { cargarPagina, personas, ids } from './helpers/traza.js';
import { formatearGeometria } from './helpers/geometria.js';

const { Engine: E, gancho, errores } = cargarPagina();
const rango = Array.from({ length: 63 }, (_, i) => i + 2);

function fijarEstado(mode, n, tournament) {
  const s = E.defaults();
  s.config.mode = mode;
  s.participants = personas(n);
  s.tournament = tournament;
  gancho.setState(s);
}

it('la página original arranca en jsdom sin errores y expone el punto de acceso de pruebas', () => {
  expect(errores).toEqual([]);
  expect(Object.keys(gancho).sort()).toEqual(['layout', 'layoutDouble', 'setState', 'shotSVG']);
});

describe.each([['solitario', 'solo'], ['equipos', 'teams']])('layout(), modo %s', (_nombre, mode) => {
  describe.each([['sin tercer puesto', false], ['con tercer puesto', true]])('%s', (_etiqueta, third) => {
    it.each(rango)('N=%i', n => {
      const t = E.create(ids(n), { thirdPlace: third });
      fijarEstado(mode, n, t);
      expect(formatearGeometria(gancho.layout(t))).toMatchSnapshot();
    });
  });
});
