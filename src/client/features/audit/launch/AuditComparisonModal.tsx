import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { downloadAuditComparison } from "./auditComparisonExport";
import { Modal } from "@/client/components/Modal";
import { formatStartedAt } from "@/client/features/audit/shared";
import { copyTextToClipboard } from "@/client/lib/clipboard";
import {
  type getAuditHistory,
  getAuditIssueComparison,
} from "@/serverFunctions/audit";
import { getIssueDescriptor } from "@/shared/audit-issues";

export type AuditHistoryRow = Awaited<
  ReturnType<typeof getAuditHistory>
>[number];

export function AuditComparisonModal({
  projectId,
  current,
  baselines,
  baselineId: requestedBaselineId,
  onBaselineChange,
  onClose,
}: {
  projectId: string;
  current: AuditHistoryRow;
  baselines: [AuditHistoryRow, ...AuditHistoryRow[]];
  baselineId?: string;
  onBaselineChange: (id: string) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const baseline =
    baselines.find(({ id }) => id === requestedBaselineId) ?? baselines[0];
  const baselineId = baseline.id;
  const comparison = useQuery({
    queryKey: ["audit-issue-comparison", projectId, baselineId, current.id],
    queryFn: () =>
      getAuditIssueComparison({
        data: { projectId, baselineId, currentId: current.id },
      }),
  });

  return (
    <Modal labelledBy={titleId} maxWidth="max-w-3xl" onClose={onClose}>
      <div>
        <h3 id={titleId} className="text-lg font-semibold">
          Compare audit issues
        </h3>
        <p className="break-all text-sm text-base-content/70">
          {current.startUrl}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Earlier audit
          <select
            className="select select-bordered select-sm"
            value={baselineId}
            onChange={(event) => onBaselineChange(event.target.value)}
          >
            {baselines.map((audit) => (
              <option key={audit.id} value={audit.id}>
                {formatStartedAt(audit.startedAt)},{" "}
                {new Date(audit.startedAt).getFullYear()}
              </option>
            ))}
          </select>
        </label>
        <p className="py-1 text-sm">
          Compared with {formatStartedAt(current.startedAt)},{" "}
          {new Date(current.startedAt).getFullYear()}
        </p>
      </div>
      {comparison.isPending && <p role="status">Loading issue changes…</p>}
      {comparison.isError && (
        <div
          role="alert"
          className="flex items-center gap-3 text-sm text-error"
        >
          Could not compare these audits.
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void comparison.refetch()}
          >
            Retry
          </button>
        </div>
      )}
      {comparison.data && <ComparisonReport data={comparison.data} />}
      {comparison.data && (
        <button
          type="button"
          className="btn btn-outline btn-sm self-start"
          disabled={comparison.data.groups.length === 0 || comparison.isError}
          onClick={() => {
            if (comparison.data) {
              downloadAuditComparison(
                comparison.data,
                baseline,
                current,
                current.startUrl,
              );
            }
          }}
        >
          Download comparison CSV
        </button>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            void copyTextToClipboard(
              buildComparisonUrl(window.location.href, current.id, baselineId),
            ).then(
              () => toast.success("Comparison link copied"),
              () => toast.error("Could not copy comparison link"),
            );
          }}
        >
          Copy comparison link
        </button>
        <Link
          className="btn btn-ghost btn-sm"
          to="/p/$projectId/audit"
          params={{ projectId }}
          search={{ auditId: baselineId, tab: "issues" }}
          onClick={onClose}
        >
          Earlier audit issues
        </Link>
        <Link
          className="btn btn-ghost btn-sm"
          to="/p/$projectId/audit"
          params={{ projectId }}
          search={{ auditId: current.id, tab: "issues" }}
          onClick={onClose}
        >
          Later audit issues
        </Link>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

export function ComparisonReport({
  data,
}: {
  data: Awaited<ReturnType<typeof getAuditIssueComparison>>;
}) {
  return (
    <>
      <div className="space-y-1 text-sm" role="status">
        <p className="font-medium">
          {data.sharedPages} URLs successfully fetched in both audits
        </p>
        <p className="text-base-content/70">
          {data.baselinePages} pages recorded in the earlier audit and{" "}
          {data.currentPages} in the later audit. Changes only count URLs
          successfully fetched in both.
        </p>
        {data.sharedPages > 0 && (
          <p>
            {data.appeared} new issue occurrences · {data.cleared} no longer
            reported
          </p>
        )}
      </div>
      {data.sharedPages === 0 ? (
        <p className="text-sm">These audits have no comparable URLs.</p>
      ) : data.groups.length === 0 ? (
        <p className="text-sm">No issue changes on the shared URLs.</p>
      ) : (
        <div className="space-y-2">
          {data.groups.map((group) => (
            <details
              className="rounded-lg border border-base-300 p-3"
              key={group.issueType}
            >
              <summary className="cursor-pointer text-sm">
                <span className="font-medium">
                  {getIssueDescriptor(group.issueType)?.title ??
                    group.issueType}
                </span>
                {" · "}
                <span className="capitalize">{group.severity}</span>
                {" · "}
                {group.appeared.length} new · {group.cleared.length} no longer
                reported
              </summary>
              <ChangedUrls label="New" urls={group.appeared} />
              <ChangedUrls label="No longer reported" urls={group.cleared} />
            </details>
          ))}
        </div>
      )}
    </>
  );
}

const URL_PREVIEW_LIMIT = 25;

function ChangedUrls({ label, urls }: { label: string; urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <div className="mt-3 space-y-1 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          {label} ({urls.length})
        </p>
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          onClick={() => {
            void copyTextToClipboard(urls.join("\n")).then(
              () => toast.success("URLs copied"),
              () => toast.error("Could not copy URLs"),
            );
          }}
        >
          Copy URLs
        </button>
      </div>
      <ul className="space-y-1 pl-4">
        {urls.slice(0, URL_PREVIEW_LIMIT).map((url) => (
          <li className="break-all" key={url}>
            {url}
          </li>
        ))}
      </ul>
      {urls.length > URL_PREVIEW_LIMIT && (
        <p className="text-base-content/70">
          Showing {URL_PREVIEW_LIMIT} URLs. Copy URLs to get the full list.
        </p>
      )}
    </div>
  );
}

export function buildComparisonUrl(
  currentUrl: string,
  currentId: string,
  baselineId: string,
) {
  const url = new URL(currentUrl);
  url.search = new URLSearchParams({
    compareCurrent: currentId,
    compareBaseline: baselineId,
  }).toString();
  url.hash = "";
  return url.toString();
}
