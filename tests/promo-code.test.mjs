import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const schema = await readFile(new URL("db/schema.sql", root), "utf8");
const seed = await readFile(new URL("db/seed.sql", root), "utf8");
const promosStore = await readFile(new URL("src/lib/promos.ts", root), "utf8");
const ordersStore = await readFile(new URL("src/lib/orders.ts", root), "utf8");
const review = await readFile(
  new URL("src/components/checkout/ReviewStep.tsx", root),
  "utf8",
);

test("promo codes support fixed and percentage discounts with a validity window", () => {
  assert.match(schema, /discount_type IN \('fixed', 'percentage'\)/);
  assert.match(schema, /valid_from TIMESTAMPTZ NOT NULL/);
  assert.match(schema, /valid_to TIMESTAMPTZ NOT NULL/);
  assert.match(promosStore, /valid_from <= \$2/);
  assert.match(promosStore, /valid_to > \$2/);
  assert.match(seed, /'WELCOME10', 'percentage', 10/);
  assert.match(seed, /'TAKE2', 'fixed', 200/);
});

test("orders revalidate and snapshot at most one promo", () => {
  assert.match(ordersStore, /findValidPromo/);
  assert.match(ordersStore, /FOR SHARE/);
  assert.match(ordersStore, /promo_code/);
  assert.match(ordersStore, /promo_discount_cents/);
  assert.match(schema, /orders_promo_consistency/);
  assert.match(schema, /legacy_total_constraint/);
  assert.match(schema, /pg_get_constraintdef/);
});

test("the review step applies, displays, and removes one promo", () => {
  assert.match(review, /You can use one promo per order/);
  assert.match(review, /onApplyPromo/);
  assert.match(review, /onRemovePromo/);
  assert.match(review, /Promo \(\$\{promo\.code\}\)/);
});
