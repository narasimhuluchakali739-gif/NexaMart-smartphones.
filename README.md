# NexaMart

NexaMart is a full-stack retail assessment project for considered everyday tech, style, carry, and home essentials. It contains a Next.js storefront, an Express/TypeScript REST API, a PostgreSQL/Prisma schema and seed, simulated payment and discounts, customer accounts, an admin workspace, automated unit tests, and Docker configuration.

> **Payment notice:** The checkout is a demonstration only. No real payments are processed. Do not enter real card details. Card number and CVV fields are checked locally in the browser and are never included in API requests.

## Features

- Responsive Indian marketplace home page, catalog search/filter/sort, product details and selectable color/size variants.
- Persisted guest bag and wishlist, coupons, authenticated checkout quotes, order history, and order detail/tracking.
- 60 products across 10 categories with locally stored Unsplash gallery photography; see `frontend/public/images/products/catalog/ATTRIBUTION.md` and `scripts/product-photo-sources.json` for credits.
- Eight clearly labelled demo reviews per product, aggregate ratings, verified-purchase review submission after delivery, helpful votes/moderation, and account-backed wishlists.
- Customer registration/login with bcrypt password hashing and signed HTTP-only session cookies (Bearer tokens are also accepted by the API).
- Server-calculated coupon/payment discounts in integer paise, displayed in INR.
- Simulated UPI, credit/debit card, cash-on-delivery checkout, success/decline outcome, and idempotency-key handling.
- Conditional inventory decrement, PostgreSQL serializable checkout transaction, immutable order item snapshots, and inventory restoration on permitted cancellation.
- Admin overview, product deactivation/creation, stock updates, state-machine order management, and customer/order summaries.
- Ten categories, 60 distinct seeded products, multiple catalog variants, coupon samples, and five demo historical orders.
- Local SVG illustrations remain as image fallbacks; product photography is stored under `frontend/public/images/products/catalog/` as WebP.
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

For the quickest local preview, run the frontend dev server; it has a local demo catalog fallback so the storefront can be browsed before PostgreSQL is configured. Database-backed checkout and admin features require a working API and database.

## Local development

### 1. Configure PostgreSQL and environment

Create an empty database named `nexamart`, then create the backend environment file from its example. The backend and frontend load their own environment files.

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

Set `DATABASE_URL` in `backend/.env` to your PostgreSQL URL and replace `JWT_SECRET` with a long random value. `NEXT_PUBLIC_API_URL` in `frontend/.env.local` should point to the API, normally `http://localhost:4000/api`.

### 2. Install, migrate, seed

```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
```

`migrate deploy` applies the checked-in schema migrations, including product galleries, reviews, and wishlists. The seed is repeatable: it upserts the demo catalog, explicitly unverified sample reviews, coupons, accounts, and sample orders; it does not reset existing variant stock or delete customer order history.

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
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Catalog | `GET /api/categories`, `GET /api/products`, suggestions, `GET /api/products/:slug`, product image galleries |
| Reviews | Product review list/create, review edit/delete, helpful voting; admin moderation |
| Wishlist | `GET /api/wishlist`, `POST/DELETE /api/wishlist/:slug` |
| Customer cart | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `POST /api/cart/merge` |
| Checkout/coupons | `POST /api/checkout/quote`, `POST /api/orders/checkout`, `POST /api/coupons/validate`, `GET /api/coupons/available` |
| Customer orders | `GET /api/orders`, `GET /api/orders/:id` |
| Admin | `GET /api/admin/overview`, products/inventory/orders/customers routes under `/api/admin` |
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

1. **Database:** create managed PostgreSQL on Neon or Supabase. Store its pooled/runtime connection string and direct migration connection string as protected provider variables as appropriate.
2. **API:** deploy `backend/` on Render or Railway using its Dockerfile or Node service. Configure `DATABASE_URL`, a unique random `JWT_SECRET`, `PORT`, `FRONTEND_URL`, and `NODE_ENV=production`. Keep `SEED_ON_START=false` for production. Run `npx prisma migrate deploy` as a release/pre-deploy command; seed only when deliberately initializing a demo database.
3. **Storefront:** import `frontend/` into Vercel. Set `NEXT_PUBLIC_API_URL` to the public API's `/api` URL at build time.
4. **CORS/cookies:** set the API `FRONTEND_URL` to the exact deployed frontend origin, including scheme. Use HTTPS for both. Browser cookie auth requires same-site compatible domains; if hosting on unrelated domains, configure cookie domain/same-site policy and validate it in production before launch.
5. **Health check:** configure provider health checks to `GET /health`.

Never deploy the demo credentials, local database password, or sample JWT secret. The current HTTP-only cookie is `SameSite=Lax`; a cross-site frontend/API production arrangement may require a reviewed `SameSite=None; Secure` configuration plus CSRF controls.

## Verification status and known limitations

- The repository was created in an empty workspace; no previous application features were present to preserve.
- Frontend production build and API build/unit tests were run during implementation. Database-backed integration cases were skipped because a test database URL was not configured. A successful migration, seed, or Docker Compose boot has not been verified.
- Actual browser screenshots have not been captured. `screenshots/README.md` records the requested gallery and its pending status; the asset illustrations are product art, not screenshots.
- The gateway is simulated only. There is no external processor, email, SMS, shipping provider, refund integration, or real card authorization.
- The storefront carries a local demo catalog fallback to remain browseable before the API is ready; an initialized database/API should be used for checkout and admin verification.
- The Swagger document is a starter contract for the primary endpoints and is not yet an exhaustive schema for every body and response.
- The implementation needs a full database-backed integration pass and real browser accessibility/responsive review before being described as production-ready.

## Screenshots

See [screenshots/README.md](screenshots/README.md) for the requested screenshot list. No actual application screenshots are represented as completed until captured from a running browser.
