import type { AuditResultsData } from "./types";
import { getUniqueAffectedUrls, groupIssues } from "./IssueFilterLogic";

function markdownText(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ").replace(/[\\`*_[\]<>#]/g, "\\$&");
}

function formatEvidence(detailsJson: string | null): string | null {
  if (!detailsJson) return null;
  try {
    const details: unknown = JSON.parse(detailsJson);
    if (!details || typeof details !== "object" || Array.isArray(details))
      return null;
    const entries = Object.entries(details).filter(
      ([, value]) => value != null,
    );
    if (!entries.length) return null;
    return entries
      .map(
        ([key, value]) =>
          `${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`,
      )
      .join(" · ");
  } catch {
    return null;
  }
}

/** Build a handoff document from the same findings shown in the audit. */
export function buildRemediationBrief(
  issues: AuditResultsData["issues"],
  audit?: { id: string; startUrl: string },
): string {
  const groups = groupIssues(issues);
  const urls = getUniqueAffectedUrls(issues);
  const lines = [
    "# Site audit remediation brief",
    "",
    ...(audit
      ? [
          `Site: ${markdownText(audit.startUrl)}`,
          `Audit ID: ${markdownText(audit.id)}`,
          "",
        ]
      : []),
    `${issues.length} findings across ${urls.length} unique URLs and ${groups.length} issue types.`,
    "",
  ];

  for (const group of groups) {
    const evidenceByUrl = new Map<string, Set<string>>();
    for (const issue of group.issues) {
      const evidence = evidenceByUrl.get(issue.pageUrl) ?? new Set<string>();
      const detail = formatEvidence(issue.detailsJson);
      if (detail) evidence.add(detail);
      evidenceByUrl.set(issue.pageUrl, evidence);
    }
    const affectedUrls = getUniqueAffectedUrls(group.issues).toSorted();
    lines.push(
      `## ${markdownText(group.title)}`,
      "",
      `Severity: ${group.severity}`,
      "",
      group.explanation
        ? markdownText(group.explanation)
        : "Review the affected pages to determine the appropriate fix.",
      "",
      `Recommended fix: ${group.howToFix ? markdownText(group.howToFix) : "Review the finding and verify the fix on each affected page."}`,
      "",
      `Affected URLs (${affectedUrls.length})`,
      "",
      ...affectedUrls.flatMap((url) => [
        `- ${markdownText(url)}`,
        ...Array.from(
          evidenceByUrl.get(url) ?? [],
          (detail) => `  - Evidence: ${markdownText(detail)}`,
        ),
      ]),
      "",
    );
  }

  return lines.join("\n");
}
