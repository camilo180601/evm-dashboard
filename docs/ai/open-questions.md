# Preguntas abiertas sobre el enunciado

Estas son las ambigüedades que se detectaron al leer `docs/challenge.pdf`. Claude las identificó el 2026-12-15. Para cada una, Claude recomienda **preguntarle a Trycore** o **decidirla en la Fase 1**. La decisión final la toma el candidato.

Criterio de la recomendación:

- **Preguntar a Trycore** cuando la respuesta depende de cómo trabaja Trycore o cambia la arquitectura. El enunciado invita a preguntar: "responder preguntas bien formuladas también nos dice mucho de cómo trabajas".
- **Decidir en la Fase 1** cuando es una decisión de dominio o de diseño que el candidato puede justificar por su cuenta.

El plazo es corto, así que cada pregunta para Trycore lleva un supuesto por defecto: el trabajo no se bloquea esperando la respuesta. Lo práctico es enviar todas las preguntas en un solo correo.

Cuando una pregunta se resuelva, la decisión va a `docs/ai/decisions-log.md` como entrada D-00N, y aquí se marca con un enlace a esa entrada.

| ID | Tema | Recomendación | Estado |
|---|---|---|---|
| OQ-1 | Fecha de corte | Preguntar a Trycore | Provisional: [D-004](decisions-log.md) |
| OQ-2 | Formato y rangos de las entradas | Decidir en Fase 1 | Decidida: [D-005](decisions-log.md) |
| OQ-3 | Consolidación del EAC del proyecto | Decidir en Fase 1 | Decidida: [D-009](decisions-log.md) |
| OQ-4 | Respuesta de la API en casos borde | Decidir en Fase 1 | Decidida: [D-006](decisions-log.md) |
| OQ-5 | Estado "índice = 1" y banda de tolerancia | Preguntar a Trycore | Provisional: [D-007, D-008](decisions-log.md) |
| OQ-6 | Redondeo, precisión y moneda | Decidir en Fase 1 | Decidida: [D-007](decisions-log.md) |
| OQ-7 | Alcance de "tiempo real" | Preguntar a Trycore | Provisional: [D-010](decisions-log.md) |
| OQ-8 | Alcance de "enfoque de microservicios" | Preguntar a Trycore | Provisional: [D-001](decisions-log.md) |
| OQ-9 | Contenido del script de inicialización de la BD | Decidir en Fase 1 | Decidida: [D-011](decisions-log.md); el mecanismo de carga, en [D-014](decisions-log.md) |
| OQ-10 | Diferencias entre el enunciado y CLAUDE.md | Resuelta en CLAUDE.md | Resuelta; Jira descartado en [D-013](decisions-log.md) |

## OQ-1 — Fecha de corte

- **Ambigüedad:** el enunciado pide el "% de avance planificado a la fecha de corte", pero no pide la fecha de corte como dato. No dice si es un atributo del proyecto, de cada actividad o implícitamente "hoy". Tampoco dice si hay que guardar historial de cortes o solo el estado actual.
- **Por qué importa:** cambia el modelo de datos. Si hay historial, cada actividad tendría varios registros de avance en lugar de uno.
- **Recomendación:** preguntar a Trycore. La respuesta depende de cómo usan la herramienta sus líderes de proyecto.
- **Supuesto por defecto si no responden:** solo el estado actual. La fecha de corte es un atributo del proyecto, informativo, y no participa en ningún cálculo.

## OQ-2 — Formato y rangos de las entradas

- **Ambigüedad:**
  - ¿Los porcentajes van de 0 a 100 o de 0 a 1?
  - ¿El avance real puede superar el 100 %?
  - ¿Se permite BAC = 0?
  - ¿Se permite AC negativo (por ejemplo, por notas crédito)?
- **Por qué importa:** define la validación del API y los códigos de error que se documentan en OpenAPI.
- **Recomendación:** decidir en la Fase 1. Son decisiones de validación con un default razonable que se puede justificar.

## OQ-3 — Consolidación del EAC del proyecto

- **Ambigüedad:** el EAC del proyecto se puede calcular de dos formas. Con el caso de referencia, ΣBAC / CPI del proyecto da ≈ 67862.07 y la suma de los EAC por actividad da 68000. La explicación está en [reference-case.md](../evm/reference-case.md#dos-formas-de-consolidar-el-eac).
- **Por qué importa:** cambia el EAC y el VAC que muestra el dashboard. Además, es una decisión de dominio que se puede contar en el video y en AI_PROCESS.md.
- **Recomendación:** decidir en la Fase 1 y documentar las dos opciones. Si se quiere, también se puede incluir en el correo a Trycore, porque es una pregunta que demuestra comprensión del dominio.

## OQ-4 — Respuesta de la API en casos borde

- **Ambigüedad:** el enunciado no dice qué devuelve la API cuando un indicador no está definido: `null`, una etiqueta como "no aplica", 0 o un error. Los casos son AC = 0, PV = 0, EV = 0 con AC > 0, avance real 0 y proyecto sin actividades. Tampoco dice si un proyecto sin actividades responde 200 con los indicadores vacíos o un error.
- **Por qué importa:** define el contrato del API, los tests unitarios de casos borde y cómo los muestra el frontend.
- **Recomendación:** decidir en la Fase 1. Es exactamente el tipo de decisión de dominio que el enunciado quiere ver razonada. El significado de cada caso está en [learning-notes.md](../evm/learning-notes.md#3-casos-borde-en-el-dominio).

## OQ-5 — Estado "índice = 1" y banda de tolerancia

- **Ambigüedad:** el enunciado solo define qué significa CPI o SPI > 1 y < 1. Falta un tercer estado para = 1. Tampoco dice si Trycore usa una banda de tolerancia: por ejemplo, 0.95–1.05 como "en línea", o semáforos verde, amarillo y rojo.
- **Por qué importa:** cambia la etiqueta del proyecto en el caso de referencia. Con una banda de 0.95–1.05, el SPI del proyecto (≈ 0.9667) pasa de "atrasado" a "en línea".
- **Recomendación:** preguntar a Trycore. Los umbrales los define cada organización; el PMI no los fija.
- **Supuesto por defecto si no responden:** tres estados exactos (> 1, = 1, < 1), sin banda. Hay que tener cuidado al comparar con 1 por los errores de punto flotante (ver OQ-6).

## OQ-6 — Redondeo, precisión y moneda

- **Ambigüedad:**
  - ¿Cuántos decimales llevan los montos y cuántos los índices?
  - ¿Se redondea al guardar, al calcular o solo al presentar?
  - ¿Hay una sola moneda? ¿Los montos llevan centavos? En COP normalmente no.
- **Por qué importa:**
  - Si se suman valores ya redondeados, el consolidado se desvía.
  - Con punto flotante, un índice "igual a 1" puede quedar en 1.0000000000000002 y la API lo interpretaría como "bajo presupuesto".
- **Recomendación:** decidir en la Fase 1. Es una decisión técnica que el candidato puede justificar.

## OQ-7 — Alcance de "tiempo real"

- **Ambigüedad:** el enunciado pide ver los indicadores "en tiempo real". No dice si basta con recalcular al guardar y refrescar la vista, o si los cambios deben llegar solos a otros clientes abiertos (push, websockets).
- **Por qué importa:** con push, se necesita un canal adicional (websockets o SSE) en el backend y en el frontend.
- **Recomendación:** preguntar a Trycore.
- **Supuesto por defecto si no responden:** los indicadores se recalculan en el backend en cada escritura y el dashboard se actualiza después de guardar, sin push.

## OQ-8 — Alcance de "enfoque de microservicios"

- **Ambigüedad:** el enunciado pide diseñar el API "con un enfoque de microservicios", pero no dice cuántos servicios espera Trycore. Tampoco dice si valoran servicios desplegables por separado o basta con módulos con límites claros que se puedan separar después.
- **Por qué importa:** es la decisión de arquitectura de mayor impacto en el tiempo de desarrollo y en el docker-compose.
- **Recomendación:** preguntar a Trycore. La decisión de arquitectura propia que pide AI_PROCESS.md debe tomarla el candidato, pero saber qué esperan acota las opciones.
- **Supuesto por defecto si no responden:** a decidir por el candidato en la Fase 1 y registrar en `decisions-log.md`.

## OQ-9 — Contenido del script de inicialización de la BD

- **Ambigüedad:** el README debe incluir "el script de inicialización de la base de datos". No dice si debe crear solo colecciones e índices o también cargar datos de ejemplo.
- **Por qué importa:** si el script carga el caso de referencia como datos de ejemplo, la demo arranca lista.
- **Recomendación:** decidir en la Fase 1. Las dos opciones son baratas.

## OQ-10 — Diferencias entre el enunciado y CLAUDE.md (resuelta)

- **Diferencias detectadas:**
  - El enunciado también valora organizar las tareas en Jira.
  - El enunciado acepta tanto `/api-docs` como `/swagger-ui`.
  - En el enunciado, "cómo verificaste que los cálculos son correctos" aparece en el mismo punto que "dos decisiones donde no seguiste a la IA".
- **Resolución:** se corrigió CLAUDE.md el 2026-12-15.
  - Jira se agregó al final de los deseables.
  - OpenAPI acepta las dos rutas.
  - "Cómo verifiqué los cálculos" es ahora una sección aparte y personal de AI_PROCESS.md.
- **Actualización:** Jira se descartó en D-013 y se quitó de los deseables de CLAUDE.md.
