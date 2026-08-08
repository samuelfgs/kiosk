import { money } from "./format";
import type { OrderLine } from "./types";
import { QuantityStepper } from "./QuantityStepper";
import { StepHeader } from "./StepHeader";

type ReviewStepProps = {
  lines: OrderLine[];
  itemCount: number;
  subtotal: number;
  tax: number;
  total: number;
  onBack: () => void;
  onPayment: () => void;
  onQuantityChange: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
};

export function ReviewStep({
  lines,
  itemCount,
  subtotal,
  tax,
  total,
  onBack,
  onPayment,
  onQuantityChange,
  onRemove,
}: ReviewStepProps) {
  return (
    <div className="min-h-screen bg-base-200 text-base-content" role="main">
      <StepHeader backLabel="Menu" step="Step 2 / 3" onBack={onBack} />

      <div className="mx-auto w-[min(980px,calc(100%_-_40px))] py-7.5 pb-11">
        <div className="mb-5.5 flex items-end justify-between gap-5">
          <div>
            <p className="m-0 text-[11px] font-black tracking-[0.14em] text-primary">
              ORDER REVIEW
            </p>
            <h1 className="mt-1 text-[34px] font-bold leading-none tracking-[-0.05em] sm:text-[43px]">
              Make sure it looks right
            </h1>
          </div>
          <strong className="badge badge-soft badge-primary h-auto px-4 py-3">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </strong>
        </div>

        {lines.length ? (
          <>
            <div className="grid gap-3">
              {lines.map((line) => (
                <div
                  key={line.id}
                  className="grid min-h-27.5 grid-cols-[60px_1fr] items-center gap-3 rounded-[20px] border-2 border-base-300 bg-base-100 p-3 sm:grid-cols-[75px_1fr_170px_100px] sm:gap-4 sm:px-4"
                >
                  <span className="grid size-15 place-items-center rounded-[18px] bg-secondary/40 text-4xl sm:size-17 sm:text-[40px]">
                    {line.emoji}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 className="m-0 text-xl font-bold">{line.name}</h2>
                    <small className="text-base-content/60">
                      {money.format(line.price)} each
                    </small>
                    <strong className="text-primary">
                      {money.format(line.price * line.quantity)}
                    </strong>
                  </div>
                  <QuantityStepper
                    item={line}
                    quantity={line.quantity}
                    onChange={onQuantityChange}
                    className="col-start-1 sm:col-auto"
                  />
                  <button
                    className="btn btn-outline btn-error col-start-2 min-h-12.5 font-extrabold sm:col-auto"
                    onClick={() => onRemove(line.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="card ml-auto mt-5.5 w-full bg-base-100 p-5.5 shadow-sm sm:w-[410px]">
              <SummaryLine label="Subtotal" value={money.format(subtotal)} />
              <SummaryLine label="Tax" value={money.format(tax)} />
              <div className="mt-2 flex justify-between border-t-2 border-base-300 pt-4 text-[23px] font-bold">
                <span>Total</span>
                <strong className="text-[29px] text-primary">
                  {money.format(total)}
                </strong>
              </div>
            </div>

            <div className="mt-5.5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button className="btn btn-outline btn-lg" onClick={onBack}>
                ← Add more items
              </button>
              <button
                className="btn btn-primary btn-lg font-black"
                onClick={onPayment}
              >
                Continue to payment →
              </button>
            </div>
          </>
        ) : (
          <div className="card bg-base-100 px-5 py-17.5 text-center shadow-sm">
            <span className="text-6xl">🛒</span>
            <h2 className="my-4 text-2xl">Your order is empty</h2>
            <button
              className="btn btn-primary btn-lg self-center font-black"
              onClick={onBack}
            >
              Back to menu
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1.5">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
