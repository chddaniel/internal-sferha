import type { AuditResultsData } from "./types";
import { getUniqueAffectedUrls, groupIssues } from "./IssueFilterLogic";

function markdownText(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ").replace(/[\\`*_[\]<>#]/g, "\\$&");
}

/** Build a handoff document from the same findings shown in the audit. */
export function buildRemediationBrief(
  issues: AuditResultsData["issues"],
): string {
  const groups = groupIssues(issues);
  const urls = getUniqueAffectedUrls(issues);
  const lines = [
    "# Site audit remediation brief",
    "",
    `${issues.length} findings across ${urls.length} unique URLs and ${groups.length} issue types.`,
    "",
  ];

  for (const group of groups) {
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
      ...affectedUrls.map((url) => `- ${markdownText(url)}`),
      "",
    );
  }

  return lines.join("\n");
}
