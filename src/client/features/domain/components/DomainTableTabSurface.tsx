import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { TableExportMenu } from "@/client/components/table/TableBulkActionBar";
import { TableLoadingRows } from "@/client/features/domain/components/TableLoadingRows";

type DomainTableExportAction = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
};

type Props = {
  showFilters: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
  countLabel: string;
  totalCount: number | null;
  fallbackCount: number;
  exportActions: DomainTableExportAction[];
  filterPanel?: ReactNode;
  isLoading: boolean;
  showTableLoading: boolean;
  errorMessage: string | null;
  isRetrying: boolean;
  onRetry: () => void;
  children?: ReactNode;
  pagination: ReactNode;
};

export function DomainTableTabSurface({
  showFilters,
  onToggleFilters,
  activeFilterCount,
  countLabel,
  totalCount,
  fallbackCount,
  exportActions,
  filterPanel,
  isLoading,
  showTableLoading,
  errorMessage,
  isRetrying,
  onRetry,
  children,
  pagination,
}: Props) {
  return (
    <>
      <div className="flex items-center gap-2 px-4 py-2 border-b border-base-300">
        <button
          className={`btn btn-ghost btn-sm gap-1.5 ${showFilters ? "btn-active" : ""}`}
          onClick={onToggleFilters}
          title="Toggle filters"
          type="button"
        >
          <SlidersHorizontal className="size-3.5" />
          Filters
          {activeFilterCount > 0 ? (
            <span className="badge badge-xs badge-primary border-0 text-primary-content">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
        {errorMessage ? (
          <span className="text-sm text-error">{countLabel} unavailable</span>
        ) : (
          <span className="text-sm text-base-content/60">
            {(totalCount ?? fallbackCount).toLocaleString()} {countLabel}
          </span>
        )}
        <div className="flex-1" />
        {errorMessage ? null : <TableExportMenu actions={exportActions} />}
      </div>

      {filterPanel}

      {errorMessage ? (
        <div className="flex flex-col gap-3 rounded-lg border border-error/30 bg-error/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p role="alert" className="text-sm text-error">
            {errorMessage}
          </p>
          <button
            type="button"
            className="btn btn-outline btn-error btn-sm shrink-0"
            onClick={onRetry}
            disabled={isRetrying}
          >
            {isRetrying ? "Retrying…" : "Retry"}
          </button>
        </div>
      ) : (
        <>
          <div className="p-4">
            <div
              className={
                isLoading && !showTableLoading
                  ? "opacity-60 transition-opacity"
                  : "transition-opacity"
              }
            >
              {showTableLoading ? <TableLoadingRows /> : children}
            </div>
          </div>

          {pagination}
        </>
      )}
    </>
  );
}
