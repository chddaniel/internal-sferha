import { AlertCircle, Loader2 } from "lucide-react";
import { Modal } from "@/client/components/Modal";

export function RemoveSavedKeywordsError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function DeleteSavedKeywordsModal({
  selectedCount,
  isPending,
  onClose,
  onConfirm,
}: {
  selectedCount: number;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal onClose={onClose} labelledBy="delete-keywords-title">
      <h3 id="delete-keywords-title" className="text-lg font-semibold">
        Delete keywords?
      </h3>
      <p className="text-sm text-base-content/70">
        This will permanently delete {selectedCount} saved keyword
        {selectedCount !== 1 ? "s" : ""}.
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-error btn-sm gap-1"
          onClick={onConfirm}
          disabled={isPending}
        >
          {isPending ? <Loader2 className="size-3 animate-spin" /> : null}
          Delete {selectedCount} keyword
          {selectedCount !== 1 ? "s" : ""}
        </button>
      </div>
    </Modal>
  );
}

export function RefreshSavedKeywordMetricsModal({
  isPending,
  onClose,
  onConfirm,
}: {
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      labelledBy="refresh-keyword-metrics-title"
      maxWidth="max-w-md"
    >
      <div>
        <h3
          id="refresh-keyword-metrics-title"
          className="text-lg font-semibold"
        >
          Refresh all keyword stats?
        </h3>
        <p className="mt-1 text-sm text-base-content/70">
          This fetches fresh metrics for every saved keyword in this project,
          including keywords hidden by your current filters.
        </p>
      </div>
      <div className="alert alert-warning text-sm">
        <AlertCircle className="size-4 shrink-0" />
        <span>
          DataForSEO lookups are metered and may use your provider balance or
          hosted SEO data credits. Final usage depends on the provider response.
        </span>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm gap-1"
          onClick={onConfirm}
          disabled={isPending}
        >
          {isPending ? <Loader2 className="size-3 animate-spin" /> : null}
          Refresh metrics
        </button>
      </div>
    </Modal>
  );
}
