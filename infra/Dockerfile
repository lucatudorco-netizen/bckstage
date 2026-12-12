# syntax=docker/dockerfile:1
# One image per app, built from the repo root:  docker build -f infra/Dockerfile --target api .
# Node 24 on Debian bookworm (ffmpeg 5.1 with drawtext + DejaVu fonts for video text).
FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY packages/core/package.json packages/core/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

FROM deps AS source
COPY . .

# ---- api: Hono on :4000, runs TypeScript through tsx (also used for migrations/seed)
FROM source AS api
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core python3 ca-certificates && rm -rf /var/lib/apt/lists/*
# yt-dlp (zipapp, runs on python3) for archive.import: copies of the artist's own public videos.
ADD --chmod=755 https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp /usr/local/bin/yt-dlp
ENV NODE_ENV=production
EXPOSE 4000
CMD ["pnpm", "--filter", "@bckstage/api", "start"]

# ---- worker: pg-boss jobs + crons (ffmpeg for video tools)
FROM api AS worker
CMD ["pnpm", "--filter", "@bckstage/worker", "start"]

# ---- web: next build + next start on :3000
FROM source AS web-build
# Rewrites are baked at build time: /api/* goes to the api container.
ARG API_URL=http://api:4000
ENV API_URL=$API_URL NODE_ENV=production
RUN pnpm --filter @bckstage/web build

FROM web-build AS web
EXPOSE 3000
CMD ["pnpm", "--filter", "@bckstage/web", "start", "--port", "3000", "--hostname", "0.0.0.0"]
