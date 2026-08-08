import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const kiosk = await readFile(
  new URL("src/components/checkout/Kiosk.tsx", root),
  "utf8",
);
const selection = await readFile(
  new URL("src/components/checkout/SelectionStep.tsx", root),
  "utf8",
);
const review = await readFile(
  new URL("src/components/checkout/ReviewStep.tsx", root),
  "utf8",
);
const payment = await readFile(
  new URL("src/components/checkout/PaymentStep.tsx", root),
  "utf8",
);

test("the kiosk exposes the chosen three-step checkout flow", () => {
  assert.match(selection, /Step 1 \/ 3/);
  assert.match(review, /Step 2 \/ 3/);
  assert.match(payment, /Step 3 \/ 3/);
  assert.match(review, /Make sure it looks right/);
  assert.match(review, /Continue to payment/);
});

test("review supports quantity changes, removal, and returning to selection", () => {
  assert.match(review, /onQuantityChange/);
  assert.match(review, /onRemove/);
  assert.match(review, /Add more items/);
  assert.match(kiosk, /setStep\("review"\)/);
});
