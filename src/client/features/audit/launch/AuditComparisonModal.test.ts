import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { compareAuditIssues } from "@/shared/audit-comparison";
import { ComparisonReport } from "./AuditComparisonModal";

vi.mock("@/serverFunctions/audit", () => ({
  getAuditIssueComparison: vi.fn(),
}));

it("shows new and cleared URLs with the comparison coverage", () => {
  const pages = [
    "https://example.com/fixed",
    "https://example.com/regressed",
  ].map((url) => ({ url, fetchClass: "ok" }));
  const issueAt = (index: number) => ({
    pageUrl: pages[index].url,
    issueType: "missing-title",
    severity: "warning" as const,
  });
  const result = compareAuditIssues(
    { pages, issues: [issueAt(0)] },
    { pages, issues: [issueAt(1)] },
  );

  const report = renderToStaticMarkup(
    createElement(ComparisonReport, { data: result }),
  );
  expect(report).toContain("2 URLs successfully fetched in both audits");
  expect(report).toContain("Missing title tag");
  expect(report).toContain("1 new · 1 no longer reported");
  expect(report).toContain(pages[0].url);
  expect(report).toContain(pages[1].url);
});

it("shows a coverage message when no URLs can be compared", () => {
  const snapshot = { pages: [], issues: [] };
  const report = renderToStaticMarkup(
    createElement(ComparisonReport, {
      data: compareAuditIssues(snapshot, snapshot),
    }),
  );
  expect(report).toContain("These audits have no comparable URLs.");
  expect(report).not.toContain("No issue changes");
});
