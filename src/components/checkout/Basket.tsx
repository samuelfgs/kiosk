import { money } from "./format";
import type { OrderLine } from "./types";

type BasketProps = {
  lines: OrderLine[];
  itemCount: number;
  total: number;
  onReview: () => void;
};

export function Basket({ lines, itemCount, total, onReview }: BasketProps) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 flex min-h-26 items-center gap-5 border-t border-base-300 bg-base-100 px-3.5 py-3 shadow-[0_-12px_35px_#17231e14] sm:px-7.5 ${itemCount ? "justify-end" : "justify-center"}`}
      role="region"
      aria-label="Current order"
      aria-live="polite"
    >
      {!itemCount ? (
        <div className="flex items-center gap-3 text-base-content/60">
          <span className="text-3xl">☝</span>
          <strong>Choose a snack to begin</strong>
        </div>
      ) : (
        <>
          <div className="mr-auto hidden sm:block">
            <small>
              {itemCount} {itemCount === 1 ? "ITEM" : "ITEMS"}
            </small>
            <div className="mt-2 flex">
              {lines.map((line) => (
                <span
                  className="relative -mr-1.5 grid size-10.5 place-items-center rounded-full border-[3px] border-base-100 bg-base-200 text-[23px]"
                  key={line.id}
                >
                  {line.emoji}
                  <b className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-[10px] text-primary-content">
                    {line.quantity}
                  </b>
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col">
            <small className="text-base-content/60">Total</small>
            <strong className="text-[27px]">{money.format(total)}</strong>
          </div>
          <button
            className="btn btn-primary btn-lg rounded-2xl font-black"
            onClick={onReview}
          >
            Review order →
          </button>
        </>
      )}
    </div>
  );
}
