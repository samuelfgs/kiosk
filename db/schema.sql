CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  category TEXT NOT NULL CHECK (category IN ('Snacks', 'Drinks', 'Treats')),
  emoji TEXT NOT NULL,
  dietary TEXT,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promo_codes (
  code TEXT PRIMARY KEY CHECK (code = UPPER(code)),
  discount_type TEXT NOT NULL CHECK (discount_type IN ('fixed', 'percentage')),
  discount_value INTEGER NOT NULL,
  valid_from TIMESTAMPTZ NOT NULL,
  valid_to TIMESTAMPTZ NOT NULL,
  CHECK (valid_to > valid_from),
  CHECK (
    (discount_type = 'fixed' AND discount_value > 0)
    OR
    (discount_type = 'percentage' AND discount_value BETWEEN 1 AND 100)
  )
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE CHECK (length(idempotency_key) <= 200),
  status TEXT NOT NULL CHECK (status = 'confirmed'),
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  promo_code TEXT,
  promo_discount_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL CHECK (tax_cents >= 0),
  total_cents INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method = 'card'),
  payment_last4 CHAR(4) NOT NULL CHECK (payment_last4 ~ '^[0-9]{4}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT orders_promo_discount_nonnegative CHECK (
    promo_discount_cents >= 0
  ),
  CONSTRAINT orders_promo_consistency CHECK (
    (promo_code IS NULL AND promo_discount_cents = 0)
    OR
    (promo_code IS NOT NULL AND promo_discount_cents <= subtotal_cents)
  ),
  CONSTRAINT orders_total_matches_components CHECK (
    total_cents = subtotal_cents - promo_discount_cents + tax_cents
  )
);

-- Keep setup repeatable for databases created before promo codes were added.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code TEXT;
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS promo_discount_cents INTEGER NOT NULL DEFAULT 0;

DO $$
DECLARE
  legacy_total_constraint TEXT;
BEGIN
  FOR legacy_total_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'orders'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) =
        'CHECK ((total_cents = (subtotal_cents + tax_cents)))'
  LOOP
    EXECUTE format(
      'ALTER TABLE orders DROP CONSTRAINT %I',
      legacy_total_constraint
    );
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_promo_discount_nonnegative'
      AND conrelid = 'orders'::regclass
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_promo_discount_nonnegative CHECK (
      promo_discount_cents >= 0
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_promo_consistency'
      AND conrelid = 'orders'::regclass
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_promo_consistency CHECK (
      (promo_code IS NULL AND promo_discount_cents = 0)
      OR
      (promo_code IS NOT NULL AND promo_discount_cents <= subtotal_cents)
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_total_matches_components'
      AND conrelid = 'orders'::regclass
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_total_matches_components CHECK (
      total_cents = subtotal_cents - promo_discount_cents + tax_cents
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS order_items (
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id),
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  position INTEGER NOT NULL CHECK (position >= 0),
  PRIMARY KEY (order_id, menu_item_id),
  UNIQUE (order_id, position)
);

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS promo_codes_validity_idx
  ON promo_codes (valid_from, valid_to);
