import { NextRequest, NextResponse } from "next/server";
import { createOrder, OrderValidationError } from "@/lib/orders";
import { isPromoCode, normalizePromoCode } from "@/lib/promos";

type RequestBody = {
  items?: ({ menuItemId?: string; quantity?: number } | null)[];
  payment?: { cardNumber?: string };
  idempotencyKey?: string;
  promoCode?: string;
};

export async function POST(request: NextRequest) {
  let body: RequestBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid body");
    body = parsed as RequestBody;
  } catch {
    return NextResponse.json(
      { error: "We couldn't read that order. Please try again." },
      { status: 400 },
    );
  }

  if (
    typeof body.idempotencyKey !== "string" ||
    !body.idempotencyKey ||
    body.idempotencyKey.length > 200 ||
    !Array.isArray(body.items) ||
    body.items.length === 0
  ) {
    return NextResponse.json(
      { error: "Your bag is empty. Add something before paying." },
      { status: 400 },
    );
  }
  const normalized: { menuItemId: string; quantity: number }[] = [];
  for (const line of body.items) {
    if (!line || typeof line !== "object") {
      return NextResponse.json(
        { error: "One of your items changed. Review your bag and try again." },
        { status: 409 },
      );
    }
    const quantity = Number(line.quantity);
    if (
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
    normalized.push({
      menuItemId: line.menuItemId,
      quantity,
    });
  }
  const cardNumber = body.payment?.cardNumber;
  const digits =
    typeof cardNumber === "string" ? cardNumber.replace(/\D/g, "") : "";
  if (digits.length !== 16)
    return NextResponse.json(
      { error: "Enter a 16-digit test card number." },
      { status: 422 },
    );

  if (
    body.promoCode !== undefined &&
    (typeof body.promoCode !== "string" || !isPromoCode(body.promoCode))
  ) {
    return NextResponse.json(
      { error: "That promo code is invalid or expired." },
      { status: 422 },
    );
  }

  try {
    const order = await createOrder({
      idempotencyKey: body.idempotencyKey,
      items: normalized,
      cardLast4: digits.slice(-4),
      promoCode:
        typeof body.promoCode === "string"
          ? normalizePromoCode(body.promoCode)
          : undefined,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error:
          "We couldn't save your order. Nothing was charged—please try again.",
      },
      { status: 503 },
    );
  }
}
