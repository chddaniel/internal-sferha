import { expect, it } from "vitest";
import Papa from "papaparse";
import { compareAuditIssues } from "@/shared/audit-comparison";
import { buildAuditComparisonCsv } from "./auditComparisonExport";

it("exports both changes with audit context and sanitizes spreadsheet cells", () => {
  const pages = ["https://example.com/a", "https://example.com/b"].map(
    (url) => ({ url, fetchClass: "ok" }),
  );
  const issue = (index: number) => ({
    pageUrl: pages[index].url,
    issueType: "missing-title",
    severity: "critical" as const,
  });
  const result = compareAuditIssues(
    { pages, issues: [issue(0)] },
    { pages, issues: [issue(1)] },
  );
  const csv = buildAuditComparisonCsv(
    result,
    { id: "before", startedAt: "2026-12-17" },
    { id: "after", startedAt: "2026-12-18" },
    "=example",
  );
  const rows = Papa.parse<Record<string, string>>(csv, { header: true }).data;
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({
    Site: "'=example",
    "Earlier audit ID": "before",
    "Later audit ID": "after",
    "Shared URLs": "2",
    Change: "New",
    URL: pages[1].url,
    Issue: "Missing title tag",
  });
  expect(rows[1]).toMatchObject({
    Change: "No longer reported",
    URL: pages[0].url,
  });
});
