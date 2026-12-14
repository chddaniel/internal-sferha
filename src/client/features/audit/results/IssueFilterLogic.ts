import { getIssueDescriptor } from "@/shared/audit-issues";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import type { IssueSeverity } from "@/shared/audit-issues";

type AuditIssueRow = AuditResultsData["issues"][number];
export type IssueFilter = "all" | IssueSeverity;

export function getUniqueAffectedUrls(issues: AuditIssueRow[]): string[] {
  return [...new Set(issues.map((issue) => issue.pageUrl))];
}

export function resolveIssueSeverity(issue: {
  issueType: string;
  severity: string;
}): IssueSeverity {
  const descriptor = getIssueDescriptor(issue.issueType);
  if (descriptor) return descriptor.severity;
  return issue.severity === "critical" || issue.severity === "warning"
    ? issue.severity
    : "info";
}

export function filterIssueRows(
  issues: AuditIssueRow[],
  filter: IssueFilter,
): AuditIssueRow[] {
  return filter === "all"
    ? issues
    : issues.filter((issue) => resolveIssueSeverity(issue) === filter);
}

export function searchIssueRows(
  issues: AuditIssueRow[],
  query: string,
): AuditIssueRow[] {
  const term = query.trim().toLowerCase();
  if (!term) return issues;
  return issues.filter(({ issueType, pageUrl }) => {
    const title = getIssueDescriptor(issueType)?.title ?? issueType;
    return (
      pageUrl.toLowerCase().includes(term) ||
      title.toLowerCase().includes(term) ||
      issueType.toLowerCase().includes(term)
    );
  });
}

export function countIssuesBySeverity(
  issues: AuditIssueRow[],
): Record<IssueSeverity, number> {
  return issues.reduce(
    (counts, issue) => {
      counts[resolveIssueSeverity(issue)] += 1;
      return counts;
    },
    { critical: 0, warning: 0, info: 0 },
  );
}
