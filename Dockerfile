# BirrStore (Storelink) — Northflank deploy image. BismiLLAH, 22 Rojab 1448 AH.
# Single Node server: serves the storefront frontend AND the API from the same
# process/host (the frontend NEVER deploys to a separate API host, and this app
# NEVER deploys to Cloudflare — see scripts/ensure-no-cf.mjs and README).
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json server.mjs ./
COPY src ./src
COPY scripts ./scripts
COPY vendor ./vendor
COPY public ./public
RUN find public -type f -name '*.html' -o -type f -name '*.js' | head -1 >/dev/null
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/api/healthz || exit 1
CMD ["node", "server.mjs"]
