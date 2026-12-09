# NexaMart

NexaMart is a full-stack electronics storefront demo for phones, computers, audio, wearables, gaming, and accessories. It contains a Next.js storefront, an Express/TypeScript REST API, a PostgreSQL/Prisma schema and seed, simulated payment and discounts, customer accounts, an admin workspace, automated unit tests, and Docker configuration.

> **Payment notice:** Checkout is a demonstration only. No real payments are processed, card details are not requested, and the sample QR is decorative and cannot be used to pay.

## Features

- Responsive Indian marketplace home page, catalog search/filter/sort, product details and selectable color/size variants.
- Persisted guest bag and wishlist, coupons, authenticated checkout quotes, order history, and order detail/tracking.
- 33 electronics products across seven departments, with a different local product photo for every listing. Photo credits are in `frontend/public/images/products/ATTRIBUTION.md` and `frontend/public/images/products/catalog/ATTRIBUTION.md`. Photos are representative catalog photography, not manufacturer-endorsed product shots.
- Eight clearly labelled demo reviews per product, aggregate ratings, verified-purchase review submission after delivery, helpful votes/moderation, and account-backed wishlists.
- Customer registration/login with bcrypt password hashing, password recovery with development-only reset links when email is unavailable, saved profile/address management, and signed HTTP-only session cookies (Bearer tokens are also accepted by the API).
- Server-calculated coupon/payment discounts in integer paise, displayed in INR.
- Simulated UPI providers, card-network previews, net banking, cash on delivery, and idempotency-key handling. No card data is collected; the demo UPI QR is non-scannable.
- Saved delivery addresses at checkout and street/address suggestions that prefill the city and postal code.
- Conditional inventory decrement, PostgreSQL serializable checkout transaction, immutable order item snapshots, and inventory restoration on permitted cancellation.
- Admin overview, product deactivation/creation, stock updates, state-machine order management, and customer/order summaries.
- Seven active electronics departments, unique product photos, SKU/slug variants, persistent stock, sample review entries, and repeatable catalog seeding.
- Product photography is stored locally under `frontend/public/images/products/`; separate SVG illustrations are used for department artwork and missing-image fallbacks.
- OpenAPI/Swagger UI at `/api/docs` and JSON at `/api/docs.json`.

## Technology

| Area | Stack |
| --- | --- |
| Storefront | Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, Zustand |
| API | Node.js, Express, TypeScript, Zod, JWT, bcryptjs, Helmet, CORS, rate limiting |
| Data | PostgreSQL, Prisma ORM, SQL migration, repeatable Prisma seed |
| Verification | Vitest, Supertest |
| Deployment | Dockerfiles, Docker Compose; Vercel + Render/Railway + Neon/Supabase guidance |

## Repository layout

```text
backend/       Express API, Prisma schema/migration/seed, tests, Dockerfile
frontend/      Next.js app, reusable UI, cart/wishlist store, local product art and photos
docs/          Architecture and operational notes
screenshots/   Screenshot index (actual captures are pending verification)
scripts/       Local SVG asset generator
docker-compose.yml
```

## Requirements

- Node.js 22 or newer and npm.
- PostgreSQL 15 or newer, or Docker Desktop with Compose for the bundled local stack.
- Git.

The storefront loads categories, products, reviews, wishlist items, orders, and account data from the API. Start PostgreSQL, apply migrations, and seed the catalog before browsing; API or database failures are shown instead of being hidden by a frontend product fallback.

## Local development

### 1. Configure PostgreSQL and environment

Create an empty database named `nexamart`, then create the backend environment file from its example. The backend and frontend load their own environment files.

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

Set DATABASE_URL in backend/.env to the runtime PostgreSQL URL, DIRECT_URL to the direct PostgreSQL URL used by Prisma migrations, and replace JWT_SECRET with a long random value. For local development, both database URLs can point to the same local PostgreSQL instance. API_PROXY_URL is the server-side destination for the storefront's `/api` proxy; the example `http://localhost:4000/api` assumes Next.js and the API share a network namespace. If the storefront is accessed over a LAN or the services run in separate environments, set this to an API host/IP reachable from the Next.js process and restart the storefront. NEXT_PUBLIC_ADDRESS_SEARCH_URL may point to a Photon-compatible address suggestion service; if the service is unavailable, customers can still enter addresses manually.

### 2. Install, migrate, seed

```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
```

`migrate deploy` applies the checked-in schema migrations, including product galleries, reviews, wishlists, reset tokens and saved addresses. The seed reconciles the 33-product electronics catalog and explicitly labelled sample reviews, keeps one distinct photo on each seeded product, preserves inventory and coupon usage, and deactivates the retired seeded fashion, bag, and kitchen products. It does not delete customer accounts or order records. Demo users, coupons and sample orders are created only outside production.

### 3. Start the API and storefront

In one terminal:

```powershell
cd backend
npm run dev
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. API health is `http://localhost:4000/health`; interactive Swagger is `http://localhost:4000/api/docs`.

### 4. Demo users

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@nexamart.dev` | `AdminPass123!` |
| Customer | `customer@nexamart.dev` | `CustomerPass123!` |

These are development-only credentials created by the seed. Change or remove them before exposing any deployment. The seed intentionally restores the demo accounts' demo passwords on each run.

## Docker Compose

Copy the root `.env.example` to `.env` if you want to configure Compose overrides, and replace the example `JWT_SECRET` and `POSTGRES_PASSWORD` before using a non-local deployment. The Compose defaults are for a local development machine only.

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f
```

On this Windows installation, add Docker's helper directory to the current PowerShell session's `PATH` before running Compose. Start Docker Desktop first and wait until its engine is running:

```powershell
wsl --update
$dockerDir = 'C:\Program Files\Docker\Docker\resources\bin'
$env:Path = "$dockerDir;$env:Path"
& "$dockerDir\docker.exe" compose up --build -d
& "$dockerDir\docker.exe" compose ps
```

Open the storefront at `http://localhost:3000` and the API at `http://localhost:4000`. The backend waits for PostgreSQL health, applies checked-in migrations at startup, and runs the repeatable demo seed when `SEED_ON_START=true` (the Compose development default). PostgreSQL data is stored in the `nexamart_pg` named volume. `docker compose down` stops the stack; `docker compose down -v` also deletes its local database volume. The application images run as a non-root user.

The Compose database is exposed on host port `5433` so it can run alongside a local PostgreSQL server using `5432`. In pgAdmin, register a server with host `127.0.0.1`, port `5433`, maintenance database `nexamart`, username `nexamart`, and the `POSTGRES_PASSWORD` from the root `.env` (default: `nexamart_dev`).

On Windows Home, Docker Desktop needs WSL 2. If WSL is missing, run these commands in PowerShell as Administrator, restart Windows, then run `wsl --update` and start Docker Desktop:

```powershell
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
```

## Coupons and checkout

The seeded coupon examples are `WELCOME10` (10%, up to ₹2,500; ₹2,000 minimum), `MEGA20` (20%, up to ₹5,000; ₹10,000 minimum), and `FLAT15` (₹1,500 off; ₹6,000 minimum). `EXPIRED50` and `SOLDOUT99` are negative examples. Checkout quotes are calculated from the authenticated database cart, not from browser-provided prices or discount totals.

The API discount implementation currently applies:

- HDFC or ICICI credit: 10%, up to ₹2,500, on subtotals of ₹5,000 or more.
- Other eligible credit cards: 5%, up to ₹1,500, at the same ₹5,000 subtotal threshold.
- Eligible debit cards: 5%, up to ₹1,000, on ₹4,000 or more.
- UPI: ₹300 off on ₹3,000 or more.
- Coupons can stack with the eligible payment offer. Shipping is free from ₹5,000; otherwise it is ₹59. COD has no separate fee.

These are simulations. UPI identifiers, test card details, and the selected success/decline outcome do not contact a financial institution. The server receives the method, network, selected simulated outcome, coupon code, shipping details, and an `Idempotency-Key`; it does not receive full card numbers or CVVs.

## API overview

All routes use JSON. Errors follow `{ "error": { "code", "message", "details" } }`.

| Area | Routes |
| --- | --- |
| Health | `GET /health`, `GET /api/health` |
| Authentication | Register/login/logout, `GET/PATCH /api/auth/me`, password change, development-only password reset request and password reset |
| Saved addresses | `GET/POST /api/account/addresses`, set a default address, delete an address (authenticated) |
| Catalog | `GET /api/categories`, `GET /api/products`, suggestions, `GET /api/products/:slug`, product image galleries |
| Reviews | Product review list/create, review edit/delete, helpful voting; admin moderation |
| Wishlist | `GET /api/wishlist`, `POST/DELETE /api/wishlist/:slug` |
| Customer cart | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `POST /api/cart/merge` |
| Checkout/coupons | `POST /api/checkout/quote`, `POST /api/orders/checkout`, `POST /api/coupons/validate`, `GET /api/coupons/available` |
| Customer orders | `GET /api/orders`, `GET /api/orders/:id` |
| Admin | `GET /api/admin/overview`, protected `GET /api/admin/catalog-health`, products/inventory/orders/customers routes under `/api/admin` |
| API docs | `GET /api/docs`, `GET /api/docs.json` |

Cookie-authenticated browser calls require credentials; API clients may use `Authorization: Bearer <token>`. Checkout requires `Idempotency-Key`. Admin API routes check the user role server-side.

## Testing and build

```bash
cd backend
npm install
npx prisma generate
npm run build
npm test

cd ../frontend
npm install
npm run build
```

Backend unit coverage includes discount thresholds/caps/stacking, order-transition rules, and authentication/role middleware. End-to-end inventory concurrency and database idempotency exercise require a reachable PostgreSQL instance and still need to be executed against the assessment test database before claiming those acceptance checks have passed. No test count is claimed here until the commands have been run in a provisioned environment.

## Deployment outline

### Render full-stack Blueprint

The root `render.yaml` describes the API and storefront in Singapore. It does not create or modify a database. Set `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET` as protected Render variables; this lets the API use the Neon database you choose without changing `stacklab-db`. The API applies checked-in migrations at startup, seeds an empty catalog, and exposes `/health`; the storefront proxies `/api` to the API service through a runtime route.

The Render Blueprint sets the storefront's `API_PROXY_URL` from the API service's `RENDER_EXTERNAL_URL`; the Next.js route adds `/api` when needed. For Vercel or another host, set `API_PROXY_URL` to the API origin (or its `/api` URL). Production browser requests use the same-origin `/api` route so session cookies stay first-party; set `NEXT_PUBLIC_API_URL=/api` in the Vercel storefront project as documented below.

The Blueprint uses Render's **Free** web-service plans. Free web services can sleep while idle, which may delay the first request after inactivity.

The API applies migrations before starting. If migration deployment fails, the startup script compares the database schema with the checked-in Prisma schema and records migration history as applied only when they match exactly (for example, when baselining an existing schema). Otherwise startup stops without resetting the database or using that baseline fallback. Review the target database and migration state before changing migration history. Do not reset a database that contains data to work around `P3005`.

For this Prisma client, set both `DATABASE_URL` and `DIRECT_URL` to Neon's direct connection URL. Keep them as protected Render environment variables; do not commit credentials. Also set `NODE_ENV=production`, `JWT_SECRET` (at least 32 random characters), `FRONTEND_URL` (the storefront's exact HTTPS origin), and `SEED_ON_START=if-empty`, then redeploy.

1. **Database:** create or select the intended managed PostgreSQL database. For this Prisma client on Neon, use Neon's direct connection URL in both `DATABASE_URL` and `DIRECT_URL`; keep both protected. A pooled runtime URL requires adding and configuring Neon's Prisma driver adapter.
2. **API:** deploy `backend/` on Render or Railway using its Dockerfile or Node service. Set `DATABASE_URL` to the runtime PostgreSQL URL and `DIRECT_URL` to the direct URL Prisma uses for migrations. Also configure a unique random `JWT_SECRET`, `PORT`, `FRONTEND_URL`, and `NODE_ENV=production`. `SEED_ON_START=if-empty` initializes an empty catalog or syncs the seeded electronics names, photos, and active departments when they change. It deactivates only the retired seeded products and preserves inventory, customer accounts, coupons, and user-created orders. In production it skips demo accounts, demo coupons, and historical sample orders.
   - **If hosting the API on Vercel:** create a separate Vercel project with **Root Directory** set to `backend`. Set `DATABASE_URL` and `DIRECT_URL` to the managed PostgreSQL connection string (never `localhost`), `JWT_SECRET` to a random value of at least 32 characters, and `FRONTEND_URL` to the exact deployed storefront origin (for example `https://your-storefront.vercel.app`). Vercel sets `NODE_ENV=production` automatically. Use the default install/build settings; the build generates Prisma Client. Apply migrations and seed the remote database separately before using catalog and checkout routes. After deployment, verify `https://<api-domain>/health` and `https://<api-domain>/api/categories`.
3. **Storefront:** import `frontend/` into Vercel. Set `NEXT_PUBLIC_API_URL=/api` and `API_PROXY_URL=https://<your-api-host>` (or the API's `/api` URL) in the runtime environment. The runtime API route proxies same-origin browser calls to the API so the HTTP-only session cookie remains first-party. Configure the deployed API origin as the destination; do not use `localhost` for a deployed build.
4. **Production catalog verification:** after deployment and seeding, set `API_BASE_URL=https://<your-api-host>/api`, `STOREFRONT_URL=https://<your-storefront-host>`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, then run `npm run verify:catalog` from `backend/`. It checks the live category counts, unique product slugs and SKUs, image responses, and the authenticated catalog-health endpoint without changing data. Alternatively, sign in through the API and pass `ADMIN_BEARER_TOKEN`.
5. **CORS/cookies:** set the API `FRONTEND_URL` to the exact deployed frontend origin, including scheme. Use HTTPS for both. With the same-origin storefront rewrite, browser calls and cookies remain on the storefront origin.
6. **Health check:** configure provider health checks to `GET /health`.

Never deploy the demo credentials, local database password, or sample JWT secret. The current HTTP-only cookie is `SameSite=Lax`; a cross-site frontend/API production arrangement may require a reviewed `SameSite=None; Secure` configuration plus CSRF controls.

Vercel's `FUNCTION_INVOCATION_FAILED` screen is a generic runtime failure page. Check the failed deployment's **Runtime Logs** for the exception. Missing production `DATABASE_URL` or `JWT_SECRET`, an unreachable/incorrect database URL, and a Vercel project rooted at the repository instead of `backend/` are the first deployment settings to verify.

## Verification status and known limitations

- The repository was created in an empty workspace; no previous application features were present to preserve.
- Frontend production build and API build/unit tests were run during implementation. Database-backed integration cases were skipped because a test database URL was not configured. A successful migration, seed, or Docker Compose boot has not been verified.
- Actual browser screenshots have not been captured. `screenshots/README.md` records the requested gallery and its pending status; the asset illustrations are product art, not screenshots.
- The gateway is simulated only. There is no external processor, email, SMS, shipping provider, refund integration, or real card authorization.
- The production database must be explicitly migrated and seeded; migrations alone do not create categories or products.
- Password reset email delivery is not configured. Production does not return reset links; configure a mail provider before enabling production reset delivery.
- The Swagger document is a starter contract for the primary endpoints and is not yet an exhaustive schema for every body and response.
- The implementation needs a full database-backed integration pass and real browser accessibility/responsive review before being described as production-ready.

## Screenshots

See [screenshots/README.md](screenshots/README.md) for the requested screenshot list. No actual application screenshots are represented as completed until captured from a running browser.
