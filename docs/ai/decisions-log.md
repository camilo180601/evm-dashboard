# Registro de decisiones

Cada entrada tiene el mismo formato: contexto, opciones con sus trade-offs, la recomendación de Claude y la decisión del candidato. La decisión y su razón se copian textualmente del mensaje del candidato. Las entradas que vienen de `open-questions.md` indican el identificador OQ-N correspondiente.

## D-001 — Arquitectura y alcance del "enfoque de microservicios" (2026-12-15)

- **Contexto:** el enunciado exige una API REST "diseñada con un enfoque de microservicios" y el trabajo cabe en un día de una sola persona. OQ-8 pregunta cuántos servicios espera Trycore; mientras no respondan, el supuesto por defecto es que el candidato lo decide aquí. Las tres opciones usan un **monorepo**, porque el enunciado pide un repositorio con historial y Gitflow, y varios repositorios multiplicarían las ramas, los PR y los releases. El frontend (Expo) se comunica siempre con un solo punto de entrada.
- **Opciones:**
  - **A) Monolito modular.** Una sola app NestJS (`api`) con dos módulos:
    - `projects` (proyectos y actividades) es el dueño de MongoDB.
    - `evm` es dominio puro y sin estado.

    La comunicación entre módulos ocurre dentro del mismo proceso, por inyección de dependencias. En local corre con `podman compose` (mongo + api) y Expo por aparte.
    - *Ventajas:* es lo más rápido de construir. Hay un solo despliegue, los tests son simples y no hay fallos de red.
    - *Riesgos:* un evaluador puede leerlo como incumplimiento del "enfoque de microservicios". Además, el argumento "está listo para extraer servicios" es más débil que demostrarlo.
    - *Realismo en un día:* alto.

    ```mermaid
    flowchart LR
      app["App Expo<br/>(iOS, Android, web)"] -->|REST| projects
      subgraph api["api · NestJS"]
        projects["Módulo projects<br/>proyectos + actividades"] -->|llamada en proceso| evm["Módulo evm<br/>dominio puro, sin estado"]
      end
      projects --> db[("MongoDB")]
    ```

  - **B) Dos servicios.**
    - `projects-service` es la única API REST pública. Es dueño de los proyectos y las actividades en MongoDB y compone la respuesta del dashboard.
    - `evm-service` no tiene estado ni base de datos: recibe las entradas y devuelve los indicadores.

    `projects-service` llama a `evm-service` de forma sincrónica (ver D-002). El cálculo EVM vive en el dominio puro de `evm-service`. En local corre con `podman compose` (mongo + 2 servicios) y Expo por aparte.
    - *Ventajas:*
      - El límite entre servicios es real y se defiende en una frase: el cálculo es puro y sin estado; la persistencia no.
      - Cada servicio tiene su propio OpenAPI y sus propios tests.
      - Los servicios escalan por separado.
    - *Riesgos:*
      - Si `evm-service` cae, el dashboard se queda sin indicadores. Hay que definir qué responde la API en ese caso (por ejemplo, 503).
      - El contrato entre los dos servicios está duplicado en ambos lados y puede divergir. Se mitiga con tests de integración en los dos extremos.
      - Cuesta entre 2 y 3 horas más que A: segundo servicio, segundo Dockerfile, test entre servicios y manejo de errores de red.
    - *Realismo en un día:* medio-alto.

    ```mermaid
    flowchart LR
      app["App Expo<br/>(iOS, Android, web)"] -->|REST| ps["projects-service<br/>NestJS · CRUD + composición"]
      ps -->|Mongoose| db[("MongoDB<br/>proyectos con actividades")]
      ps -->|"REST POST /evm/calculations"| es["evm-service<br/>NestJS · sin estado"]
      es --> dom["Dominio EVM puro<br/>TypeScript sin Nest ni Mongo"]
    ```

  - **C) Gateway y tres servicios, con base de datos por servicio.**
    - `api-gateway` es la única API REST pública y la que publica OpenAPI.
    - `projects-service` guarda los proyectos en su propia base de datos.
    - `activities-service` guarda las actividades en su propia base de datos.
    - `evm-service` no tiene estado.

    El gateway se comunica con los servicios por el transporte TCP de NestJS. Al borrar un proyecto, un evento `project.deleted` borra sus actividades.
    - *Ventajas:* es lo más cercano a los microservicios "de libro".
    - *Riesgos:*
      - Partir proyecto y actividades en dos servicios separa un mismo agregado: una actividad no existe sin su proyecto.
      - Borrar un proyecto exige un evento o una saga, y sin un broker el evento se puede perder.
      - El dashboard necesita agregar datos de dos servicios y luego calcular.
      - Son 4 procesos y 3 contratos internos.
    - *Realismo en un día:* bajo.

    ```mermaid
    flowchart LR
      app["App Expo"] -->|REST| gw["api-gateway<br/>REST público + OpenAPI"]
      gw -->|TCP| ps["projects-service"]
      gw -->|TCP| as["activities-service"]
      gw -->|TCP| es["evm-service<br/>sin estado"]
      ps --> pdb[("BD proyectos")]
      as --> adb[("BD actividades")]
      ps -.->|"evento project.deleted"| as
    ```

- **Recomendación de Claude:** B, porque cumple el "enfoque de microservicios" con un límite que se defiende en una frase sin partir el agregado proyecto-actividades, como hace C, y cabe en el día. A queda como plan de contingencia: si B se atrasa, `evm-service` se puede reintegrar como módulo sin tocar el dominio.
- **Decisión del candidato (2026-12-15):** «D-001 Arquitectura: B, dos servicios. Sigo tu recomendación porque el límite se defiende en una frase: el cálculo EVM es puro y sin estado, la persistencia no. Para mitigar los dos riesgos que señalaste: el contrato entre servicios vive en un paquete compartido del monorepo, así no se duplica; y si evm-service no responde, projects-service devuelve un 503 claro en lugar de indicadores vacíos. A queda como plan de contingencia solo si me quedo sin tiempo.»

## D-002 — Comunicación entre servicios (2026-12-15)

- **Contexto:** aplica solo si D-001 es B, para la llamada entre `projects-service` y `evm-service`, o C, entre el gateway y los servicios. El dashboard necesita los indicadores en la misma respuesta.
- **Opciones:**
  - **A) HTTP REST sincrónico** (`POST /evm/calculations`). Es consistente con el "API REST" del enunciado. `evm-service` se documenta con OpenAPI y se prueba con Supertest igual que el otro servicio, y se puede depurar con curl. Hay que configurar timeouts y definir qué pasa cuando el servicio no responde.
  - **B) Transporte TCP de NestJS microservices** (`ClientProxy` y message patterns). Es la forma idiomática en Nest y requiere menos código HTTP. A cambio, usa un protocolo propio de Nest que no se documenta con OpenAPI ni se prueba con curl, y los tests de integración tienen que levantar el transporte.
  - **C) Asincrónico con broker** (NATS, RabbitMQ o Redis). Desacopla los servicios en el tiempo, pero el dashboard necesita la respuesta de inmediato. Implementar request-reply sobre un broker agrega complejidad y un contenedor más sin ningún beneficio para este caso.
- **Recomendación de Claude:** A, porque el enunciado pide REST, los dos servicios usan las mismas herramientas de prueba y documentación, y es lo más fácil de explicar en el video.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»

## D-003 — Modelo de datos: actividades embebidas o en una colección aparte (2026-12-15)

- **Contexto:** una actividad no existe fuera de su proyecto. El dashboard siempre lee el proyecto con todas sus actividades, y al borrar un proyecto hay que borrar sus actividades.
- **Opciones:**
  - **A) Embebidas.** Un documento `projects` con un array `activities`, donde cada actividad tiene su propio `_id`.
    - *Ventajas:* el dashboard se resuelve con una sola lectura, borrar el proyecto borra sus actividades sin cascada manual y las actualizaciones son atómicas a nivel de documento.
    - *Contras:* el CRUD de actividades usa operadores de array (`$push`, `$pull`, operador posicional) y el documento crece. El límite de 16 MB por documento es irrelevante a esta escala.
  - **B) Colección `activities` aparte, con `projectId`.**
    - *Ventajas:* el CRUD de actividades es directo, con un índice por `projectId`.
    - *Contras:* la cascada es manual (o requiere una transacción), el dashboard necesita dos consultas o un `$lookup`, y existe el riesgo de actividades huérfanas.
    - Si D-001 es C, esta opción es obligatoria.
- **Recomendación de Claude:** A, porque el agregado es proyecto más actividades, la lectura dominante es el dashboard completo y se elimina la cascada. La API REST puede exponer igual `/projects/:projectId/activities/:activityId` aunque las actividades estén embebidas.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»

## D-004 — Fecha de corte e historial (OQ-1) (2026-12-15)

- **Contexto:** el % planificado solo tiene sentido referido a una fecha, pero ninguna fórmula del enunciado usa la fecha. OQ-1 está pendiente de respuesta de Trycore. En EVM la fecha de corte (*status date* o *data date*) es una sola para todo el proyecto.
- **Opciones:**
  - **A) (supuesto por defecto de OQ-1)** La fecha de corte es un atributo `statusDate` del proyecto, solo informativo, y se guarda únicamente el estado actual. Deja claro a qué fecha se refieren los porcentajes sin agregar cálculos. El líder actualiza la fecha cuando actualiza los avances.
  - **B) Implícitamente hoy, sin campo.** Es lo más simple, pero los porcentajes quedan sin referencia: un PV registrado ayer se lee como si fuera de hoy.
  - **C) Un atributo por actividad.** Permite fechas distintas por actividad, pero el consolidado mezclaría indicadores medidos en momentos distintos y perdería sentido.
  - **D) Historial de cortes.** Cada corte guarda una instantánea de las entradas, lo que permite ver tendencias y una curva S. Es la mejor información para el líder, pero cambia el modelo, los endpoints y el frontend, y no cabe en un día.
- **Recomendación de Claude:** A, porque da contexto a los porcentajes con un solo campo y respeta que la fecha de corte es del proyecto. D es un buen candidato para la sección "qué haría diferente" de AI_PROCESS.md.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»

## D-005 — Escala de los porcentajes y validación de las entradas (OQ-2) (2026-12-15)

- **Contexto:** hay que definir qué escala usan los porcentajes y qué rangos acepta la API. Una entrada inválida responde 400 con el detalle del campo que falla, y ese error se documenta en OpenAPI.
- **Opciones:**
  - **A) Escala 0–100 en la API, el almacenamiento y el dominio, con validación estricta.**
    - El dominio calcula `BAC × pct / 100`: multiplica primero y divide al final.
    - La validación exige % planificado y % real entre 0 y 100 inclusive, BAC > 0, AC ≥ 0 y nombre no vacío.
    - Coincide con el "porcentaje" del enunciado y con lo que el líder escribe en el formulario.
  - **B) Escala 0–1 en todas partes, con la misma validación.** Es la forma natural en las fórmulas. El riesgo es que alguien envíe 50 queriendo decir 50 %: el sistema lo leería como 5000 % y solo la validación lo detectaría. Además, la unidad se vuelve ambigua en OpenAPI.
  - **C) Escala 0–100 con validación permisiva.** Acepta BAC ≥ 0 y avance real > 100. El costo es manejar un caso indefinido más: con BAC = 0, PV y EV siempre valen 0 y todos los índices quedan en 0/0. Además, un avance real > 100 % implica EV > BAC; si el alcance creció, lo correcto es aumentar el BAC.
  - **AC negativo:** se rechaza en todas las opciones. El AC es un acumulado; una nota crédito lo reduce, pero no lo vuelve negativo.
- **Recomendación de Claude:** A, porque usa la misma unidad que el usuario y el enunciado, y rechaza las entradas que no tienen significado en EVM en lugar de convertirlas en casos indefinidos.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»

## D-006 — Indicadores indefinidos (OQ-4) (2026-12-15)

- **Contexto:** hay cuatro situaciones en las que un indicador no se puede calcular:
  - CPI con AC = 0.
  - SPI con PV = 0.
  - EAC cuando el CPI vale 0 o no existe.
  - Proyecto sin actividades, donde todo da 0/0.

  JSON no representa `Infinity` ni `NaN`, y `JSON.stringify` los convierte en `null` sin avisar. Si el dominio devolviera `Infinity`, la API emitiría `null` sin explicar por qué.
- **Opciones:**
  - **A) `null` más un estado explícito, con respuesta 200.** Cada índice lleva tres campos:
    - `value`: un número o `null`.
    - `status`: un enum, por ejemplo `UNDER_BUDGET`, `ON_BUDGET`, `OVER_BUDGET` o `NOT_APPLICABLE`.
    - `reason`: la causa cuando no aplica, por ejemplo `NO_ACTUAL_COST`, `NO_PLANNED_VALUE`, `NO_EARNED_VALUE` o `NO_ACTIVITIES`.

    El contrato es explícito y se documenta en OpenAPI. El frontend solo muestra lo que recibe y no tiene que deducir nada, con lo que se cumple que la lógica EVM no se duplique en el frontend. El costo es tener más campos.
  - **B) Solo `null`.** Es lo más simple, pero el frontend tendría que deducir por qué el valor es `null`, y eso duplica lógica de dominio.
  - **C) Un error (4xx o 422).** Un proyecto recién creado o una actividad sin empezar son estados válidos, no errores del cliente. Responder con error rompe el dashboard y miente sobre la causa. Los errores son para entradas inválidas (D-005).
  - **D) Valores convencionales (0 o 1).** Un 0 se lee como "desastre" y un 1 como "perfecto", y en estos casos ninguno de los dos es cierto.
  - *Comportamiento con A:*
    - CPI = 0 (EV = 0 con AC > 0) sí está definido: `value: 0` y `OVER_BUDGET`. En ese caso el EAC queda en `null` con `NO_EARNED_VALUE`.
    - En un proyecto sin actividades, las sumas (BAC, PV, EV, AC, CV, SV) valen 0, que sí está definido. Los índices, el EAC y el VAC quedan en `null` con `NO_ACTIVITIES`.
    - Hay una subdecisión que es convención de Claude, no PMI: si PV = 0 y EV > 0, el SPI no existe, pero SV > 0 indica que la actividad va adelantada. ¿El estado debe ser `AHEAD` con `value: null`, o `NOT_APPLICABLE`?
- **Recomendación de Claude:** A, porque no inventa números, no trata un estado válido como error y le da al frontend todo lo que necesita sin que tenga que reimplementar el dominio.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»
- **Decisión del candidato sobre el subcaso PV = 0 y EV > 0 (2026-12-15):** «SPI = null con causa "PV igual a cero", pero con estado AHEAD. La actividad empezó antes de lo planeado y el SV es positivo y está bien definido; marcarla como NOT_APPLICABLE le ocultaría al líder de proyecto que va adelantada. En el caso simétrico de costo (AC = 0 y EV > 0), el estado de CPI sí queda NOT_APPLICABLE, porque lo más probable es un rezago en el registro de costos y no una eficiencia real.»
- **Revisión de coherencia (Claude, 2026-12-15):** la decisión es coherente con el resto de D-006.
  - La causa "PV igual a cero" corresponde a `reason: NO_PLANNED_VALUE`.
  - La asimetría entre costo y cronograma se justifica por la confiabilidad del dato, no por la matemática. PV = 0 es un hecho del plan. AC = 0 con EV > 0 es probablemente un dato incompleto.
  - Con AC = 0, el EAC también queda en `null` con `reason: NO_ACTUAL_COST` y el VAC lo sigue.
  - Consecuencia para el contrato: `status` deja de depender de `value`. Un índice puede tener `value: null` y aun así un estado distinto de `NOT_APPLICABLE`, así que el frontend debe leer `status` y no deducirlo de `value`.
- **Subcaso pendiente: PV = 0 y EV = 0** (nada planeado y nada hecho; SV = 0 bien definido; SPI = 0/0).
  - **Opciones:**
    - **A) `ON_SCHEDULE`,** con `value: null` y `reason: NO_PLANNED_VALUE`. Es la misma regla que el subcaso anterior: cuando el SPI no existe, el estado sale del signo del SV.
    - **B) `NOT_APPLICABLE`.** No hay evidencia de avance ni de plan. Pero entonces la regla deja de ser "el estado sale del SV" y pasa a ser "solo se marca AHEAD".
  - **Recomendación de Claude:** A, porque aplica una sola regla a los dos subcasos y corresponde al significado en el dominio: la actividad va a tiempo de forma trivial. El proyecto sin actividades sigue siendo `NOT_APPLICABLE` con `NO_ACTIVITIES`.
  - **Decisión del candidato (2026-12-16):** «PV = 0 y EV = 0: opción A, ON_SCHEDULE. Prefiero una sola regla para los dos subcasos: cuando el SPI es indefinido, el estado del cronograma sale del signo del SV. En el dominio, si no había nada planeado y no se ha hecho nada, la actividad va a tiempo.»
- **Subcaso resuelto con reglas ya decididas (Claude, 2026-12-16): SPI indefinido con un SV que se redondea a 0.** Por ejemplo, PV = 0 y EV = 0.004.
  - Por la regla anterior, el estado del cronograma sale del signo del SV.
  - Por D-007 y D-008, los estados se calculan sobre el valor ya redondeado, para que la etiqueta nunca contradiga el número que se muestra.
  - Resultado: el SV se muestra como 0.00 y el estado es `ON_SCHEDULE`, no `AHEAD`.

## D-007 — Redondeo y punto flotante (OQ-6) (2026-12-15)

- **Contexto:** en JavaScript, la aritmética con decimales puede producir valores como 1.0000000000000002, que se interpretarían como "bajo presupuesto". Además, si se suman valores ya redondeados, el consolidado se desvía del valor exacto.
- **Opciones:**
  - **A) Redondear una sola vez, al final del dominio, y calcular el estado sobre el índice redondeado.**
    - El dominio calcula todo con precisión completa, y el consolidado sale de sumas sin redondear.
    - Al final redondea una sola vez: dinero a 2 decimales e índices a 2 decimales.
    - El usuario nunca ve "1.00" junto a la etiqueta "bajo presupuesto".
    - Como efecto colateral, redondear a 2 decimales antes de comparar crea una banda implícita de ±0.005: un CPI de 1.004 se muestra como 1.00 y se etiqueta "en presupuesto". Esto se cruza con D-008.
  - **B) Redondear en la capa de presentación y comparar con tolerancia en el dominio.** El dominio decide el estado con una tolerancia ε (por ejemplo, |índice − 1| < 1e-9) y el mapper de la API redondea al responder. La comparación es exacta, sin banda implícita, pero puede mostrar "1.00" con la etiqueta "bajo presupuesto" cuando el valor real es 1.004. Es una inconsistencia visible.
  - **C) Aritmética decimal exacta** (decimal.js, Decimal128 de MongoDB o dinero en enteros). Elimina el error de representación en sumas y productos. Pero los índices siguen siendo divisiones que no terminan (145/164) y hay que redondearlos igual, y agrega una dependencia y conversiones (Decimal128 ↔ string).
  - **D) Redondear en cada paso.** Acumula errores, y el consolidado de valores redondeados se desvía del exacto.
- **Recomendación de Claude:** A, porque hay un solo lugar donde se redondea y lo que el usuario ve siempre coincide con la etiqueta. Los decimales se definen como constantes con nombre.
  - Con esta opción, los valores del proyecto en el caso de referencia quedan en CPI 0.88, SPI 0.97, EAC 67862.07 y VAC −7862.07.
  - Advertencia: la función de redondeo necesita tests propios. `Math.round` redondea −2.5 a −2, y 1.005 se representa internamente como 1.00499…
- **Decisión del candidato (2026-12-15):** «D-007 y D-008: redondeo a 2 decimales una sola vez al final del dominio, y el estado de CPI y SPI (por debajo, igual o por encima de 1) se calcula sobre ese valor redondeado. No sigo tu recomendación de comparar de forma exacta, porque así la etiqueta nunca contradice el número que ve el líder de proyecto. Asumo la banda implícita de ±0,005 y la documento.»
- **Aclaración posterior (2026-12-16):** el candidato interpretó mal "comparación exacta" en la recomendación A de D-008 (ver la aclaración en D-008). La frase "No sigo tu recomendación de comparar de forma exacta" se basa en esa mala interpretación. En D-007 el candidato eligió la opción A: redondear una sola vez al final del dominio y calcular el estado sobre el valor redondeado. Esa era la recomendación de Claude, así que el candidato sí la siguió. Esta entrada no cuenta como una decisión en la que no se siguió a la IA.
- **Subcaso resuelto con reglas ya decididas (Claude, 2026-12-16): modo de redondeo.**
  - Esta entrada advierte que `Math.round` lleva −2.5 a −2 y que 1.005 se almacena como 1.00499…, y presenta los dos comportamientos como defectos a cubrir con tests.
  - Por eso se redondea a 2 decimales con la mitad alejándose de cero, sobre el valor decimal que se ve: 1.005 → 1.01, 2.675 → 2.68 y −0.125 → −0.13.
  - Un resultado de −0 se normaliza a 0, para que nunca se muestre "−0.00".
  - **Aprobado por el candidato (2026-12-16):** «Apruebo los tests y los subcasos que resolviste: el modo de redondeo, la etiqueta "No aplica" y el proyecto sin actividades en NOT_APPLICABLE.»

## D-008 — Estado cuando el índice es igual a 1 (OQ-5) (2026-12-15)

- **Contexto:** el enunciado solo define qué significa un índice > 1 o < 1. OQ-5 está pendiente de respuesta de Trycore. Sea cual sea la opción, Claude recomienda que el API devuelva un código (enum) y también el texto de la interpretación, porque el enunciado pide que "el API retorne la interpretación". Los textos serían "Bajo presupuesto", "En presupuesto" y "Sobre presupuesto" para el CPI, y "Adelantado", "A tiempo" y "Atrasado" para el SPI.
- **Opciones:**
  - **A) (supuesto por defecto de OQ-5)** Tres estados, con comparación exacta sobre el valor redondeado de D-007: > 1 favorable, = 1 en línea, < 1 desfavorable.
    - Es fiel al enunciado: solo agrega el estado que faltaba.
    - Con D-007 A, "exacto" significa "exacto a 2 decimales".
    - Resultado en el caso de referencia: Desarrollo "En presupuesto", Pruebas "A tiempo" y el proyecto "Atrasado" (SPI 0.97).
  - **B) Tres estados con una banda de tolerancia configurable.** Por ejemplo, 0.95–1.05 significa "en línea". Es una convención, no PMI. Refleja cómo se gestionan los proyectos en la práctica, donde una variación pequeña no es una alarma. Pero sin un dato de Trycore el umbral es arbitrario, y cambia la etiqueta del SPI del proyecto en el caso de referencia a "en línea".
  - **C) Dos estados: ≥ 1 favorable y < 1 desfavorable.** Es lo más simple, pero clasificar un CPI de exactamente 1 como "bajo presupuesto" afirma algo que no está pasando.
- **Recomendación de Claude:** A como decisión provisional, con el umbral definido como constante con nombre para poder pasar a B sin tocar la lógica si Trycore responde.
- **Decisión del candidato (2026-12-15):** «D-007 y D-008: redondeo a 2 decimales una sola vez al final del dominio, y el estado de CPI y SPI (por debajo, igual o por encima de 1) se calcula sobre ese valor redondeado. No sigo tu recomendación de comparar de forma exacta, porque así la etiqueta nunca contradice el número que ve el líder de proyecto. Asumo la banda implícita de ±0,005 y la documento.»
- **Aclaración posterior (2026-12-15):** el candidato interpretó mal "comparación exacta" en la recomendación A. Esa recomendación ya calculaba el estado sobre el índice redondeado de D-007 ("exacto a 2 decimales"), así que en D-008 el candidato sí siguió la recomendación de Claude. Esta entrada no cuenta como una decisión en la que no se siguió a la IA.
- **Subcaso resuelto con reglas ya decididas (Claude, 2026-12-16): etiqueta de `NOT_APPLICABLE`.**
  - El contexto de esta entrada da los textos de los tres estados, y D-006 agrega `NOT_APPLICABLE`.
  - Para que la API también devuelva una interpretación en ese caso, la etiqueta es "No aplica", tanto para CPI como para SPI.
  - **Aprobado por el candidato (2026-12-16):** «Apruebo los tests y los subcasos que resolviste: el modo de redondeo, la etiqueta "No aplica" y el proyecto sin actividades en NOT_APPLICABLE.»

## D-009 — Consolidación del EAC del proyecto (OQ-3) (2026-12-15)

- **Contexto:** con el caso de referencia, ΣBAC / CPI del proyecto da ≈ 67862.07 y la suma de los EAC por actividad da 68000. La explicación está en `docs/evm/reference-case.md`.
- **Opciones:**
  - **A) ΣBAC / CPI del proyecto.**
    - Es la lectura literal del enunciado: la misma fórmula aplicada sobre los valores consolidados.
    - Mantiene EAC = BAC / CPI y VAC = BAC − EAC también a nivel de proyecto.
    - Siempre existe cuando existe el CPI del proyecto, para lo cual basta una actividad con AC > 0.
  - **B) Suma de los EAC por actividad.** Proyecta cada actividad con su propio rendimiento, lo que es más fino cuando las eficiencias son distintas. El problema es que basta una actividad con EAC indefinido para que la suma quede indefinida, por ejemplo una que no ha empezado y tiene AC = 0. Eso es normal en un proyecto real. Para evitarlo habría que inventar una convención, como usar su BAC en lugar del EAC.
  - **C) Devolver ambos,** uno como principal y otro como informativo. Da más información, pero dos EAC distintos en un dashboard que debe leerse "de un vistazo" confunden.
- **Recomendación de Claude:** A, porque sigue el enunciado, es consistente con el resto de los indicadores consolidados y no se rompe con actividades sin empezar. Claude no tiene certeza de que el PMI prescriba alguno de los dos métodos.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»

## D-010 — Alcance de "tiempo real" (OQ-7) (2026-12-15)

- **Contexto:** OQ-7 está pendiente de respuesta de Trycore. Aparte de cómo se actualiza la vista, hay que decidir si los indicadores se calculan en cada lectura o se calculan al escribir y se guardan. Si se guardan, son datos derivados que pueden quedar desactualizados, por ejemplo si cambia una regla de redondeo.
- **Opciones:**
  - **A) (supuesto por defecto de OQ-7)** El backend calcula los indicadores en cada lectura, sin guardarlos, y el dashboard se refresca después de cada guardado. Los indicadores nunca quedan desactualizados y el costo de calcularlos es despreciable. No cubre el caso de varios usuarios editando a la vez.
  - **B) A más polling periódico.** Es barato y permite ver cambios de otros usuarios, pero con un retraso de N segundos y con tráfico constante.
  - **C) Enviar los cambios a todos los clientes** con WebSockets o SSE, mediante un gateway de NestJS. Es tiempo real multiusuario de verdad, pero agrega un canal nuevo, manejo de reconexión y más tests, y con D-001 B hay que decidir qué servicio emite los eventos.
  - **D) Previsualizar los indicadores mientras se edita,** llamando a un endpoint de cálculo con debounce. Da "tiempo real" mientras el usuario escribe sin duplicar lógica en el frontend, pero la interfaz queda atada a la latencia de red.
- **Recomendación de Claude:** A, porque es la lectura más directa de "ver el resultado del análisis en tiempo real" para un solo líder de proyecto, y C se puede agregar después sin cambiar el dominio.
- **Decisión del candidato (2026-12-15):** «D-002, D-003, D-004, D-005, D-006, D-009 y D-010: acepto tus recomendaciones (opción A en todas).»

## D-011 — Script de inicialización de la base de datos (OQ-9) (2026-12-15)

- **Contexto:** el README debe incluir "el script de inicialización de la base de datos". En este Mac se usa Podman, y su VM no puede montar archivos ubicados en `~/Documents`, así que un script montado como volumen en el contenedor de mongo no funcionaría.
- **Opciones:**
  - **A) Un script de mongosh en `docker-entrypoint-initdb.d` que crea la colección y los índices.** Es el mecanismo estándar de la imagen oficial de mongo. Solo se ejecuta la primera vez, con el volumen vacío. En este Mac exige construir una imagen propia de mongo que incluya el script.
  - **B) A más la carga del caso de referencia como proyecto de ejemplo.** Tiene las mismas restricciones que A, y además deja la demo lista para usar.
  - **C) Un script de Node (`npm run seed`) del servicio dueño de los datos.** Usa los modelos de Mongoose para crear los índices y cargar el caso de referencia. Valida los datos con el mismo esquema que la API, funciona con Podman, con Docker y sin contenedores, y se puede ejecutar varias veces si se hace idempotente. Agrega un comando al README.
- **Recomendación de Claude:** C con el caso de referencia, porque funciona igual en cualquier entorno, valida los datos con el esquema real y deja la demo lista con el caso ya verificado.
- **Decisión del candidato (2026-12-15):** «D-011: no sigo tu recomendación de npm run seed. Elijo un script mongosh (scripts/mongo-init.js) montado en docker-entrypoint-initdb.d, con índices y el caso de referencia, porque el enunciado pide literalmente "el script de inicialización de la base de datos" y así corre solo con docker compose up, sin depender de tener Node ni la app instalados. Acepto que no reutiliza las validaciones de Mongoose.»
- **No sigue la recomendación de Claude.**

## D-012 — Librería de gráficas para Expo, incluida la web (2026-12-15)

- **Contexto:** se necesita una gráfica de barras agrupadas que compare PV, EV y AC por actividad, y que funcione en Expo nativo y en web para la demo. Claude no ha verificado las versiones actuales de estas librerías. Antes de decidir conviene hacer un spike de unos 30 minutos con la versión de Expo SDK que se instale.
- **Opciones:**
  - **A) react-native-gifted-charts,** que se apoya en react-native-svg. Trae barras agrupadas. Debería funcionar en web a través de react-native-svg y react-native-web, pero falta confirmarlo.
  - **B) Victory Native XL** (`victory-native` v40 o superior, sobre Skia y Reanimated). Tiene muy buen rendimiento en nativo, pero en web Skia necesita cargar CanvasKit (WASM), lo que exige configuración extra en Expo web.
  - **C) react-native-svg con barras dibujadas a mano.** No depende de ninguna librería de gráficas y da control total, pero hay que construir ejes, leyenda y escalas, lo que significa más código y más tests de UI.
  - **D) react-native-chart-kit.** Es simple y popular, pero según lo que Claude recuerda no tiene barras agrupadas y su mantenimiento ha sido irregular. Habría que verificarlo.
- **Recomendación de Claude:** A, con C como respaldo si el spike falla en web, porque es la opción con menos configuración que cubre barras agrupadas en las tres plataformas.
- **Decisión del candidato (2026-12-15):** «D-012: gifted-charts, condicionado al spike de 30 minutos al inicio de la Fase 5. Si falla en Expo web, uso SVG propio.»
- **Resultado del spike (2026-12-16): gifted-charts pasa; no hace falta el respaldo de SVG propio.** Se hizo en una rama local descartable, que no se publicó. Se usaron las versiones que elige `npx expo install` para Expo SDK 58: `react-native-gifted-charts` 1.4.83, `react-native-svg` 15.16.0 y `expo-linear-gradient` ~58.0.4. Se dibujó la gráfica de barras agrupadas PV / EV / AC del caso de referencia.
  - **iOS** (simulador iPhone 17 Pro, Expo Go): renderiza las 9 barras con su escala, ejes y etiquetas, sin errores en Metro. Verificado con captura de pantalla.
  - **Android** (emulador Pixel 10 Pro, Expo Go): igual que iOS. Verificado con captura de pantalla.
  - **Web:** `expo export --platform web` compila el bundle sin errores. El render se verificó con jest-expo en su preset web (react-native-web en jsdom): aparecen ejes, escala y nombres de actividades, y 3 barras de cada color. **No se verificó en un navegador real:** abrir la exportación en Chromium headless no se ejecutó porque la herramienta no lo permitió. Queda pendiente mirarla en el navegador al correr la app web.
  - **Hallazgos para configurar jest-expo:** (1) Jest no aplica el alias que Metro de Expo hace de `@react-native/assets-registry/registry` a `react-native-web/asset-registry` (web) o `react-native/asset-registry` (nativo), y `react-native-svg` lo importa; hay que agregarlo en `moduleNameMapper`. (2) En el preset web de jest-expo 58, el patrón `^react-native($|/.*)` va antes que `^react-native$ → react-native-web`, así que `react-native` resuelve al módulo nativo y falla; en el preset web hay que poner primero el alias a react-native-web.

## D-013 — Uso de Jira y su lugar en las prioridades (OQ-10) (2026-12-15)

- **Contexto:** el enunciado valora que las tareas se organicen en Jira. CLAUDE.md lo puso como último deseable, y la regla "no empieces un deseable mientras falte algo obligatorio" impide empezarlo pronto. Pero un tablero creado después del trabajo se nota en las fechas.
- **Opciones:**
  - **A) Usarlo desde ya, de forma liviana.** Un epic, una historia por cada rama feature, y la clave de Jira en el nombre de la rama (`feature/EVM-3-evm-domain`) y en el PR.
    - Toma entre 20 y 30 minutos hoy y deja visible en el historial la relación entre tarea, rama y PR.
    - Exige hacer una excepción explícita a la regla de prioridades de CLAUDE.md y cambiar la convención de nombres de rama.
  - **B) Usarlo al final, como último deseable.** Respeta la regla, pero el tablero sería una reconstrucción hecha después del trabajo.
  - **C) No usarlo y organizar las tareas con GitHub Issues o Projects.** No cuesta nada, pero no es Jira, que es lo que Trycore nombró.
- **Recomendación de Claude:** A, porque cuesta poco si se hace hoy y no se puede hacer creíble después, aunque requiere aprobar la excepción a la regla de prioridades.
- **Decisión del candidato (2026-12-15):** «D-013: no uso Jira, que no estaba entre tus opciones. Es un deseable, no un requisito, y prefiero invertir ese tiempo en lo que más pesa en la evaluación: el código obligatorio, AI_PROCESS.md y el video.»
- **No sigue la recomendación de Claude.**

## D-014 — Cómo llega `scripts/mongo-init.js` al contenedor de MongoDB (2026-12-15)

- **Contexto:** D-011 decidió un script mongosh en `docker-entrypoint-initdb.d`. Además, el mismo `docker-compose.yml` debe funcionar con `docker compose`, que es lo que ejecutará Trycore, y con Podman en el Mac del candidato. Según una sesión anterior en este Mac, la VM de Podman no puede montar archivos ubicados en `~/Documents`, que es donde está el repositorio. Claude no lo ha vuelto a comprobar en esta sesión; una prueba de 2 minutos lo confirmaría.
- **Opciones:**
  - **A) Montar el script como volumen** (`./scripts/mongo-init.js:/docker-entrypoint-initdb.d/mongo-init.js:ro`).
    - Es lo estándar y lo más simple, y coincide literalmente con "montado" en D-011.
    - Funciona con Docker.
    - En este Mac, con Podman, fallaría si la limitación sigue vigente.
  - **B) Imagen propia mínima.** El servicio `mongo` se construye con un Dockerfile que parte de la imagen oficial de mongo y copia el script a `docker-entrypoint-initdb.d` (con COPY).
    - Funciona igual con Docker y con Podman, porque no depende de los permisos de montaje del host.
    - El script se ejecuta desde la misma carpeta, pero llega copiado y no montado.
    - Si el script cambia, hay que reconstruir con `--build`.
  - **C) A más un segundo archivo compose para Podman.** Funciona en los dos entornos, pero ya no es "el mismo archivo".
  - **D) A, y mover el repositorio fuera de `~/Documents` en este Mac.** No cambia nada del repositorio. Es una solución local que Trycore nunca vería.
- **Recomendación de Claude:** B, porque es la única opción en la que el mismo archivo funciona en los dos entornos sin depender del host. Si la prueba de 2 minutos muestra que Podman sí puede montar el archivo, A es más simple.
- **Decisión del candidato (2026-12-15):** «D-014: acepto tu recomendación de una imagen mínima de mongo que copie scripts/mongo-init.js a docker-entrypoint-initdb.d, porque funciona igual con Docker y con Podman y no depende de los montajes de la VM.»

## D-015 — Herramienta del monorepo y contenido del paquete compartido de contrato (2026-12-15)

- **Contexto:** D-001 decidió que el contrato entre servicios vive en un paquete compartido del monorepo. Hay que elegir con qué herramienta se resuelve ese paquete en desarrollo, en las pruebas (Jest) y en los builds de Docker. En cualquier opción, el contexto de build de los Dockerfiles tiene que ser la raíz del repositorio, para que la imagen incluya el paquete.
- **Opciones:**
  - **A) npm workspaces.** Ya viene con npm, así que no hay nada que instalar. El paquete `packages/contracts` contiene solo tipos y enums de TypeScript, sin decoradores ni dependencias en tiempo de ejecución, y se compila con `tsc`.
  - **B) pnpm workspaces.** Es más rápido y más estricto con las dependencias. A cambio, quien ejecute el proyecto necesita pnpm (vía corepack), y Metro (Expo) ha tenido históricamente problemas con los symlinks de pnpm. Claude no está seguro del estado actual y habría que verificarlo.
  - **C) Nx.** Trae generadores, grafo de tareas y caché, pero tiene una curva de aprendizaje y una configuración desproporcionadas para un día de trabajo.
  - **D) Sin herramienta, con `paths` de TypeScript.** No requiere gestor, pero Nest, Jest y Docker necesitan configuración extra (por ejemplo, tsconfig-paths) para resolver las rutas en tiempo de ejecución, y eso es frágil.
- **Recomendación de Claude:** A, porque es la opción que no agrega herramientas y la más fácil de explicar.
- **Pregunta abierta:** si la app Expo también debe consumir tipos compartidos para la API pública. Es una decisión distinta, porque la de D-001 se refiere al contrato entre servicios.
- **Decisión del candidato (2026-12-15):** «D-015: acepto npm workspaces. Es suficiente para un monorepo de este tamaño y no agrega herramientas.»

## D-016 — Versión de NestJS frente a Jest: NestJS 12 es solo ESM (2026-12-16)

- **Contexto:** al armar el esqueleto de `evm-service`, `npm install` instaló NestJS 12.7, que se publica solo como ESM (`"type": "module"`).
  - `nest build` compila sin problemas: Node 24 puede hacer `require()` de ESM.
  - Jest 30 con ts-jest falla con "Must use import to load ES Module". Jest solo carga ESM desde CommonJS si Node se ejecuta con `--experimental-vm-modules`.
  - Comprobado: con ese flag, el test de integración de `/health` pasa, aunque Node imprime un `ExperimentalWarning`.
  - Restricción ya resuelta: TypeScript queda fijado en `~6.0.3`, porque TypeScript 7 (la última versión) no es compatible ni con ts-jest (`<7`) ni con typescript-eslint (`<6.1`).
- **Opciones:**
  - **A) NestJS 12, con `NODE_OPTIONS=--experimental-vm-modules` en los scripts de test.**
    - Usa la versión actual y ya funciona.
    - Depende de una característica experimental de Node, y el warning aparece en cada ejecución de los tests.
    - Mockear módulos ESM de terceros exige `jest.unstable_mockModule`. Mockear el código propio, que ts-jest compila a CommonJS, no cambia.
    - El riesgo aparece con dependencias que todavía no se han probado así: `@nestjs/mongoose` 12 y mongodb-memory-server.
  - **B) Fijar NestJS 11 (CommonJS).**
    - Jest y ts-jest funcionan sin flags.
    - Es la versión que usa casi toda la documentación y los ejemplos disponibles.
    - Va una versión mayor por detrás de la actual. Habría que fijar también `@nestjs/mongoose` y `@nestjs/swagger` en sus versiones compatibles con Nest 11.
  - **C) NestJS 12 con el proyecto completo en ESM** (`"type": "module"`, `module: nodenext` y ts-jest en modo ESM).
    - Es lo más coherente con NestJS 12.
    - Jest en modo ESM requiere el mismo flag experimental, y además más configuración: extensiones `.js` en los imports y el preset ESM de ts-jest.
    - Es la opción con más riesgo de perder tiempo en configuración.
- **Recomendación de Claude:** B, porque en un día de trabajo lo que más importa es que la configuración de pruebas no dependa de una característica experimental, y NestJS 11 no le quita nada a lo que pide el enunciado.
- **Decisión del candidato (2026-12-16):** «D-016: opción B, fijar NestJS 11. Prefiero que las pruebas no dependan de una función experimental de Node y mantener un solo runner, Jest, en backend y frontend. Estar una versión mayor por detrás es un costo aceptable para una prueba de un día.»

## D-017 — Decisiones de configuración tomadas por Claude en el PR #1 (2026-12-16)

- **Origen:** decidida por Claude, aceptada por el candidato.
- **Contexto:** al configurar el monorepo (PR #1, `feature/project-setup`), Claude tomó estas decisiones sin consultarlas antes. Las explicó en la descripción del PR y el candidato las revisó allí.
- **Decisiones:**
  - **Capa de negocio para el umbral de cobertura.** En `evm-service` es `src/domain/**`. En `projects-service` son los archivos `src/**/*.service.ts`. Quedan fuera los controladores, los módulos y `main.ts`.
  - **`GET /health` en cada servicio,** con su test de integración. Así los esqueletos tienen algo que probar desde el primer día, y el endpoint sirve después para el healthcheck de docker compose y para detectar cuándo `evm-service` no responde (D-001).
  - **`@typescript-eslint/no-magic-numbers` desactivada en `*.spec.ts`.** Los tests comparan contra valores concretos calculados a mano, y convertirlos en constantes haría los tests menos legibles. Se usa la versión de typescript-eslint de la regla `no-magic-numbers` porque entiende enums y tipos literales.
  - **Un puerto por servicio:** `PROJECTS_SERVICE_PORT` (3000) y `EVM_SERVICE_PORT` (3001), en lugar de un `PORT` genérico. Así un solo `.env` sirve para los dos servicios.
  - **Exclusiones de Prettier:** no formatea `docs/`, los `.md` ni `.claude/`. Así no altera las citas textuales de este registro ni el hook que genera `prompts-log.md`.
  - **Archivos quitados de la plantilla de Expo:** `LICENSE` (MIT de Expo), `AGENTS.md` y `mobile/.claude/settings.json`, que activaba un plugin de Claude.
  - **`jest-expo` para `mobile` queda para la Fase 5,** cuando exista el primer componente que probar.
- **Decisión del candidato (2026-12-16):** «Revisé el PR #1 y acepto las decisiones que tomaste por tu cuenta: la capa de negocio para la cobertura, /health, la regla de números mágicos desactivada en los tests, los puertos por servicio, las exclusiones de Prettier, lo que quitaste de la plantilla de Expo y dejar jest-expo para la Fase 5.»

## D-018 — Dónde se exponen los indicadores en la API pública (2026-12-16)

- **Contexto:** `projects-service` necesita una lectura del proyecto con sus indicadores, calculados por `evm-service` en cada lectura (D-010). Si `evm-service` no responde, esa lectura devuelve 503 (D-001).
- **Opciones:**
  - **A) Un endpoint aparte, `GET /projects/:projectId/indicators`.** El CRUD (`GET /projects/:projectId`) no depende de `evm-service`. Si `evm-service` cae, el líder puede seguir viendo y editando sus actividades, y solo la vista de indicadores devuelve 503. El dashboard hace dos llamadas.
  - **B) Los indicadores dentro de `GET /projects/:projectId`.** El dashboard hace una sola llamada, pero cualquier caída de `evm-service` deja al proyecto entero sin poder leerse.
- **Recomendación de Claude:** A, porque aísla la falla de `evm-service` en la única vista que lo necesita, y el 503 deja de bloquear el CRUD.
- **Decisión del candidato (2026-12-16):** «Apruebo el diseño completo y tus recomendaciones de D-018 a D-022 (opción A en todas).»

## D-019 — Formato de los errores de la API (2026-12-16)

- **Contexto:** se piden errores consistentes: 400 por validación, 404 por recurso inexistente y 503 si `evm-service` no responde. NestJS ya responde `{ statusCode, message, error }`. En los errores de validación `message` es un arreglo de textos, y en los demás es un texto.
- **Opciones:**
  - **A) El formato estándar de NestJS, documentado en OpenAPI** como un esquema `ErrorResponse` con `message` de tipo texto o arreglo de textos. No requiere código adicional y es el formato que cualquier desarrollador de Nest reconoce.
  - **B) Un formato propio con un filtro global de excepciones,** por ejemplo `{ statusCode, error, message: string[], path, timestamp }`. `message` sería siempre un arreglo y la respuesta incluiría la ruta y la hora. A cambio, hay que escribir y probar un filtro en cada servicio, o crear un paquete compartido.
- **Recomendación de Claude:** A, porque ya es consistente en los dos servicios sin agregar código, y al frontend le basta con el código de estado y el mensaje.
- **Decisión del candidato (2026-12-16):** «Apruebo el diseño completo y tus recomendaciones de D-018 a D-022 (opción A en todas).»

## D-020 — Identificador con formato inválido en la ruta (2026-12-16)

- **Contexto:** `:projectId` y `:activityId` son ObjectId de MongoDB. Hay que decidir qué responder cuando el valor ni siquiera tiene formato de ObjectId, por ejemplo `/projects/abc`.
- **Opciones:**
  - **A) 400**, con un mensaje que indica qué parámetro es inválido. Es un error de validación de la petición y se distingue de un recurso que no existe.
  - **B) 404**, tratándolo como un recurso inexistente. Es más simple, pero esconde un error del cliente.
- **Recomendación de Claude:** A, porque es coherente con la regla de 400 por validación y 404 por recurso inexistente.
- **Decisión del candidato (2026-12-16):** «Apruebo el diseño completo y tus recomendaciones de D-018 a D-022 (opción A en todas).»

## D-021 — Qué responde `projects-service` si `evm-service` rechaza la petición con 400 (2026-12-16)

- **Contexto:** `projects-service` valida las actividades con las mismas reglas que `evm-service` (D-005). Si `evm-service` responde 400, el error no es de quien llamó a la API pública: es un error interno, porque las reglas divergieron o se guardó un dato inválido.
- **Opciones:**
  - **A) 500**, registrando en el log el detalle que devolvió `evm-service`. Comunica la verdad: el cliente no hizo nada mal.
  - **B) 502 Bad Gateway.** Indica un problema con el servicio de arriba, pero `evm-service` respondió correctamente a una petición que estaba mal.
  - **C) Propagar el 400.** Le diría al cliente que su petición es inválida, y no lo es.
- **Recomendación de Claude:** A, porque es un error del sistema y no de quien llama, y el log permite diagnosticarlo.
- **Decisión del candidato (2026-12-16):** «Apruebo el diseño completo y tus recomendaciones de D-018 a D-022 (opción A en todas).»

## D-022 — Cliente HTTP de `projects-service` hacia `evm-service` (2026-12-16)

- **Contexto:** la llamada de `projects-service` a `evm-service` es REST (D-002), necesita un timeout y debe poder simularse en los tests.
- **Opciones:**
  - **A) `fetch` nativo de Node con `AbortSignal.timeout`,** dentro de un proveedor `EvmClient` inyectable. No agrega dependencias. Los tests de `projects-service` reemplazan ese proveedor, y el propio cliente se prueba contra un servidor HTTP local real, con lo que se cubren el timeout, los 5xx y el 400.
  - **B) `@nestjs/axios` (HttpModule).** Es la forma idiomática de Nest, pero agrega axios y RxJS en la llamada, sin ninguna ventaja para un único endpoint.
- **Recomendación de Claude:** A, con un timeout de 3000 ms configurable con `EVM_SERVICE_TIMEOUT_MS` y sin reintentos, porque el cálculo es instantáneo y una falla real no se arregla reintentando.
- **Decisión del candidato (2026-12-16):** «Apruebo el diseño completo y tus recomendaciones de D-018 a D-022 (opción A en todas).»
- **Nota de implementación (2026-12-16):** las pruebas de integración de `projects-service` no reemplazan el proveedor `EvmClient`, como decía la opción A. Usan el cliente real contra un servidor HTTP local que simula a `evm-service` (`test/support/evm-service-stub.ts`). Así las pruebas de los endpoints también ejercitan el `fetch`, el timeout y la validación de la respuesta.

## D-023 — Segunda copia de las clases de respuesta de Swagger en projects-service (2026-12-16)

- **Contexto:** `evm-service` documenta su respuesta con clases de Swagger (`EvmCalculationResultDto` y sus clases anidadas). `projects-service` necesitará las mismas clases para documentar `GET /projects/:projectId/indicators` (D-018). D-015 decidió que `packages/contracts` no lleve decoradores, así que esas clases no pueden vivir ahí.
- **Opciones:**
  - **A) Una segunda copia en `projects-service`.** CLAUDE.md permite repetir un bloque hasta dos veces antes de abstraerlo.
  - **B) Un paquete compartido con decoradores de Swagger.** Contradice D-015 y agrega `@nestjs/swagger` como dependencia de un paquete que hoy no tiene ninguna.
  - **C) Documentar el endpoint de indicadores sin el esquema detallado.** Va contra el requisito de esquemas de respuesta en OpenAPI.
- **Recomendación de Claude:** A, porque es la segunda copia que CLAUDE.md permite y respeta D-015.
- **Decisión del candidato (2026-12-16):** «Acepto la segunda copia de las clases de respuesta de Swagger en projects-service, con una condición: que implementen las interfaces de packages/contracts, como los DTOs, para que el compilador detecte si alguna copia se desvía del contrato.» «Si en algún momento apareciera una tercera copia, propónme abstraerla.»

## D-024 — Conexión a MongoDB desde las pruebas de Jest (2026-12-16)

- **Contexto:** el driver `mongodb` 7.9.1 (el que exige mongoose 9 con `~7.9`; 7.8 y 7.9.0 hacen lo mismo) carga el módulo `os` de Node con un `import()` dinámico. Jest en modo CommonJS no soporta `import()` dinámico sin `--experimental-vm-modules`: dentro de Jest falla en silencio, el driver arma el documento de metadatos del cliente vacío y el servidor rechaza la conexión con `ClientMetadataMissingField: Missing required sub-document 'driver'`. Fuera de Jest la conexión funciona. Verificado con una prueba mínima de Mongoose dentro de Jest contra mongodb-memory-server.
- **Opciones:**
  - **A) Pasar el módulo `os` al driver con la opción `runtimeAdapters: { os }` en la configuración de Mongoose.** Una línea en `app.module.ts`, con un comentario que explique por qué; la misma configuración en producción y en pruebas. Costo: `runtimeAdapters` está marcada como `@experimental` en el driver y podría cambiar en una versión futura (verificado: con esta opción la conexión funciona dentro de Jest).
  - **B) Ejecutar Jest de projects-service con `--experimental-vm-modules`.** No toca el código de producción, pero es justo lo que D-016 descartó: que las pruebas dependan de una función experimental de Node.
  - **C) Bajar a mongoose 8.24 (driver 6.20, que carga `os` con `require`).** Sin opciones experimentales ni banderas, pero se queda una versión mayor atrás en Mongoose y la API del driver 6 es distinta de la que documenta mongoose 9.
- **Recomendación de Claude:** A, porque es el cambio más pequeño, mantiene una sola configuración para producción y pruebas y no contradice D-016; el riesgo de la opción experimental queda acotado a una línea fácil de quitar cuando Jest o el driver lo resuelvan.
- **Decisión del candidato (2026-12-16):** opción C. «No sigo tu recomendación. Aplico el mismo criterio que en D-016: prefiero un stack estable y coherente entre sí (NestJS 11, @nestjs/mongoose 11 y mongoose 8) antes que la versión más nueva, y no quiero poner en la configuración de producción una opción marcada @experimental solo para que funcione el runner de tests. Ya voy a explicar en el video por qué estoy una versión mayor por detrás en NestJS, así que esto es coherente con esa decisión.» **No sigue la recomendación de Claude.**
- **Verificación de compatibilidad (pedida por el candidato):** mongoose quedó en `~8.24.15`, que trae el driver `mongodb` 6.20.0 (una sola copia de mongoose en el árbol: `@nestjs/mongoose` 11.0.4 la acepta como peer, `^7 || ^8 || ^9`). El driver 6.20.0 declara en su código soporte para servidores de MongoDB 4.4 a 9.0 (`MIN_SUPPORTED_SERVER_VERSION = '4.4'`, `MAX_SUPPORTED_SERVER_VERSION = '9.0'`, wire versions 9 a 29, en `lib/cmap/wire_protocol/constants.js`). La tabla de compatibilidad de Mongoose lista MongoDB Server 8.x como compatible con `^8.7.0`. No pude leer la tabla oficial del driver en mongodb.com porque se dibuja con JavaScript; la verificación se apoya en esas dos fuentes.
- **Versión de la imagen fijada:** `mongo:8.0.40`, la última versión de parche de la serie 8.0 publicada tanto en Docker Hub como en las descargas de MongoDB. El `Dockerfile` de D-014 partirá de esa etiqueta exacta (`FROM mongo:8.0.40`) cuando se escriba en la rama de Docker. Las pruebas de integración usan el mismo binario: mongodb-memory-server está fijado a 8.0.40 en `services/projects-service/package.json`, así que las pruebas corren contra la misma versión de servidor que la demo.

### Subcaso de D-005 — `null` en la actualización parcial de un proyecto (2026-12-16)

- **Contexto:** en `PATCH /projects/:projectId` todos los campos son opcionales. Con el `PartialType` estándar, `IsOptional` deja pasar también `null`, así que `{"name": null}` llegaría a Mongo, que lo rechaza por ser obligatorio y el API respondería 500.
- **Regla aplicada:** validación estricta de D-005. `name` y `statusDate` se pueden omitir, pero si se envían deben ser válidos; `null` responde 400. `description` sí acepta `null`, que la borra, porque es opcional desde la creación.
- **Decisión del candidato (2026-12-16):** «Acepto el subcaso del PATCH: name y statusDate se pueden omitir pero no pueden ser null, porque es lo coherente con la validación estricta de D-005.»

### Subcasos de D-005 aplicados a las actividades (2026-12-16)

Se resuelven con reglas ya decididas, así que Claude los aplicó sin preguntar y los registra aquí.

- **`null` en la actualización parcial de una actividad.** Se aplica la misma regla que el candidato aceptó para el PATCH del proyecto: cada campo se puede omitir, pero si se envía debe ser válido, así que `null` responde 400. Ningún campo de la actividad acepta `null` porque todos son obligatorios al crearla.
- **Mismas reglas de validación en los dos servicios.** `projects-service` valida las entradas de la actividad con las mismas reglas que `evm-service` (BAC > 0, porcentajes de 0 a 100, AC ≥ 0, números finitos). Los DTOs implementan `ActivityInput` de `packages/contracts` sin el `id`, que asigna la base de datos, como pide la condición de D-023.
- **Longitud máxima del nombre de la actividad: 120 caracteres**, la misma que el nombre del proyecto. Es una convención de Claude, no una regla de PMI ni del enunciado; `evm-service` no limita la longitud porque solo recibe lo que `projects-service` ya validó.
- **Un campo `id` en el cuerpo responde 400.** El id lo asigna la base de datos y no se puede cambiar; es la consecuencia de `forbidNonWhitelisted` (D-005).

### Subcasos de D-021 y D-022 en el endpoint de indicadores (2026-12-16)

Se resuelven con reglas ya decididas, así que Claude los aplicó sin preguntar y los registra aquí.

- **Otros códigos de `evm-service` que no son 200 ni 5xx (por ejemplo 404 o un 2xx distinto de 200) → 500 y log.** Es la misma razón de D-021: `projects-service` valida todas las entradas antes de llamar, así que cualquier respuesta fuera del contrato es un error entre los dos servicios, no algo que el usuario pueda corregir.
- **Un resultado al que le falta una actividad → 500 y log.** `evm-service` debe devolver los indicadores de cada actividad que recibió. Si falta alguna, es un incumplimiento del contrato (D-021) y no se devuelve una respuesta incompleta. Esta comprobación es alcanzable y tiene prueba: un `evm-service` simulado que omite una actividad.
- **El timeout cubre también la lectura del cuerpo.** Si `evm-service` empieza a responder y se detiene a mitad del cuerpo, la respuesta es 503, igual que si no hubiera respondido (D-022).
- **Cierre de la conexión sin respuesta → 503**, igual que un servicio caído (D-001).

## D-025 — Capa de datos de la app (2026-12-16)

- **Contexto:** la app consume solo `projects-service`. Debe mostrar estados de carga y error, volver a pedir los indicadores apenas se guarda un cambio (D-010) y seguir usable si los indicadores responden 503.
- **Opciones:**
  - **A) Cliente HTTP propio y tipado (`fetch`) con hooks propios.** Hooks como `useProjects`, `useProject` y `useIndicators` exponen `loading`, `error`, `data` y `reload`. Cada guardado llama `reload` del proyecto y de los indicadores. No agrega dependencias y es fácil de probar con `fetch` simulado, pero el caché y los reintentos los escribimos nosotros (aquí casi no hacen falta).
  - **B) TanStack Query.** Trae caché, invalidación (`invalidateQueries` después de cada mutación) y estados de carga y error ya resueltos. Es el estándar de la industria, pero agrega una dependencia y un `QueryClientProvider` en las pruebas.
- **Recomendación de Claude:** A, porque son tres lecturas y seis escrituras, y un cliente propio mantiene explícito el recálculo después de guardar y el caso 503, que son justo lo que se evalúa.
- **Decisión del candidato (2026-12-16):** «Apruebo el wireframe, el árbol de componentes y la división en 4 ramas. En D-025 a D-029 acepto tus recomendaciones: cliente propio con hooks, una pantalla adaptable, formulario con Guardar, campo de texto con botón "Hoy" y tipos de la API pública en contracts.»

## D-026 — Navegación y distribución de pantallas (2026-12-16)

- **Contexto:** hay que crear, seleccionar, editar y eliminar proyectos y ver su tablero. La demo corre en web (pantalla ancha) y también en el teléfono.
- **Opciones:**
  - **A) Una sola pantalla adaptable.** En pantalla ancha, la lista de proyectos va en una barra lateral y el tablero al lado. En pantalla angosta, un selector de proyecto arriba y el tablero debajo. Sin librería de navegación.
  - **B) Expo Router con dos pantallas:** lista de proyectos → tablero del proyecto. Es la navegación nativa habitual en el teléfono, pero en web obliga a ir y volver entre pantallas para cambiar de proyecto, y agrega una dependencia.
- **Recomendación de Claude:** A, porque en la demo web se cambia de proyecto sin salir del tablero, y el tablero, que es lo que se evalúa, siempre queda a la vista.
- **Decisión del candidato (2026-12-16):** «Apruebo el wireframe, el árbol de componentes y la división en 4 ramas. En D-025 a D-029 acepto tus recomendaciones: cliente propio con hooks, una pantalla adaptable, formulario con Guardar, campo de texto con botón "Hoy" y tipos de la API pública en contracts.»

## D-027 — Edición de actividades en la tabla (2026-12-16)

- **Contexto:** la tabla de actividades debe permitir crear, editar y eliminar, y los indicadores se recalculan apenas se guarda (D-010).
- **Opciones:**
  - **A) Formulario con botón Guardar.** "Agregar actividad" y "Editar" en cada fila abren un formulario (un modal) con los cinco campos. Guardar envía un solo `POST` o `PATCH` y después recarga. Los errores 400 del API se muestran junto al campo que falla. Eliminar pide confirmación.
  - **B) Celdas editables en la misma tabla que guardan al salir de la celda.** Es más rápido de usar en web, pero cada celda dispara un guardado y un recálculo, en el teléfono es incómodo y un valor a medio escribir puede quedar guardado.
- **Recomendación de Claude:** A, porque hace un solo guardado y un solo recálculo por cambio, funciona igual en el teléfono y en web, y muestra con claridad los errores de validación de D-005.
- **Decisión del candidato (2026-12-16):** «Apruebo el wireframe, el árbol de componentes y la división en 4 ramas. En D-025 a D-029 acepto tus recomendaciones: cliente propio con hooks, una pantalla adaptable, formulario con Guardar, campo de texto con botón "Hoy" y tipos de la API pública en contracts.»

## D-028 — Captura de la fecha de corte (2026-12-16)

- **Contexto:** `statusDate` es `YYYY-MM-DD` y es obligatoria (D-004). La app corre en el teléfono y en web.
- **Opciones:**
  - **A) Campo de texto con el formato indicado (`AAAA-MM-DD`)** y el error del API si la fecha no es válida. Funciona igual en todas las plataformas y no agrega dependencias.
  - **B) Selector de fecha nativo** (`@react-native-community/datetimepicker`). En el teléfono es más cómodo, pero no soporta web, así que en web habría que usar un `<input type="date">` aparte, con dos caminos de código.
- **Recomendación de Claude:** A, con un botón "Hoy" que llena la fecha actual, porque un solo componente sirve en las tres plataformas.
- **Decisión del candidato (2026-12-16):** «Apruebo el wireframe, el árbol de componentes y la división en 4 ramas. En D-025 a D-029 acepto tus recomendaciones: cliente propio con hooks, una pantalla adaptable, formulario con Guardar, campo de texto con botón "Hoy" y tipos de la API pública en contracts.»

## D-029 — Tipos de la API pública para la app (2026-12-16)

- **Contexto:** la app necesita los tipos de las respuestas de `projects-service` (proyecto, resumen, actividad, indicadores). Los de indicadores ya están en `packages/contracts`. Los de proyecto y actividad hoy solo existen como clases de Swagger dentro de `projects-service`.
- **Opciones:**
  - **A) Agregar a `packages/contracts` las interfaces de la API pública** (proyecto, resumen, actividad, cuerpos de creación y edición, y respuesta de indicadores). Los DTOs de `projects-service` las implementan, igual que exige D-023, y la app las importa. Así el compilador detecta si la app y el API dejan de coincidir. Respeta D-015: solo tipos, sin decoradores.
  - **B) La app declara sus propios tipos.** No toca el backend, pero es una tercera copia del contrato que nada mantiene sincronizada.
- **Recomendación de Claude:** A, porque es la misma garantía que ya tiene el contrato entre servicios, y la app usa los mismos enums de estado (D-006) sin copiarlos.
- **Decisión del candidato (2026-12-16):** «Apruebo el wireframe, el árbol de componentes y la división en 4 ramas. En D-025 a D-029 acepto tus recomendaciones: cliente propio con hooks, una pantalla adaptable, formulario con Guardar, campo de texto con botón "Hoy" y tipos de la API pública en contracts.»

## D-030 — Formato de números en la app (2026-12-16)

- **Contexto:** en el wireframe el dinero usaba formato colombiano (67.862,07) y los índices punto decimal (0.88). El candidato pidió que el formato sea consistente.
- **Decisión del candidato (2026-12-16):** «Usa es-CO con Intl.NumberFormat en toda la app: dinero con separador de miles y hasta dos decimales, e índices con coma decimal (0,88). Centralízalo en formatters.ts y pruébalo.»
- **Convenciones de Claude para lo que la instrucción no fija:**
  - Los índices se muestran siempre con dos decimales (`1,00`, `1,20`), porque el API ya los redondea a 2 (D-007) y así las columnas quedan alineadas.
  - Los porcentajes de avance usan el mismo formato que el dinero, con el signo `%` (`33,3 %`).
  - El signo negativo es el que produce `Intl` para es-CO (`-7.862,07`).
- **Aceptación de las convenciones (2026-12-16):** «Acepto tus convenciones de D-030: índices con dos decimales fijos y porcentajes con %.»
- **Pendiente de verificar:** las pruebas corren en Node (ICU 78), que agrupa los miles desde 4 cifras (`4.800`). El motor de JavaScript de la app (Hermes) usa el ICU del sistema operativo. Se revisará en el simulador que muestra lo mismo.
- **Verificado (2026-12-16):** en el simulador de iOS y en el emulador de Android, con Expo Go y el backend real, Hermes muestra lo mismo que Node: `60.000`, `4.800`, `-3.800`, `0,88`, `67.862,07` y `50 %`.

## D-031 — Mensajes de validación en español sin duplicar reglas en la app (2026-12-16)

- **Contexto:** `projects-service` responde los 400 con los mensajes por defecto de class-validator, en inglés (`name should not be empty`). La app es para usuarios en español. El candidato pidió resolverlo «sin duplicar en la app las reglas de validación del backend».
- **Opciones:**
  - **A) Mensajes en español en los DTOs de `projects-service`.** Cada decorador lleva su `message` en español (`El nombre no puede estar vacío`). La app muestra la lista de mensajes arriba del formulario. Las reglas y los textos viven solo en el backend. Costo: la app no sabe a qué campo pertenece cada mensaje, así que no puede marcar el campo; y cambian los mensajes esperados en las pruebas de integración de `projects-service`.
  - **B) A más un mapa por campo en el cuerpo del 400.** Un `exceptionFactory` del `ValidationPipe` agrega `errors: { name: ['El nombre no puede estar vacío'], … }` al formato estándar `{ statusCode, message, error }`, que no cambia. La app marca cada campo con su mensaje. Extiende D-019 sin romperlo; `ErrorResponse` en `contracts` gana el campo opcional `errors`.
  - **C) La app traduce los mensajes en inglés** reconociendo los patrones de class-validator (`should not be empty` → `no puede estar vacío`) y el nombre del campo al principio del mensaje. No toca el backend, pero acopla la app a la redacción interna de class-validator, que puede cambiar entre versiones.
- **Recomendación de Claude:** B, porque las reglas y los textos quedan solo en el backend, la app marca el campo que falla sin conocer ninguna regla, y el formato de D-019 no cambia para quien ya lo usa. `evm-service` se queda en inglés: es interno y su 400 nunca llega al usuario (D-021).
- **Decisión del candidato (2026-12-16):** «D-031: opción B. Mensajes en español en los DTOs de projects-service y un mapa errors por campo en el cuerpo del 400, sin cambiar el resto del formato de D-019. Así la app marca el campo que falla sin conocer ninguna regla de validación.» Pidió además hacerlo en su propia rama, `feature/localized-validation-errors`, porque es otra funcionalidad.
- **Alcance aplicado por Claude:** un campo desconocido en el cuerpo responde `El campo X no está permitido`. `evm-service` se queda en inglés.
- **Ajuste en la revisión del PR (2026-12-16):** Claude había dejado en inglés el mensaje de id malformado de D-020, porque no viene de un DTO. El candidato lo corrigió: «Acepto dejar evm-service en inglés. Pero traduce también el mensaje de id malformado de D-020: es parte de la API pública de projects-service y no quiero que responda en dos idiomas, aunque la app no lo use.» Ahora responde `El parámetro projectId debe ser un id hexadecimal de 24 caracteres`, sin `errors`, porque no es un campo del cuerpo. Por un error de Claude, el PR #8 se mergeó sin este ajuste: el commit falló en el hook de mensajes y el comando siguiente, el merge, se ejecutó igual. El ajuste llega a `develop` en su propio PR, desde `feature/localized-id-message`.

### Subcasos de D-030 y D-031 aplicados a los formularios de actividad (2026-12-16)

Claude los resolvió con las reglas ya decididas, sin consultar, y los dejó a revisión en el PR de `feature/mobile-activities`.

- **Los números se escriben en es-CO, como se muestran (D-030).** El punto separa miles y la coma separa decimales. `10.000`, `10000` y `4.800,5` son válidos. `10.5` no se lee como 10,5 ni como 105: un punto que no agrupa de a tres cifras deja el valor sin leer. Así un punto nunca cambia una cifra sin que el usuario se entere.
- **Lo que no es un número lo rechaza el API, no la app (D-031).** Un campo vacío o mal escrito se envía como `null`, y el API responde con su propio mensaje: «El costo real (AC) debe ser un número». La app no conoce ninguna regla de BAC, porcentajes ni AC.
- **Al editar, los valores se muestran sin agrupar y sin redondear** (`33,333`, no `33,33`). Si el formulario redondeara, guardarlo sin tocar nada cambiaría el dato.

### Subcasos de D-006 en el panel consolidado (2026-12-16)

Claude los resolvió con la regla ya decidida, sin consultar, y los dejó a revisión en el PR de `feature/mobile-indicators-panel`.

- **CV, SV, EAC y VAC no llevan color.** El API solo da `status` a CPI y SPI. Pintar una variación de rojo o verde según su signo sería deducir el estado de `value`, que D-006 prohíbe y que además reimplementaría lógica EVM en la app. Se muestran el valor con su signo y la fórmula (`EV − AC`). Solo las dos tarjetas de Costo y Cronograma tienen color, y lo toman del `status`.
- **EAC o VAC sin valor** se muestran como "No aplica", con la causa que devolvió el API (`Sin costo real (AC = 0)`).
- **Las barras de la gráfica usan colores neutros** (gris, índigo y ámbar), distintos del verde y el rojo de los estados, para que ninguna barra se lea como buena o mala.
- **El eje vertical de la gráfica se redondea** a cuatro pasos de 1, 2, 3… veces una potencia de diez (con un máximo de 6.000, el eje va de 2.000 en 2.000 hasta 8.000). Sin esto, gifted-charts elegía pasos como 1.502 y 3.005. Es presentación, no cálculo EVM.

### Resultado de la verificación de D-012 con la app real (2026-12-16)

- **iOS (simulador) y Android (emulador), con Expo Go y el backend real:** el panel, las tarjetas, la tabla y la gráfica muestran el caso de referencia exacto. La gráfica de gifted-charts se ve correcta, con el eje en es-CO.
- **Con evm-service detenido**, la app muestra "Indicadores no disponibles". Una actividad se editó y se guardó, y la tabla se actualizó. Al volver el servicio, "Reintentar" muestra los indicadores recalculados.
- **Web en un navegador real:** sigue sin verificar por Claude. Queda para el candidato.
- **Web en un navegador real (2026-12-16):** el candidato la probó en el navegador al revisar el PR #12. Claude la verificó después en Safari, en el simulador de iPad, con el build de la imagen `web` de Docker: la pantalla ancha muestra la barra lateral, el panel, la tabla y la gráfica con los valores del caso de referencia.

### Subcasos de D-011, D-014 y D-024 aplicados en Docker (2026-12-16)

Claude los resolvió sin consultar, con las reglas ya decididas y lo que pidió el candidato para `feature/docker-setup`, y los dejó a revisión en su PR.

- **Índices del script de inicio:** solo `newest_first` (`{ createdAt: -1, _id: -1 }`), porque es el orden de `GET /projects` y es la única consulta que no va por `_id`. Las demás consultas, incluidas las de actividades (`{ _id, 'activities._id' }`), ya usan el índice de `_id`.
- **El caso de referencia usa ids fijos** (el proyecto es `6760f0c2a1b2c3d4e5f60718`, el mismo de los fixtures de la app), para que el README y las pruebas manuales puedan enlazarlo. El script es idempotente: si se ejecuta de nuevo, no duplica nada.
- **Imágenes base fijadas a una versión exacta,** como `mongo:8.0.40` en D-024: `node:24.22.1-alpine`, la versión de Node del desarrollo, y `nginxinc/nginx-unprivileged:1.30.6-alpine`, de la rama estable de nginx, que corre sin root y escucha en 8080.
- **`projects-service` espera a que `evm-service` esté sano solo para arrancar.** Si `evm-service` se detiene después, `projects-service` sigue funcionando y responde 503 en los indicadores (D-001).
- **El healthcheck de mongo usa el nombre del contenedor y no `localhost`**, para que los servicios no arranquen mientras corre el script de inicio, cuando mongod solo escucha en `localhost`.
- **Dos dependencias que faltaban, encontradas al construir las imágenes, que solo instalan lo de cada workspace:**
  - los servicios importan `@evm-dashboard/contracts` en ejecución, pero no lo declaraban;
  - gifted-charts 1.4.83 importa `tslib` sin declararlo.

  En local funcionaban de casualidad, porque npm sube todo a la raíz de `node_modules`.

## D-032 — Tabla de actividades con dos vistas (2026-12-16)
- **Contexto:** en la revisión como evaluador, Claude encontró que la tabla de actividades corta las columnas de CPI y SPI entre 900 y 1521 px de ancho (punto 2) y que solo muestra CPI y SPI por actividad, cuando el enunciado pide los ocho indicadores por actividad (punto 3).
- **Opciones:** Claude reportó los dos problemas sin proponer opciones. El candidato decidió directamente.
- **Recomendación de Claude:** ninguna.
- **Decisión del candidato:** «Punto 3, la tabla: dos vistas con pestañas. "Indicadores", que se ve por defecto, con nombre, PV, EV, AC, CV, SV, CPI, SPI, EAC y VAC. "Datos", con nombre, BAC, % planificado, % real y AC. Las dos tienen las acciones de editar y eliminar y anchos flexibles. Así se ven los ocho indicadores que pide el enunciado y la tabla cabe desde 900 px, lo que resuelve el punto 2. En el teléfono, cada tarjeta muestra los ocho indicadores en una grilla compacta.»

## D-033 — Si un indicador está definido se decide sobre el valor redondeado (2026-12-16)
- **Contexto:** D-008 decide el estado de CPI y SPI sobre el valor redondeado, pero si un indicador está definido se decidía sobre el valor sin redondear. Un AC de 0,004 se mostraba como 0,00 y aun así el CPI tenía valor; un CPI de 0,002 se mostraba como 0,00 y el EAC salía enorme (punto 8 de la revisión).
- **Opciones:** Claude reportó la inconsistencia sin proponer opciones. El candidato decidió directamente.
- **Recomendación de Claude:** ninguna.
- **Decisión del candidato:** «Punto 8: aplico el mismo principio de D-008, lo que se ve manda. Si un índice o monto redondeado da 0, se trata como 0 para decidir si los indicadores que dependen de él están definidos. Con CPI redondeado en 0,00, EAC y VAC no aplican; con PV redondeado en 0,00, el SPI sigue la regla de PV = 0.»

## D-034 — Textos de las causas y de EAC y VAC sin valor desde el API (2026-12-16)
- **Contexto:** el API devolvía el texto en español del estado de CPI y SPI (`label`, D-008), pero la app tenía sus propios textos para las causas (`reason`) y para "No aplica" en EAC y VAC (punto 9 de la revisión).
- **Opciones:** Claude reportó la duplicación sin proponer opciones. El candidato decidió directamente.
- **Recomendación de Claude:** ninguna.
- **Decisión del candidato:** «Punto 9: los textos de interpretación vienen del API, como pide D-008. Agrega una etiqueta en español para cada causa y para EAC y VAC cuando no tienen valor, y la app solo los muestra.»

## D-035 — Una sola copia del caso de referencia para las pruebas (2026-12-16)
- **Contexto:** el caso de referencia estaba copiado en los fixtures de `evm-service`, de `projects-service` y de la app, y no había ninguna prueba con los dos servicios reales juntos (punto 10 de la revisión).
- **Opciones:** Claude reportó los dos problemas sin proponer opciones. El candidato decidió directamente.
- **Recomendación de Claude:** ninguna.
- **Decisión del candidato:** «Punto 10: no hago la prueba con los dos servicios juntos, pero sí quita la duplicación de los datos del caso de referencia en los fixtures de los tests, dejándolos en un solo lugar compartido. mongo-init.js mantiene su copia porque corre en mongosh; documenta por qué.» Sobre la prueba con los dos servicios y el CI/CD (punto 19): «Esos dos los dejo como deuda conocida y los voy a explicar en la reflexión de AI_PROCESS.md.»
- **Cómo se aplicó:** el lugar compartido es un paquete nuevo del monorepo, `packages/reference-case`, y no `packages/contracts`, que sigue teniendo solo tipos (D-015). Es dependencia de desarrollo de los dos servicios y de la app, así que no entra en las imágenes de producción.

### Subcasos resueltos por Claude en `feature/backend-review-fixes` (2026-12-16)

Claude los resolvió sin consultar, con las reglas ya decididas, y los dejó a revisión en el PR.

- **Causa de EAC y VAC cuando el CPI se muestra como 0,00 pero EV > 0 (D-006 + D-033):** se reusa `NO_EARNED_VALUE`, la causa de la fila de D-006 "EAC y VAC cuando el CPI vale 0". Su texto es «Sin valor ganado frente al costo (CPI = 0)», que vale tanto para EV = 0 como para un CPI que redondea a 0.
- **500 inesperado con el formato estándar (D-019 + D-031):** un error que no es una excepción HTTP, como MongoDB sin responder, respondía `{ statusCode: 500, message: 'Internal server error' }`, sin `error` y en inglés. Ahora un filtro global responde `{ statusCode, message, error }` con «Ocurrió un error inesperado. Intenta de nuevo en unos momentos.» en `projects-service` y deja el detalle en el log. `evm-service` hace lo mismo en inglés, como el resto de sus mensajes.
- **Mensajes del framework que siguen en inglés:** el 400 de un cuerpo que no es JSON válido y el 404 de una ruta que no existe los genera NestJS. Traducirlos exigiría reconocer sus textos en inglés, así que se dejaron como están y se documentaron en `architecture.md`.
- **Configuración validada al arrancar:** si `EVM_SERVICE_TIMEOUT_MS` no es un número entero de milisegundos mayor que 0, `projects-service` no arranca, en lugar de usar un timeout inválido sin avisar.
- **Un 200 de `evm-service` que no es JSON:** se trata como una respuesta fuera del contrato (D-021): 500 y detalle en el log.

## D-036 — Ancho desde el que se muestra la barra lateral (2026-12-16)
- **Contexto:** D-032 suponía que, con anchos flexibles, la tabla de actividades cabe desde 900 px. Claude la midió en Chrome, con el backend real: a 900 px, con la barra lateral de 280 px, la tabla tiene 588 px, y sus 11 columnas (nombre, ocho indicadores con las insignias de CPI y SPI, y las acciones) necesitan unos 850 px. Las cifras se partían en dos líneas y las insignias se montaban unas sobre otras. Con la barra lateral, la tabla se ve bien desde unos 1250 px.
- **Opciones:** A) Barra lateral desde 1250 px: entre 900 y 1250 px, el selector de proyecto va arriba, como en el teléfono, y la tabla ocupa todo el ancho. B) Mantener la barra lateral desde 900 px y dejar que la vista "Indicadores" se desplace hacia los lados entre 900 y unos 1250 px, con un ancho mínimo por columna para que las cifras no se partan. C) Tabla y barra lateral desde 1250 px; por debajo, las tarjetas. D) Insignias compactas, solo con ícono y valor; por el cálculo de Claude, sin la barra lateral seguiría sin caber a 900 px.
- **Recomendación de Claude:** A, porque respeta la decisión de D-032: la tabla se ve desde 900 px con los ocho indicadores y sin desplazamiento lateral. El costo es que la barra lateral solo aparece desde 1250 px.
- **Decisión del candidato:** «Sidebar from 1250 (Recommended)». La eligió en el diálogo de opciones, sin agregar una razón.

### Subcasos de D-032 y D-036 resueltos por Claude en `feature/app-review-fixes` (2026-12-16)

Claude los resolvió sin consultar, con las reglas ya decididas, y los dejó a revisión en el PR.

- **Para caber a 900 px, la tabla usa la fuente pequeña** (12 px, la de los encabezados) en las cifras y las insignias. A 14 px, los siete montos con decimales, como `-5.454,55`, no caben en 868 px. El nombre de la actividad y las tarjetas del teléfono conservan la fuente normal. Las acciones van una sobre otra para ahorrar ancho. Se verificó en Chrome a 900, 1250 y 500 px, con un nombre largo y una actividad sin costo real.
- **Si los indicadores fallan, la tabla muestra solo la vista "Datos", sin pestañas** (D-018). Una pestaña "Indicadores" sin valores no aporta nada, y el aviso de "Indicadores no disponibles" ya está en el panel.
- **Mientras se recalculan, una sola celda "Calculando…" ocupa el lugar de los ocho indicadores de cada fila** (D-010), en lugar de repetir el texto ocho veces.
- **Verificación del candidato al revisar el PR #15:** «Revisé el PR #15 y lo probé en el navegador a 1.000 px, en la pestaña Datos y en modo iPhone.» Con eso quedan cubiertos los dos puntos que Claude no había verificado en el navegador: el ancho de un teléfono y la pestaña "Datos".
- **AC aparece en las dos vistas, como lo decidió el candidato:** en "Indicadores" es la base de CV, CPI y EAC, y en "Datos" es una entrada.

## D-037 — Qué ejecuta el hook de pre-commit (2026-12-16)
- **Contexto:** CLAUDE.md exige que lint y formato pasen antes de cada commit, pero el repositorio solo tenía el hook `commit-msg` (punto 12 de la revisión). `npm run lint` (ESLint y `prettier --check` sobre todo el repositorio) tarda 5,4 s.
- **Opciones:** A) `npm run lint`, el mismo comando del README y de la verificación de cada PR, sin dependencias nuevas. Revisa el árbol de trabajo y no exactamente lo que está en el stage: un cambio sin agregar puede bloquear el commit, o un archivo corregido pero no agregado de nuevo puede pasar. B) lint-staged: revisa solo los archivos del stage, en su versión del stage. Es más rápido y más preciso, pero agrega una dependencia y no detecta un error que el cambio de un archivo provoque en otro.
- **Recomendación de Claude:** A, porque 5 s por commit es aceptable, no agrega dependencias y revisa todo el repositorio, incluidos los errores entre archivos.
- **Decisión del candidato:** «npm run lint (Recommended)». La eligió en el diálogo de opciones, sin agregar una razón.
