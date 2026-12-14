import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { auditSearchSchema } from "@/types/schemas/audit";
import { IssuesView } from "./IssuesView";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import {
  countIssuesBySeverity,
  filterIssueRows,
  getUniqueAffectedUrls,
  resolveIssueSeverity,
  searchIssueRows,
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

describe("audit issue search", () => {
  const critical = {
    ...issue("missing-title"),
    pageUrl: "https://example.com/Shop/shoes",
  };
  const informational = {
    ...issue("title-too-long"),
    pageUrl: "https://example.com/shop/hats",
  };
  const other = {
    ...issue("missing-title"),
    pageUrl: "https://example.com/about",
  };
  const rows = [critical, informational, other];

  it("finds matching URLs and issue titles with case-insensitive search", () => {
    expect(searchIssueRows(rows, " /SHOP/ ")).toEqual([
      critical,
      informational,
    ]);
    expect(searchIssueRows(rows, "missing title")).toEqual([critical, other]);
    expect(searchIssueRows(rows, "  ")).toBe(rows);
    expect(searchIssueRows(rows, "/blog/")).toEqual([]);
  });

  it("restores shared filters and renders only groups matching both", () => {
    const { issueQuery, severity } = auditSearchSchema.parse({
      issueQuery: "/shop/",
      severity: "critical",
    });
    const markup = renderToStaticMarkup(
      createElement(IssuesView, {
        issues: rows,
        filter: severity,
        query: issueQuery ?? "",
        onFilterChange: vi.fn(),
        onQueryChange: vi.fn(),
      }),
    );

    expect(markup).toContain('value="/shop/"');
    expect(markup).toContain('aria-label="Show all issues (2)"');
    expect(markup).toContain('aria-label="Show Critical issues (1)"');
    expect(markup).toContain("Missing title");
    expect(markup).not.toContain("Title too long");
    expect(
      filterIssueRows(searchIssueRows(rows, issueQuery ?? ""), severity),
    ).toEqual([critical]);
  });
});
