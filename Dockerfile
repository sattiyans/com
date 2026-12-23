# syntax=docker/dockerfile:1
# sattiyans.com as it runs on our server. Built by server/deploy.sh in the sinema repository.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Changes whenever the env file does, so the build below never reuses pages made with old settings.
ARG ENV_HASH=
ARG APP_VERSION=
ENV ASTRO_TELEMETRY_DISABLED=1
# The mount keeps the settings out of the image.
RUN --mount=type=secret,id=env,required=true \
    node -e 'process.loadEnvFile("/run/secrets/env"); process.exit(require("child_process").spawnSync("npm", ["run", "build"], { stdio: "inherit" }).status ?? 1)'
RUN npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --chown=node:node --from=build /app ./
USER node
EXPOSE 3000
CMD ["node", "--env-file=/run/app.env", "dist/server/entry.mjs"]
