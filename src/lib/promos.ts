import type { PoolClient } from "pg";
import { db } from "@/lib/db";
import { calculateTotalsCents } from "@/lib/pricing";

export type PromoDiscountType = "fixed" | "percentage";

export type PromoCalculation = {
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  discountCents: number;
};

type PromoRow = {
  code: string;
  discount_type: PromoDiscountType;
  discount_value: number;
};

type PricedMenuItemRow = {
  id: string;
  price_cents: number;
  available: boolean;
};

export class PromoValidationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "PromoValidationError";
  }
}

export function normalizePromoCode(value: string) {
  return value.trim().toUpperCase();
}

export function isPromoCode(value: string) {
  return /^[A-Z0-9][A-Z0-9_-]{0,49}$/.test(normalizePromoCode(value));
}

export function calculatePromoDiscountCents(
  subtotalCents: number,
  discountType: PromoDiscountType,
  discountValue: number,
) {
  const requestedDiscount =
    discountType === "fixed"
      ? discountValue
      : Math.round((subtotalCents * discountValue) / 100);

  return Math.min(subtotalCents, requestedDiscount);
}

export async function findValidPromo(
  client: PoolClient,
  rawCode: string,
  at: Date,
  lock = false,
): Promise<PromoCalculation | null> {
  const code = normalizePromoCode(rawCode);
  if (!isPromoCode(code)) return null;

  const result = await client.query<PromoRow>(
    `
      SELECT code, discount_type, discount_value
      FROM promo_codes
      WHERE code = $1
        AND valid_from <= $2
        AND valid_to > $2
      ${lock ? "FOR SHARE" : ""}
    `,
    [code, at],
  );
  const promo = result.rows[0];
  if (!promo) return null;

  return {
    code: promo.code,
    discountType: promo.discount_type,
    discountValue: promo.discount_value,
    discountCents: 0,
  };
}

export async function previewPromo(
  rawCode: string,
  items: { menuItemId: string; quantity: number }[],
) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    const quantity = (quantities.get(item.menuItemId) ?? 0) + item.quantity;
    if (quantity > 20) {
      throw new PromoValidationError(
        "One of your items changed. Review your bag and try again.",
        409,
      );
    }
    quantities.set(item.menuItemId, quantity);
  }

  const client = await db.connect();
  try {
    const menuResult = await client.query<PricedMenuItemRow>(
      `
        SELECT id, price_cents, available
        FROM menu_items
        WHERE id = ANY($1::text[])
        ORDER BY sort_order, id
      `,
      [[...quantities.keys()]],
    );

    if (
      menuResult.rowCount !== quantities.size ||
      menuResult.rows.some((item) => !item.available)
    ) {
      throw new PromoValidationError(
        "One of your items changed. Review your bag and try again.",
        409,
      );
    }

    const subtotalCents = menuResult.rows.reduce(
      (sum, item) => sum + item.price_cents * (quantities.get(item.id) ?? 0),
      0,
    );
    const promo = await findValidPromo(client, rawCode, new Date());
    if (!promo) {
      throw new PromoValidationError(
        "That promo code is invalid or expired.",
        422,
      );
    }

    promo.discountCents = calculatePromoDiscountCents(
      subtotalCents,
      promo.discountType,
      promo.discountValue,
    );

    return {
      promo,
      ...calculateTotalsCents(subtotalCents, promo.discountCents),
    };
  } finally {
    client.release();
  }
}
