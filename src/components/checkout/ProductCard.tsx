import type { MenuItem } from "@/lib/menu";
import { money } from "./format";
import { QuantityStepper } from "./QuantityStepper";

type ProductCardProps = {
  item: MenuItem;
  quantity: number;
  onChange: (id: string, delta: number) => void;
};

export function ProductCard({ item, quantity, onChange }: ProductCardProps) {
  const selected = quantity > 0;

  return (
    <div
      className={`card relative flex min-h-56 select-none flex-col items-center border-[3px] bg-base-100 p-3 text-center shadow-sm sm:min-h-59 sm:p-4 ${selected ? "border-primary" : "border-transparent"} ${item.available ? "" : "opacity-45 grayscale"}`}
    >
      <button
        className="flex w-full flex-1 cursor-pointer flex-col items-center border-0 bg-transparent text-base-content active:scale-[0.98] disabled:cursor-not-allowed"
        disabled={!item.available}
        aria-label={`Add ${item.name} for ${money.format(item.price)}`}
        onClick={() => onChange(item.id, 1)}
      >
        <span className="grid size-19 place-items-center rounded-full bg-secondary/40 text-[43px] sm:size-23.5 sm:text-5xl">
          {item.emoji}
        </span>
        <span className="mt-1.5 text-lg font-bold leading-tight">
          {item.name}
        </span>
        <span className="mt-1 hidden text-xs text-base-content/60 sm:block">
          {item.description}
        </span>
        <strong className="mt-2 block text-xl text-primary">
          {money.format(item.price)}
        </strong>
      </button>

      {!item.available && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] bg-base-100/70 text-lg font-black text-base-content">
          Sold out
        </span>
      )}

      {selected && (
        <QuantityStepper
          item={item}
          quantity={quantity}
          onChange={onChange}
          className="mt-auto"
        />
      )}
    </div>
  );
}
