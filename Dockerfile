FROM node:20-alpine AS base

# ── deps ──────────────────────────────────────────────────────────────────────
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
RUN corepack enable pnpm
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ── builder ───────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app
RUN corepack enable pnpm
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# Build-time env stubs (real values are injected at runtime via env vars)
# next.config.ts reads some env vars at build time for CSP/image origins —
# set non-empty stubs so the build doesn't crash on missing optional vars.
ENV NEON_AUTH_BASE_URL=https://stub.neon-auth.local
ENV NEON_AUTH_COOKIE_SECRET=stub-cookie-secret-32-chars-minimum
ENV APP_URL=https://stub.app.local
ENV NEXT_PUBLIC_APP_URL=https://stub.app.local
ENV NEXT_PUBLIC_SITE_URL=https://stub.app.local

RUN pnpm build

# ── runner ────────────────────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
