// Formato de texto estable para las pruebas de referencia de layout() y layoutDouble().
// - Las claves de los objetos se ordenan: un refactor que cambie el orden de inserción no rompe la referencia.
// - El orden de los arreglos se conserva (enlaces, etiquetas…): importa para el orden de dibujo.
// - Una línea por clave de primer nivel y por elemento/entrada de segundo nivel: los diffs señalan el nodo exacto.
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])]));
  return v;
}

export function formatearGeometria(geometria) {
  const g = canon(geometria), lineas = [];
  for (const [k, v] of Object.entries(g)) {
    if (Array.isArray(v) && v.length) {
      lineas.push(k + ': [');
      for (const x of v) lineas.push('  ' + JSON.stringify(x));
      lineas.push(']');
    } else if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) {
      lineas.push(k + ': {');
      for (const [k2, x] of Object.entries(v)) lineas.push('  ' + k2 + ': ' + JSON.stringify(x));
      lineas.push('}');
    } else {
      lineas.push(k + ': ' + JSON.stringify(v));
    }
  }
  return lineas.join('\n');
}
