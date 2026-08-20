import { money } from "./format";
import type { OrderLine, PromoPreview } from "./types";
import { QuantityStepper } from "./QuantityStepper";
import { StepHeader } from "./StepHeader";

type ReviewStepProps = {
  lines: OrderLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  promoCode: string;
  promo: PromoPreview | null;
  promoError: string;
  checkingPromo: boolean;
  onBack: () => void;
  onPayment: () => void;
  onPromoCodeChange: (value: string) => void;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
  onQuantityChange: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
};

export function ReviewStep({
  lines,
  itemCount,
  subtotal,
  discount,
  tax,
  total,
  promoCode,
  promo,
  promoError,
  checkingPromo,
  onBack,
  onPayment,
  onPromoCodeChange,
  onApplyPromo,
  onRemovePromo,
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

            <div className="mt-5.5 grid gap-4 sm:grid-cols-[1fr_410px] sm:items-start">
              <div className="card bg-base-100 p-5.5 shadow-sm">
                <h2 className="m-0 text-xl font-bold">Promo code</h2>
                <p className="mb-4 mt-1 text-sm text-base-content/60">
                  You can use one promo per order.
                </p>

                {promo ? (
                  <div
                    className="alert alert-success flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                    role="status"
                  >
                    <div className="min-w-0 flex-1">
                      <strong className="block break-all">{promo.code}</strong>
                      <span className="text-sm">
                        {promo.discountType === "percentage"
                          ? `${promo.discountValue}% off`
                          : `${money.format(promo.discountValue / 100)} off`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={onRemovePromo}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form
                    className="flex flex-col gap-2 sm:flex-row"
                    onSubmit={(event) => {
                      event.preventDefault();
                      onApplyPromo();
                    }}
                  >
                    <input
                      className="input input-bordered h-12 min-w-0 flex-1 uppercase"
                      aria-label="Promo code"
                      autoComplete="off"
                      maxLength={50}
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(event) =>
                        onPromoCodeChange(event.target.value.toUpperCase())
                      }
                    />
                    <button
                      className="btn btn-neutral h-12 font-extrabold"
                      disabled={checkingPromo || !promoCode.trim()}
                      type="submit"
                    >
                      {checkingPromo ? "Checking…" : "Apply"}
                    </button>
                  </form>
                )}

                {promoError && (
                  <div className="alert alert-error mt-3" role="alert">
                    {promoError}
                  </div>
                )}
              </div>

              <div
                className="card w-full bg-base-100 p-5.5 shadow-sm"
                aria-live="polite"
              >
                <SummaryLine label="Subtotal" value={money.format(subtotal)} />
                {promo && (
                  <SummaryLine
                    label={`Promo (${promo.code})`}
                    value={`−${money.format(discount)}`}
                    accent
                  />
                )}
                <SummaryLine label="Tax" value={money.format(tax)} />
                <div className="mt-2 flex justify-between border-t-2 border-base-300 pt-4 text-[23px] font-bold">
                  <span>Total</span>
                  <strong className="text-[29px] text-primary">
                    {money.format(total)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="mt-5.5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button className="btn btn-outline btn-lg" onClick={onBack}>
                ← Add more items
              </button>
              <button
                className="btn btn-primary btn-lg font-black"
                disabled={checkingPromo}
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

function SummaryLine({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between py-1.5">
      <span>{label}</span>
      <strong className={accent ? "text-primary" : undefined}>{value}</strong>
    </div>
  );
}
