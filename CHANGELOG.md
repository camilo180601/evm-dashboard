# Changelog

Todos los cambios relevantes del proyecto. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones siguen [Semantic Versioning](https://semver.org/lang/es/).

## [1.0.1] — 2026-12-16

Versión de documentación: no cambia el código ni el comportamiento de los servicios ni de la app.

### Cambiado

- `AI_PROCESS.md` completa el registro de prompts hasta el cierre de la entrega: los mensajes del chat de Claude que faltaban y los prompts de Claude Code que se registraron después del release 1.0.0.

## [1.0.0] — 2026-12-16

Primera versión: dashboard de Valor Ganado (EVM) con dos servicios NestJS, MongoDB y una app Expo que corre en iOS, Android y web.

### Agregado

- **Cálculo EVM** (`evm-service`, PR #2 y #3): PV, EV, CV, SV, CPI, SPI, EAC y VAC por actividad y consolidados por proyecto, en un dominio puro sin NestJS ni MongoDB, expuesto en `POST /evm/calculations`.
  - Interpretación de CPI y SPI en español, con un estado (`status`) y su texto (`label`).
  - Indicadores que no se pueden calcular como `null`, con una causa (`reason`) y su texto (`reasonLabel`), nunca `Infinity` ni `NaN` (D-006, D-034).
  - Redondeo a 2 decimales una sola vez, al final. El estado y si un indicador está definido se deciden sobre el valor redondeado (D-007, D-008, D-033).
  - EAC del proyecto como ΣBAC / CPI del proyecto (D-009).
- **API pública** (`projects-service`, PR #4 a #6, #8 y #9): CRUD de proyectos y de sus actividades embebidas, y `GET /projects/:projectId/indicators`, que calcula los indicadores con `evm-service` en cada lectura (D-010, D-018).
  - Validación con mensajes en español y un mapa `errors` por campo (D-005, D-031).
  - 400 para ids malformados (D-020), 503 si `evm-service` no responde y 500 si responde fuera del contrato (D-021, D-022).
- **App** (`mobile`, PR #7 y #10 a #12): una pantalla adaptable con la lista de proyectos, el panel consolidado con el estado de costo y de cronograma, la tabla de actividades y una gráfica de PV, EV y AC por actividad.
- **Docker** (PR #13): `docker compose up --build` levanta MongoDB, los dos servicios y la app web. El script de inicio crea los índices y carga el caso de referencia (D-011, D-014).
- **OpenAPI** en `/api-docs` de cada servicio, con descripción, esquemas y códigos de error de cada endpoint.
- **Calidad:** ESLint y Prettier, cobertura mínima del 80 % aplicada en Jest, pruebas de integración por endpoint con Supertest y mongodb-memory-server, y hooks de git para el lint y el formato de los mensajes de commit (D-037).

### Cambiado tras la revisión como evaluador (PR #14 a #17)

- La tabla de actividades tiene dos pestañas, "Indicadores" y "Datos", y muestra los ocho indicadores por actividad. En el teléfono, cada tarjeta los muestra en una grilla (D-032). La barra lateral aparece desde 1250 px (D-036).
- Los textos de interpretación vienen todos del API; la app no tiene textos propios (D-034).
- Los 404, 500 y 503 de `projects-service` responden en español, y los errores inesperados usan el formato estándar (D-019, D-031).
- El caso de referencia de las pruebas vive en un solo lugar, `packages/reference-case` (D-035).
- `EVM_SERVICE_TIMEOUT_MS` se valida al arrancar.
- La documentación se actualizó con las decisiones tomadas.

### Limitaciones conocidas

- Ninguna prueba ejercita los dos servicios reales juntos; las de `projects-service` usan un servidor HTTP que simula a `evm-service`.
- No hay pipeline de CI/CD.
- El 400 de un cuerpo que no es JSON válido y el 404 de una ruta inexistente los genera NestJS y siguen en inglés.

[1.0.1]: https://github.com/camilo180601/evm-dashboard/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/camilo180601/evm-dashboard/releases/tag/v1.0.0
