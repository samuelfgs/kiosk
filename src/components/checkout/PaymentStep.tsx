import { formatCardNumber, money } from "./format";
import { StepHeader } from "./StepHeader";

type PaymentStepProps = {
  total: number;
  cardNumber: string;
  error: string;
  submitting: boolean;
  onBack: () => void;
  onCardNumberChange: (value: string) => void;
  onSubmit: () => void;
};

export function PaymentStep({
  total,
  cardNumber,
  error,
  submitting,
  onBack,
  onCardNumberChange,
  onSubmit,
}: PaymentStepProps) {
  const cardIsValid = cardNumber.replace(/\D/g, "").length === 16;

  return (
    <div className="min-h-screen bg-base-200 text-base-content" role="main">
      <StepHeader backLabel="Review" step="Step 3 / 3" onBack={onBack} />

      <div className="mx-auto w-[min(580px,calc(100%_-_36px))] py-9.5 text-center">
        <div className="mx-auto mb-4 grid size-25 place-items-center rounded-full bg-secondary text-[54px] text-secondary-content">
          💳
        </div>
        <p className="m-0 text-[11px] font-black tracking-[0.14em] text-primary">
          PAYMENT
        </p>
        <h1 className="m-2 text-[50px] font-bold tracking-[-0.05em]">
          {money.format(total)}
        </h1>

        <label className="my-6 block text-left">
          <span className="block text-xs text-base-content/60">
            Card number
          </span>
          <input
            className="input input-primary mt-2 h-16 w-full text-[28px]"
            aria-label="Card number"
            inputMode="numeric"
            autoFocus
            value={cardNumber}
            onChange={(event) =>
              onCardNumberChange(formatCardNumber(event.target.value))
            }
          />
        </label>

        {error && (
          <div className="alert alert-error my-3 font-bold" role="alert">
            {error}
          </div>
        )}

        <button
          className="btn btn-primary btn-lg h-15 w-full rounded-2xl text-lg font-black"
          disabled={submitting || !cardIsValid}
          onClick={onSubmit}
        >
          {submitting ? "Processing…" : `Pay ${money.format(total)}`}
        </button>
      </div>
    </div>
  );
}
