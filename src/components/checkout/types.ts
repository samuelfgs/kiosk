import type { MenuItem } from "@/lib/menu";

export type Cart = Record<string, number>;
export type CheckoutStep = "selection" | "review" | "payment" | "success";
export type OrderLine = MenuItem & { quantity: number };
export type MenuCategory = "All" | MenuItem["category"];

export type OrderResponse = {
  order: {
    id: string;
  };
};
