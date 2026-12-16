# Build from the repository root: docker build -f mobile/Dockerfile .
# The static web build of the app, served by nginx as a non-root user.
ARG NODE_IMAGE=node:24.22.1-alpine

FROM ${NODE_IMAGE} AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY mobile/package.json mobile/
RUN npm ci --ignore-scripts --include-workspace-root \
      --workspace @evm-dashboard/contracts --workspace @evm-dashboard/mobile
COPY packages/contracts packages/contracts
COPY mobile mobile
# Expo writes EXPO_PUBLIC_ variables into the bundle at build time: the URL the browser uses to
# reach projects-service.
ARG EXPO_PUBLIC_API_URL=http://localhost:3000
ENV EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL} EXPO_NO_TELEMETRY=1
RUN npm run build --workspace @evm-dashboard/contracts \
 && cd mobile && npx expo export --platform web --output-dir dist

FROM nginxinc/nginx-unprivileged:1.30.6-alpine AS runtime
COPY docker/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/mobile/dist /usr/share/nginx/html
EXPOSE 8080
