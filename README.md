# QuickBite Kiosk

A touch-first self-service checkout for a small snack bar. The menu and completed orders are stored in PostgreSQL; the browser never sends or controls prices.

## Run everything with Docker

Requires Docker with Compose support.

```bash
docker compose up --build
```

Compose starts PostgreSQL, waits for it to be healthy, applies the schema and repeatable menu seed, and then starts the application. Open [http://localhost:3000](http://localhost:3000). The payment screen is prefilled with the test card `4242 4242 4242 4242`; no payment is processed.

The seed container exits successfully after setup; this is expected. To apply the seed again while the stack is running:

```bash
docker compose run --rm seed
```

Stop the stack with `docker compose down`. PostgreSQL data remains in a Compose-managed named volume between runs.

## Local development

Requires Node 22+ and Docker.

```bash
docker compose up -d --wait db
npm install
npm run db:setup
npm run dev
```

The application defaults to `postgresql://quickbite:quickbite@localhost:5432/quickbite`. Copy `.env.example` to `.env.local` if you need a different connection or port.

Database commands:

- `npm run db:setup` applies `db/schema.sql` and then `db/seed.sql`.
- `npm run db:seed` reapplies only the catalog seed.

The seed uses `INSERT ... ON CONFLICT DO UPDATE`, making it safe to rerun. It updates the 18 known catalog records and the sample promo codes, and does not remove orders.

## Verify it

With the database running and seeded:

```bash
npm run format:check
npm test
npm run lint
npm run build
```

## API and persistence

- `GET /api/menu` reads the current menu and availability from PostgreSQL.
- `POST /api/promos` accepts `{ code, items }`, validates the promo window, reprices the cart server-side, and returns a checkout preview.
- `POST /api/orders` accepts `{ idempotencyKey, items, payment, promoCode? }`, validates availability, quantities, and any promo, recalculates prices server-side, persists the order, and returns a confirmation.

Checkout stores money as integer cents. Discounts reduce the taxable subtotal and fixed discounts are capped at the subtotal. Order creation locks the selected catalog and promo rows, then writes the order, promo snapshot, and line-item snapshots in one transaction. A unique database constraint on the idempotency key prevents duplicate orders after timeouts or repeated taps. Only the test card's last four digits are persisted.

The repeatable seed includes two currently valid sample codes: `WELCOME10` takes 10% off, and `TAKE2` takes $2.00 off.

Application code lives under `src`, while database schema and seed files live under `db`. `compose.yaml` defines the database, one-shot seed, and application services.

## Product decisions

- **One clear three-step path.** Choose, review, pay, leave. No sign-up, tipping, receipt form, or cross-sell interrupts a hurried customer.
- **Bag stays visible.** On a counter-sized screen, selections and total are always in view. Mobile gracefully stacks the same experience.
- **Server owns truth.** Availability, quantity limits, prices, tax, totals, and order IDs are determined by the API.

## Implementation notes

This is the compact workbench behind how the open brief became a bounded product.

### Frame the user before the stack

The primary user is alone, standing, and probably already holding something. That led to four constraints:

1. Every action must work comfortably by touch.
2. The order and running total must be hard to lose.
3. Errors must say whether money moved and what to do next.
4. A completed transaction must visibly reset for the next stranger.

Success is not “all fields submitted.” It is: a first-time customer can buy two items without instructions, recover from a transient failure without creating a duplicate, and confidently walk away.

### Shape the smallest credible system

The goal was a focused vertical slice rather than a catalog demo: API-fetched menu → cart → test payment → persisted order → receipt. The architecture uses Next.js App Router, two route handlers, a client checkout state machine, and PostgreSQL persistence.

The implementation includes server-side repricing, availability validation, idempotency, useful API status codes, touch behavior, and accessible labels. Those small details carry more signal than an admin dashboard or real payment SDK.

### What was rejected

- Accounts and emailed receipts: add friction and privacy concerns to a shared kiosk.
- Customization/modifiers: valuable, but the sample menu does not need them yet.
- Real payment processing: explicitly unnecessary and a large compliance-shaped distraction.
- Admin/inventory UI: the customer path deserves the time first.

### Review loop

The implementation was checked against invariants rather than appearance alone:

- A sold-out item cannot be ordered through either UI or API.
- Client prices are never trusted because they are never accepted.
- Quantities are bounded integers.
- Invalid JSON, stale carts, invalid cards, and persistence failures return distinct, useful responses.
- Double submission uses one idempotency key backed by a unique database constraint.
- Payment data is reduced to the last four digits before storage.
- The production compiler and TypeScript checker pass.

PostgreSQL stores the catalog and orders. Docker Compose provides the database and app runtime, while a repeatable SQL upsert keeps the sample catalog easy to refresh. Order creation uses integer cents, locks selected menu rows, and commits the order and its line items in one transaction.

The client uses TanStack Query for menu requests and daisyUI for reusable buttons, cards, badges, inputs, and grouped controls.

### If I had another day

Highest-value work, in order:

1. Browser-level tests for menu failure, stale inventory, duplicate submit, and full keyboard use.
2. Inventory counts and reservation semantics for multiple kiosks.
3. A kiosk inactivity timer that safely clears abandoned carts, with a visible warning first.
4. Menu versioning so the API can explain exactly what changed in a stale cart.
5. Lightweight observability around checkout failure rate and time-to-complete—without collecting customer identity.

That ordering is intentional: resilience and operational learning beat adding more menu features.

## Known limits

The seed is intentionally a catalog bootstrap rather than a migration framework. For a growing production system, use versioned migrations, inventory counts and reservations, a real payment provider, and observability around checkout and database failures.
