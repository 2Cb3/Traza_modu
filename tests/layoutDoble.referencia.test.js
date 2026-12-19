/* Pruebas de referencia («snapshots») de layoutDouble(): geometría de la doble eliminación.
   N = 2…64, en modo solitario y equipos, con y sin reinicio de la gran final. 252 casos.
   (El tercer puesto no existe en doble eliminación: sale de la final de perdedores.)

   Las referencias se generaron con el código ORIGINAL. Si una falla, no se actualiza para que pase
   (regla 3 de CLAUDE.md): se corrige el código o se explica en el pull request y se espera aprobación. */
import { describe, it, expect } from 'vitest';
import { cargarPagina, personas, ids } from './helpers/traza.js';
import { formatearGeometria } from './helpers/geometria.js';

const { Engine: E, gancho } = cargarPagina();
const rango = Array.from({ length: 63 }, (_, i) => i + 2);

function fijarEstado(mode, n, tournament) {
  const s = E.defaults();
  s.config.mode = mode;
  s.config.format = 'double';
  s.participants = personas(n);
  s.tournament = tournament;
  gancho.setState(s);
}

describe.each([['solitario', 'solo'], ['equipos', 'teams']])('layoutDouble(), modo %s', (_nombre, mode) => {
  describe.each([['sin reinicio', false], ['con reinicio', true]])('%s', (_etiqueta, reset) => {
    it.each(rango)('N=%i', n => {
      const t = E.create(ids(n), { format: 'double', reset });
      fijarEstado(mode, n, t);
      expect(formatearGeometria(gancho.layoutDouble(t))).toMatchSnapshot();
    });
  });
});
