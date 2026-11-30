import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { SearchConsoleConnectionCard } from "@/client/features/gsc/SearchConsoleConnectionCard";
import { AUDIT_ISSUE_TYPES } from "@/shared/audit-issues";
import {
  getAuditRerunSearch,
  getAuditReviewSearch,
} from "@/client/features/dashboard/dashboardAuditActions";

import {
  formatCount,
  formatCtr,
  formatPosition,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { getSearchPerformanceReport } from "@/serverFunctions/searchPerformance";
import {
  CardShell,
  EmptyCardBody,
  formatDay,
  moreDetailsClass,
  newLost,
  PercentDelta,
  Stat,
} from "@/client/features/dashboard/cardParts";
import type {
  DashboardAuditSummary,
  DashboardBacklinkSummary,
} from "@/server/features/dashboard/services/DashboardService";

// Plain string-keyed view of the registry: issue types from the DB are not
// statically guaranteed to be registry keys.
const issueTitles: Record<string, string | undefined> = Object.fromEntries(
  Object.entries(AUDIT_ISSUE_TYPES).map(([key, value]) => [key, value.title]),
);

export function GscCard({
  projectId,
  connected,
}: {
  projectId: string;
  connected: boolean;
}) {
  const reportQuery = useQuery({
    queryKey: ["dashboardGscReport", projectId],
    queryFn: () =>
      getSearchPerformanceReport({
        data: { projectId, dateRange: "last_28_days" },
      }),
    enabled: connected,
  });

  // Not connected (or a dead grant discovered by the report call): the
  // connection card sells and runs the whole flow itself.
  if (!connected || (reportQuery.data && !reportQuery.data.connected)) {
    return (
      <div id="connect-gsc">
        <SearchConsoleConnectionCard projectId={projectId} />
      </div>
    );
  }

  const report = reportQuery.data;
  const comparisonTitle = report?.connected
    ? `Compared with ${report.range.prevStartDate} to ${report.range.prevEndDate}`
    : undefined;

  return (
    <CardShell
      title="Search performance"
      stamp="Google Search Console · last 28 days"
      action={
        <Link
          to="/p/$projectId/search-performance"
          params={{ projectId }}
          className={moreDetailsClass}
        >
          More details
        </Link>
      }
    >
      {reportQuery.isPending ? (
        <div className="grid grid-cols-2 gap-3" aria-busy>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-20" />
          ))}
        </div>
      ) : reportQuery.isError ? (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm text-base-content/60">
            Couldn&rsquo;t load Search Console data. Try again.
          </p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => void reportQuery.refetch()}
            disabled={reportQuery.isFetching}
          >
            {reportQuery.isFetching ? "Retrying…" : "Retry"}
          </button>
        </div>
      ) : report?.connected ? (
        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Clicks"
            value={formatCount(report.totals.clicks)}
            sub={
              <PercentDelta
                current={report.totals.clicks}
                previous={report.prevTotals.clicks}
                title={comparisonTitle}
              />
            }
          />
          <Stat
            label="Impressions"
            value={formatCount(report.totals.impressions)}
            sub={
              <PercentDelta
                current={report.totals.impressions}
                previous={report.prevTotals.impressions}
                title={comparisonTitle}
              />
            }
          />
          <Stat
            label="CTR"
            value={formatCtr(report.totals.ctr)}
            sub={
              <PercentDelta
                current={report.totals.ctr}
                previous={report.prevTotals.ctr}
                title={comparisonTitle}
              />
            }
          />
          <Stat
            label="Avg position"
            value={formatPosition(report.totals.position)}
            sub={
              <PercentDelta
                current={report.totals.position}
                previous={report.prevTotals.position}
                lowerIsBetter
                title={`${comparisonTitle ?? "Previous period"} · lower is better`}
              />
            }
          />
          <p className="col-span-2 text-xs text-base-content/55">
            Search Console data covers {report.range.startDate} through{" "}
            {report.range.endDate}. Recent data may be delayed.
          </p>
        </div>
      ) : null}
    </CardShell>
  );
}

export function AuditHealthCard({
  projectId,
  audit,
}: {
  projectId: string;
  audit: DashboardAuditSummary | null;
}) {
  if (!audit) {
    return (
      <CardShell title="Site audit">
        <EmptyCardBody
          message="Crawl your site for broken links, missing tags and indexability problems."
          cta={
            <Link
              to="/p/$projectId/audit"
              params={{ projectId }}
              className="btn btn-primary btn-sm"
            >
              Run an audit
            </Link>
          }
        />
      </CardShell>
    );
  }

  return (
    <CardShell
      title="Site audit"
      stamp={`Site audit · ${
        audit.status === "completed"
          ? `crawled ${audit.pagesCrawled} pages · ${formatDay(audit.startedAt)}`
          : audit.status === "running"
            ? "crawl in progress"
            : "last crawl failed"
      }`}
      action={
        <Link
          to="/p/$projectId/audit"
          params={{ projectId }}
          search={getAuditReviewSearch(audit)}
          className={moreDetailsClass}
        >
          {audit.status === "running" ? "View progress" : "Review audit"}
        </Link>
      }
    >
      {audit.topIssues.length === 0 && audit.status === "completed" ? (
        <div className="flex items-center gap-2 text-sm text-base-content/70">
          <Check className="size-4 text-success" />
          No issues found — your site looks healthy.
        </div>
      ) : audit.topIssues.length === 0 ? (
        <p className="text-sm text-base-content/70">
          {audit.status === "running"
            ? "No issues found so far — the crawl is still checking your site."
            : "The crawl failed, so it couldn’t confirm whether your site is healthy."}
        </p>
      ) : (
        <ul className="space-y-2">
          {audit.topIssues.map((issue) => (
            <li
              key={issue.issueType}
              className="flex items-center justify-between gap-2 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`size-2 shrink-0 rounded-full ${
                    issue.severity === "critical"
                      ? "bg-error"
                      : issue.severity === "warning"
                        ? "bg-warning"
                        : "bg-base-content/30"
                  }`}
                />
                <span className="truncate">
                  {issueTitles[issue.issueType] ?? issue.issueType}
                </span>
              </span>
              <span className="shrink-0 tabular-nums text-base-content/60">
                {issue.count} {issue.count === 1 ? "page" : "pages"}
              </span>
            </li>
          ))}
          {audit.totalIssueTypes > audit.topIssues.length ? (
            <li className="text-xs text-base-content/50">
              + {audit.totalIssueTypes - audit.topIssues.length} more issue
              {audit.totalIssueTypes - audit.topIssues.length === 1 ? "" : "s"}
            </li>
          ) : null}
        </ul>
      )}
      {audit.status !== "running" ? (
        <div className="mt-4">
          <Link
            to="/p/$projectId/audit"
            params={{ projectId }}
            search={getAuditRerunSearch(audit)}
            className="btn btn-outline btn-sm"
          >
            Run this audit again
          </Link>
        </div>
      ) : null}
    </CardShell>
  );
}

export function BacklinkPulseCard({
  projectId,
  backlinks,
  refreshing,
  refreshFailed,
  onRetry,
}: {
  projectId: string;
  backlinks: DashboardBacklinkSummary | null;
  refreshing: boolean;
  refreshFailed: boolean;
  onRetry: () => void;
}) {
  if (!backlinks && refreshing) {
    return (
      <CardShell title="Backlink pulse" stamp="Taking your first snapshot…">
        <div className="grid grid-cols-2 gap-3" aria-busy>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-20" />
          ))}
        </div>
      </CardShell>
    );
  }

  if (!backlinks) {
    return (
      <CardShell title="Backlink pulse">
        {refreshFailed ? (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-warning">
              Couldn&rsquo;t take the first backlink snapshot.
            </p>
            <p className="text-xs text-base-content/55">
              Snapshot lookups use DataForSEO and may consume usage credits.
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onRetry}
            >
              Retry snapshot
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-base-content/60">
              Take a snapshot to see who links to your domain and track new or
              lost links.
            </p>
            <p className="text-xs text-base-content/55">
              Snapshot lookups use DataForSEO and may consume usage credits.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onRetry}
            >
              Take first snapshot
            </button>
          </div>
        )}
      </CardShell>
    );
  }

  return (
    <CardShell
      title="Backlink pulse"
      stamp={`Backlinks · snapshot ${formatDay(backlinks.capturedAt)}${
        backlinks.stale ? " · over 24 hours old" : ""
      }${refreshing ? " · refreshing…" : ""}`}
      action={
        <Link
          to="/p/$projectId/backlinks"
          params={{ projectId }}
          search={{ target: backlinks.domain, scope: "domain" }}
          className={moreDetailsClass}
        >
          More details
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="Ref. domains"
          value={
            backlinks.referringDomains === null
              ? "—"
              : backlinks.referringDomains.toLocaleString()
          }
        />
        <Stat
          label="Backlinks"
          value={
            backlinks.backlinks === null
              ? "—"
              : backlinks.backlinks.toLocaleString()
          }
        />
        <Stat
          label="New links"
          value={`▲ ${newLost(backlinks.newBacklinks)}`}
          tone={
            backlinks.newBacklinks && backlinks.newBacklinks > 0
              ? "success"
              : undefined
          }
        />
        <Stat
          label="Lost links"
          value={`▼ ${newLost(backlinks.lostBacklinks)}`}
          tone={
            backlinks.lostBacklinks && backlinks.lostBacklinks > 0
              ? "error"
              : undefined
          }
        />
      </div>
      {backlinks.stale ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            {refreshFailed ? (
              <p role="alert" className="text-xs text-warning">
                Refresh failed. Showing the last snapshot.
              </p>
            ) : null}
            <p className="text-xs text-base-content/55">
              Refreshing uses DataForSEO and may consume usage credits.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={onRetry}
            disabled={refreshing}
          >
            {refreshing
              ? "Refreshing…"
              : refreshFailed
                ? "Retry refresh"
                : "Refresh snapshot"}
          </button>
        </div>
      ) : null}
    </CardShell>
  );
}
