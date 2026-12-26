import { useMemo, useState } from "react";
import { ChevronRight, Copy, FileDown } from "lucide-react";
import { toast } from "sonner";
import { type IssueSeverity } from "@/shared/audit-issues";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import { captureClientEvent } from "@/client/lib/posthog";
import { AUDIT_EVENTS } from "@/client/features/audit/auditAnalytics";
import { copyTextToClipboard } from "@/client/lib/clipboard";
import { downloadFile } from "@/client/lib/download";
import { buildRemediationBrief } from "./remediationBrief";
import {
  countIssuesBySeverity,
  groupIssues,
  filterIssueRows,
  getUniqueAffectedUrls,
  resolveIssueSeverity,
  searchIssueRows,
  type IssueFilter,
  type IssueGroup,
} from "@/client/features/audit/results/IssueFilterLogic";

export {
  countIssuesBySeverity,
  filterIssueRows,
  getUniqueAffectedUrls,
  resolveIssueSeverity,
  type IssueFilter,
} from "@/client/features/audit/results/IssueFilterLogic";

type AuditIssueRow = AuditResultsData["issues"][number];

const MAX_RENDERED_URLS = 100;

const SEVERITY_DOT: Record<IssueSeverity, string> = {
  critical: "bg-error",
  warning: "bg-warning",
  info: "bg-base-content/30",
};

const SEVERITY_RULE: Record<IssueSeverity, string> = {
  critical: "border-l-error/60",
  warning: "border-l-warning/60",
  info: "border-l-base-content/20",
};

const SEVERITY_LABEL: Record<IssueSeverity, string> = {
  critical: "Critical",
  warning: "Warning",
  info: "Info",
};

export function filterIssueGroups(
  groups: IssueGroup[],
  filter: IssueFilter,
): IssueGroup[] {
  return filter === "all"
    ? groups
    : groups.filter((group) => group.severity === filter);
}

export function IssuesView({
  audit,
  issues,
  filter = "all",
  onFilterChange,
  query,
  onQueryChange,
}: {
  audit?: { id: string; startUrl: string };
  issues: AuditIssueRow[];
  filter?: IssueFilter;
  onFilterChange?: (filter: IssueFilter) => void;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const [localFilter, setLocalFilter] = useState<IssueFilter>(filter);
  const activeFilter = onFilterChange ? filter : localFilter;
  const matches = useMemo(
    () => searchIssueRows(issues, query),
    [issues, query],
  );
  const severityCounts = useMemo(
    () => countIssuesBySeverity(matches),
    [matches],
  );
  const groups = useMemo(() => groupIssues(matches), [matches]);
  const filteredGroups = useMemo(
    () => filterIssueGroups(groups, activeFilter),
    [activeFilter, groups],
  );

  const visibleIssues = useMemo(
    () => filterIssueRows(matches, activeFilter),
    [matches, activeFilter],
  );

  const downloadBrief = () => {
    downloadFile(
      buildRemediationBrief(visibleIssues, audit),
      "audit-remediation-brief.md",
      "text/markdown",
    );
    captureClientEvent(AUDIT_EVENTS.resultExported, {
      format: "markdown",
      tab: "issues",
    });
  };

  const sections = useMemo(
    () =>
      (["critical", "warning", "info"] as const)
        .map((severity) => ({
          severity,
          groups: filteredGroups.filter((group) => group.severity === severity),
        }))
        .filter((section) => section.groups.length > 0),
    [filteredGroups],
  );

  if (issues.length === 0) {
    return (
      <div className="py-10 text-center text-base-content/60">
        <p className="font-medium">No issues recorded for this audit.</p>
        <p className="text-sm mt-1">
          Either the site is in great shape, or this audit ran before issue
          checks existed — run a new audit to get the full report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex w-full max-w-sm flex-col gap-1 text-sm">
          Search issues
          <input
            type="search"
            className="input input-bordered input-sm w-full"
            placeholder="Issue name or page URL"
            maxLength={2048}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </label>
        {query && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onQueryChange("")}
          >
            Clear search
          </button>
        )}
      </div>
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter issues by severity"
      >
        {(["all", "critical", "warning", "info"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={`btn btn-xs ${activeFilter === option ? "btn-primary" : "btn-ghost"}`}
            aria-pressed={activeFilter === option}
            aria-label={`Show ${option === "all" ? "all" : SEVERITY_LABEL[option]} issues (${option === "all" ? matches.length : severityCounts[option]})`}
            onClick={() => {
              setLocalFilter(option);
              onFilterChange?.(option);
              captureClientEvent(AUDIT_EVENTS.issueSeverityFiltered, {
                severity: option,
              });
            }}
          >
            {option === "all" ? "All issues" : SEVERITY_LABEL[option]}
            <span className="badge badge-xs border-0 bg-base-content/10 tabular-nums">
              {option === "all" ? matches.length : severityCounts[option]}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-outline btn-sm gap-1.5"
          disabled={visibleIssues.length === 0}
          onClick={downloadBrief}
        >
          <FileDown className="size-4" />
          Download remediation brief
        </button>
        <span className="text-xs text-base-content/60">
          Includes {visibleIssues.length} findings matching the current filters.
        </span>
      </div>
      {sections.length > 0 ? (
        <div className="border border-base-300 rounded-lg overflow-hidden">
          {sections.map((section) => (
            <IssueSection key={section.severity} section={section} />
          ))}
        </div>
      ) : (
        <p role="status" className="py-4 text-sm text-base-content/60">
          No issues match the current filters.
        </p>
      )}
    </div>
  );
}

function IssueSection({
  section,
}: {
  section: { severity: IssueSeverity; groups: IssueGroup[] };
}) {
  const issueCount = section.groups.reduce(
    (sum, group) => sum + group.issues.length,
    0,
  );

  return (
    <div className="border-t border-base-300 first:border-t-0">
      <div className="flex items-center gap-2 bg-base-200/60 px-4 py-1.5 border-b border-base-300/60">
        <span
          className={`size-1.5 rounded-full ${SEVERITY_DOT[section.severity]}`}
        />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-base-content/60">
          {SEVERITY_LABEL[section.severity]}
        </span>
        <span className="text-[11px] tabular-nums text-base-content/40">
          {issueCount}
        </span>
      </div>
      <div className="divide-y divide-base-300/60">
        {section.groups.map((group) => (
          <IssueRow key={group.issueType} group={group} />
        ))}
      </div>
    </div>
  );
}

function IssueRow({ group }: { group: IssueGroup }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={
        open
          ? `border-l-2 ${SEVERITY_RULE[group.severity]} bg-base-200/20`
          : "border-l-2 border-l-transparent"
      }
    >
      <button
        type="button"
        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-base-200/40 transition-colors"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span
          className={`size-2 shrink-0 rounded-full ${SEVERITY_DOT[group.severity]}`}
        />
        <span className="text-sm font-medium flex-1 min-w-0 truncate">
          {group.title}
        </span>
        <span className="text-xs tabular-nums text-base-content/50 shrink-0">
          {group.issues.length} {group.issues.length === 1 ? "page" : "pages"}
        </span>
        <ChevronRight
          className={`size-4 shrink-0 text-base-content/40 transition-transform ${
            open ? "rotate-90" : ""
          }`}
        />
      </button>

      {open && (
        <div className="pl-9 pr-4 pb-4 pt-0.5 space-y-3">
          {group.explanation && (
            <p className="text-sm text-base-content/70 max-w-prose">
              {group.explanation}
            </p>
          )}
          {group.howToFix && (
            <p className="text-sm max-w-prose">
              <span className="font-medium">How to fix: </span>
              <span className="text-base-content/80">{group.howToFix}</span>
            </p>
          )}
          <AffectedUrlList issues={group.issues} />
        </div>
      )}
    </div>
  );
}

function AffectedUrlList({ issues }: { issues: AuditIssueRow[] }) {
  const rendered = issues.slice(0, MAX_RENDERED_URLS);
  const remaining = issues.length - rendered.length;
  const urls = getUniqueAffectedUrls(issues);

  const copyUrls = async () => {
    try {
      await copyTextToClipboard(urls.join("\n"));
      toast.success(
        `${urls.length} affected URL${urls.length === 1 ? "" : "s"} copied`,
      );
    } catch {
      toast.error("Could not copy affected URLs");
    }
  };

  return (
    <div className="max-h-[320px] overflow-y-auto rounded border border-base-300/60 bg-base-100">
      <div className="flex items-center justify-between gap-2 border-b border-base-300/50 px-3 py-1.5">
        <span className="text-xs text-base-content/55">
          Affected URLs ({urls.length})
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1"
          aria-label={`Copy all ${urls.length} affected URLs`}
          onClick={() => void copyUrls()}
        >
          <Copy className="size-3" />
          Copy all
        </button>
      </div>
      {rendered.map((issue) => (
        <div
          key={issue.id}
          className="px-3 py-1.5 text-sm flex flex-col gap-0.5 border-b border-base-300/50 last:border-b-0"
        >
          <a
            className="link link-hover text-base-content/80 truncate"
            href={issue.pageUrl}
            target="_blank"
            rel="noreferrer"
            title={issue.pageUrl}
          >
            {issue.pageUrl}
          </a>
          <IssueDetails detailsJson={issue.detailsJson} />
        </div>
      ))}
      {remaining > 0 && (
        <div className="px-3 py-2 text-xs text-base-content/50">
          …and {remaining} more — copy all URLs above or export the CSV for full
          issue details.
        </div>
      )}
    </div>
  );
}

function parseDetails(detailsJson: string): Array<[string, unknown]> | null {
  try {
    const parsed: unknown = JSON.parse(detailsJson);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      return Object.entries(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

function IssueDetails({ detailsJson }: { detailsJson: string | null }) {
  const details = useMemo(
    () => (detailsJson ? parseDetails(detailsJson) : null),
    [detailsJson],
  );

  if (!details) return null;

  const entries = details.filter(
    ([, value]) => value !== null && value !== undefined,
  );
  if (entries.length === 0) return null;

  return (
    <span className="text-xs text-base-content/50 truncate">
      {entries
        .map(([key, value]) => {
          const rendered = Array.isArray(value)
            ? value.join(" → ")
            : String(value);
          return `${key}: ${rendered}`;
        })
        .join(" · ")}
    </span>
  );
}
