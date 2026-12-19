# Plan de modularización de Traza

Convierto `legacy/traza.html` en un proyecto modular con pruebas y añado tres formatos nuevos. Las reglas de esos formatos están en [[reglamento-formatos|el reglamento]].


## 1. Objetivo y restricciones

- [Decisión] Ya no necesito que la app funcione como artefacto de un solo archivo → uso módulos ES con Vite.
- [Decisión] Divido el código por **formato de torneo**, no solo por capa → hoy la condición `format === 'double'` aparece en unos 8 lugares y cada formato nuevo la multiplicaría.
- [Decisión] No optimizo el rendimiento → con un máximo de 64 participantes no hay un problema medido que lo justifique.
- [Decisión] La verificación la hace GitHub Actions, no el agente que escribe el código.

Este diagrama muestra el orden de las fases:

```mermaid
graph TD
    f0[Fase 0: reglamento] --> f1[Fase 1: red de seguridad]
    f1 --> f2[Fase 2: módulos sin cambios]
    f2 --> f3[Fase 3: interfaz de formato]
    f3 --> f4[Fase 4: formatos nuevos]
    f4 --> f5[Fase 5: deuda pendiente]
```


## 2. Fases


### 2.0 Fase 0 · Reglamento

- ✓ Terminada. Resultado: `docs/reglamento-formatos.md`.


### 2.1 Fase 1 · Red de seguridad

- Proyecto con `package.json`, Vite, Vitest y jsdom.
- GitHub Actions que corre `npm test` en cada pull request.
- `selfTest` migrado a pruebas de Vitest que se ejecutan sobre el motor del HTML original.
- Pruebas de referencia de `layout()` y `layoutDouble()` para N = 2…64, en modo solitario y equipos.
- Prueba de referencia del SVG que genera `shotSVG`, con una medición de texto falsa y determinista.
- Archivos de ejemplo v1 y v2 en `tests/fixtures/` y pruebas de que cargan y reproducen el torneo.

> [!important]+ Única modificación permitida al HTML original
> Las funciones de geometría y exportación viven dentro de un cierre y no son accesibles desde fuera.
> Permito añadir un punto de acceso solo para pruebas que las exponga, sin cambiar ninguna otra línea.

- ✓ *Criterio:* todas las pruebas pasan contra el código original y GitHub Actions está en verde.


### 2.2 Fase 2 · Módulos sin cambiar comportamiento

- Estructura: `src/engine/`, `src/formats/`, `src/layout/`, `src/view/` (una por paso), `src/dialogs/`, `src/export/`, `src/storage/`, `src/styles/`.
- Eliminar las dependencias del estado global, como la de `slotW()` dentro de `layout()`.
- Las pruebas de la fase 1 apuntan al código nuevo.
- ✓ *Criterio:* las pruebas pasan sin modificar sus referencias, la compilación funciona y la app se ve idéntica.


### 2.3 Fase 3 · Interfaz de formato y registro

- Contrato por formato: `create`, `resolve`, `nextRound`, `canAdvance`, `standings`, `stats`, `phases`, `label`, `route`, `layout`, `preview`, `validateScore`.
- Mover eliminación simple y doble al registro.
- Formato de guardado v3, con migración desde v1 y v2. El suizo guarda sus cruces generados.
- ✓ *Criterio:* cero condiciones por formato fuera de `src/formats/`, pruebas en verde, archivos v1 y v2 cargan.


### 2.4 Fase 4 · Formatos nuevos

Orden, de menor a mayor complejidad:

1. Todos contra todos.
2. Grupos y eliminatoria.
3. Suizo.

- Un pull request por formato, cada uno con su vista de tabla o rondas.
- ✓ *Criterio por formato:* pruebas de propiedades (número de partidos, sin rivales repetidos cuando no corresponde, tabla coherente con el reglamento), guardar y cargar reproduce el torneo, vistas en móvil y escritorio.

- [Riesgo] Corregir resultados en suizo invalida rondas posteriores → seguir exactamente el reglamento, sección 5.5.
- [Riesgo] El emparejamiento suizo con retroceso puede ser lento → prueba de rendimiento con N = 64 y el máximo de rondas.


### 2.5 Fase 5 · Deuda pendiente

- Generar la imagen desde la misma fuente que la vista, sin copiar el CSS a mano en `shotSVG`.
- Renombrar la clave de guardado `traza.torneo.v1`, con migración.
