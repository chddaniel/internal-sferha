import { expect, it, vi } from "vitest";
import { auditSearchSchema } from "@/types/schemas/audit";
import { buildComparisonUrl } from "./AuditComparisonModal";

vi.mock("@/serverFunctions/audit", () => ({
  getAuditIssueComparison: vi.fn(),
}));

it("links to a specific pair without carrying unrelated audit filters", () => {
  const link = new URL(
    buildComparisonUrl(
      "https://example.com/p/project/audit?auditId=other&severity=critical#issues",
      "current",
      "baseline",
    ),
  );
  expect(link.pathname).toBe("/p/project/audit");
  expect(link.hash).toBe("");
  const search = auditSearchSchema.parse(Object.fromEntries(link.searchParams));
  expect(search).toMatchObject({
    compareCurrent: "current",
    compareBaseline: "baseline",
  });
  expect(search.auditId).toBeUndefined();
  expect(search.severity).toBe("all");
});
