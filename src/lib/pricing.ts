export const TAX_RATE = 0.0825;

export function calculateTotalsCents(subtotalCents: number, discountCents = 0) {
  const boundedDiscountCents = Math.min(
    subtotalCents,
    Math.max(0, discountCents),
  );
  const taxableCents = subtotalCents - boundedDiscountCents;
  const taxCents = Math.round(taxableCents * TAX_RATE);

  return {
    subtotalCents,
    discountCents: boundedDiscountCents,
    taxCents,
    totalCents: taxableCents + taxCents,
  };
}
