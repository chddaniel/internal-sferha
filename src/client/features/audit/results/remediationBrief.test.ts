import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AuditResultsData } from "./types";
import { IssuesView } from "./IssuesView";
import { filterIssueRows, searchIssueRows } from "./IssueFilterLogic";
import { buildRemediationBrief } from "./remediationBrief";

type Issue = AuditResultsData["issues"][number];

function issue(
  issueType: string,
  pageUrl: string,
  severity: Issue["severity"] = "info",
): Issue {
  return {
    id: `${issueType}-${pageUrl}`,
    auditId: "audit",
    pageId: null,
    issueType,
    pageUrl,
    severity,
    detailsJson: null,
  };
}

describe("audit remediation brief", () => {
  const rows = [
    issue("missing-meta-description", "https://example.com/about"),
    issue("missing-title", "https://example.com/shop"),
    issue("missing-title", "https://example.com/shop"),
    issue("missing-title", "https://example.com/shop/item"),
  ];

  it("prioritizes findings and includes guidance and unique URLs", () => {
    const brief = buildRemediationBrief(rows);
    expect(brief).toContain(
      "4 findings across 3 unique URLs and 2 issue types.",
    );
    expect(brief.indexOf("## Missing title tag")).toBeLessThan(
      brief.indexOf("## Missing meta description"),
    );
    expect(brief).toContain("Severity: critical");
    expect(brief).toContain("Recommended fix: Add a unique");
    expect(brief).toContain("Affected URLs (2)");
    expect(brief.split("- https://example.com/shop\n").length - 1).toBe(1);
    expect(brief).toContain("- https://example.com/shop/item");
  });

  it("exports only the search and severity matches", () => {
    const filtered = filterIssueRows(
      searchIssueRows(rows, "/shop"),
      "critical",
    );
    const brief = buildRemediationBrief(filtered);
    expect(brief).toContain("3 findings across 2 unique URLs");
    expect(brief).not.toContain("example.com/about");
    expect(brief).not.toContain("Missing meta description");
  });

  it("includes audit context and deduplicated evidence for each URL", () => {
    const row = {
      ...issue("broken-internal-link", "https://example.com/shop"),
      detailsJson: JSON.stringify({
        targetUrl: "https://example.com/gone",
        targetStatus: 404,
      }),
    };
    const brief = buildRemediationBrief(
      [
        row,
        row,
        {
          ...row,
          pageUrl: "https://example.com/about",
          detailsJson: "{invalid",
        },
      ],
      {
        id: "audit-123",
        startUrl: "https://example.com",
      },
    );
    expect(brief).toContain("Site: https://example.com");
    expect(brief).toContain("Audit ID: audit-123");
    expect(brief).toContain("targetUrl: https://example.com/gone");
    expect(brief).toContain("targetStatus: 404");
    expect(brief.split("Evidence:").length - 1).toBe(1);
  });

  it("handles unknown checks and escapes Markdown control characters", () => {
    const brief = buildRemediationBrief([
      issue("custom\n# heading", "https://example.com/[test]"),
    ]);
    expect(brief).toContain("## custom \\# heading");
    expect(brief).toContain("https://example.com/\\[test\\]");
    expect(brief).toContain("Review the finding and verify the fix");
    expect(buildRemediationBrief([])).toContain("0 findings");
  });

  it("shows the filtered count and disables download for no matches", () => {
    const markup = renderToStaticMarkup(
      createElement(IssuesView, {
        issues: rows,
        filter: "critical",
        query: "/absent",
        onFilterChange: vi.fn(),
        onQueryChange: vi.fn(),
      }),
    );
    expect(markup).toContain("Download remediation brief");
    expect(markup).toContain("disabled");
    expect(markup).toContain("Includes 0 findings");
  });
});
