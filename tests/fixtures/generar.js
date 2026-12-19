/* Genera los archivos de ejemplo de tests/fixtures/ con el motor ORIGINAL (legacy/traza.html).
   Uso (a mano, no lo ejecuta ninguna prueba ni la integración continua):
       node tests/fixtures/generar.js
   Los archivos resultantes SON las referencias: se versionan y las pruebas los leen tal cual.
   No se regeneran para que una prueba pase (regla 3 de CLAUDE.md).

   v2 = lo que exporta hoy la herramienta (Engine.serialize).
   v1 = la primera entrega, reconstruida a partir del código: sin `format` ni `reset` en la
        configuración ni en la llave (así lo describe el comentario de Engine.normalize).
        OJO: no son exportaciones reales de aquella versión; son una reconstrucción. */
import { writeFileSync } from 'node:fs';
import { cargarMotor, ids, jugarConSorpresas } from '../helpers/traza.js';

const E = cargarMotor();
const DESTINO = new URL('./', import.meta.url);
const COLORES = ['#b3126b', '#1f6f8b', '#d49b1e', '#3c5a99', '#4e8b3a', '#7a4e9b', '#c2571a', '#2f8f83'];
const SOLISTAS = ['Kestrel', 'Bruma', 'Vector', 'Nómada', 'Halcón', 'Tundra', 'Eco', 'Zafiro'];
const EQUIPOS = [
  ['Cota Norte', ['Ana', 'Luis', 'Marta']], ['Meridiano', ['Eva', 'Leo']], ['Azimut', ['Iván', 'Noa', 'Pía']], ['Isobara', ['Raúl']],
  ['Rumbo Sur', ['Sara', 'Tomás']], ['Delta', ['Ugo', 'Vera']], ['Brújula', ['Wendy', 'Xavi']], ['Paralelo 28', ['Yara', 'Zoe']]
];

const gente = (n, modo) => ids(n).map((_, i) => {
  const nombre = modo === 'teams' ? EQUIPOS[i][0] : SOLISTAS[i], jugadores = modo === 'teams' ? EQUIPOS[i][1] : [];
  return { id: 'p' + (i + 1), name: nombre, tag: modo === 'teams' ? E.makeTag(nombre) : '', color: COLORES[i % COLORES.length], players: jugadores, captain: jugadores.length > 1 ? 1 : 0 };
});

function estado({ nombre, tagline, mode, n, opciones, semilla, jugar, despues, tema = 'light', sinLlave = false }) {
  const s = E.defaults();
  Object.assign(s.config, { name: nombre, tagline, mode, theme: tema, format: opciones.format || 'single', bestOf: opciones.bestOf || 1,
    bestOfFinal: opciones.bestOfFinal || 0, thirdPlace: !!opciones.thirdPlace, reset: opciones.reset !== false });
  s.participants = gente(n, mode);
  if (!sinLlave) {
    const t = E.create(s.participants.map(p => p.id), opciones);
    jugarConSorpresas(E, t, semilla, jugar);
    if (despues) despues(t);
    s.tournament = t;
  }
  return s;
}

// v1: la primera entrega no tenía formato ni reinicio.
function comoV1(s) {
  const v1 = JSON.parse(E.serialize(s));
  v1.version = 1;
  delete v1.config.format; delete v1.config.reset;
  if (v1.tournament) { delete v1.tournament.format; delete v1.tournament.reset; }
  return v1;
}

const ARCHIVOS = {
  'v2-simple-solitario-a-medias': estado({ nombre: 'Copa de Prueba', tagline: 'Simple, a medias', mode: 'solo', n: 7, semilla: 'fx-1',
    opciones: { thirdPlace: true, bestOf: 3, bestOfFinal: 5 }, jugar: m => m.round <= 1 }),
  'v2-simple-equipos-completo': estado({ nombre: 'Liga de Equipos', tagline: 'Simple, terminado', mode: 'teams', n: 8, semilla: 'fx-2',
    opciones: { bestOf: 1 }, jugar: () => true, tema: 'dark' }),
  'v2-doble-equipos-a-medias': estado({ nombre: 'Copa Doble', tagline: 'Doble, a medias', mode: 'teams', n: 6, semilla: 'fx-3',
    opciones: { format: 'double', reset: true, bestOf: 3 }, jugar: m => (m.kind === 'wb' && m.round <= 1) || (m.kind === 'lb' && m.round === 0) }),
  // La gran final la gana quien viene de perdedores (a un juego: 0–1) y por eso se juega el reinicio.
  'v2-doble-solitario-completo-con-reinicio': estado({ nombre: 'Duelo de Perdedores', tagline: 'Doble, terminado con reinicio', mode: 'solo', n: 5, semilla: 'fx-4',
    opciones: { format: 'double', reset: true, bestOf: 1 }, jugar: m => m.kind !== 'gf' && m.kind !== 'gfr',
    despues: t => {
      const r = E.setResult(t, 'gf', 0, 1);
      if (!r.ok) throw new Error(r.error);
      jugarConSorpresas(E, t, 'fx-4-reinicio');
    } }),
  'v2-sin-llave': estado({ nombre: 'Aún sin llave', tagline: 'Solo participantes', mode: 'solo', n: 4, opciones: {}, sinLlave: true }),
  'v1-simple-solitario-a-medias': comoV1(estado({ nombre: 'Primera Copa', tagline: 'Entrega 1, a medias', mode: 'solo', n: 5, semilla: 'fx-5',
    opciones: { thirdPlace: true, bestOf: 3 }, jugar: m => m.round <= 1 })),
  'v1-simple-equipos-completo': comoV1(estado({ nombre: 'Primera Liga', tagline: 'Entrega 1, terminado', mode: 'teams', n: 8, semilla: 'fx-6',
    opciones: { bestOf: 1 }, jugar: () => true }))
};

for (const [nombre, s] of Object.entries(ARCHIVOS)) {
  const texto = s.version === 1 ? JSON.stringify(s, null, 1) : E.serialize(s);
  writeFileSync(new URL(nombre + '.json', DESTINO), texto + '\n');
  console.log('escrito', nombre + '.json');
}
