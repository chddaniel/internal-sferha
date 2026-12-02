import { describe, expect, it } from "vitest";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import {
  countIssuesBySeverity,
  filterIssueRows,
  getUniqueAffectedUrls,
  resolveIssueSeverity,
} from "./IssueFilterLogic";

type AuditIssueRow = AuditResultsData["issues"][number];

const issue = (
  issueType: string,
  severity: AuditIssueRow["severity"] = "info",
): AuditIssueRow => ({
  auditId: "audit-123",
  id: `${issueType}-${severity}`,
  pageId: null,
  issueType,
  severity,
  pageUrl: `https://example.com/${issueType}`,
  detailsJson: null,
});

describe("audit issue severity helpers", () => {
  it("uses the registered descriptor severity for filtering", () => {
    const rows = [issue("missing-title", "info"), issue("title-too-long")];

    expect(resolveIssueSeverity(rows[0])).toBe("critical");
    expect(filterIssueRows(rows, "critical")).toEqual([rows[0]]);
  });

  it("keeps all rows for the all filter", () => {
    const rows = [issue("missing-title"), issue("title-too-long")];

    expect(filterIssueRows(rows, "all")).toEqual(rows);
  });

  it("counts issues using their resolved severity", () => {
    const rows = [
      issue("missing-title", "info"),
      issue("title-too-long", "warning"),
      issue("unknown-check", "critical"),
    ];

    expect(countIssuesBySeverity(rows)).toEqual({
      critical: 2,
      warning: 0,
      info: 1,
    });
  });

  it("copies each affected URL once", () => {
    const first = issue("missing-title");
    const duplicateUrl = { ...issue("title-too-long"), pageUrl: first.pageUrl };
    const other = issue("broken-link");

    expect(getUniqueAffectedUrls([first, duplicateUrl, other])).toEqual([
      first.pageUrl,
      other.pageUrl,
    ]);
  });
});
