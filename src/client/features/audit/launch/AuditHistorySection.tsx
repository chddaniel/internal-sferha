import { Link } from "@tanstack/react-router";
import { Link2, MoreHorizontal, ScanSearch, Trash2 } from "lucide-react";
import type { getAuditHistory } from "@/serverFunctions/audit";
import { formatDate, StatusBadge } from "@/client/features/audit/shared";
import { copyTextToClipboard } from "@/client/lib/clipboard";
import { captureClientEvent } from "@/client/lib/posthog";
import { AUDIT_EVENTS } from "@/client/features/audit/auditAnalytics";
import { toast } from "sonner";
import { canCompareAudits } from "@/shared/audit-comparison";
import { AuditComparisonModal } from "./AuditComparisonModal";

export function buildAuditReviewUrl(
  currentUrl: string,
  auditId: string,
  tab: "issues" | "pages" | "performance" = "pages",
): string {
  const url = new URL(currentUrl);
  url.search = new URLSearchParams({ auditId, tab }).toString();
  url.hash = "";
  return url.toString();
}

export function AuditHistorySection({
  projectId,
  compareCurrent,
  compareBaseline,
  onComparisonChange,
  history,
  isLoading,
  onDelete,
  onRerun,
}: {
  projectId: string;
  compareCurrent?: string;
  compareBaseline?: string;
  onComparisonChange: (current?: string, baseline?: string) => void;
  history: Awaited<ReturnType<typeof getAuditHistory>>;
  isLoading: boolean;
  onDelete: (auditId: string) => void;
  onRerun: (startUrl: string) => void;
}) {
  const current = history.find((audit) => audit.id === compareCurrent);
  const oldestByUrl = new Map<string, number>();
  for (const audit of history) {
    if (audit.status !== "completed") continue;
    const time = Date.parse(audit.startedAt);
    oldestByUrl.set(
      audit.startUrl,
      Math.min(time, oldestByUrl.get(audit.startUrl) ?? time),
    );
  }
  const [firstBaseline, ...otherBaselines] = current
    ? history.filter((audit) => canCompareAudits(audit, current))
    : [];

  if (history.length === 0 && !isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center text-base-content/40 space-y-3">
          <ScanSearch className="size-12 mx-auto opacity-30" />
          <p className="text-lg font-medium">No audits yet</p>
          <p className="mx-auto max-w-sm text-sm text-base-content/60">
            Start your first crawl above to get a prioritized list of technical
            issues to fix.
          </p>
          <a href="#audit-launch-url" className="link link-primary text-sm">
            Start your first audit
          </a>
        </div>
      </div>
    );
  }

  if (history.length === 0) return null;

  return (
    <div className="card bg-base-100 border border-base-300">
      <div className="card-body gap-3">
        <h2 className="card-title text-base">Previous Audits</h2>
        {compareCurrent && !isLoading && (!current || !firstBaseline) && (
          <div
            role="alert"
            className="flex items-center gap-2 text-sm text-warning"
          >
            This comparison is unavailable in this project.
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => onComparisonChange()}
            >
              Dismiss
            </button>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Date</th>
                <th>URL</th>
                <th>Status</th>
                <th>Pages</th>
                <th>Lighthouse</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map((audit) => (
                <tr key={audit.id} className="hover group">
                  <td className="text-xs text-base-content/70">
                    {formatDate(audit.startedAt)}
                  </td>
                  <td className="max-w-[220px] truncate">{audit.startUrl}</td>
                  <td>
                    <StatusBadge status={audit.status} />
                  </td>
                  <td>{audit.pagesTotal || audit.pagesCrawled}</td>
                  <td>
                    {audit.ranLighthouse ? (
                      <span className="badge badge-ghost badge-xs">Yes</span>
                    ) : null}
                  </td>
                  <td>
                    <HistoryActions
                      projectId={projectId}
                      auditId={audit.id}
                      startUrl={audit.startUrl}
                      onCompare={
                        audit.status === "completed" &&
                        Date.parse(audit.startedAt) >
                          (oldestByUrl.get(audit.startUrl) ?? Infinity)
                          ? () => onComparisonChange(audit.id)
                          : undefined
                      }
                      onDelete={onDelete}
                      onRerun={onRerun}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {current && firstBaseline && (
        <AuditComparisonModal
          key={current.id}
          projectId={projectId}
          current={current}
          baselines={[firstBaseline, ...otherBaselines]}
          baselineId={compareBaseline}
          onBaselineChange={(baseline) =>
            onComparisonChange(current.id, baseline)
          }
          onClose={() => onComparisonChange()}
        />
      )}
    </div>
  );
}

function HistoryActions({
  projectId,
  auditId,
  startUrl,
  onCompare,
  onDelete,
  onRerun,
}: {
  projectId: string;
  auditId: string;
  startUrl: string;
  onCompare?: () => void;
  onDelete: (auditId: string) => void;
  onRerun: (startUrl: string) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <Link
        to="/p/$projectId/audit"
        params={{ projectId }}
        search={{ auditId, tab: "pages" }}
        className="btn btn-primary btn-xs"
      >
        View
      </Link>
      <button
        type="button"
        className="btn btn-outline btn-xs"
        onClick={() => onRerun(startUrl)}
      >
        Rerun
      </button>
      {onCompare && (
        <button
          type="button"
          className="btn btn-outline btn-xs"
          onClick={onCompare}
        >
          Compare
        </button>
      )}
      <div className="dropdown dropdown-end">
        <button
          type="button"
          className="btn btn-ghost btn-xs btn-square"
          aria-label="Audit actions"
        >
          <MoreHorizontal className="size-3.5" />
        </button>
        <ul
          tabIndex={0}
          className="dropdown-content z-10 menu p-2 shadow-lg bg-base-100 border border-base-300 rounded-box w-40"
        >
          <li>
            <button
              onClick={() => {
                const url = buildAuditReviewUrl(window.location.href, auditId);
                void copyTextToClipboard(url)
                  .then(() => {
                    captureClientEvent(AUDIT_EVENTS.resultLinkCopied, {
                      tab: "pages",
                      source: "audit_history",
                    });
                    toast.success("Audit link copied");
                  })
                  .catch(() => toast.error("Could not copy audit link"));
              }}
            >
              <Link2 className="size-3.5" />
              Copy link
            </button>
          </li>
          <li>
            <button
              className="text-error"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(auditId);
              }}
            >
              <Trash2 className="size-3.5" />
              Delete audit
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}
