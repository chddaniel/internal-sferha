import { describe, expect, it } from "vitest";
import { canCompareAudits, compareAuditIssues } from "./audit-comparison";

const page = (url: string, fetchClass = "ok") => ({ url, fetchClass });
const issue = (pageUrl: string, issueType = "missing-title") => ({
  pageUrl,
  issueType,
  severity: "warning" as const,
});

describe("audit issue comparisons", () => {
  it("compares issue types by URL and excludes missing or blocked coverage", () => {
    const shared = ["regressed", "fixed", "persistent"].map((url) => page(url));
    const baseline = {
      pages: [...shared, page("old"), page("blocked")],
      issues: [
        issue("fixed"),
        issue("persistent"),
        issue("old"),
        issue("blocked"),
      ],
    };
    const current = {
      pages: [...shared, page("new"), page("blocked", "blocked")],
      issues: [
        issue("regressed"),
        issue("regressed"),
        issue("persistent"),
        issue("new"),
        issue("persistent", "missing-h1"),
      ],
    };

    const result = compareAuditIssues(baseline, current);
    expect(result).toMatchObject({
      baselinePages: 5,
      currentPages: 5,
      sharedPages: 3,
      appeared: 2,
      cleared: 1,
    });
    expect(result.groups).toHaveLength(2);
    expect(
      result.groups.find(({ issueType }) => issueType === "missing-title"),
    ).toMatchObject({ appeared: ["regressed"], cleared: ["fixed"] });
    expect(
      result.groups.find(({ issueType }) => issueType === "missing-h1"),
    ).toMatchObject({ appeared: ["persistent"], cleared: [] });
  });

  it("distinguishes no overlap from a comparable audit with no changes", () => {
    const empty = { pages: [], issues: [] };
    const snapshot = { pages: [page("home")], issues: [issue("home")] };
    expect(compareAuditIssues(empty, snapshot)).toMatchObject({
      sharedPages: 0,
      groups: [],
    });
    expect(compareAuditIssues(snapshot, snapshot)).toMatchObject({
      sharedPages: 1,
      groups: [],
    });
  });

  it("requires completed audits of the same start URL and an older baseline", () => {
    const before = {
      status: "completed",
      startUrl: "https://example.com/",
      startedAt: "2026-12-15T10:00:00Z",
    };
    const after = { ...before, startedAt: "2026-12-16T10:00:00Z" };
    expect(canCompareAudits(before, after)).toBe(true);
    expect(canCompareAudits(after, before)).toBe(false);
    expect(canCompareAudits(before, before)).toBe(false);
    expect(canCompareAudits({ ...before, status: "running" }, after)).toBe(
      false,
    );
    expect(
      canCompareAudits(before, {
        ...after,
        startUrl: "https://example.com/blog",
      }),
    ).toBe(false);
  });
});
