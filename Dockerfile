# Build on laptop/CI. The VPS only pulls and runs — no npm build on the server.
FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

FROM base AS builder
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
ENV NEXT_TELEMETRY_DISABLED=1
# Dummy URL for prisma generate during image build (never used for real data).
ENV DATABASE_URL="file:/tmp/trackr-build.db"
# Install with devDependencies so Next can build (tailwind, typescript, etc.).
RUN npm ci
COPY . .
ENV NODE_ENV=production
RUN npx prisma generate \
  && npm run build \
  && mkdir -p /tmp/keep \
  && cp -a node_modules/prisma /tmp/keep/prisma \
  && cp -a node_modules/@prisma /tmp/keep/@prisma \
  && npm prune --omit=dev \
  && rm -rf node_modules/prisma node_modules/@prisma \
  && cp -a /tmp/keep/prisma node_modules/prisma \
  && cp -a /tmp/keep/@prisma node_modules/@prisma \
  && ln -sfn ../prisma/build/index.js node_modules/.bin/prisma \
  && test -f node_modules/better-sqlite3/build/Release/better_sqlite3.node \
  && node node_modules/.bin/prisma --version

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV DATABASE_URL="file:/app/data/dev.db"

RUN apt-get update \
  && apt-get install -y --no-install-recommends tini \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /app/data \
  && chown -R 1000:1000 /app

COPY --from=builder --chown=1000:1000 /app/package.json /app/package-lock.json ./
COPY --from=builder --chown=1000:1000 /app/node_modules ./node_modules
COPY --from=builder --chown=1000:1000 /app/.next ./.next
COPY --from=builder --chown=1000:1000 /app/public ./public
COPY --from=builder --chown=1000:1000 /app/prisma ./prisma
COPY --from=builder --chown=1000:1000 /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=1000:1000 /app/scripts ./scripts
COPY --from=builder --chown=1000:1000 /app/next.config.ts ./next.config.ts
COPY --chown=1000:1000 docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER 1000:1000
EXPOSE 3000
VOLUME ["/app/data"]
ENTRYPOINT ["/usr/bin/tini", "--", "/entrypoint.sh"]
