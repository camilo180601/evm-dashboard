# EVM Dashboard

Herramienta interna para que los líderes de proyecto registren el avance de sus actividades y vean, en cada cambio, sus indicadores de Valor Ganado (Earned Value Management, estándar PMI): PV, EV, CV, SV, CPI, SPI, EAC y VAC, por actividad y consolidados por proyecto, con la interpretación de CPI y SPI (bajo o sobre presupuesto, adelantado o atrasado).

Prueba técnica para Trycore Colombia. El proceso de trabajo con IA está en [`AI_PROCESS.md`](AI_PROCESS.md).

## Arquitectura

```mermaid
flowchart LR
  app["App Expo<br/>(iOS, Android, web)"] -->|REST| ps["projects-service<br/>NestJS · API pública"]
  ps -->|Mongoose| db[("MongoDB")]
  ps -->|"REST POST /evm/calculations"| es["evm-service<br/>NestJS · sin estado"]
```

- **`projects-service`** es el único punto de entrada de la app. Guarda los proyectos en MongoDB, con sus actividades embebidas, valida las entradas y compone las respuestas.
- **`evm-service`** calcula los indicadores. No tiene estado ni base de datos, y su lógica es un dominio puro en TypeScript, sin NestJS ni MongoDB.
- Los indicadores no se guardan: se calculan en cada lectura. Si `evm-service` no responde, los indicadores responden 503 y el resto de la aplicación sigue funcionando.
- **`mobile`** es la app Expo (React Native), que también corre en el navegador. No calcula nada: muestra lo que devuelve el API.
- **`packages/contracts`** tiene los tipos compartidos; **`packages/reference-case`**, el caso de referencia que usan las pruebas.

El detalle, con el contrato entre servicios y las reglas de los casos borde, está en [`docs/architecture.md`](docs/architecture.md). Las decisiones y sus alternativas están en [`docs/ai/decisions-log.md`](docs/ai/decisions-log.md).

## Requisitos

- **Con Docker:** Docker con Compose v2 (`docker compose`). El mismo archivo funciona con Podman (`podman compose`).
- **Sin Docker:**
  - Node.js 20 o superior (se desarrolló con 24.22.1) y npm.
  - MongoDB 8 en `localhost:27017`, o solo el contenedor de MongoDB de este proyecto.
  - Para la app en un teléfono, Expo Go; para iOS o Android, Xcode o Android Studio con un simulador o emulador.

## Ejecución con Docker

```bash
cp .env.example .env    # opcional: sin .env se usan los valores por defecto
docker compose up --build
```

El primer build tarda unos minutos, porque instala las dependencias y compila la app web. Cuando los cuatro contenedores están sanos (`docker compose ps`), quedan disponibles:

| Qué | URL |
|---|---|
| Dashboard (app web) | http://localhost:8080 |
| API pública (`projects-service`) | http://localhost:3000 |
| Servicio de cálculo (`evm-service`) | http://localhost:3001 |
| MongoDB | `mongodb://localhost:27017/evm` |

La base de datos arranca con el caso de referencia cargado. Para ver sus indicadores:

```bash
curl http://localhost:3000/projects/6760f0c2a1b2c3d4e5f60718/indicators
```

Si un puerto del host está ocupado, cámbialo en `.env`. Si cambias `PROJECTS_SERVICE_PORT`, cambia también `EXPO_PUBLIC_API_URL`, y si cambias `WEB_PORT`, también `CORS_ORIGINS`.

Si se detiene solo el servicio de cálculo, el resto sigue funcionando: la app muestra «Indicadores no disponibles» y los indicadores responden 503 hasta que el servicio vuelve.

```bash
docker compose stop evm-service
docker compose start evm-service
```

## Ejecución sin Docker

Cada parte corre en su propia terminal. Los servicios no leen el archivo `.env`: sin variables, usan los valores por defecto de la [tabla de variables](#variables-de-entorno), que sirven para correr todo en la misma máquina.

```bash
npm install                    # instala todo y compila packages/contracts y packages/reference-case
docker compose up -d mongo     # o un MongoDB 8 propio en localhost:27017 (ver la sección siguiente)
```

**Servicios**, con recarga al guardar:

```bash
npm run start:dev -w @evm-dashboard/evm-service        # http://localhost:3001
npm run start:dev -w @evm-dashboard/projects-service   # http://localhost:3000
```

Para correrlos compilados: `npm run build` y después `npm start -w <servicio>`.

**App** con Expo:

```bash
cd mobile
npx expo start --web       # en el navegador, en http://localhost:8081
npx expo start             # menú de Expo: i abre el simulador de iOS, a el emulador de Android
```

La app llama a `EXPO_PUBLIC_API_URL`, que por defecto es `http://localhost:3000`. Esa URL sirve en el navegador y en el simulador de iOS. Para el emulador de Android, usa `http://10.0.2.2:3000`. En un teléfono con Expo Go, usa la IP de tu computador en la red local:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000 npx expo start
```

## Script de inicialización de la base de datos

[`scripts/mongo-init.js`](scripts/mongo-init.js) es un script de mongosh que:

1. crea la colección `projects` y el índice `newest_first` (`{ createdAt: -1, _id: -1 }`), que usa el listado de proyectos;
2. carga el caso de referencia de [`docs/evm/reference-case.md`](docs/evm/reference-case.md): el proyecto «Portal de clientes», con id `6760f0c2a1b2c3d4e5f60718`, y sus tres actividades.

Es idempotente: si se ejecuta de nuevo, no duplica nada.

- **Con Docker**, la imagen de MongoDB lo copia a `docker-entrypoint-initdb.d`, y mongo lo ejecuta una sola vez, cuando el volumen de datos está vacío. Para borrar los datos y volver a cargarlo:

  ```bash
  docker compose down -v && docker compose up --build
  ```

- **Con un MongoDB propio**, ejecútalo con mongosh:

  ```bash
  mongosh mongodb://localhost:27017/evm scripts/mongo-init.js
  ```

## Lint y pruebas

```bash
npm run lint        # ESLint y prettier --check en todo el repositorio
npm run format      # aplica Prettier
npm test            # pruebas de los tres workspaces
npm run test:cov    # pruebas con cobertura; fallan si la cobertura baja del 80 %
```

Para un solo workspace: `npm run test:cov -w @evm-dashboard/evm-service` (o `projects-service` o `mobile`).

- **`evm-service`:**
  - Pruebas unitarias del dominio EVM, con valores calculados a mano, incluidos todos los casos borde.
  - Pruebas de integración del endpoint con Supertest.
  - La cobertura se mide sobre `src/domain`.
- **`projects-service`:**
  - Pruebas de integración de cada endpoint contra un MongoDB en memoria (mongodb-memory-server) y un servidor HTTP que simula a `evm-service`.
  - La cobertura se mide sobre los servicios (`*.service.ts`).
  - La primera ejecución descarga el binario de MongoDB 8.0.40, así que necesita internet.
- **`mobile`:** pruebas de componentes y hooks con jest-expo y Testing Library.

Los hooks de git, que `npm install` instala con Husky, ejecutan `npm run lint` antes de cada commit y revisan el formato del mensaje.

## OpenAPI

| Servicio | Interfaz | JSON |
|---|---|---|
| `projects-service` | http://localhost:3000/api-docs | http://localhost:3000/api-docs-json |
| `evm-service` | http://localhost:3001/api-docs | http://localhost:3001/api-docs-json |

Cada endpoint documenta su descripción, los esquemas de petición y respuesta, y sus códigos de error.

## Variables de entorno

[`.env.example`](.env.example) tiene todas, con sus valores por defecto. `docker compose` lee `.env` solo; los servicios fuera de Docker leen las variables del entorno.

| Variable | Quién la usa | Por defecto | Para qué |
|---|---|---|---|
| `PROJECTS_SERVICE_PORT` | `projects-service` | `3000` | Puerto de la API pública; en Docker, el puerto del host |
| `MONGODB_URI` | `projects-service`, fuera de Docker | `mongodb://localhost:27017/evm` | Conexión a MongoDB |
| `EVM_SERVICE_URL` | `projects-service`, fuera de Docker | `http://localhost:3001` | Dirección de `evm-service` |
| `EVM_SERVICE_TIMEOUT_MS` | `projects-service` | `3000` | Espera máxima a `evm-service`; después, los indicadores responden 503. Debe ser un entero mayor que 0, o el servicio no arranca |
| `CORS_ORIGINS` | `projects-service` | `http://localhost:8081` (Expo) fuera de Docker; `http://localhost:8080` (app web) en Docker | Orígenes permitidos, separados por comas |
| `EVM_SERVICE_PORT` | `evm-service` | `3001` | Puerto del servicio de cálculo; en Docker, el puerto del host |
| `MONGO_PORT` | Docker | `27017` | Puerto de MongoDB en el host |
| `MONGODB_DATABASE` | Docker | `evm` | Nombre de la base de datos |
| `WEB_PORT` | Docker | `8080` | Puerto de la app web en el host |
| `EXPO_PUBLIC_API_URL` | `mobile` | `http://localhost:3000` | URL de la API pública. Expo la escribe en el bundle al compilar: después de cambiarla, vuelve a compilar |

## Documentación

- [`AI_PROCESS.md`](AI_PROCESS.md): cómo se usó la IA en el ejercicio.
- [`docs/architecture.md`](docs/architecture.md): arquitectura, API pública y contrato entre servicios.
- [`docs/evm/reference-case.md`](docs/evm/reference-case.md): caso de referencia con los resultados esperados.
- [`docs/ai/decisions-log.md`](docs/ai/decisions-log.md): decisiones, con sus opciones y la elección del candidato.
- [`docs/ai/open-questions.md`](docs/ai/open-questions.md): ambigüedades del enunciado.
- [`CHANGELOG.md`](CHANGELOG.md): cambios por versión.
