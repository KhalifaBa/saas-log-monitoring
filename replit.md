# LOG_MONITOR

A production-quality SaaS log monitoring platform — real-time log aggregation, service health tracking, and subscription billing. Built as a portfolio project demonstrating full-stack engineering with modern tooling.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/log-monitor run dev` — run the frontend (port 20151)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts exec tsx src/seed-products.ts` — create Stripe products

## Stack

- **Monorepo**: pnpm workspaces, Node.js 24, TypeScript 5.9
- **API**: Express 5 + pino logging + WebSocket (ws)
- **Auth**: Clerk (JWT + Google OAuth, dark theme)
- **DB**: PostgreSQL + Drizzle ORM
- **Payments**: Stripe (Checkout + Billing Portal + Webhooks)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`, Orval codegen
- **Frontend**: React 19 + Vite 7 + TailwindCSS v4 + shadcn/ui + Recharts + wouter
- **Build**: esbuild (CJS bundle for API), Vite (frontend)

## Where things live

```
artifacts/
  api-server/        — Express 5 API (port 8080)
    src/
      app.ts         — Express app + Stripe webhook registration (BEFORE express.json)
      index.ts       — HTTP + WebSocket server bootstrap
      routes/        — health, services, logs, stats, demo, stripe
      lib/
        ws.ts        — WebSocket server + broadcastLog()
        quota.ts     — Plan quota enforcement (checkServiceQuota, checkLogQuota)
      stripeClient.ts — Stripe SDK singleton from env vars
      middlewares/   — requireAuth (Clerk), clerkProxyMiddleware
  log-monitor/       — React + Vite frontend (port 20151)
    src/
      pages/         — Landing, Dashboard, LogStream, Services, ServiceDetail, Demo, Settings
      components/    — AppLayout (sidebar), IntegrationSnippets, LevelBadge, shadcn/ui
      hooks/         — useLogStream (WebSocket), useSubscriptionStatus, usePlanLimits
lib/
  db/                — Drizzle ORM schema + client (@workspace/db)
  api-spec/          — OpenAPI spec + Orval codegen (@workspace/api-spec)
  api-zod/           — Generated Zod schemas (@workspace/api-zod)
  api-client-react/  — Generated React Query hooks (@workspace/api-client-react)
scripts/             — seed-products.ts (creates Stripe Pro product)
```

**DB schema source of truth**: `lib/db/src/schema/`  
**API contract source of truth**: `lib/api-spec/openapi.yaml`

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → React Query hooks + Zod schemas. Never hand-write fetch calls in the frontend for documented endpoints.
- **Webhook before `express.json()`**: Stripe webhooks need a raw Buffer; the route is registered at the top of `app.ts` before any body-parsing middleware.
- **Quota as a library**: `lib/quota.ts` is called in route handlers, not middleware, so each route can craft a specific 402 response with upgrade context.
- **Demo routes are unauthenticated**: `/api/demo/*` serves synthetic data so recruiters/visitors can experience the dashboard without signing up.
- **Clerk proxy**: Frontend and API share a single origin via the Replit reverse proxy. Clerk tokens are issued through the proxy path, not directly to Clerk CDN.

## Product

- **Landing page** — hero, features, pricing section, FAQ
- **Auth** — Clerk sign-in/sign-up (dark themed, Google OAuth)
- **Dashboard** — real-time stats cards, 24h area chart, recent error feed, WebSocket live updates
- **Log Stream** — filterable paginated log table with level/service/search/time filters
- **Services** — CRUD for monitored apps, usage quota display, upgrade prompts
- **Service Detail** — per-service stats, SDK integration snippets (cURL/Node/Python/Go)
- **Demo mode** — `/demo` — full dashboard with synthetic data, no auth required
- **Settings** — account info, usage meters, Starter vs Pro plan cards, Stripe Checkout/Portal
- **Quota enforcement** — hard 402 blocks on service creation and log ingestion when Starter limits are reached; graceful UI warnings at 80% usage

## Subscription plans

| | Starter | Pro |
|---|---|---|
| Services | 3 | Unlimited |
| Logs / month | 50,000 | Unlimited |
| Retention | 3 days | 90 days |
| Price | Free | $29/month |

## Required environment variables

| Key | Where set | Notes |
|---|---|---|
| `DATABASE_URL` | Auto (Replit DB) | Postgres connection string |
| `SESSION_SECRET` | Replit Secrets | Express session signing |
| `STRIPE_SECRET_KEY` | Replit Secrets | `sk_test_...` from Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | Replit Secrets | From Stripe CLI or dashboard |
| `VITE_CLERK_PUBLISHABLE_KEY` | Replit Env | Clerk publishable key |
| `VITE_STRIPE_MONTHLY_PRICE_ID` | Replit Env | `price_...` from seed script |

## Gotchas

- **Never run `pnpm dev` at the workspace root** — use `restart_workflow` or the individual filter commands.
- **After schema changes**, run `pnpm --filter @workspace/db run push` then restart the API workflow.
- **After codegen changes**, run `pnpm --filter @workspace/api-spec run codegen` — generated files are in `lib/api-zod/src/generated/` and `lib/api-client-react/src/generated/`.
- **Stripe webhook secret**: In dev, use the Stripe CLI (`stripe listen --forward-to localhost:8080/api/stripe/webhook`) and copy the signing secret it prints.
- **Stripe webhook route MUST be before `express.json()`** — see `app.ts`.

## User preferences

- Dark terminal aesthetic: slate-950 background, cyan-500 accent, monospace font for code
- TypeScript strict mode throughout — no `any` in production paths
- Zod validation on all API inputs and outputs
- Pino structured logging (never `console.log` in server code)

## Pointers

- See the `pnpm-workspace` skill for workspace structure and TypeScript setup
- See `lib/api-spec/openapi.yaml` for the full API contract
- Stripe test card: `4242 4242 4242 4242`, any future date, any CVC
