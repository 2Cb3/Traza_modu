# Reglamento de formatos de Traza

Defino las reglas que el motor debe aplicar en los tres formatos nuevos. Es el entregable de la fase 0: lo reviso y lo apruebo antes de escribir código.


## 1. Alcance y nivel de detalle

- [Decisión] Redacto el reglamento a nivel **algorítmico**: cada regla debe poder traducirse a código y a una prueba sin interpretar nada → dos implementaciones distintas deben producir la misma tabla y los mismos cruces.
- [Decisión] Dejo fuera conducta, sanciones, horarios, retiros y no presentaciones → el motor no los resuelve y añadirlos ahora solo agranda el alcance.
- Cubre las reglas comunes ([[#2. Reglas comunes|§2]]), todos contra todos ([[#3. Todos contra todos|§3]]), grupos y eliminatoria ([[#4. Grupos y eliminatoria|§4]]) y suizo ([[#5. Suizo|§5]]).
- La eliminación simple y la doble ya existen y no cambian.
- Las decisiones que confirmé después de revisarlo están en [[#7. Decisiones confirmadas|§7]].


## 2. Reglas comunes


### 2.1 Resultados y series

- Reutilizo las series actuales (a un juego, al mejor de 3, al mejor de 5) y su validación.
- [Decisión] Los empates están **desactivados por defecto**. La opción «Permitir empates» existe solo en los formatos de tabla (fase de grupos y suizo incluidos) y solo con series a un juego → al mejor de 3 o de 5 no se puede empatar.
- Un empate se anota con el mismo marcador en ambos lados, por ejemplo 1–1.


### 2.2 Puntos

| Resultado | Puntos |
|---|---|
| Victoria | 3 |
| Empate | 1 |
| Derrota | 0 |
| Descanso en suizo | 3 (ver [[#5.4 Descanso|§5.4]]) |
| Descanso en todos contra todos | 0 |

- [Decisión] El descanso vale 0 en todos contra todos porque todos descansan el mismo número de veces. En suizo vale 3 porque solo descansan algunos.


### 2.3 Juegos a favor y diferencia

- En series al mejor de 3 o de 5, cuento los juegos de la serie.
- En series a un juego, cuento el marcador anotado. Si solo marqué al ganador, cuenta como 1–0.
- Diferencia = juegos a favor − juegos en contra.

> [!warning]+ Marcadores mezclados
> En series a un juego, un partido con marcador exacto (13–11) y otro con solo el ganador (1–0) pesan distinto en la diferencia.
> Mitigación: en los formatos de tabla, la interfaz avisa que conviene anotar siempre el marcador exacto o no anotarlo nunca.


### 2.4 Último desempate

- [Decisión] El último criterio de cualquier tabla es la **siembra original**: gana el número menor → la clasificación es determinista y nunca uso azar.


## 3. Todos contra todos


### 3.1 Calendario

- Uso el **método del círculo** (tabla de Berger).
- N par → N − 1 rondas de N/2 partidos.
- N impar → añado un lugar ficticio de «descanso»: N rondas y cada participante descansa una vez.
- Total: N·(N − 1)/2 partidos.
- [Decisión] Límite de **3 a 20 participantes** → con 20 son 190 partidos; con 64 serían 2016, algo inmanejable. Con 2 basta un solo partido.
- La opción «Ida y vuelta» está desactivada por defecto. Si la activo, repito el calendario con los lados invertidos.
- Los partidos no dependen unos de otros: se pueden anotar en cualquier orden.


### 3.2 Clasificación

Ordeno aplicando estos criterios en este orden:

1. Puntos.
2. Enfrentamiento directo: armo una mini tabla solo con los partidos entre los empatados y la ordeno por puntos → diferencia → juegos a favor.
3. Diferencia de juegos en todos los partidos.
4. Juegos a favor en todos los partidos.
5. Siembra original ([[#2.4 Último desempate|§2.4]]).

- Si la mini tabla del paso 2 solo separa a una parte, vuelvo a aplicar el paso 2 al subgrupo que sigue empatado, usando únicamente los partidos entre ellos.
- La tabla es provisional mientras falten partidos y definitiva cuando están todos.

> [!example]- Desempate a tres
> A, B y C terminan con 6 puntos. Entre ellos: A venció a B, B venció a C y C venció a A.
> La mini tabla deja a los tres con 3 puntos → paso a la diferencia dentro de la mini tabla.
> Si A tiene +2, B 0 y C −2, el orden queda A, B, C.
> Si B y C siguen empatados, repito el paso 2 solo con el partido B–C → B queda por delante.


### 3.3 Final del torneo

- El campeón es el primero de la tabla definitiva.
- El podio son los tres primeros de la tabla. No hay partido por el tercer puesto.


## 4. Grupos y eliminatoria

Este diagrama muestra el recorrido del torneo:

```mermaid
flowchart TD
    lista[Lista sembrada] -->|reparto en serpiente| grupos[Grupos: todos contra todos]
    grupos -->|todos los partidos jugados| clasif[Clasificados por grupo]
    clasif -->|siembra cruzada| llave[Eliminatoria]
    llave --> campeon[Campeón]
    grupos -.->|corrección que cambia clasificados| rehacer[Rehacer eliminatoria]
    rehacer -.-> llave
```


### 4.1 Reparto en grupos

- Número de grupos G: 2, 4 u 8.
- Tamaño de cada grupo: de 3 a 8. Los tamaños difieren como máximo en 1.
- Rango de participantes: de 6 a 64.
- [Decisión] Reparto en **serpiente** por siembra → equilibra la fuerza de los grupos.
  - Ida: 1 → A, 2 → B, … hasta el último grupo.
  - Vuelta: el siguiente va al último grupo y retrocede hasta A.
  - Ejemplo con 8 en 2 grupos: A = 1, 4, 5, 8 · B = 2, 3, 6, 7.


### 4.2 Fase de grupos

- Cada grupo es un todos contra todos con las reglas de [[#3. Todos contra todos|§3]], incluida la clasificación de [[#3.2 Clasificación|§3.2]].


### 4.3 Clasificados

- Clasificados por grupo K: 1, 2 o 4. Por defecto, 2. K debe ser menor que el tamaño del grupo más pequeño.
- Con G ∈ {2, 4, 8} y K ∈ {1, 2, 4}, el total G·K siempre es potencia de 2 → la eliminatoria queda exacta, sin pases directos.
- **Siembra cruzada**: primero van todos los primeros de grupo, luego todos los segundos, y así sucesivamente.
- Dentro de cada nivel ordeno por puntos por partido → diferencia por partido → juegos a favor por partido → siembra original.
- [Decisión] Uso valores **por partido** → los grupos pueden tener tamaños distintos y los totales no serían comparables.


### 4.4 Eliminatoria

- Formato: eliminación simple (por defecto) o doble. Reutilizo los motores existentes, incluidas sus opciones de tercer puesto y reinicio.
- Genero la eliminatoria cuando están jugados todos los partidos de grupos.
- [Decisión] Evito las revanchas en primera ronda: si un cruce enfrenta a dos del mismo grupo, intercambio al de peor siembra con el más cercano de su mismo nivel que resuelva el choque, buscando primero hacia abajo y luego hacia arriba. Si ningún intercambio lo resuelve, acepto el cruce.
- [Decisión] Si corrijo un resultado de grupos cuando la eliminatoria ya existe:
  - Si no cambian los clasificados ni su orden → la eliminatoria se conserva.
  - Si cambian → aviso y rehago la eliminatoria. Sus resultados se pierden, pero se recuperan con Deshacer.


## 5. Suizo


### 5.1 Rondas

- Rango de participantes: de 4 a 64.
- Rondas por defecto: ⌈log₂ N⌉. Configurable desde ese valor hasta N − 1.
- Se juegan todas las rondas: no hay campeón anticipado.


### 5.2 Emparejamiento

- Ronda 1: la mitad superior de la siembra contra la inferior → 1 contra N/2 + 1, 2 contra N/2 + 2, etc.
- Rondas siguientes:
  1. Ordeno a todos por la clasificación actual ([[#5.3 Clasificación|§5.3]]).
  2. Formo grupos de participantes con los mismos puntos.
  3. Dentro de cada grupo, la mitad superior juega contra la inferior, en orden.
  4. Si un grupo es impar, su último participante *flota* y pasa a encabezar el grupo siguiente.
  5. No se puede repetir rival. Si un cruce repite, lo cambio por el siguiente candidato de la mitad inferior. Si el grupo no tiene solución, retrocedo y rehago los cruces de grupos anteriores.
  6. Solo si no existe ninguna combinación sin repeticiones, permito la repetición que afecte a los peor clasificados. Pasa únicamente cuando las rondas se acercan a N − 1.
- [Decisión] Uso un sistema holandés **simplificado**, no el de la FIDE → las reglas de colores no aplican aquí.
- [Riesgo] El retroceso puede ser costoso en casos extremos → lo cubro con pruebas de rendimiento hasta N = 64 con el máximo de rondas.


### 5.3 Clasificación

Ordeno aplicando estos criterios en este orden:

1. Puntos.
2. **Buchholz**: suma de los puntos actuales de todos los rivales enfrentados. El descanso aporta 0.
3. Enfrentamiento directo, solo si todos los empatados jugaron entre sí.
4. Diferencia de juegos.
5. Juegos a favor.
6. Siembra original ([[#2.4 Último desempate|§2.4]]).


### 5.4 Descanso

- Si N es impar, en cada ronda descansa uno: el peor clasificado que todavía no haya descansado.
- Nadie descansa dos veces mientras quede alguien sin descanso.
- El descanso cuenta como victoria: 3 puntos, sin juegos a favor ni en contra.
- [Riesgo] Como el descanso aporta 0 al Buchholz, quien descansa pierde un poco en ese desempate → lo acepto por simplicidad; la rotación del descanso hacia los peor clasificados reduce el efecto.


### 5.5 Ciclo de rondas y correcciones

Este diagrama muestra los estados de una ronda:

```mermaid
stateDiagram-v2
    [*] --> EnJuego: generar ronda
    EnJuego --> Completa: todos los resultados anotados
    Completa --> EnJuego: corregir un resultado
    Completa --> [*]: era la última ronda
    Completa --> Cerrada: generar la siguiente
    Cerrada --> EnJuego: corregir un resultado (borra las rondas posteriores)
```

- [Decisión] Genero cada ronda con una acción explícita («Generar ronda N»), no de forma automática → me deja revisar los resultados antes de que se fijen los cruces.
- Corregir un resultado de la ronda actual es libre: no hay nada que dependa de él.
- Corregir un resultado de una ronda cerrada borra todas las rondas posteriores y sus resultados, después de avisar. Se recuperan con Deshacer.
- [Idea] Corte final que lleve a los 4 u 8 primeros a una eliminación simple. Queda fuera por ahora.


## 6. Implicaciones para el motor

- Hay dos familias de formatos:
  - **Estructura fija**: simple, doble, todos contra todos y fase de grupos → todos los partidos existen desde el inicio.
  - **Estructura que crece**: suizo y eliminatoria de grupos → se generan partidos según los resultados.
- La interfaz de formato de la fase 3 necesita, además de lo previsto, `standings(t)`, `nextRound(t)` (que devuelve nulo cuando no aplica) y `canAdvance(t)`.
- `validScore` necesita un parámetro para permitir empates ([[#2.1 Resultados y series|§2.1]]).
- [Decisión] El formato de guardado v3 almacena los cruces ya generados del suizo, no solo los resultados → si mejoro el algoritmo de emparejamiento, un torneo guardado conserva sus cruces pasados.


## 7. Decisiones confirmadas

- [Decisión] El último desempate es la siembra original ([[#2.4 Último desempate|§2.4]]).
- [Decisión] El límite de 20 participantes en todos contra todos se mantiene ([[#3.1 Calendario|§3.1]]).
- [Decisión] Los empates quedan fuera de la primera entrega ([[#2.1 Resultados y series|§2.1]]) → `validScore` no cambia por ahora.
- [Decisión] El descanso en suizo aporta 0 al Buchholz ([[#5.4 Descanso|§5.4]]).
