# Build stage: needs devDependencies (TypeScript, Vite).
FROM node:24-slim AS build
WORKDIR /app
# Manifests first, so dependency layers are reused until they change.
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci
COPY client client
COPY server server
RUN npm run build

# Runtime stage: production server dependencies plus both builds. The client
# is static files by now, so its packages aren't installed.
FROM node:24-slim
ENV NODE_ENV=production
# index.ts resolves client/dist relative to server/dist, so keep the repo layout.
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci --omit=dev --workspace=server
COPY --from=build /app/client/dist client/dist
COPY --from=build /app/server/dist server/dist
USER node
CMD ["node", "server/dist/index.js"]
