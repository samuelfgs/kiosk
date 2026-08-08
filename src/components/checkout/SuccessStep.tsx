import { money } from "./format";

type SuccessStepProps = {
  orderId: string;
  total: number;
  onRestart: () => void;
};

export function SuccessStep({ orderId, total, onRestart }: SuccessStepProps) {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-primary p-10 text-center text-primary-content"
      role="main"
    >
      <div className="grid size-28.5 place-items-center rounded-full bg-secondary text-6xl text-secondary-content">
        ✓
      </div>
      <p className="m-0 mt-5.5 text-[11px] font-black tracking-[0.14em] text-secondary">
        ORDER {orderId}
      </p>
      <h1 className="m-2 text-[52px] font-bold tracking-[-0.05em]">
        Grab your snacks!
      </h1>
      <p className="text-primary-content/80">
        Your order is ready at the counter.
      </p>
      <strong className="mb-6 mt-2 text-[35px]">{money.format(total)}</strong>
      <button
        className="btn btn-secondary btn-lg font-black"
        onClick={onRestart}
      >
        Start new order
      </button>
    </div>
  );
}
