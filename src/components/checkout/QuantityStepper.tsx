import type { MenuItem } from "@/lib/menu";

type QuantityStepperProps = {
  item: MenuItem;
  quantity: number;
  onChange: (id: string, delta: number) => void;
  className?: string;
};

export function QuantityStepper({
  item,
  quantity,
  onChange,
  className = "",
}: QuantityStepperProps) {
  return (
    <div
      className={`join grid h-12.5 w-full grid-cols-[52px_1fr_52px] items-center overflow-hidden border-2 border-primary bg-base-100 text-center ${className}`}
    >
      <button
        className="btn btn-soft btn-primary join-item h-full min-h-0 rounded-none border-0 text-[27px] font-extrabold"
        aria-label={`Remove one ${item.name}`}
        onClick={() => onChange(item.id, -1)}
      >
        −
      </button>
      <b className="text-[19px]">{quantity}</b>
      <button
        className="btn btn-soft btn-primary join-item h-full min-h-0 rounded-none border-0 text-[27px] font-extrabold"
        aria-label={`Add one ${item.name}`}
        onClick={() => onChange(item.id, 1)}
      >
        +
      </button>
    </div>
  );
}
