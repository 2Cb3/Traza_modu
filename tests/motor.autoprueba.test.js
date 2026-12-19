/* Migración de Engine.selfTest() (legacy/traza.html, script 1) a Vitest.
   Cada comprobación del original `ok(condición, mensaje)` es aquí una aserción
   `expect(condición, mensaje).toBe(true)` con el MISMO mensaje. Las condiciones están copiadas tal cual;
   solo cambia el armazón (describe/it en lugar de una función larga).
   El motor se carga del HTML original, sin copiarlo (ver tests/helpers/traza.js).

   Al final, una prueba compara el número de comprobaciones con el de selfTest() original,
   para que no se pierda ninguna al migrar. */
import { describe, it, expect } from 'vitest';
import { cargarMotor, ids, seedOf, autoplay as autoplayDe } from './helpers/traza.js';

const E = cargarMotor();
const { APP, MIN, MAX, clone, rng, shuffle, bestOfFor, scoreOptions, createSingle, create, findMatch, stats,
  setResult, clearResult, setSeries, setThirdPlace, setReset, dryRun, defaults, serialize, deserialize, parseList, makeTag } = E;
const autoplay = (t, pick) => autoplayDe(E, t, pick);

const cuenta = { simple: 0, doble: 0 };
const comprobar = seccion => (cond, msg) => { cuenta[seccion]++; expect(cond, msg).toBe(true); };
const rango = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);

describe('eliminación simple', () => {
  const ok = comprobar('simple');

  it.each(rango)('N=%i: estructura, siembra, partidos jugados y guardado', n => {
    for (const third of [false, true]) {
      const tag = 'N=' + n + (third ? ' con 3.er puesto' : '');
      const t = createSingle(ids(n), { thirdPlace: third, bestOf: 3 });
      const st = stats(t), extra = third && n >= 4 ? 1 : 0;
      ok(st.total === n - 1 + extra, tag + ': partidos ' + st.total + ', se esperaban ' + (n - 1 + extra));
      ok(st.byes === t.size - n, tag + ': pases ' + st.byes + ', se esperaban ' + (t.size - n));
      const through = t.matches.filter(m => m.bye).map(m => seedOf(m.winner)).sort((x, y) => x - y);
      ok(through.every((s, i) => s === i + 1), tag + ': los pases no fueron a los mejores sembrados');
      ok(t.matches.every(m => m.round !== 0 || m.kind !== 'main' || m.p[0] || m.p[1]), tag + ': partido inicial vacío');
      if (t.size >= 4) {
        const r0 = t.matches.filter(m => m.round === 0 && m.kind === 'main');
        const half = id => r0.findIndex(m => m.p.includes(id)) < r0.length / 2;
        ok(half('s1') !== half('s2'), tag + ': los sembrados 1 y 2 quedaron en la misma mitad');
      }
      // gana siempre el mejor sembrado
      autoplay(t, m => (seedOf(m.p[0]) < seedOf(m.p[1]) ? [2, 0] : [1, 2]));
      const end = stats(t);
      ok(end.played === end.total, tag + ': quedaron partidos sin jugar');
      ok(end.champion === 's1' && end.runnerUp === 's2', tag + ': la final no fue 1 contra 2');
      if (extra) ok(end.third === 's3' && end.fourth === 's4', tag + ': el tercer puesto no fue 3 contra 4');
      // resultados al azar, repetibles
      const u = createSingle(ids(n), { thirdPlace: third, bestOf: 5, bestOfFinal: 3 });
      const r = rng('prueba' + n);
      autoplay(u, (m, tt) => { const o = scoreOptions(bestOfFor(tt, m)); return o[Math.floor(r() * o.length)]; });
      ok(!!stats(u).champion, tag + ': la simulación al azar no produjo campeón');
      // guardar y cargar reproduce el mismo torneo
      const state = { app: APP, version: 2, config: defaults().config,
        participants: ids(n).map(id => ({ id, name: 'J ' + id, tag: 'J', color: '#123456', players: [], captain: 0 })),
        tournament: u };
      const text = serialize(state);
      ok(serialize(deserialize(text)) === text, tag + ': exportar e importar no reproduce el torneo');
    }
  });

  it('corregir un resultado antiguo recalcula lo posterior', () => {
    const t = createSingle(ids(8), { thirdPlace: true });
    autoplay(t, m => (seedOf(m.p[0]) < seedOf(m.p[1]) ? [1, 0] : [0, 1]));
    const snapshot = JSON.stringify(t);
    const dry = dryRun(t, c => setResult(c, 'r0m0', 0, 1));
    ok(JSON.stringify(t) === snapshot, 'corrección: el ensayo modificó el torneo real');
    ok(['r1m0', 'r2m0', 'third'].every(id => dry.lost.includes(id)) && dry.lost.length === 3, 'corrección: resultados perdidos inesperados: ' + dry.lost.join(','));
    setResult(t, 'r0m0', 0, 1);
    ok(findMatch(t, 'r1m0').p[0] === 's8' && !stats(t).champion, 'corrección: el nuevo ganador no avanzó');
    ok(findMatch(t, 'r1m1').result !== null, 'corrección: se borró un resultado que no dependía del cambio');
    // misma corrección sin cambiar de ganador: no se pierde nada
    const k = createSingle(ids(8), {});
    autoplay(k, m => (seedOf(m.p[0]) < seedOf(m.p[1]) ? [1, 0] : [0, 1]));
    ok(dryRun(k, c => setResult(c, 'r0m0', 7, 3)).lost.length === 0, 'corrección: cambiar solo el marcador borró resultados');
  });

  it('marcadores inválidos y cambio de serie', () => {
    const v = createSingle(ids(4), { bestOf: 3 });
    ok(!setResult(v, 'r0m0', 2, 2).ok && !setResult(v, 'r0m0', 3, 0).ok && !setResult(v, 'r0m0', 1, 0).ok, 'marcador: se aceptó un Bo3 inválido');
    ok(!setResult(v, 'r1m0', 2, 0).ok, 'marcador: se aceptó un partido sin participantes');
    const w = createSingle(ids(4), {});
    ok(!setResult(w, 'r0m0', 1, 1).ok && setResult(w, 'r0m0', 13, 11).ok, 'marcador: validación de Bo1');
    // cambiar la serie invalida resultados que ya no encajan
    ok(dryRun(w, c => setSeries(c, 3, 0)).lost.length === 1, 'serie: el cambio de Bo1 a Bo3 no avisó');
  });

  it('límites, sorteo, lista pegada y siglas', () => {
    let threw = 0;
    for (const n of [0, 1, 65]) { try { createSingle(ids(n)); } catch (e) { threw++; } }
    ok(threw === 3, 'límites: se aceptó un tamaño fuera de 2 a 64');
    ok(shuffle(ids(16), 'abc').join() === shuffle(ids(16), 'abc').join(), 'sorteo: la misma semilla dio otro orden');
    ok(shuffle(ids(16), 'abc').join() !== shuffle(ids(16), 'abd').join(), 'sorteo: semillas distintas dieron el mismo orden');
    ok(parseList('1. Norte: ana, luis\n- Sur | eva; leo\nSolo', 'teams').map(x => x.name + x.players.length).join() === 'Norte2,Sur2,Solo0', 'lista pegada: lectura incorrecta');
    ok(makeTag('Cota Norte') === 'CN' && makeTag('Ámbar') === 'AMB', 'tag: abreviatura incorrecta');
  });
});

describe('doble eliminación', () => {
  const ok = comprobar('doble');
  const better = bo => m => (seedOf(m.p[0]) < seedOf(m.p[1]) ? [bo, 0] : [0, bo]);
  const people = n => ids(n).map(id => ({ id, name: 'J ' + id, tag: 'J', color: '#123456', players: [], captain: 0 }));

  // Reglas que valen para cualquier llave jugada: nadie juega tras su segunda derrota.
  function lossRules(t, tag) {
    const real = t.matches.filter(m => !m.bye && !m.dead), st = stats(t), L = {};
    for (const m of real) if (m.loser) L[m.loser] = (L[m.loser] || 0) + 1;
    ok(Object.values(L).every(k => k <= 2) && (L[st.champion] || 0) <= 1, tag + ': alguien perdió más de lo permitido');
    ok(Object.values(L).reduce((a, b) => a + b, 0) === st.played, tag + ': las derrotas no cuadran con los partidos');
    let after = 0;
    for (const id of t.entrants) {
      const seq = real.filter(m => m.p.includes(id)), second = seq.filter(m => m.loser === id)[1];
      if (second && seq.indexOf(second) !== seq.length - 1) after++;
    }
    ok(after === 0, tag + ': alguien siguió jugando tras perder dos veces');
    ok(t.matches.filter(m => m.kind === 'wb' && m.loser && !m.bye).every(m => findMatch(t, m.nextL.match).p[m.nextL.slot] === m.loser), tag + ': un perdedor no cayó a su lugar');
  }

  it.each(rango)('N=%i: estructura, derrotas, reinicio, azar y guardado', n => {
    for (const reset of [true, false]) {
      const tag = 'doble N=' + n + (reset ? ' con reinicio' : ' sin reinicio');
      const t = create(ids(n), { format: 'double', reset, bestOf: 3 });
      ok(stats(t).total === 2 * n - 2, tag + ': partidos ' + stats(t).total + ', se esperaban ' + (2 * n - 2));
      const through = t.matches.filter(m => m.kind === 'wb' && m.bye).map(m => seedOf(m.winner)).sort((x, y) => x - y);
      ok(through.length === t.size - n && through.every((x, i) => x === i + 1), tag + ': los pases no fueron a los mejores sembrados');
      ok(t.matches.every(m => (!m.next || findMatch(t, m.next.match)) && (!m.nextL || findMatch(t, m.nextL.match))), tag + ': un destino no existe');
      ok(t.matches.filter(m => m.kind === 'wb' && m.round === 0).every(m => m.p[0] || m.p[1]), tag + ': partido inicial vacío');
      // gana siempre el mejor sembrado: el 1 invicto, el 2 segundo, el 3 tercero
      autoplay(t, better(2));
      const end = stats(t);
      ok(end.played === end.total && end.total === 2 * n - 2 && !end.resetLive, tag + ': quedaron partidos sin jugar o sobró el reinicio');
      ok(end.champion === 's1' && end.runnerUp === 's2', tag + ': la gran final no fue 1 contra 2');
      if (n >= 3) ok(end.third === 's3', tag + ': el tercer puesto no fue el 3');
      lossRules(t, tag);
      // gana la gran final quien viene de perdedores
      const u = create(ids(n), { format: 'double', reset });
      autoplay(u, m => (m.kind === 'gf' ? [0, 1] : better(1)(m)));
      if (reset) clearResult(u, 'gfr'); // autoplay lo jugó en la misma pasada: se mira antes de jugarlo
      const su = stats(u);
      if (reset) {
        ok(su.total === 2 * n - 1 && su.played === 2 * n - 2 && !su.champion && su.resetLive, tag + ': no apareció el partido de reinicio');
        const g = findMatch(u, 'gfr');
        ok(g.p[0] === 's1' && g.p[1] === 's2', tag + ': el reinicio no enfrenta a los finalistas');
        autoplay(u, better(1));
        const s2 = stats(u);
        ok(s2.played === 2 * n - 1 && s2.total === 2 * n - 1 && s2.champion === 's1' && s2.runnerUp === 's2', tag + ': el reinicio no decidió al campeón');
      } else {
        ok(su.total === 2 * n - 2 && su.played === su.total && su.champion === 's2' && su.runnerUp === 's1', tag + ': sin reinicio la gran final no decidió');
      }
      lossRules(u, tag + ' (perdedores gana)');
      // resultados al azar, repetibles
      const v = create(ids(n), { format: 'double', reset, bestOf: 3, bestOfFinal: 5 });
      const r = rng('doble' + n + reset);
      autoplay(v, (m, tt) => { const o = scoreOptions(bestOfFor(tt, m)); return o[Math.floor(r() * o.length)]; });
      const sv = stats(v), gf = findMatch(v, 'gf');
      ok(!!sv.champion && sv.played === sv.total && sv.total === 2 * n - 2 + (reset && gf.winner === gf.p[1] ? 1 : 0), tag + ': la simulación al azar no cuadra');
      lossRules(v, tag + ' (azar)');
      // guardar y cargar reproduce el mismo torneo, en ambos modos
      for (const mode of ['solo', 'teams']) {
        const state = { app: APP, version: 2, config: Object.assign(defaults().config, { format: 'double', mode, reset }), participants: people(n), tournament: v };
        const text = serialize(state);
        ok(serialize(deserialize(text)) === text, tag + ' ' + mode + ': exportar e importar no reproduce el torneo');
      }
    }
  });

  it('N=2: estructura mínima', () => {
    ok(create(ids(2), { format: 'double' }).matches.map(m => m.id).join() === 'w0m0,gf,gfr', 'doble N=2: estructura inesperada');
  });

  it('corregir un resultado antiguo, en ambas llaves', () => {
    const d = create(ids(8), { format: 'double' });
    autoplay(d, better(1));
    const snap = JSON.stringify(d);
    const dl = dryRun(d, c => setResult(c, 'l0m0', ...(findMatch(c, 'l0m0').result.a ? [0, 1] : [1, 0])));
    ok(JSON.stringify(d) === snap, 'doble corrección: el ensayo modificó el torneo real');
    ok(dl.lost.length > 0 && dl.lost.includes('gf') && dl.lost.every(id => id[0] === 'l' || id === 'gf'), 'doble corrección en perdedores: resultados perdidos inesperados: ' + dl.lost.join(','));
    const dw = dryRun(d, c => setResult(c, 'w0m0', 0, 1));
    ok(['w1m0', 'w2m0', 'l0m0', 'gf'].every(id => dw.lost.includes(id)) && !dw.lost.includes('w1m1'), 'doble corrección en ganadores: resultados perdidos inesperados: ' + dw.lost.join(','));
    setResult(d, 'w0m0', 0, 1);
    const fall = findMatch(d, findMatch(d, 'w0m0').nextL.match);
    ok(findMatch(d, 'w1m0').p[0] === 's8' && fall.p[findMatch(d, 'w0m0').nextL.slot] === 's1' && !stats(d).champion, 'doble corrección: el nuevo perdedor no cayó a perdedores');
    ok(findMatch(d, 'w1m1').result !== null, 'doble corrección: se borró un resultado que no dependía del cambio');
    ok(dryRun(d, c => setResult(c, 'w0m1', 9, 2)).lost.length === 0, 'doble corrección: cambiar solo el marcador borró resultados');
  });

  it('el reinicio: corregir la gran final, quitarlo y ponerlo', () => {
    const e = create(ids(6), { format: 'double' });
    autoplay(e, m => (m.kind === 'gf' ? [0, 1] : better(1)(m)));
    autoplay(e, better(1));
    ok(dryRun(e, c => setResult(c, 'gf', 1, 0)).lost.join() === 'gfr', 'reinicio: corregir la gran final no avisó del reinicio');
    ok(dryRun(e, c => setReset(c, false)).lost.join() === 'gfr', 'reinicio: quitarlo no avisó');
    setReset(e, false);
    ok(stats(e).champion === 's2' && stats(e).total === 10, 'reinicio: sin él, la gran final no decidió');
    setReset(e, true);
    ok(!stats(e).champion && stats(e).total === 11, 'reinicio: al ponerlo, no quedó pendiente');
    ok(!setResult(create(ids(4), { format: 'double' }), 'gfr', 1, 0).ok, 'reinicio: se aceptó un resultado sin hacer falta');
    ok(!setThirdPlace(e, true).cleared.length && !e.matches.some(m => m.kind === 'third'), 'doble: se añadió un tercer puesto');
  });

  it('una copia de la primera entrega (versión 1) sigue cargando; una más nueva se rechaza', () => {
    const old = createSingle(ids(5), { thirdPlace: true, bestOf: 3 });
    setResult(old, 'r0m1', 2, 1); setResult(old, 'r1m0', 0, 2);
    const oc = clone(defaults().config); delete oc.reset;
    const v1 = deserialize(JSON.stringify({ app: APP, version: 1, config: Object.assign(oc, { mode: 'teams' }), participants: people(5), tournament: old }));
    ok(v1.version === 2 && v1.config.reset === true && v1.config.mode === 'teams' && v1.tournament.format === 'single' && stats(v1.tournament).played === 2 && findMatch(v1.tournament, 'r2m0').p[0] === 's4', 'v1: la copia antigua no cargó igual');
    let newer = false; try { deserialize(JSON.stringify({ app: APP, version: 3, participants: [] })); } catch (x) { newer = true; }
    ok(newer, 'versión: se aceptó una copia de una versión más nueva');
  });
});

describe('paridad con Engine.selfTest() original', () => {
  /* Debe ir al final del archivo y no usarse con filtros (-t, .only): compara contadores que
     solo están completos cuando todas las pruebas anteriores corrieron. */
  it('migrar no perdió ninguna comprobación', () => {
    const original = E.selfTest();
    expect(original.fails, 'el selfTest original reportó fallos').toEqual([]);
    expect(original.passed).toBe(true);
    expect(original.checks, 'CLAUDE.md documenta 4244 comprobaciones').toBe(4244);
    expect(cuenta.simple, 'comprobaciones migradas de eliminación simple (original: «single»)').toBe(original.single);
    expect(cuenta.simple + cuenta.doble, 'comprobaciones migradas en total').toBe(original.checks);
  });
});
