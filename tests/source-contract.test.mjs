import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const ordersRoute = await readFile(
  new URL("src/app/api/orders/route.ts", root),
  "utf8",
);
const ordersStore = await readFile(new URL("src/lib/orders.ts", root), "utf8");
const menuStore = await readFile(new URL("src/lib/menu.ts", root), "utf8");
const checkoutHook = await readFile(
  new URL("src/components/checkout/useCheckout.ts", root),
  "utf8",
);
const selectionStep = await readFile(
  new URL("src/components/checkout/SelectionStep.tsx", root),
  "utf8",
);
const schema = await readFile(new URL("db/schema.sql", root), "utf8");
const seed = await readFile(new URL("db/seed.sql", root), "utf8");
const compose = await readFile(new URL("compose.yaml", root), "utf8");
const client = `${checkoutHook}\n${selectionStep}`;

test("the SQL seed has balanced coverage across all categories", () => {
  assert.equal((seed.match(/'Snacks'/g) ?? []).length, 6);
  assert.equal((seed.match(/'Drinks'/g) ?? []).length, 6);
  assert.equal((seed.match(/'Treats'/g) ?? []).length, 6);
  assert.match(seed, /ON CONFLICT \(id\) DO UPDATE/);
});

test("the API, not the client, owns prices and totals", () => {
  assert.match(ordersStore, /SELECT id, name, price_cents, available/);
  assert.match(ordersStore, /line\.unitPriceCents \* line\.quantity/);
  assert.doesNotMatch(client, /unitPrice:/);
});

test("orders are transactional, idempotent, and payment data is minimized", () => {
  assert.match(ordersStore, /client\.query\("BEGIN"\)/);
  assert.match(ordersStore, /client\.query\("COMMIT"\)/);
  assert.match(ordersStore, /client\.query\("ROLLBACK"\)/);
  assert.match(ordersStore, /ON CONFLICT \(idempotency_key\) DO NOTHING/);
  assert.match(schema, /idempotency_key TEXT NOT NULL UNIQUE/);
  assert.match(ordersRoute, /cardLast4: digits\.slice\(-4\)/);
  assert.doesNotMatch(ordersStore, /cardNumber/);
});

test("menu and order persistence use Postgres instead of local JSON", () => {
  assert.match(menuStore, /FROM menu_items/);
  assert.match(ordersStore, /INSERT INTO orders/);
  assert.doesNotMatch(
    `${menuStore}\n${ordersStore}`,
    /readFile|writeFile|\.json/,
  );
});

test("compose starts Postgres, runs setup, then starts the app", () => {
  assert.match(compose, /image: postgres:16-alpine/);
  assert.match(compose, /command: npm run db:setup/);
  assert.match(compose, /condition: service_completed_successfully/);
});

test("customer-facing failure states explain recovery", () => {
  assert.match(client, /Try again/);
  assert.match(ordersRoute, /Nothing was charged/);
  assert.match(ordersRoute, /status: 503/);
});

test("menu server state is managed by TanStack Query", () => {
  assert.match(checkoutHook, /useQuery/);
  assert.match(checkoutHook, /queryKey: \["menu"\]/);
  assert.doesNotMatch(checkoutHook, /setLoading|setMenuError/);
});
