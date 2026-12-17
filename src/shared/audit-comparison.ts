import {
  getIssueDescriptor,
  ISSUE_SEVERITY_ORDER,
  type IssueSeverity,
} from "./audit-issues";

type AuditScope = { status: string; startUrl: string; startedAt: string };

export function canCompareAudits(baseline: AuditScope, current: AuditScope) {
  return (
    baseline.status === "completed" &&
    current.status === "completed" &&
    baseline.startUrl === current.startUrl &&
    Date.parse(baseline.startedAt) < Date.parse(current.startedAt)
  );
}

type Issue = { issueType: string; pageUrl: string; severity: IssueSeverity };
type Snapshot = {
  pages: { url: string; fetchClass: string }[];
  issues: Issue[];
};

export type AuditIssueChange = {
  issueType: string;
  severity: IssueSeverity;
  appeared: string[];
  cleared: string[];
};

function reviewedUrls({ pages }: Snapshot) {
  return new Set(
    pages.filter((page) => page.fetchClass === "ok").map((page) => page.url),
  );
}

export function compareAuditIssues(baseline: Snapshot, current: Snapshot) {
  const baselineUrls = reviewedUrls(baseline);
  const currentUrls = reviewedUrls(current);
  const sharedUrls = new Set(
    [...baselineUrls].filter((url) => currentUrls.has(url)),
  );

  const indexIssues = (snapshot: Snapshot) => {
    const byType = new Map<string, Map<string, Issue>>();
    for (const issue of snapshot.issues) {
      if (!sharedUrls.has(issue.pageUrl)) continue;
      const byUrl = byType.get(issue.issueType) ?? new Map<string, Issue>();
      byUrl.set(issue.pageUrl, issue);
      byType.set(issue.issueType, byUrl);
    }
    return byType;
  };
  const before = indexIssues(baseline);
  const after = indexIssues(current);
  const changes = new Map<string, AuditIssueChange>();

  function collect(
    source: typeof before,
    other: typeof before,
    direction: "appeared" | "cleared",
  ) {
    for (const [issueType, urls] of source) {
      for (const [url, issue] of urls) {
        if (other.get(issueType)?.has(url)) continue;
        const change = changes.get(issueType) ?? {
          issueType,
          severity: getIssueDescriptor(issueType)?.severity ?? issue.severity,
          appeared: [],
          cleared: [],
        };
        change[direction].push(url);
        changes.set(issueType, change);
      }
    }
  }

  collect(after, before, "appeared");
  collect(before, after, "cleared");
  const groups = [...changes.values()].toSorted(
    (a, b) =>
      ISSUE_SEVERITY_ORDER[a.severity] - ISSUE_SEVERITY_ORDER[b.severity] ||
      b.appeared.length - a.appeared.length ||
      a.issueType.localeCompare(b.issueType),
  );
  for (const group of groups) {
    group.appeared.sort();
    group.cleared.sort();
  }
  return {
    baselinePages: baseline.pages.length,
    currentPages: current.pages.length,
    sharedPages: sharedUrls.size,
    appeared: groups.reduce((count, group) => count + group.appeared.length, 0),
    cleared: groups.reduce((count, group) => count + group.cleared.length, 0),
    groups,
  };
}
