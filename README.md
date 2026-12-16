# EVM Dashboard

Herramienta interna para registrar el avance de las actividades de un proyecto y ver sus indicadores de Valor Ganado (EVM, estándar PMI), por actividad y consolidados por proyecto.

> Este README es provisional: por ahora solo explica cómo levantar el proyecto con Docker. La arquitectura está en [`docs/architecture.md`](docs/architecture.md).

## Levantar el proyecto con Docker

Requisitos: Docker con Compose v2 (`docker compose`). También funciona con Podman (`podman compose`), con el mismo archivo.

```bash
cp .env.example .env    # opcional: sin .env se usan los valores por defecto
docker compose up --build
```

El primer build tarda unos minutos, porque instala las dependencias y compila la app web. Cuando los cuatro contenedores están sanos (`docker compose ps`), quedan disponibles:

| Qué | URL |
|---|---|
| Dashboard (app web) | http://localhost:8080 |
| API pública (`projects-service`) | http://localhost:3000, con OpenAPI en http://localhost:3000/api-docs |
| Servicio de cálculo (`evm-service`) | http://localhost:3001, con OpenAPI en http://localhost:3001/api-docs |
| MongoDB | `mongodb://localhost:27017/evm` |

En el primer arranque, `scripts/mongo-init.js` crea la colección y sus índices, y carga el caso de referencia de [`docs/evm/reference-case.md`](docs/evm/reference-case.md): el proyecto «Portal de clientes» con sus tres actividades. Para ver sus indicadores:

```bash
curl http://localhost:3000/projects/6760f0c2a1b2c3d4e5f60718/indicators
```

Si un puerto del host está ocupado, cámbialo en `.env`. Si cambias `PROJECTS_SERVICE_PORT`, cambia también `EXPO_PUBLIC_API_URL`, y si cambias `WEB_PORT`, también `CORS_ORIGINS`.

### Indicadores no disponibles

Si se detiene solo el servicio de cálculo, el resto sigue funcionando: la app muestra «Indicadores no disponibles» y los indicadores responden 503 hasta que el servicio vuelve.

```bash
docker compose stop evm-service
docker compose start evm-service
```

### Empezar de cero

El script de inicio solo corre con el volumen de la base de datos vacío. Para borrar los datos y volver a cargar el caso de referencia:

```bash
docker compose down -v && docker compose up --build
```
