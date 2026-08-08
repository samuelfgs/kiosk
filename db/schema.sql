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

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE CHECK (length(idempotency_key) <= 200),
  status TEXT NOT NULL CHECK (status = 'confirmed'),
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  tax_cents INTEGER NOT NULL CHECK (tax_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents = subtotal_cents + tax_cents),
  payment_method TEXT NOT NULL CHECK (payment_method = 'card'),
  payment_last4 CHAR(4) NOT NULL CHECK (payment_last4 ~ '^[0-9]{4}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
