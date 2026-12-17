# Build from the repository root: docker build -f docker/mongo/Dockerfile .
# The script is copied, not mounted, so it works the same with Docker and Podman (D-014).
FROM mongo:8.0.40
COPY scripts/mongo-init.js /docker-entrypoint-initdb.d/mongo-init.js
