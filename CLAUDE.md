# CLAUDE.md — Prueba técnica Trycore: dashboard de Valor Ganado (EVM)

## Contexto

Prueba técnica para el cargo de Ingeniero de Desarrollo en Trycore Colombia. Se construye una herramienta interna para que los líderes de proyecto registren el avance de sus actividades y vean en tiempo real los indicadores de Valor Ganado (Earned Value Management, estándar PMI), por actividad y consolidados por proyecto.

El enunciado completo está en `docs/challenge.pdf` (fuera de git). Si este archivo y el enunciado se contradicen, manda el enunciado.

**Cómo se evalúa:** el video y `AI_PROCESS.md` pesan más que el código. Trycore quiere ver a alguien que usa la IA para pensar mejor, no para evitar pensar. Tu papel es ayudarme a razonar y a ejecutar; las decisiones las tomo yo.

## Reglas de colaboración (obligatorias)

1. **Plan antes de código.** Ante cualquier cambio no trivial, presenta un plan corto y espera mi aprobación.
2. **Opciones, no decisiones.** Cuando haya más de una alternativa válida (arquitectura, modelo de datos, casos borde, librerías, convenciones), presenta 2 o 3 opciones con sus trade-offs y tu recomendación, y espera a que yo decida. Regístralo en `docs/ai/decisions-log.md` con este formato:

   ```markdown
   ## D-00N — <tema> (AAAA-MM-DD)
   - **Contexto:** …
   - **Opciones:** A) … B) … C) …
   - **Recomendación de Claude:** … porque …
   - **Decisión del candidato:** pendiente
   ```

   Cuando yo decida, reemplaza "pendiente" con mi decisión y mi razón **copiadas textualmente** de mi mensaje. No las parafrasees.
3. **Explica el porqué.** Estoy aprendiendo EVM durante el ejercicio. Cuando implementes un indicador, di qué significa en el dominio y no solo cómo se calcula.
4. **Di cuando no estés seguro.** Si dudas de una fórmula, una interpretación o la API de una librería, dilo de forma explícita en lugar de suponer. Distingue el estándar PMI de tus propias convenciones.
5. **No escribas por mí las partes personales de `AI_PROCESS.md`:** cómo aprendí EVM, las decisiones en las que no seguí tu sugerencia, cómo verifiqué que los cálculos son correctos, la decisión de arquitectura propia y la reflexión final. "Cómo verifiqué los cálculos" va en su propia sección, separada de las decisiones en las que no seguí tu sugerencia, aunque el enunciado las liste en el mismo punto. Puedes armar la estructura y las secciones factuales.
6. **No edites `docs/ai/prompts-log.md`.** Un hook lo genera con mis prompts textuales.

## Stack obligatorio

- **Backend:** Node.js + NestJS + TypeScript (modo estricto). API REST con enfoque de microservicios.
- **Base de datos:** MongoDB (Mongoose).
- **Frontend:** React Native con Expo, que también corra en web para la demo.
- **Pruebas:** Jest; Supertest y mongodb-memory-server para las de integración.
- **Deseables, en este orden de prioridad:** OpenAPI en `/api-docs` o `/swagger-ui` → Docker y docker-compose → pipeline CI/CD en Azure DevOps o Jenkins con secretos en HashiCorp Vault. No empieces un deseable mientras falte algo obligatorio. Jira, que el enunciado también valora, se descartó (D-013 en `docs/ai/decisions-log.md`).
- **Contenedores:** la documentación y los scripts usan `docker compose`, que es lo que ejecutará Trycore. El mismo `docker-compose.yml` debe funcionar sin cambios con `podman compose`, que es lo que uso en local.

## Dominio EVM (especificación del enunciado)

Datos de entrada por actividad: nombre, BAC (presupuesto total planificado), % de avance planificado a la fecha de corte, % de avance real completado y AC (costo real incurrido).

| Indicador | Fórmula |
|---|---|
| PV — Planned Value | % planificado × BAC |
| EV — Earned Value | % completado × BAC |
| CV — Cost Variance | EV − AC |
| SV — Schedule Variance | EV − PV |
| CPI — Cost Performance Index | EV / AC |
| SPI — Schedule Performance Index | EV / PV |
| EAC — Estimate at Completion | BAC / CPI |
| VAC — Variance at Completion | BAC − EAC |

- Se calculan por actividad y de forma consolidada por proyecto.
- El API retorna la interpretación de CPI y SPI. CPI > 1: eficiencia en costos (bajo presupuesto); CPI < 1: se gasta más de lo que se avanza (sobre presupuesto). SPI sigue la misma lógica sobre el cronograma (adelantado o atrasado).
- **Los casos borde son decisiones de dominio:** AC = 0, PV = 0, EV = 0 con AC > 0, avance real 0, proyecto sin actividades, índice exactamente igual a 1, redondeo y precisión decimal. No los resuelvas por tu cuenta; aplica la regla 2.
- `docs/evm/reference-case.md` contiene el caso de referencia, calculado por Claude y verificado por Claude ejecutando el cálculo en Node. Es la fuente de verdad para los tests y la demo.

## Estándares de código

- **Cero code smells:** nada de código comentado, variables o imports sin usar, ni números o strings mágicos (usa constantes o enums con nombre). Nombres descriptivos en inglés.
- La lógica de negocio no vive en los controladores. El cálculo EVM es dominio puro, sin dependencias de NestJS ni de MongoDB.
- Cada función hace una sola cosa. Si un bloque de lógica se repite más de dos veces, se abstrae.
- La lógica EVM no se duplica en el frontend.
- Lint y formato deben pasar antes de cada commit. La configuración del linter va en el repositorio.
- **Pruebas unitarias:** cobertura de al menos 80 % sobre la capa de negocio, aplicada como `coverageThreshold` en Jest (no basta con reportarla). Cada test verifica valores concretos calculados a mano, incluidos los casos borde; nunca solo que la función "retorne algo".
- **Pruebas de integración:** al menos una por endpoint que valide el contrato de respuesta (status, forma y valores).
- **OpenAPI:** cada endpoint con descripción, esquemas de request y response, y los códigos de error posibles.

## Gitflow estricto (el historial es parte de la entrega)

- `main` es producción y `develop` es integración. Nunca hagas commits directos a ninguna de las dos.
- Una rama `feature/<nombre-descriptivo>` por funcionalidad, creada desde `develop`.
- Cada feature entra a `develop` por Pull Request (`gh pr create --base develop`), con una descripción de qué cambia y por qué. **No hagas merge sin mi aprobación explícita.** Usa merge commit, no squash, para que el flujo se vea en el historial.
- Al menos una rama `release/x.y.z` desde `develop`, con PR a `main`, tag `vx.y.z` y back-merge a `develop`.
- Commits pequeños y atómicos, en inglés, en imperativo, con mayúscula inicial y sin punto final. Ejemplos: `Add EVM calculation service`, `Fix CPI edge case when AC is zero`. Prohibidos: `fix`, `cambios`, `wip`, `update`, `changes`.
- Nunca uses `git push --force` ni reescribas historial ya publicado.
- Nada de secretos en el repositorio: `.env.example` sí, `.env` no.

## Mapa de documentación

- `docs/challenge.pdf`: enunciado (en `.gitignore`, no se publica).
- `docs/evm/reference-case.md`: caso de referencia calculado y verificado por Claude.
- `docs/evm/learning-notes.md`: explicación de EVM generada por IA (no es redacción mía).
- `docs/architecture.md`: arquitectura decidida, con diagrama.
- `docs/ai/open-questions.md`: ambigüedades del enunciado, con la recomendación de preguntarlas a Trycore o decidirlas en la Fase 1.
- `docs/ai/prompts-log.md`: registro automático de mis prompts (no editar).
- `docs/ai/decisions-log.md`: decisiones con opciones, tu recomendación y mi elección.
- `README.md` y `AI_PROCESS.md` en la raíz.