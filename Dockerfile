# syntax=docker/dockerfile:1
FROM node:24-slim AS base
WORKDIR /app
RUN corepack enable

FROM base AS build
# better-sqlite3 compiles from source when no prebuilt binary matches.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
	&& rm -rf /var/lib/apt/lists/*
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# SvelteKit validates required env vars during the build as well; these placeholders are
# never inlined (none are `static`), the real values come from the runtime environment.
RUN ORIGIN=http://build.invalid BETTER_AUTH_SECRET=build-placeholder TMDB_TOKEN=build-placeholder \
	pnpm build && CI=true pnpm prune --prod

# Same base image as the build stage, so the native better-sqlite3 binary matches its glibc.
FROM base
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/app/data/app.db
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
RUN mkdir -p /app/data && chown node:node /app/data
USER node
VOLUME /app/data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
	CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "build"]
