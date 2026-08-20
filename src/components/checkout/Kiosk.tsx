"use client";

import { PaymentStep } from "./PaymentStep";
import { ReviewStep } from "./ReviewStep";
import { SelectionStep } from "./SelectionStep";
import { SuccessStep } from "./SuccessStep";
import { useCheckout } from "./useCheckout";

export default function Kiosk() {
  const checkout = useCheckout();

  if (checkout.step === "success") {
    return (
      <SuccessStep
        orderId={checkout.orderId}
        total={checkout.completedTotal}
        onRestart={checkout.startNewOrder}
      />
    );
  }

  if (checkout.step === "payment") {
    return (
      <PaymentStep
        total={checkout.total}
        cardNumber={checkout.cardNumber}
        error={checkout.submitError}
        submitting={checkout.submitting}
        onBack={() => checkout.setStep("review")}
        onCardNumberChange={checkout.setCardNumber}
        onSubmit={checkout.submitOrder}
      />
    );
  }

  if (checkout.step === "review") {
    return (
      <ReviewStep
        lines={checkout.lines}
        itemCount={checkout.itemCount}
        subtotal={checkout.subtotal}
        discount={checkout.discount}
        tax={checkout.tax}
        total={checkout.total}
        promoCode={checkout.promoCode}
        promo={checkout.promo}
        promoError={checkout.promoError}
        checkingPromo={checkout.checkingPromo}
        onBack={() => checkout.setStep("selection")}
        onPayment={() => checkout.setStep("payment")}
        onPromoCodeChange={checkout.setPromoCode}
        onApplyPromo={checkout.applyPromo}
        onRemovePromo={checkout.removePromo}
        onQuantityChange={checkout.changeQuantity}
        onRemove={checkout.removeItem}
      />
    );
  }

  return (
    <SelectionStep
      items={checkout.items}
      cart={checkout.cart}
      category={checkout.category}
      lines={checkout.lines}
      itemCount={checkout.itemCount}
      total={checkout.total}
      loading={checkout.loading}
      error={checkout.menuError}
      onCategoryChange={checkout.setCategory}
      onQuantityChange={checkout.changeQuantity}
      onRetry={checkout.loadMenu}
      onReview={() => checkout.setStep("review")}
    />
  );
}
