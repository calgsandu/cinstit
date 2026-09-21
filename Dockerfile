FROM node:20-alpine AS base

# ── deps ──────────────────────────────────────────────────────────────────────
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.22.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ── builder ───────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.22.0 --activate
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# Build-time args for NEXT_PUBLIC_* — set these in Coolify's "Build Arguments"
# so they get inlined into the client bundle at build time.
ARG NEXT_PUBLIC_APP_URL=https://stub.app.local
ARG NEXT_PUBLIC_SITE_URL=https://stub.app.local
ARG NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=

# Promote ARGs to ENVs so Next.js can inline them at build time
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=$NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

# Server-only build stubs (real values injected at runtime via env vars).
# src/lib/server/auth.ts valideaza secretul la incarcarea modulului, iar
# `next build` evalueaza modulul cand colecteaza datele paginilor.
ENV BETTER_AUTH_SECRET=stub-auth-secret-32-chars-minimum
ENV APP_URL=https://stub.app.local
# src/lib/db/index.ts throws on a missing DATABASE_URL at module evaluation, and
# `next build` evaluates it while collecting page data. Pool connects lazily, so
# a stub is enough and keeps the real connection string out of the image layers.
ENV DATABASE_URL=postgres://stub:stub@stub.local:5432/stub

RUN pnpm build

# ── runner ────────────────────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Coolify executes the configured HTTP healthcheck from inside this image.
RUN apk add --no-cache curl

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
