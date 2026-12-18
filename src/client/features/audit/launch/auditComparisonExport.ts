import { buildCsv, downloadCsv } from "@/client/lib/csv";
import { getIssueDescriptor } from "@/shared/audit-issues";
import type { compareAuditIssues } from "@/shared/audit-comparison";

type Comparison = ReturnType<typeof compareAuditIssues>;

export function buildAuditComparisonCsv(
  comparison: Comparison,
  baseline: { id: string; startedAt: string },
  current: { id: string; startedAt: string },
  startUrl: string,
) {
  const headers = [
    "Site",
    "Earlier audit ID",
    "Earlier audit started",
    "Later audit ID",
    "Later audit started",
    "Shared URLs",
    "Change",
    "Severity",
    "Issue type",
    "Issue",
    "URL",
    "How to fix",
  ];
  const rows = comparison.groups.flatMap((group) => {
    const descriptor = getIssueDescriptor(group.issueType);
    return (["appeared", "cleared"] as const).flatMap((direction) =>
      group[direction].map((url) => [
        startUrl,
        baseline.id,
        baseline.startedAt,
        current.id,
        current.startedAt,
        comparison.sharedPages,
        direction === "appeared" ? "New" : "No longer reported",
        group.severity,
        group.issueType,
        descriptor?.title ?? group.issueType,
        url,
        descriptor?.howToFix ?? "",
      ]),
    );
  });
  return buildCsv(headers, rows);
}

export function downloadAuditComparison(
  comparison: Comparison,
  baseline: { id: string; startedAt: string },
  current: { id: string; startedAt: string },
  startUrl: string,
) {
  downloadCsv(
    "audit-issue-comparison.csv",
    buildAuditComparisonCsv(comparison, baseline, current, startUrl),
  );
}
