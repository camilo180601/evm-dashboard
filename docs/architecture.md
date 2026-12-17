# Arquitectura

La aplicación tiene dos servicios NestJS: uno guarda los datos y otro calcula los indicadores EVM. La razón del corte: el cálculo EVM es puro y sin estado, y la persistencia no ([D-001](ai/decisions-log.md)). Las decisiones que dan forma a este documento están en [`docs/ai/decisions-log.md`](ai/decisions-log.md). Las preguntas que siguen abiertas con Trycore, y las decisiones provisionales que dependen de ellas, están en [`docs/ai/open-questions.md`](ai/open-questions.md).

## Diagrama

```mermaid
flowchart LR
  app["App Expo<br/>(iOS, Android, web)"] -->|"REST · único punto de entrada"| ps["projects-service<br/>NestJS · CRUD + composición"]
  ps -->|Mongoose| db[("MongoDB<br/>colección projects<br/>con actividades embebidas")]
  ps -->|"REST POST /evm/calculations"| es["evm-service<br/>NestJS · sin estado"]
  es --> dom["Dominio EVM puro<br/>TypeScript sin Nest ni Mongo"]
  contracts["packages/contracts<br/>tipos del contrato<br/>y de la API pública"] -.-> ps
  contracts -.-> es
  contracts -.-> app
  init["scripts/mongo-init.js<br/>índices + caso de referencia"] -.->|"primer arranque"| db
```

Así se lee un proyecto con sus indicadores. Los indicadores no se guardan: se calculan en cada lectura ([D-010](ai/decisions-log.md)).

```mermaid
sequenceDiagram
  participant App as App Expo
  participant PS as projects-service
  participant DB as MongoDB
  participant ES as evm-service
  App->>PS: GET /projects/:projectId/indicators
  PS->>DB: leer proyecto y sus actividades
  DB-->>PS: documento
  PS->>ES: POST /evm/calculations (entradas)
  alt evm-service responde
    ES-->>PS: 200 indicadores por actividad y del proyecto
    PS-->>App: 200 proyecto + indicadores
  else evm-service no responde, timeout o 5xx
    PS-->>App: 503 con mensaje explícito
  else evm-service responde 400 u otra cosa fuera del contrato
    PS-->>App: 500 y el detalle queda en el log
  end
```

Cuando el usuario guarda un cambio, `projects-service` valida los datos, persiste y responde. Después la app vuelve a pedir el proyecto con sus indicadores.

## Estructura del monorepo

```text
.
├── packages/contracts/          tipos y enums del contrato entre servicios y de la API pública
├── packages/reference-case/     el caso de referencia como datos, para las pruebas (D-035)
├── services/projects-service/   NestJS + Mongoose, con su Dockerfile
├── services/evm-service/        NestJS, sin base de datos, con su Dockerfile
├── mobile/                      Expo (iOS, Android, web); su Dockerfile sirve el build web
├── scripts/mongo-init.js        inicialización de MongoDB
├── docker/mongo/Dockerfile      imagen mínima de mongo con mongo-init.js (D-014)
├── docker/web/nginx.conf        nginx de la app web
├── docker-compose.yml           los cuatro servicios
└── docs/
```

El monorepo usa npm workspaces ([D-015](ai/decisions-log.md)). Todos los Dockerfiles usan la raíz del repositorio como contexto de build para poder incluir `packages/contracts`.

`npm install` instala dos hooks de git con Husky. `pre-commit` ejecuta `npm run lint` (ESLint y `prettier --check` sobre todo el repositorio, unos 5 s) y bloquea el commit si falla ([D-037](ai/decisions-log.md)). `commit-msg` exige un asunto en inglés que empiece con un verbo en imperativo y no termine en punto.

## Responsabilidades

### projects-service

- Es la **única API pública**. Expone el CRUD de proyectos y de actividades, y una lectura del proyecto con sus indicadores. Publica su OpenAPI en `/api-docs`.
- Es **dueño de los datos**: la colección `projects` en MongoDB, con las actividades embebidas en el documento del proyecto ([D-003](ai/decisions-log.md)). Borrar un proyecto borra sus actividades.
- Guarda la fecha de corte `statusDate` como atributo informativo del proyecto. Solo guarda el estado actual, sin historial ([D-004](ai/decisions-log.md)).
- **Valida las entradas** ([D-005](ai/decisions-log.md)). Los porcentajes van de 0 a 100, BAC > 0, AC ≥ 0 y el nombre no puede estar vacío. Si una entrada no cumple, responde 400 con el campo que falla.
- **No calcula EVM.** Para cada lectura con indicadores envía las entradas a `evm-service` y compone la respuesta. Si `evm-service` no responde, devuelve 503 en lugar de indicadores vacíos ([D-001](ai/decisions-log.md)).

### evm-service

- **No tiene estado ni base de datos.** Recibe las entradas de las actividades y devuelve los indicadores por actividad y consolidados. Publica su OpenAPI en `/api-docs`.
- **Valida su propia entrada** y responde 400 si es inválida. No confía en que quien lo llama ya validó.
- El cálculo vive en un **dominio puro** (TypeScript sin dependencias de NestJS ni de MongoDB), y es el único lugar del sistema con lógica EVM. El frontend no calcula nada. El dominio aplica estas reglas:
  - Calcula con precisión completa y redondea a 2 decimales una sola vez, al final ([D-007](ai/decisions-log.md)).
  - Decide el estado de CPI y SPI (por encima, igual o por debajo de 1) sobre el valor ya redondeado. Esto crea una banda implícita de ±0.005: un CPI de 1.004 se muestra como 1.00 y se interpreta como "En presupuesto" ([D-008](ai/decisions-log.md)).
  - Decide también sobre el valor redondeado si un indicador está definido: un AC o un PV que se muestran como 0,00 cuentan como 0, y un CPI que se muestra como 0,00 deja EAC y VAC sin valor ([D-033](ai/decisions-log.md)).
  - Devuelve en español el texto de cada estado (`label`), de cada causa (`reasonLabel`) y de EAC y VAC cuando no tienen valor ("No aplica"). La app solo los muestra ([D-034](ai/decisions-log.md)).
  - Cuando un indicador no se puede calcular, devuelve `null` con un estado y una causa explícitos, nunca `Infinity` ni `NaN` ([D-006](ai/decisions-log.md)).
  - Consolida el proyecto sumando BAC, PV, EV y AC, y calcula el EAC del proyecto como ΣBAC / CPI del proyecto ([D-009](ai/decisions-log.md)).

### packages/contracts

Contiene los tipos de la petición y la respuesta de `POST /evm/calculations`, y los enums de estado y de causa. Lo usan los dos servicios, así el contrato no se duplica ([D-001](ai/decisions-log.md)). También tiene las interfaces de la API pública de `projects-service` (proyecto, resumen, actividad, cuerpos de creación y edición, y respuesta de indicadores): los DTOs de `projects-service` las implementan y la app las usa ([D-023](ai/decisions-log.md), [D-029](ai/decisions-log.md)). No contiene lógica.

### packages/reference-case

Contiene el caso de referencia de [`docs/evm/reference-case.md`](evm/reference-case.md) como datos: el proyecto, sus tres actividades y los indicadores esperados. Es la única copia que usan las pruebas de los dos servicios y de la app; solo es dependencia de desarrollo, así que no entra en las imágenes de producción. `scripts/mongo-init.js` mantiene su propia copia porque corre en mongosh, que no puede importar paquetes del monorepo ([D-035](ai/decisions-log.md)).

## API pública de projects-service

Todos los errores usan el formato estándar de NestJS `{ statusCode, message, error }` ([D-019](ai/decisions-log.md)). Los 400 de validación del cuerpo traen además `errors`, con los mensajes en español de cada campo que falló, por ejemplo `{ "statusDate": ["La fecha de corte debe tener el formato AAAA-MM-DD"] }`; `message` lleva los mismos mensajes en una lista ([D-031](ai/decisions-log.md)). Así la app marca el campo que falla sin conocer ninguna regla. Un id que no es un ObjectId de 24 caracteres hexadecimales responde 400 con un mensaje que nombra el parámetro, no 404 ([D-020](ai/decisions-log.md)). Los campos desconocidos en el cuerpo responden 400. En las rutas de actividades, el 404 distingue si falta el proyecto o si falta la actividad dentro de un proyecto que sí existe. Los mensajes de 404, 500 y 503 también están en español. Cualquier endpoint puede responder 500 ante un error inesperado, por ejemplo si MongoDB no responde: el cuerpo sigue el formato estándar con un mensaje en español y el detalle queda en el log.

Dos respuestas las genera NestJS antes de llegar a la aplicación y siguen en inglés: el 400 de un cuerpo que no es JSON válido y el 404 de una ruta que no existe.

| Método y ruta | Éxito | Errores | Qué hace |
|---|---|---|---|
| `POST /projects` | 201 | 400, 500 | Crea un proyecto sin actividades. `name` y `statusDate` (YYYY-MM-DD) son obligatorios; `description` es opcional. |
| `GET /projects` | 200 | 500 | Lista los proyectos, el más reciente primero, con `activityCount` en lugar de las actividades y sin indicadores. |
| `GET /projects/:projectId` | 200 | 400, 404, 500 | Devuelve el proyecto con las entradas de sus actividades, sin indicadores. |
| `PATCH /projects/:projectId` | 200 | 400, 404, 500 | Cambia solo los campos enviados. `name` y `statusDate` se pueden omitir pero no enviar como `null`; `description: null` la borra. |
| `DELETE /projects/:projectId` | 204 | 400, 404, 500 | Borra el proyecto con sus actividades embebidas. |
| `POST /projects/:projectId/activities` | 201 | 400, 404, 500 | Agrega una actividad con sus entradas EVM: `name`, `budgetAtCompletion` (> 0), `plannedPercent` y `actualPercent` (0 a 100) y `actualCost` (≥ 0). Responde con la actividad y su `id`. |
| `PATCH /projects/:projectId/activities/:activityId` | 200 | 400, 404, 500 | Cambia solo los campos enviados, con las mismas reglas; ninguno se puede enviar como `null`. Responde con la actividad. |
| `DELETE /projects/:projectId/activities/:activityId` | 204 | 400, 404, 500 | Quita la actividad del proyecto. |
| `GET /projects/:projectId/indicators` | 200 | 400, 404, 500, 503 | Devuelve los indicadores de cada actividad (junto con sus entradas) y los consolidados del proyecto, calculados por `evm-service` en cada lectura ([D-010](ai/decisions-log.md), [D-018](ai/decisions-log.md)). |

### Errores entre servicios

`projects-service` llama a `evm-service` con `fetch` nativo, un timeout de `EVM_SERVICE_TIMEOUT_MS` (3000 ms por defecto) y sin reintentos ([D-022](ai/decisions-log.md)). El timeout cubre también la lectura del cuerpo de la respuesta. Si `EVM_SERVICE_TIMEOUT_MS` no es un número entero de milisegundos mayor que 0, el servicio no arranca.

| Lo que hace `evm-service` | Lo que responde `projects-service` |
|---|---|
| Responde 200 con todas las actividades pedidas | 200 con los indicadores |
| No responde, cierra la conexión, supera el timeout o responde 5xx | 503 con un mensaje que explica que los indicadores no están disponibles por ahora |
| Responde 400, cualquier otro código, un 200 que no es JSON o un resultado al que le falta una actividad | 500, con el detalle en el log, porque es un error entre los dos servicios y no algo que el usuario pueda corregir ([D-021](ai/decisions-log.md)) |

Solo los indicadores dependen de `evm-service`: si está caído, el CRUD de proyectos y actividades sigue funcionando.

CORS acepta los orígenes de `CORS_ORIGINS`, separados por comas; por defecto, `http://localhost:8081`, el servidor web de Expo.

## Contrato entre servicios

`POST /evm/calculations` (de `projects-service` a `evm-service`). La fuente de verdad de los nombres y los tipos es `packages/contracts`.

**Petición.** Los porcentajes van de 0 a 100:

```json
{
  "activities": [
    { "id": "a1", "name": "Diseño", "budgetAtCompletion": 10000, "plannedPercent": 50, "actualPercent": 60, "actualCost": 4800 }
  ]
}
```

**Respuesta 200.** Este ejemplo usa el caso de referencia: la actividad Diseño y el consolidado de las tres actividades.

```json
{
  "activities": [
    {
      "id": "a1",
      "plannedValue": 5000,
      "earnedValue": 6000,
      "costVariance": 1200,
      "scheduleVariance": 1000,
      "costPerformanceIndex": { "value": 1.25, "status": "UNDER_BUDGET", "label": "Bajo presupuesto", "reason": null, "reasonLabel": null },
      "schedulePerformanceIndex": { "value": 1.2, "status": "AHEAD", "label": "Adelantado", "reason": null, "reasonLabel": null },
      "estimateAtCompletion": { "value": 8000, "label": null, "reason": null, "reasonLabel": null },
      "varianceAtCompletion": { "value": 2000, "label": null, "reason": null, "reasonLabel": null }
    }
  ],
  "project": {
    "budgetAtCompletion": 60000,
    "plannedValue": 30000,
    "earnedValue": 29000,
    "actualCost": 32800,
    "costVariance": -3800,
    "scheduleVariance": -1000,
    "costPerformanceIndex": { "value": 0.88, "status": "OVER_BUDGET", "label": "Sobre presupuesto", "reason": null, "reasonLabel": null },
    "schedulePerformanceIndex": { "value": 0.97, "status": "BEHIND", "label": "Atrasado", "reason": null, "reasonLabel": null },
    "estimateAtCompletion": { "value": 67862.07, "label": null, "reason": null, "reasonLabel": null },
    "varianceAtCompletion": { "value": -7862.07, "label": null, "reason": null, "reasonLabel": null }
  }
}
```

**Valores de los enums:**

- Estados de CPI: `UNDER_BUDGET`, `ON_BUDGET`, `OVER_BUDGET` y `NOT_APPLICABLE`.
- Estados de SPI: `AHEAD`, `ON_SCHEDULE`, `BEHIND` y `NOT_APPLICABLE`.
- Causas (`reason`) cuando un valor es `null`, con su texto en `reasonLabel` ([D-034](ai/decisions-log.md)):

| `reason` | `reasonLabel` |
|---|---|
| `NO_ACTUAL_COST` | Sin costo real (AC = 0) |
| `NO_PLANNED_VALUE` | Sin valor planificado (PV = 0) |
| `NO_EARNED_VALUE` | Sin valor ganado frente al costo (CPI = 0) |
| `NO_ACTIVITIES` | El proyecto no tiene actividades |

EAC y VAC sin valor llevan `label: "No aplica"`; con valor, `label` es `null`.

`status` no depende de `value`: un índice puede valer `null` y tener un estado distinto de `NOT_APPLICABLE`. El frontend lee `status` y no lo deduce de `value` ([D-006](ai/decisions-log.md)). Cuando el SPI es indefinido, el estado del cronograma sale del signo del SV ya redondeado. Cuando el CPI es indefinido, el estado de costo es siempre `NOT_APPLICABLE`. En la tabla, "= 0" se refiere al valor ya redondeado a 2 decimales ([D-033](ai/decisions-log.md)): un AC de 0,004 cuenta como AC = 0, y un CPI de 0,002 cuenta como CPI = 0.

| Situación | `value` | `status` | `reason` |
|---|---|---|---|
| SPI con PV = 0 y EV > 0 | `null` | `AHEAD` | `NO_PLANNED_VALUE` |
| SPI con PV = 0 y EV = 0 | `null` | `ON_SCHEDULE` | `NO_PLANNED_VALUE` |
| CPI con AC = 0 (con o sin EV) | `null` | `NOT_APPLICABLE` | `NO_ACTUAL_COST` |
| CPI con EV = 0 y AC > 0 | `0` | `OVER_BUDGET` | `null` |
| EAC y VAC cuando el CPI vale 0 | `null` | — | `NO_EARNED_VALUE` |
| EAC y VAC cuando el CPI no existe (AC = 0) | `null` | — | `NO_ACTUAL_COST` |
| Índices, EAC y VAC de un proyecto sin actividades | `null` | `NOT_APPLICABLE` | `NO_ACTIVITIES` |

**Errores:**

- `evm-service` responde 400 si la petición es inválida.
- `projects-service` responde 503 si `evm-service` no se puede alcanzar, excede el timeout o responde 5xx.
- `projects-service` responde 500, con el detalle en el log, si `evm-service` responde 400 u otro código, un 200 que no es JSON o un resultado al que le falta una actividad ([D-021](ai/decisions-log.md)).

## Ejecución en local

### Todo el proyecto con Docker

```bash
docker compose up --build
```

Un solo comando levanta los cuatro servicios. El dashboard queda en `http://localhost:8080`, con el caso de referencia ya cargado. El mismo archivo funciona sin cambios con `podman compose up --build`.

| Servicio | Puerto en el host | Imagen | Salud |
|---|---|---|---|
| `mongo` | 27017 (`MONGO_PORT`) | `docker/mongo/Dockerfile`: parte de `mongo:8.0.40` ([D-024](ai/decisions-log.md)) y copia `scripts/mongo-init.js` a `docker-entrypoint-initdb.d` ([D-014](ai/decisions-log.md)). | `ping` de mongosh por el nombre del contenedor |
| `evm-service` | 3001 (`EVM_SERVICE_PORT`) | `services/evm-service/Dockerfile`, multi-stage, usuario `node`. OpenAPI en `/api-docs`. | `GET /health` |
| `projects-service` | 3000 (`PROJECTS_SERVICE_PORT`) | `services/projects-service/Dockerfile`, multi-stage, usuario `node`. OpenAPI en `/api-docs`. | `GET /health` |
| `web` | 8080 (`WEB_PORT`) | `mobile/Dockerfile`: el build estático de Expo (`expo export --platform web`) servido por `nginx-unprivileged`, que corre sin root. | `GET /` |

- **Contexto de build:** los Dockerfiles se construyen desde la raíz del repositorio, para que las imágenes incluyan `packages/contracts` ([D-015](ai/decisions-log.md)). Las imágenes de los servicios tienen tres etapas: compilación con todas las dependencias, dependencias de producción y una imagen final con solo `dist` y esas dependencias. Los archivos pertenecen a root y el proceso corre como `node`, así que no puede modificarlos.
- **Orden de arranque:** `projects-service` espera a que `mongo` y `evm-service` estén sanos, y `web` espera a `projects-service` (`depends_on` con `condition: service_healthy`). El healthcheck de `mongo` usa el nombre del contenedor y no `localhost`: mientras corre el script de inicio, mongod solo escucha en `localhost`, y los servicios no deben arrancar antes de que termine. La dependencia es solo de arranque. Si después se detiene `evm-service`, `projects-service` sigue funcionando y los indicadores responden 503 ([D-001](ai/decisions-log.md)).
- **Script de inicio:** en el primer arranque, con el volumen vacío, `scripts/mongo-init.js` crea la colección `projects`, el índice `newest_first` (`{ createdAt: -1, _id: -1 }`, el orden de `GET /projects`) y el proyecto del caso de referencia con sus tres actividades. Los documentos siguen el esquema de Mongoose y usan ids fijos: el proyecto es `6760f0c2a1b2c3d4e5f60718` ([D-011](ai/decisions-log.md)). El script es idempotente.
- **Variables:** `docker compose` lee `.env` (ver `.env.example`). Sin `.env` se usan los valores por defecto. Se pueden cambiar los puertos del host, `EVM_SERVICE_TIMEOUT_MS`, `CORS_ORIGINS` y `EXPO_PUBLIC_API_URL`. Las URL internas entre contenedores las arma el compose y no salen de `.env`. Si cambia el puerto de `projects-service`, hay que cambiar también `EXPO_PUBLIC_API_URL`, y si cambia el de la web, `CORS_ORIGINS`.
- **`EXPO_PUBLIC_API_URL` se fija al construir:** es la URL con la que el navegador llega a `projects-service`, y Expo la escribe en el bundle. Después de cambiarla hay que reconstruir con `--build`.

Para volver a ejecutar el script de inicio desde cero hay que borrar el volumen:

```bash
docker compose down -v && docker compose up --build
```

Como el script se copia dentro de la imagen y no se monta, no depende de los montajes de la VM de Podman ([D-014](ai/decisions-log.md)).

### Frontend

```bash
cd mobile
EXPO_PUBLIC_API_URL=http://localhost:3000 npx expo start --web
```

El frontend solo habla con `projects-service`, en la URL de `EXPO_PUBLIC_API_URL` (por defecto `http://localhost:3000`). Expo la incrusta al compilar, así que un cambio de URL exige reiniciar Metro.

Capas de la app (`mobile/src`):

- `api/`: cliente HTTP tipado con las interfaces de la API pública de `packages/contracts` ([D-029](ai/decisions-log.md)). Convierte cualquier falla en `ApiError`, con el status HTTP o `null` si no hubo respuesta, los mensajes del API y, en un 400, el mapa `errors` por campo ([D-031](ai/decisions-log.md)).
- `hooks/`: `useProjects`, `useProject` y `useIndicators` exponen datos, error, carga y `reload` ([D-025](ai/decisions-log.md)). Después de guardar un cambio, la app llama `reload` y los indicadores se recalculan en el servidor ([D-010](ai/decisions-log.md)). `useAction` da el estado de una escritura (guardar, eliminar): pendiente y error. `useDialogAction` le suma el diálogo: lo abre sobre un objetivo y lo cierra solo si la escritura salió bien.
- `theme/`: `formatters.ts` da formato es-CO a todos los números ([D-030](ai/decisions-log.md)), y `status-appearance.ts` asigna color, ícono y borde a cada `status` del API. El aspecto nunca se deduce de `value` ([D-006](ai/decisions-log.md)). Todos los colores están en `tokens.ts`. Los textos de los estados, de las causas y de "No aplica" vienen del API; la app no tiene textos de interpretación propios ([D-034](ai/decisions-log.md)).
- `components/`: componentes de la interfaz, como `StatusBadge`, la lista de proyectos, los formularios y las actividades. Los formularios no validan: muestran bajo cada campo los mensajes en español que devuelve el API ([D-031](ai/decisions-log.md)).
  - Desde 900 px de ancho, las actividades son una tabla con dos pestañas ([D-032](ai/decisions-log.md)): "Indicadores", la de entrada, con PV, EV, AC, CV, SV, CPI, SPI, EAC y VAC, y "Datos", con BAC, % planificado, % real y AC. Las dos tienen las acciones de editar y eliminar, y sus columnas reparten el ancho de la pantalla. En el teléfono, cada actividad es una tarjeta con sus datos y los ocho indicadores en una grilla de tres columnas. Las columnas se definen una sola vez, en `activity-columns.ts`, y la tabla y las tarjetas las comparten.
  - Los datos de las actividades vienen del proyecto, y sus indicadores, de `GET /projects/:id/indicators`. Por eso, si los indicadores fallan, las actividades se siguen viendo y editando: la tabla muestra solo la vista "Datos", sin pestañas, y las tarjetas, solo sus datos ([D-018](ai/decisions-log.md)).
  - El panel consolidado muestra dos tarjetas grandes, Costo (CPI) y Cronograma (SPI), cuyo aspecto sale del `status` del API, y debajo las ocho cifras del proyecto sin color, con su fórmula ([D-006](ai/decisions-log.md)). Si los indicadores responden 503, el panel dice "Indicadores no disponibles" y el resto de la pantalla sigue funcionando ([D-001](ai/decisions-log.md)).
  - La gráfica de gifted-charts compara el PV, el EV y el AC de cada actividad ([D-012](ai/decisions-log.md)).
  - Después de guardar o eliminar una actividad, la app recarga el proyecto, los indicadores y la lista de proyectos. Mientras se recalculan, los indicadores de cada actividad dicen "Calculando…", para no mostrar un valor viejo junto a datos nuevos ([D-010](ai/decisions-log.md)).
- `screens/`: `DashboardScreen`, la única pantalla ([D-026](ai/decisions-log.md)). Con 1250 px o más de ancho, la lista de proyectos es una barra lateral; por debajo, un selector arriba de la pantalla. Entre 900 y 1250 px la tabla de actividades ocupa todo el ancho, porque junto a la barra lateral sus ocho indicadores solo caben desde 1250 px ([D-036](ai/decisions-log.md)). El proyecto mostrado es el que eligió el usuario mientras siga en la lista, o el primero. Un proyecto recién creado queda seleccionado mientras la lista se recarga, y uno eliminado desaparece de inmediato.
- `utils/`: `todayIsoDate`, la fecha local del botón "Hoy" ([D-028](ai/decisions-log.md)), y la lectura de los números que se escriben en es-CO ([subcasos de D-030 y D-031](ai/decisions-log.md)).

Las pruebas usan jest-expo y Testing Library. El umbral de cobertura del 80 % se aplica a todo `mobile/src`, salvo `test-support/`.

La librería de gráficas es react-native-gifted-charts. El spike la verificó en iOS, Android y en el render web ([D-012](ai/decisions-log.md)).
