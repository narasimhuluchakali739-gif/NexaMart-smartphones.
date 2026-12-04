# NexaMart System Design

## 1. Purpose and scope

NexaMart is a small retail web application organized as a browser storefront, a JSON API, and a PostgreSQL database. The system demonstrates customer authentication, a database-backed cart, promotional rules, inventory-safe order creation, and admin operations. A simulated payment outcome is used to exercise success and decline paths without moving money.

The current project is an assessment implementation. It has a checked-in Prisma schema and migration, a seed for demo data, application source, unit tests, and container configuration. Database and browser-level verification must be completed in an environment with PostgreSQL, Docker (for Compose), and a real browser available.

## 2. High-level architecture

```mermaid
flowchart LR
  Browser[Next.js storefront] -->|JSON + HTTP-only session cookie| API[Express API]
  API --> Auth[JWT authentication and RBAC]
  API --> Services[Catalog, cart, discount, checkout, admin services]
  Services --> ORM[Prisma ORM]
  ORM --> DB[(PostgreSQL)]
  API --> Docs[OpenAPI / Swagger]
  DB --> Seed[Repeatable Prisma seed]
```

The browser uses local Zustand persistence for the guest bag and an API client with `credentials: include` for server-backed calls. After sign-in, guest lines merge into the authenticated cart using product variant SKU. Checkout always re-reads that cart from PostgreSQL and calculates prices, coupons, shipping, and payment discounts on the server.

## 3. Frontend structure

`frontend/src/app` contains App Router pages for the home, catalog, product detail, bag, checkout, login, registration, orders, order detail, and admin sections. `components` holds shared navigation, cards, footer, and the admin workspace. `store/cart.ts` persists the guest cart and coupon selection using Zustand. `lib/api.ts` centralizes typed JSON requests and normalized error extraction. `lib/catalog.ts` provides a local catalog fallback for browsing when the API is unavailable; the database API should be active for checkout, orders, and administration.

Product variants are selected on the product detail page and stored in the bag with SKU and quantity. The checkout form supports UPI, credit/debit card, and COD options. Test card fields stay in component state and are not included in checkout request bodies. A selected success/decline result is sent explicitly because this is a payment simulator.

## 4. Backend request flow

```text
Express route → auth/RBAC middleware → Zod parsing → controller/route handler
              → domain service → Prisma query/transaction → PostgreSQL
```

`app.ts` applies Helmet, exact-origin CORS with credentials, JSON body limits, cookie parsing, authentication rate limiting, health routes, routers, Swagger, and centralized error conversion. `requireAuth` accepts the HTTP-only `nexa_session` cookie or a bearer token. `requireAdmin` requires the signed role to be `ADMIN`. Passwords are hashed with bcryptjs. No full payment credentials should enter request logs or order records.

Zod validates auth, cart, quote, and checkout inputs. Prisma parameterizes database operations. Admin mutations are server protected and customer order reads are constrained by the authenticated user ID.

## 5. Data model

- `User` owns an optional one-to-one `Cart` and many `Order` records. Email is unique and role is `CUSTOMER` or `ADMIN`.
- `Category` owns products and uses a unique slug.
- `Product` contains the display/catalog snapshot fields, category, active/featured flags, gallery paths, and current base prices.
- `ProductVariant` belongs to a product and owns a unique SKU, color name/hex, price, active flag, and non-negative stock constraint.
- `CartItem` links a cart to a variant. A compound unique key `(cartId, variantId)` prevents duplicate lines.
- `Coupon` has a unique code, percentage/fixed type, threshold, cap, usage count and optional expiry.
- `Order` stores shipping/payment/discount/total snapshots, user ownership, status, and nullable idempotency key. A compound unique key `(userId, idempotencyKey)` protects order creation.
- `OrderItem` references its source product/variant and copies name, variant name, SKU and unit price so the purchased record remains readable if catalog copy or price later changes.

Indexes cover common lookups for email, catalog slug/category/activity, SKU/product variants, cart ownership, coupon code, order owner/status/date, and idempotency key. Stock is guarded by a database `CHECK (stock >= 0)` as well as conditional update logic.

## 6. API and error model

The API is rooted at `/api`; `/health` is an unauthenticated health probe. Catalog endpoints expose active products, search, category, price bounds, sort, and page/limit. Cart and order routes require authentication. Admin routes require authentication plus admin role. Swagger UI is served at `/api/docs`; its JSON is `/api/docs.json`.

Errors use `{ error: { code, message, details } }` with suitable HTTP status codes. Validation errors are `400`; missing authentication is `401`; role/ownership rejection is `403` or resource-specific `404`; insufficient stock is `409`; a declined simulated payment is `402`.

## 7. Discount and simulated payment design

All prices use integer cents to avoid floating point rounding. `paymentOffer` centralizes method, network, minimum subtotal, percentage/flat amount, and maximum discount rules. `couponDiscount` applies coupon threshold and cap. `makeQuote` combines the two eligible discounts and shipping and clamps the payable amount to zero. Coupon/payment discounts may stack. The checkout endpoint ignores browser totals and recalculates the quote after loading the database cart.

Payment method, card network, mock payment outcome, and optional payment reference are stored. Full card number, CVV, and mock UPI ID are not stored. A declined result exits without placing an order; inventory, coupon usage, and cart are unchanged. COD orders are `PENDING` with `PENDING_COD`; a successful simulated electronic method is `CONFIRMED` with `PAID`.

## 8. Inventory concurrency and idempotency

Checkout requires an `Idempotency-Key` header and first looks up an existing `(userId, key)` order. It fetches the user's database cart, sorts variant IDs deterministically, validates active product/variant and coupon eligibility, and enters a PostgreSQL serializable transaction. For each line it executes a conditional update equivalent to:

```sql
UPDATE "ProductVariant"
SET stock = stock - $quantity
WHERE id = $id AND stock >= $quantity AND "isActive" = true;
```

An affected-row count of zero raises `INSUFFICIENT_STOCK`; the transaction rolls back. Coupon usage increments conditionally within the same transaction. On success, the order and snapshot lines are created and the cart lines are cleared before commit. The compound unique constraint prevents duplicate orders on the same key. A duplicate request returns the saved order; serialization conflicts retry up to three times and then observe insufficient stock or return the conflict. This design must still be exercised against PostgreSQL with parallel requests before claiming the last-unit and same-key acceptance tests pass.

Cancellation is permitted only from `PENDING` or `CONFIRMED`. Status transition validation and stock restoration occur inside a serializable transaction. The order is changed to `CANCELLED` in the same transaction; a repeated cancellation is rejected and cannot restore stock a second time. Serialization conflicts retry and re-read current state.

## 9. Order lifecycle

Allowed transitions:

```text
PENDING → CONFIRMED → SHIPPED → DELIVERED
    └──────────────→ CANCELLED
CONFIRMED ─────────→ CANCELLED
```

All other transitions return a client error. The admin dashboard uses these same backend rules; UI selection is not considered authorization or state validation.

## 10. Security and operational notes

The application sets Helmet headers, limits JSON request size, rate-limits auth endpoints, validates key external inputs, hashes passwords, uses HTTP-only cookies, restricts CORS to the configured frontend, checks role/ownership in the API, and uses Prisma parameterization. Production must use HTTPS, a unique long random JWT secret, managed secrets, exact CORS origin, and secure cookie configuration.

Because a browser and API deployed on different registrable domains may need `SameSite=None; Secure`, a production cross-site arrangement also needs CSRF protection and explicit cookie-domain testing. The demo account credentials and Compose passwords are not production credentials. The mock payment must never be presented as PCI-compliant or a real gateway.

## 11. Scaling considerations and trade-offs

For a catalog exceeding 100,000 products, retain the relational source of truth and add PostgreSQL full-text/trigram search or a dedicated search index. Cache public categories and product details with short TTL and explicit invalidation on admin edits. Use cursor pagination for deep listings, CDN-cache product art, and add database indexes based on actual query plans. Keep inventory and order writes on the transactional database; cached counts must never authorize a sale.

For 10,000 concurrent users, run stateless API replicas behind a load balancer, use a managed connection pool/PgBouncer, tune Prisma connection pools, set bounded request timeouts, and move email/analytics work to a queue. Monitor latency, DB pool saturation, transaction retries, checkout conflicts, and error rates. A distributed cache can hold sessions/catalog data but not replace inventory predicates. Payment authorization in a real commerce system belongs to a compliant provider with signed webhooks and an explicit reconciliation/refund lifecycle; this demo intentionally does not implement one.

The current architecture favors a single Express service and a single relational store because it makes transaction boundaries visible and easy to assess. Extracting services before workload evidence would add operational complexity without improving this small assessment app.

## 12. Current verification boundaries

Pure unit tests cover discount calculations, order transition rules, and auth middleware. Full inventory, idempotency, rollback, and ownership integration scenarios depend on a dedicated PostgreSQL test database. In the implementation environment no PostgreSQL or Docker executable was available, and no browser screenshots were captured; neither database integration nor Compose startup should be considered verified until rerun with those dependencies.

