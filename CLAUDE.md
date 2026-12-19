# Traza — instrucciones para Claude Code

Traza es una herramienta web para crear y llevar llaves de torneo. Nació como un solo archivo HTML (`legacy/traza.html`) y la estoy convirtiendo en un proyecto modular para añadir tres formatos nuevos: todos contra todos, grupos y eliminatoria, y suizo.

## Documentos que mandan

- `docs/plan.md`: fases, entregables y criterios de aceptación. Trabajo una fase a la vez, en orden.
- `docs/reglamento-formatos.md`: reglas exactas de los formatos nuevos. Si el código y el reglamento no coinciden, el reglamento manda. Si el reglamento es ambiguo, pregunto antes de decidir.

## Reglas de trabajo

1. **Un pull request por fase.** Ramas `fase-1-pruebas`, `fase-2-modulos`, etc. Nunca hago commit directo en `main`.
2. **Las fases 1 y 2 no cambian el comportamiento.** La app debe verse y funcionar igual. Si encuentro un error en el código original, lo anoto en la descripción del pull request y no lo corrijo en esa fase.
3. **No modifico las pruebas de referencia para que pasen.** Si una prueba de referencia falla, el código está mal o la referencia es incorrecta; en el segundo caso lo explico en el pull request y espero aprobación.
4. **La integración continua decide.** Un pull request solo está listo si GitHub Actions está en verde. No basta con decir que las pruebas pasan en local.
5. **Cada pull request incluye:** qué hice, cómo verificarlo, qué quedó fuera y cualquier desviación del plan.
6. **Sin dependencias innecesarias.** Herramientas permitidas: Vite, Vitest, jsdom. Cualquier otra la justifico en el pull request.

## Convenciones

- Textos de la interfaz, comentarios y mensajes de error: en español.
- Nombres de variables y funciones: los que ya existen se conservan; los nuevos, en inglés o español, pero consistentes dentro de cada módulo.
- El motor (`Engine`) no toca el DOM. Toda regla del torneo vive en el motor.
- Comandos: `npm test` (pruebas), `npm run dev` (servidor de desarrollo), `npm run build` (compilación).

## Contexto útil

- El motor original ya tiene `Engine.selfTest()` con unas 4244 comprobaciones que pasan. Es la base de la red de seguridad.
- `shotSVG` (exportar imagen) replica a mano el diseño del CSS. Cualquier cambio visual debe reflejarse en ambos lados hasta la fase 5.
- El guardado usa `localStorage` con la clave `traza.torneo.v1` y el formato de datos versión 2. Los archivos v1 y v2 deben seguir cargando en todas las fases.