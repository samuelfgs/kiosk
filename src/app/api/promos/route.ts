import { NextRequest, NextResponse } from "next/server";
import {
  isPromoCode,
  normalizePromoCode,
  previewPromo,
  PromoValidationError,
} from "@/lib/promos";

type RequestBody = {
  code?: string;
  items?: ({ menuItemId?: string; quantity?: number } | null)[];
};

export async function POST(request: NextRequest) {
  let body: RequestBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid body");
    body = parsed as RequestBody;
  } catch {
    return NextResponse.json(
      { error: "We couldn't read that promo code. Please try again." },
      { status: 400 },
    );
  }

  if (typeof body.code !== "string" || !isPromoCode(body.code)) {
    return NextResponse.json(
      { error: "Enter a valid promo code." },
      { status: 422 },
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Your bag is empty. Add something before using a promo." },
      { status: 400 },
    );
  }

  const normalized: { menuItemId: string; quantity: number }[] = [];
  for (const line of body.items) {
    const quantity = Number(line?.quantity);
    if (
      !line ||
      typeof line.menuItemId !== "string" ||
      !line.menuItemId ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20
    ) {
      return NextResponse.json(
        { error: "One of your items changed. Review your bag and try again." },
        { status: 409 },
      );
    }
    normalized.push({ menuItemId: line.menuItemId, quantity });
  }

  try {
    const result = await previewPromo(
      normalizePromoCode(body.code),
      normalized,
    );
    return NextResponse.json({
      promo: {
        code: result.promo.code,
        discountType: result.promo.discountType,
        discountValue: result.promo.discountValue,
      },
      subtotal: result.subtotalCents / 100,
      discount: result.discountCents / 100,
      tax: result.taxCents / 100,
      total: result.totalCents / 100,
    });
  } catch (error) {
    if (error instanceof PromoValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "We couldn't check that promo code. Please try again." },
      { status: 503 },
    );
  }
}
