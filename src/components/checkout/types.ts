import type { MenuItem } from "@/lib/menu";

export type Cart = Record<string, number>;
export type CheckoutStep = "selection" | "review" | "payment" | "success";
export type OrderLine = MenuItem & { quantity: number };
export type MenuCategory = "All" | MenuItem["category"];

export type PromoPreview = {
  code: string;
  discountType: "fixed" | "percentage";
  discountValue: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
};

export type OrderResponse = {
  order: {
    id: string;
    total: number;
  };
};
