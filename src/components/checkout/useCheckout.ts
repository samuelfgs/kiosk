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

export function useCheckout() {
  const [cart, setCart] = useState<Cart>({});
  const [category, setCategory] = useState<MenuCategory>("All");
  const [step, setStep] = useState<CheckoutStep>("selection");
  const [submitError, setSubmitError] = useState("");
  const [cardNumber, setCardNumber] = useState(initialCardNumber);
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState("");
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
  const totals = calculateOrder(lines);
  const visibleItems =
    category === "All"
      ? items
      : items.filter((item) => item.category === category);

  function loadMenu() {
    void refetchMenu();
  }

  function changeQuantity(id: string, delta: number) {
    setCart((current) => ({
      ...current,
      [id]: Math.max(0, (current[id] || 0) + delta),
    }));
  }

  function removeItem(id: string) {
    setCart((current) => ({ ...current, [id]: 0 }));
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
        }),
      });
      const data: OrderResponse & { error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not complete the order. Nothing was charged.",
        );
      }

      setOrderId(data.order.id);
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
    setSubmitError("");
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
    lines,
    itemCount,
    ...totals,
    setCategory,
    setStep,
    setCardNumber,
    loadMenu,
    changeQuantity,
    removeItem,
    submitOrder,
    startNewOrder,
  };
}
