# Build from the repository root: docker build -f services/projects-service/Dockerfile .
# The root context brings in packages/contracts, which the service imports (D-015).
ARG NODE_IMAGE=node:24.22.1-alpine

# 1. Compile the contracts package and the service with every dev dependency.
FROM ${NODE_IMAGE} AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY services/projects-service/package.json services/projects-service/
RUN npm ci --ignore-scripts --include-workspace-root \
      --workspace @evm-dashboard/contracts --workspace @evm-dashboard/projects-service
COPY packages/contracts packages/contracts
COPY services/projects-service services/projects-service
RUN npm run build --workspace @evm-dashboard/contracts \
 && npm run build --workspace @evm-dashboard/projects-service

# 2. Install only what the service needs at runtime.
FROM ${NODE_IMAGE} AS dependencies
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY services/projects-service/package.json services/projects-service/
RUN npm ci --ignore-scripts --omit=dev --workspace @evm-dashboard/projects-service

# 3. Runtime: compiled code and production dependencies, owned by root and run as "node".
FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencies /repo/node_modules node_modules
COPY --from=build /repo/packages/contracts/package.json packages/contracts/
COPY --from=build /repo/packages/contracts/dist packages/contracts/dist
COPY --from=build /repo/services/projects-service/package.json services/projects-service/
COPY --from=build /repo/services/projects-service/dist services/projects-service/dist
USER node
EXPOSE 3000
CMD ["node", "services/projects-service/dist/main.js"]
