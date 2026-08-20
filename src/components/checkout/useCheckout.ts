"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import type { MenuItem } from "@/lib/menu";
import { calculateOrder } from "./format";
import type {
  Cart,
  CheckoutStep,
  MenuCategory,
  OrderLine,
  OrderResponse,
  PromoPreview,
} from "./types";

const initialCardNumber = "4242 4242 4242 4242";
const menuErrorMessage =
  "We couldn’t load the menu. Check the connection and try again.";

async function requestMenu(signal?: AbortSignal): Promise<MenuItem[]> {
  const response = await fetch("/api/menu", { signal });
  if (!response.ok) throw new Error(menuErrorMessage);
  const data = await response.json();
  return data.items;
}

async function requestPromo(
  code: string,
  lines: OrderLine[],
  signal?: AbortSignal,
): Promise<PromoPreview> {
  const response = await fetch("/api/promos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      code,
      items: lines.map((line) => ({
        menuItemId: line.id,
        quantity: line.quantity,
      })),
    }),
    signal,
  });
  const data: {
    promo?: Pick<PromoPreview, "code" | "discountType" | "discountValue">;
    subtotal?: number;
    discount?: number;
    tax?: number;
    total?: number;
    error?: string;
  } = await response.json();

  if (
    !response.ok ||
    !data.promo ||
    typeof data.subtotal !== "number" ||
    typeof data.discount !== "number" ||
    typeof data.tax !== "number" ||
    typeof data.total !== "number"
  ) {
    throw new Error(data.error || "We couldn't check that promo code.");
  }

  return {
    ...data.promo,
    subtotal: data.subtotal,
    discount: data.discount,
    tax: data.tax,
    total: data.total,
  };
}

export function useCheckout() {
  const [cart, setCart] = useState<Cart>({});
  const [category, setCategory] = useState<MenuCategory>("All");
  const [step, setStep] = useState<CheckoutStep>("selection");
  const [submitError, setSubmitError] = useState("");
  const [cardNumber, setCardNumber] = useState(initialCardNumber);
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [completedTotal, setCompletedTotal] = useState(0);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<
    (PromoPreview & { cartSignature: string }) | null
  >(null);
  const [promoError, setPromoError] = useState("");
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  );

  const {
    data: items = [],
    isError: menuFailed,
    isFetching: menuFetching,
    isPending: menuPending,
    refetch: refetchMenu,
  } = useQuery({
    queryKey: ["menu"],
    queryFn: ({ signal }) => requestMenu(signal),
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  const lines = useMemo<OrderLine[]>(
    () =>
      items
        .filter((item) => cart[item.id])
        .map((item) => ({ ...item, quantity: cart[item.id] })),
    [items, cart],
  );
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const cartSignature = lines
    .map((line) => `${line.id}:${line.quantity}`)
    .join("|");
  const baseTotals = calculateOrder(lines);
  const activePromo =
    appliedPromo?.cartSignature === cartSignature ? appliedPromo : null;
  const promoBusy = checkingPromo || Boolean(appliedPromo && !activePromo);
  const totals = activePromo
    ? {
        subtotal: activePromo.subtotal,
        discount: activePromo.discount,
        tax: activePromo.tax,
        total: activePromo.total,
      }
    : { ...baseTotals, discount: 0 };
  const visibleItems =
    category === "All"
      ? items
      : items.filter((item) => item.category === category);

  useEffect(() => {
    const code = appliedPromo?.code;
    if (!code || appliedPromo.cartSignature === cartSignature) return;

    const controller = new AbortController();

    void requestPromo(code, lines, controller.signal)
      .then((promo) => {
        setAppliedPromo({ ...promo, cartSignature });
        setPromoCode(promo.code);
        setPromoError("");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setAppliedPromo(null);
        setPromoError(
          error instanceof Error
            ? error.message
            : "We couldn't refresh that promo code.",
        );
      });

    return () => controller.abort();
  }, [appliedPromo, cartSignature, lines]);

  function loadMenu() {
    void refetchMenu();
  }

  function changeQuantity(id: string, delta: number) {
    const currentQuantity = cart[id] || 0;
    if (currentQuantity + delta <= 0 && itemCount === currentQuantity) {
      removePromo();
    }
    setCart((current) => ({
      ...current,
      [id]: Math.max(0, (current[id] || 0) + delta),
    }));
  }

  function removeItem(id: string) {
    if (itemCount === (cart[id] || 0)) removePromo();
    setCart((current) => ({ ...current, [id]: 0 }));
  }

  async function applyPromo() {
    if (promoBusy || !promoCode.trim()) return;

    setPromoError("");
    setCheckingPromo(true);
    try {
      const promo = await requestPromo(promoCode, lines);
      setAppliedPromo({ ...promo, cartSignature });
      setPromoCode(promo.code);
    } catch (error) {
      setAppliedPromo(null);
      setPromoError(
        error instanceof Error
          ? error.message
          : "We couldn't check that promo code.",
      );
    } finally {
      setCheckingPromo(false);
    }
  }

  function removePromo() {
    setAppliedPromo(null);
    setPromoCode("");
    setPromoError("");
  }

  async function submitOrder() {
    setSubmitError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          items: lines.map((line) => ({
            menuItemId: line.id,
            quantity: line.quantity,
          })),
          payment: { cardNumber },
          promoCode: activePromo?.code,
        }),
      });
      const data: OrderResponse & { error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not complete the order. Nothing was charged.",
        );
      }

      setOrderId(data.order.id);
      setCompletedTotal(data.order.total);
      setStep("success");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Could not complete the order. Nothing was charged.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function startNewOrder() {
    setCart({});
    setCategory("All");
    setCardNumber(initialCardNumber);
    setOrderId("");
    setCompletedTotal(0);
    setSubmitError("");
    setPromoCode("");
    setAppliedPromo(null);
    setPromoError("");
    setCheckingPromo(false);
    setIdempotencyKey(crypto.randomUUID());
    setStep("selection");
  }

  return {
    items: visibleItems,
    cart,
    category,
    step,
    loading: menuPending || (menuFailed && menuFetching),
    menuError: menuFailed && !menuFetching ? menuErrorMessage : "",
    submitError,
    cardNumber,
    submitting,
    orderId,
    completedTotal,
    lines,
    itemCount,
    promoCode,
    promo: activePromo,
    promoError,
    checkingPromo: promoBusy,
    ...totals,
    setCategory,
    setStep,
    setCardNumber,
    setPromoCode,
    loadMenu,
    changeQuantity,
    removeItem,
    applyPromo,
    removePromo,
    submitOrder,
    startNewOrder,
  };
}
