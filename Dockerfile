# ==============================================================================
# SuperAgente Financeiro (BR & US) — Multi-Stage Dockerfile (Dev, Test & Prod)
# ==============================================================================

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# 1. Dependencies stage
FROM base AS deps
COPY package.json ./
RUN npm install --no-audit --no-fund

# 2. Test & Quality Gates stage (used by `docker compose run --rm test`)
FROM deps AS test
COPY tsconfig.json vitest.config.ts next.config.ts ./
COPY src ./src
COPY data ./data
COPY rag ./rag
COPY tests ./tests
CMD ["npm", "test"]

# 3. Builder stage
FROM deps AS builder
COPY tsconfig.json next.config.ts ./
COPY src ./src
COPY data ./data
COPY rag ./rag
RUN npm run build

# 4. Production / Local Container Runner stage
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/data ./data
COPY --from=builder /app/rag ./rag

EXPOSE 3000
CMD ["node", "server.js"]
