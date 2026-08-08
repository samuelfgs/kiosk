type StepHeaderProps = {
  backLabel: string;
  step: string;
  onBack: () => void;
};

export function StepHeader({ backLabel, step, onBack }: StepHeaderProps) {
  return (
    <div className="flex h-19 items-center justify-between border-b border-base-300 bg-base-100 px-3.5 sm:px-7.5">
      <button className="btn btn-outline" onClick={onBack}>
        ← {backLabel}
      </button>
      <span className="badge badge-soft badge-primary h-auto min-h-9.5 px-4 font-black">
        {step}
      </span>
    </div>
  );
}
