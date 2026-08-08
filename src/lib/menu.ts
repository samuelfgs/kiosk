import { db } from "@/lib/db";

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "Snacks" | "Drinks" | "Treats";
  emoji: string;
  dietary?: string;
  available: boolean;
};

type MenuItemRow = {
  id: string;
  name: string;
  description: string;
  price_cents: number;
  category: MenuItem["category"];
  emoji: string;
  dietary: string | null;
  available: boolean;
};

export function mapMenuItem(row: MenuItemRow): MenuItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price_cents / 100,
    category: row.category,
    emoji: row.emoji,
    ...(row.dietary ? { dietary: row.dietary } : {}),
    available: row.available,
  };
}

export async function getMenu(): Promise<MenuItem[]> {
  const result = await db.query<MenuItemRow>(`
    SELECT id, name, description, price_cents, category, emoji, dietary, available
    FROM menu_items
    ORDER BY sort_order, id
  `);

  return result.rows.map(mapMenuItem);
}
