import type { PoolClient } from "pg";
import { db } from "@/lib/db";
import { calculateTotalsCents } from "@/lib/pricing";
import { calculatePromoDiscountCents, findValidPromo } from "@/lib/promos";

export type StoredOrder = {
  id: string;
  idempotencyKey: string;
  status: "confirmed";
  items: {
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  promo: { code: string } | null;
  payment: { method: "card"; last4: string };
  createdAt: string;
};

type OrderInput = {
  idempotencyKey: string;
  items: { menuItemId: string; quantity: number }[];
  cardLast4: string;
  promoCode?: string;
};

type OrderRow = {
  id: string;
  idempotency_key: string;
  status: "confirmed";
  subtotal_cents: number;
  promo_code: string | null;
  promo_discount_cents: number;
  tax_cents: number;
  total_cents: number;
  payment_method: "card";
  payment_last4: string;
  created_at: Date;
};

type OrderItemRow = {
  menu_item_id: string;
  name: string;
  quantity: number;
  unit_price_cents: number;
};

type PricedMenuItemRow = {
  id: string;
  name: string;
  price_cents: number;
  available: boolean;
};

export class OrderValidationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "OrderValidationError";
  }
}

async function findOrder(
  client: PoolClient,
  idempotencyKey: string,
): Promise<StoredOrder | null> {
  const orderResult = await client.query<OrderRow>(
    `
      SELECT id, idempotency_key, status, subtotal_cents, promo_code,
             promo_discount_cents, tax_cents, total_cents, payment_method,
             payment_last4, created_at
      FROM orders
      WHERE idempotency_key = $1
    `,
    [idempotencyKey],
  );
  const row = orderResult.rows[0];
  if (!row) return null;

  const itemResult = await client.query<OrderItemRow>(
    `
      SELECT menu_item_id, name, quantity, unit_price_cents
      FROM order_items
      WHERE order_id = $1
      ORDER BY position
    `,
    [row.id],
  );

  return {
    id: row.id,
    idempotencyKey: row.idempotency_key,
    status: row.status,
    items: itemResult.rows.map((item) => ({
      menuItemId: item.menu_item_id,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unit_price_cents / 100,
    })),
    subtotal: row.subtotal_cents / 100,
    discount: row.promo_discount_cents / 100,
    tax: row.tax_cents / 100,
    total: row.total_cents / 100,
    promo: row.promo_code ? { code: row.promo_code } : null,
    payment: {
      method: row.payment_method,
      last4: row.payment_last4,
    },
    createdAt: row.created_at.toISOString(),
  };
}

function normalizeQuantities(items: OrderInput["items"]) {
  const quantities = new Map<string, number>();

  for (const item of items) {
    const quantity = (quantities.get(item.menuItemId) ?? 0) + item.quantity;
    if (quantity > 20) {
      throw new OrderValidationError(
        "One of your items changed. Review your bag and try again.",
        409,
      );
    }
    quantities.set(item.menuItemId, quantity);
  }

  return quantities;
}

export async function createOrder(input: OrderInput): Promise<StoredOrder> {
  const quantities = normalizeQuantities(input.items);
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const existing = await findOrder(client, input.idempotencyKey);
    if (existing) {
      await client.query("COMMIT");
      return existing;
    }

    const menuResult = await client.query<PricedMenuItemRow>(
      `
        SELECT id, name, price_cents, available
        FROM menu_items
        WHERE id = ANY($1::text[])
        ORDER BY sort_order, id
        FOR SHARE
      `,
      [[...quantities.keys()]],
    );

    if (
      menuResult.rowCount !== quantities.size ||
      menuResult.rows.some((item) => !item.available)
    ) {
      throw new OrderValidationError(
        "One of your items changed. Review your bag and try again.",
        409,
      );
    }

    const lines = menuResult.rows.map((item) => ({
      menuItemId: item.id,
      name: item.name,
      quantity: quantities.get(item.id)!,
      unitPriceCents: item.price_cents,
    }));
    const subtotalCents = lines.reduce(
      (sum, line) => sum + line.unitPriceCents * line.quantity,
      0,
    );
    const id = `SB-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const createdAt = new Date();
    const promo = input.promoCode
      ? await findValidPromo(client, input.promoCode, createdAt, true)
      : null;
    if (input.promoCode && !promo) {
      throw new OrderValidationError(
        "That promo code is invalid or expired. Return to review and try again.",
        422,
      );
    }
    const requestedDiscountCents = promo
      ? calculatePromoDiscountCents(
          subtotalCents,
          promo.discountType,
          promo.discountValue,
        )
      : 0;
    const { discountCents, taxCents, totalCents } = calculateTotalsCents(
      subtotalCents,
      requestedDiscountCents,
    );

    const insertResult = await client.query<{ id: string }>(
      `
        INSERT INTO orders (
          id, idempotency_key, status, subtotal_cents, promo_code,
          promo_discount_cents, tax_cents, total_cents, payment_method,
          payment_last4, created_at
        )
        VALUES ($1, $2, 'confirmed', $3, $4, $5, $6, $7, 'card', $8, $9)
        ON CONFLICT (idempotency_key) DO NOTHING
        RETURNING id
      `,
      [
        id,
        input.idempotencyKey,
        subtotalCents,
        promo?.code ?? null,
        discountCents,
        taxCents,
        totalCents,
        input.cardLast4,
        createdAt,
      ],
    );

    if (insertResult.rowCount === 0) {
      const concurrentOrder = await findOrder(client, input.idempotencyKey);
      if (!concurrentOrder) throw new Error("Conflicting order was not found");
      await client.query("COMMIT");
      return concurrentOrder;
    }

    for (const [position, line] of lines.entries()) {
      await client.query(
        `
          INSERT INTO order_items (
            order_id, menu_item_id, name, quantity, unit_price_cents, position
          )
          VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
          id,
          line.menuItemId,
          line.name,
          line.quantity,
          line.unitPriceCents,
          position,
        ],
      );
    }

    await client.query("COMMIT");

    return {
      id,
      idempotencyKey: input.idempotencyKey,
      status: "confirmed",
      items: lines.map((line) => ({
        menuItemId: line.menuItemId,
        name: line.name,
        quantity: line.quantity,
        unitPrice: line.unitPriceCents / 100,
      })),
      subtotal: subtotalCents / 100,
      discount: discountCents / 100,
      tax: taxCents / 100,
      total: totalCents / 100,
      promo: promo ? { code: promo.code } : null,
      payment: { method: "card", last4: input.cardLast4 },
      createdAt: createdAt.toISOString(),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
