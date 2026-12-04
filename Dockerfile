# syntax=docker/dockerfile:1
# Production image: public website, AI Advisor API, knowledge base and the
# administration portal (server mode). Secrets are supplied at runtime by the
# hosting platform; none are baked into the image.

ARG NODE_IMAGE=node:22-bookworm-slim

# ---- Dependencies -----------------------------------------------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- Build ------------------------------------------------------------------
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Read when pages are pre-rendered (search indexing and canonical URL).
ARG SITE_URL=""
ARG SITE_INDEXABLE="false"
ENV SITE_URL=${SITE_URL} SITE_INDEXABLE=${SITE_INDEXABLE}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build && rm -rf .next/cache

# ---- Runtime ----------------------------------------------------------------
FROM ${NODE_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
# OCR for scanned PDFs (English and Arabic), and a minimal init process.
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng tesseract-ocr-ara poppler-utils ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --chown=node:node package.json package-lock.json next.config.ts tsconfig.json ./
COPY --chown=node:node public ./public
# Source and scripts are kept for the knowledge base command-line tools
# (npm run kb:create-user, kb:reset-mfa, kb:regression, kb:worker).
COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts
RUN mkdir -p .data .cache && chown node:node .data .cache
USER node
EXPOSE 3000
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]
