import type { MenuItem } from "@/lib/menu";
import type { Cart, MenuCategory, OrderLine } from "./types";
import { Basket } from "./Basket";
import { ProductCard } from "./ProductCard";

const categories: MenuCategory[] = ["All", "Snacks", "Drinks", "Treats"];

type SelectionStepProps = {
  items: MenuItem[];
  cart: Cart;
  category: MenuCategory;
  lines: OrderLine[];
  itemCount: number;
  total: number;
  loading: boolean;
  error: string;
  onCategoryChange: (category: MenuCategory) => void;
  onQuantityChange: (id: string, delta: number) => void;
  onRetry: () => void;
  onReview: () => void;
};

export function SelectionStep({
  items,
  cart,
  category,
  lines,
  itemCount,
  total,
  loading,
  error,
  onCategoryChange,
  onQuantityChange,
  onRetry,
  onReview,
}: SelectionStepProps) {
  return (
    <div
      className="min-h-screen bg-base-200 pb-30 text-base-content"
      role="main"
    >
      <div className="flex h-19 items-center justify-end border-b border-base-300 bg-base-100 px-3.5 sm:px-7.5">
        <span className="badge badge-soft badge-primary h-auto min-h-9.5 px-4 font-black">
          Step 1 / 3 · Choose
        </span>
      </div>

      <div className="flex justify-end px-3.5 pb-4 pt-5.5 sm:px-7.5 sm:pt-7">
        <div
          className="flex max-w-full gap-2 overflow-x-auto"
          role="navigation"
          aria-label="Menu categories"
        >
          {categories.map((name) => (
            <button
              key={name}
              className={`btn btn-lg whitespace-nowrap rounded-full font-extrabold ${category === name ? "btn-neutral" : "btn-ghost bg-base-100"}`}
              onClick={() => onCategoryChange(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1500px] px-3.5 pb-9 sm:px-7.5">
        {loading ? (
          <Status icon="⏳" message="Loading menu…" />
        ) : error ? (
          <Status icon="😕" message={error}>
            <button
              className="btn btn-primary btn-lg font-black"
              onClick={onRetry}
            >
              Try again
            </button>
          </Status>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5 xl:grid-cols-4">
            {items.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                quantity={cart[item.id] || 0}
                onChange={onQuantityChange}
              />
            ))}
          </div>
        )}
      </div>

      <Basket
        lines={lines}
        itemCount={itemCount}
        total={total}
        onReview={onReview}
      />
    </div>
  );
}

function Status({
  icon,
  message,
  children,
}: {
  icon: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4.5 text-center text-base-content/60">
      <span className="text-6xl">{icon}</span>
      <strong className="max-w-md text-xl">{message}</strong>
      {children}
    </div>
  );
}
