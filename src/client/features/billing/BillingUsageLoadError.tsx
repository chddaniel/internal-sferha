export function BillingUsageLoadError({
  hasData,
  isRetrying,
  onRetry,
}: {
  hasData: boolean;
  isRetrying: boolean;
  onRetry: () => Promise<unknown>;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 text-xs text-error"
    >
      <span>
        {hasData
          ? "Couldn't refresh usage. Showing the last loaded data."
          : "Couldn't load usage right now."}
      </span>
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        disabled={isRetrying}
        onClick={() => void onRetry()}
      >
        {isRetrying ? "Retrying…" : "Try again"}
      </button>
    </div>
  );
}
