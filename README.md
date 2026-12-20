# Sikshyastra v2

Multi-school management system for CTEVT-affiliated technical schools in Nepal.
Each school runs on its own subdomain: `<school>.sikshyastra.com`.

> **Branch note:** `v2` is a rebuild. The current production app (v1: Next.js + Express) lives on `main`
> and is not touched by this branch until cutover.

## Documents

| Read first | |
|---|---|
| [`docs/design/00-feature-scope.md`](docs/design/00-feature-scope.md) | What is built in each release, and every product decision (D1–D14) |
| [`docs/design/01-system-design.md`](docs/design/01-system-design.md) | Architecture, tenancy, auth, academic model, rules |
| [`docs/design/02-schema/`](docs/design/02-schema/) · [`02-er-diagram.md`](docs/design/02-er-diagram.md) | Database schema (DBML) and diagrams |
| [`docs/design/03-ui-screens-and-prompts.md`](docs/design/03-ui-screens-and-prompts.md) | Screen inventory; designs go in [`screens/`](screens/) |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Build plan; one commit per section |

## Stack

Next.js 16 (App Router, route handlers for the API) · React 19 · TypeScript (strict) · Mantine + Tabler icons ·
TanStack Query, Table and Virtual · Prisma 7 + PostgreSQL 17 · Vitest · Docker Compose on a VPS (app + worker + Postgres + Caddy) ·
Cloudflare R2 for files.

## Layout

```
app/            routes: (school) staff web, (portal) PWA, (auth), console, api
lib/server/     services, repositories, policies — server-only
lib/shared/     zod schemas, permission catalogue, enums (server + client)
lib/client/     query client, fetcher, feature hooks
components/     design system on Mantine
packages/       bs-calendar, grading
prisma/         schema and migrations
worker/         background jobs and scheduler
scripts/        seed, migrate-from-v1, ops
messages/       en.json, ne.json
test/           vitest
```

## Develop

```bash
npm install
cp .env.example .env.local   # fill SESSION_SECRET and ENCRYPTION_KEY: openssl rand -base64 32
npm run db:up        # optional: Postgres 17 on :54330 + S3 (SeaweedFS) on :8333 in Docker
                     # or point DATABASE_URL / TEST_DATABASE_URL at a native Postgres (test DB name must end in _test)
npm run db:migrate   # apply migrations
npm run db:seed:demo # local demo school: http://koshivalley.lvh.me:3000 (UI kit at /kit), sign in as admin / Koshi@2083
npm run dev          # http://lvh.me:3000 (site), console.lvh.me:3000, <slug>.lvh.me:3000
npm run worker:dev   # background jobs + scheduler
npm run typecheck
npm run lint
npm test
```

Node 24 or newer.
