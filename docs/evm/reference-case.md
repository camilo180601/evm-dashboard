# Caso de referencia EVM

> **Origen:** entradas propuestas por Claude (Opus 5.5) y resultados calculados por Claude el 2026-12-15, a pedido del candidato.
> **Verificación:** Claude reprodujo todos los valores de este documento ejecutando el cálculo en Node el 2026-12-15. No hay verificación manual del candidato.
> **Verificación cruzada:** el candidato comparó estos resultados con un cálculo independiente que hizo en otra sesión de Claude (chat). Esa sesión no tenía acceso a este repositorio y trabajó solo con las entradas del caso. Todos los valores coinciden, incluidas las dos formas de consolidar el EAC del proyecto.

> **Actualización (2026-12-16):** Claude actualizó el documento con las decisiones ya tomadas (D-006 a D-009, D-033 a D-035): los valores redondeados que devuelve el API, sus etiquetas y el método de consolidación elegido. Los cálculos no cambiaron.

Este caso es la fuente de verdad para los tests y la demo. Tiene un proyecto con tres actividades: una va bien, otra va atrasada y otra tiene sobrecosto.

Como datos, vive en `packages/reference-case`, la única copia que usan las pruebas de los dos servicios y de la app ([D-035](../ai/decisions-log.md)). `scripts/mongo-init.js` mantiene su propia copia para la demo, porque corre en mongosh y no puede importar ese paquete.

## Convenciones de este documento

- Los porcentajes de entrada se escriben de 0 a 100. En las fórmulas se usan como fracción (50 % = 0.50).
- El separador decimal es el punto, para que los valores se puedan copiar directamente a los tests.
- Los valores son exactos. Si un valor no es exacto, se muestra con 6 decimales y el signo ≈.
- El API redondea a 2 decimales una sola vez, al final del cálculo ([D-007](../ai/decisions-log.md)). Los valores que devuelve están en [Lo que devuelve el API](#lo-que-devuelve-el-api).
- Las etiquetas de CPI y SPI son las que devuelve el API, y el estado se decide sobre el valor ya redondeado ([D-008](../ai/decisions-log.md)).

## Entradas

| Actividad | BAC | % planificado | % real | AC |
|---|---|---|---|---|
| Diseño | 10000 | 50 | 60 | 4800 |
| Desarrollo | 20000 | 50 | 40 | 8000 |
| Pruebas | 30000 | 50 | 50 | 20000 |

## Resultados por actividad

### Diseño: va bien

| Indicador | Fórmula aplicada | Resultado |
|---|---|---|
| PV | 0.50 × 10000 | 5000 |
| EV | 0.60 × 10000 | 6000 |
| CV | 6000 − 4800 | 1200 |
| SV | 6000 − 5000 | 1000 |
| CPI | 6000 / 4800 | 1.25 |
| SPI | 6000 / 5000 | 1.2 |
| EAC | 10000 / 1.25 | 8000 |
| VAC | 10000 − 8000 | 2000 |

### Desarrollo: va atrasada

| Indicador | Fórmula aplicada | Resultado |
|---|---|---|
| PV | 0.50 × 20000 | 10000 |
| EV | 0.40 × 20000 | 8000 |
| CV | 8000 − 8000 | 0 |
| SV | 8000 − 10000 | −2000 |
| CPI | 8000 / 8000 | **1** (caso borde) |
| SPI | 8000 / 10000 | 0.8 |
| EAC | 20000 / 1 | 20000 |
| VAC | 20000 − 20000 | 0 |

### Pruebas: tiene sobrecosto

| Indicador | Fórmula aplicada | Resultado |
|---|---|---|
| PV | 0.50 × 30000 | 15000 |
| EV | 0.50 × 30000 | 15000 |
| CV | 15000 − 20000 | −5000 |
| SV | 15000 − 15000 | 0 |
| CPI | 15000 / 20000 | 0.75 |
| SPI | 15000 / 15000 | **1** (caso borde) |
| EAC | 30000 / 0.75 | 40000 |
| VAC | 30000 − 40000 | −10000 |

## Resultados consolidados del proyecto (por sumas)

PV, EV, AC y BAC se suman. Las variaciones y los índices se calculan sobre esas sumas, no promediando los valores de cada actividad.

| Indicador | Fórmula aplicada | Resultado |
|---|---|---|
| BAC | 10000 + 20000 + 30000 | 60000 |
| PV | 5000 + 10000 + 15000 | 30000 |
| EV | 6000 + 8000 + 15000 | 29000 |
| AC | 4800 + 8000 + 20000 | 32800 |
| CV | 29000 − 32800 | −3800 |
| SV | 29000 − 30000 | −1000 |
| CPI | 29000 / 32800 = 145/164 | ≈ 0.884146 |
| SPI | 29000 / 30000 = 29/30 | ≈ 0.966667 |
| EAC | 60000 / (145/164) = 9840000/145 | ≈ 67862.068966 |
| VAC | 60000 − 67862.068966 | ≈ −7862.068966 |

Control de consistencia: CV y SV son restas, así que también se pueden sumar. ΣCV = 1200 + 0 − 5000 = −3800 y ΣSV = 1000 − 2000 + 0 = −1000. Ambos coinciden con la tabla.

## Lo que devuelve el API

Los valores de las tres actividades ya son exactos con 2 decimales, así que el API los devuelve tal como están arriba. En el consolidado, cuatro valores se redondean ([D-007](../ai/decisions-log.md)):

| Indicador | Valor exacto | Valor del API |
|---|---|---|
| CPI | ≈ 0.884146 | 0.88 |
| SPI | ≈ 0.966667 | 0.97 |
| EAC | ≈ 67862.068966 | 67862.07 |
| VAC | ≈ −7862.068966 | −7862.07 |

El EAC se calcula con el CPI sin redondear y después se redondea: 60000 / 0.88 daría 68181.82, un valor distinto.

## Interpretación de CPI y SPI

Las etiquetas son las que devuelve el API (`label`), con el estado entre paréntesis.

| Ámbito | CPI del API | Costo | SPI del API | Cronograma |
|---|---|---|---|---|
| Diseño | 1.25 | Bajo presupuesto (`UNDER_BUDGET`) | 1.2 | Adelantado (`AHEAD`) |
| Desarrollo | 1 | En presupuesto (`ON_BUDGET`) | 0.8 | Atrasado (`BEHIND`) |
| Pruebas | 0.75 | Sobre presupuesto (`OVER_BUDGET`) | 1 | A tiempo (`ON_SCHEDULE`) |
| Proyecto | 0.88 | Sobre presupuesto (`OVER_BUDGET`) | 0.97 | Atrasado (`BEHIND`) |

Lectura en el dominio:

- **Diseño** rinde 1.25 de trabajo por cada peso gastado y avanza a 1.2 veces el ritmo planeado. Si mantiene ese rendimiento, terminará 2000 por debajo del presupuesto.
- **Desarrollo** gasta exactamente lo que vale lo que hace, pero solo avanza al 80 % del ritmo planeado. Es un problema de cronograma puro.
- **Pruebas** va al día, pero cada peso gastado rinde 0.75 de trabajo. Es un problema de costo puro: si nada cambia, terminará 10000 por encima del presupuesto.
- **El proyecto** en conjunto va sobre presupuesto y atrasado. El sobrecosto de Pruebas pesa más que el ahorro de Diseño porque Pruebas es la actividad con mayor BAC y mayor AC.

No hay banda de tolerancia explícita. Como el estado se decide sobre el valor redondeado, solo existe una banda implícita de ±0.005 ([D-008](../ai/decisions-log.md)): un índice entre 0.995 y 1.005 se muestra como 1.00 y se lee "En presupuesto" o "A tiempo". El SPI del proyecto (0.97) queda fuera de esa banda y se lee "Atrasado".

## Casos borde que cubre este caso

| Actividad | Caso borde | Efecto |
|---|---|---|
| Desarrollo | CPI exactamente igual a 1 | CV = 0, EAC = BAC y VAC = 0 |
| Pruebas | SPI exactamente igual a 1 | SV = 0 |

Para la implementación: con estas entradas no aparecen errores de punto flotante en JavaScript. `0.6 * 10000`, `0.4 * 20000`, `8000 / 8000` y `15000 / 15000` dan valores exactos. Que el caso no los provoque no significa que no puedan ocurrir con otras entradas.

Este caso **no cubre** AC = 0, PV = 0, EV = 0 con AC > 0, avance real 0 ni proyecto sin actividades. Su comportamiento se decidió en [D-006](../ai/decisions-log.md), y en [D-033](../ai/decisions-log.md) para los valores que se redondean a 0. Esos casos tienen sus propias pruebas, con valores calculados a mano, en `services/evm-service/src/domain/evm-calculator.undefined-indicators.spec.ts`.

## Dos formas de consolidar el EAC

| Método | Fórmula aplicada | EAC | VAC |
|---|---|---|---|
| 1. ΣBAC / CPI del proyecto | 60000 / (29000/32800) | ≈ 67862.068966 | ≈ −7862.068966 |
| 2. Suma de los EAC por actividad | 8000 + 20000 + 40000 | 68000 | −8000 |

La diferencia es de ≈ 137.931034.

**Por qué difieren.** Se puede reescribir EAC = BAC / CPI como EAC = AC + (BAC − EV) / CPI, es decir, lo ya gastado más el trabajo que falta, ajustado por un rendimiento. Los dos métodos parten del mismo AC (32800) y solo difieren en cómo proyectan el trabajo restante (ΣBAC − ΣEV = 31000):

- **Método 1** proyecta todo el trabajo restante con un único CPI mezclado (≈ 0.884146). Ese CPI está ponderado por la composición del trabajo **ya hecho**: 32800 + 31000 / 0.884146 ≈ 32800 + 35062.07.
- **Método 2** proyecta el trabajo restante de cada actividad con su propio CPI: 32800 + 4000/1.25 + 12000/1 + 15000/0.75 = 32800 + 3200 + 12000 + 20000.

El trabajo restante no tiene la misma composición que el trabajo hecho:

| Actividad | CPI | Peso en el EV hecho | Peso en el trabajo restante |
|---|---|---|---|
| Diseño | 1.25 | 6000/29000 ≈ 20.7 % | 4000/31000 ≈ 12.9 % |
| Desarrollo | 1 | 8000/29000 ≈ 27.6 % | 12000/31000 ≈ 38.7 % |
| Pruebas | 0.75 | 15000/29000 ≈ 51.7 % | 15000/31000 ≈ 48.4 % |

A Diseño, la actividad más eficiente, le queda proporcionalmente menos trabajo. Por eso el rendimiento efectivo del trabajo restante (31000 / 35200 ≈ 0.8807) es peor que el CPI mezclado (≈ 0.8841), y el método 2 da un EAC más alto.

Los dos métodos coinciden solo en dos situaciones: cuando todas las actividades tienen el mismo CPI, o cuando el trabajo restante de cada actividad es proporcional a su EV ya ganado.

**El API usa el método 1** ([D-009](../ai/decisions-log.md)): es la lectura literal del enunciado, porque aplica la misma fórmula sobre los valores consolidados y mantiene la relación EAC = BAC / CPI a nivel de proyecto. El método 2 conserva la información de cada actividad, y con él VAC del proyecto = ΣVAC. Claude no tiene certeza de que el PMI prescriba uno de los dos para la consolidación.
