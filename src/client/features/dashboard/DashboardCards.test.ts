import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockUseQuery } = vi.hoisted(() => ({ mockUseQuery: vi.fn() }));

vi.mock("@tanstack/react-query", () => ({ useQuery: mockUseQuery }));
vi.mock("@tanstack/react-router", async () => {
  const react = await import("react");
  return {
    Link: ({
      children,
      to,
      className,
    }: {
      children: string;
      to: string;
      className?: string;
    }) => react.createElement("a", { href: to, className }, children),
  };
});
vi.mock("@/serverFunctions/searchPerformance", () => ({
  getSearchPerformanceReport: vi.fn(),
}));
vi.mock("@/client/features/gsc/SearchConsoleConnectionCard", () => ({
  SearchConsoleConnectionCard: () => null,
}));

import { AuditHealthCard, BacklinkPulseCard, GscCard } from "./DashboardCards";
import type {
  DashboardAuditSummary,
  DashboardBacklinkSummary,
} from "@/server/features/dashboard/services/DashboardService";
import type { Report } from "@/client/features/search-performance/SearchPerformanceColumns";

function auditSummary(
  status: DashboardAuditSummary["status"],
): DashboardAuditSummary {
  return {
    id: "audit-123",
    startUrl: "https://example.com",
    status,
    pagesCrawled: 0,
    startedAt: "2026-10-16T07:00:00.000Z",
    topIssues: [],
    totalIssueTypes: 0,
  };
}

function backlinkSummary(stale: boolean): DashboardBacklinkSummary {
  return {
    domain: "example.com",
    rank: 42,
    backlinks: 120,
    referringDomains: 35,
    newBacklinks: 4,
    lostBacklinks: 2,
    newReferringDomains: 1,
    lostReferringDomains: 0,
    capturedAt: "2026-10-15T07:00:00.000Z",
    stale,
  };
}

describe("GscCard report errors", () => {
  beforeEach(() => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      isFetching: false,
      refetch: vi.fn(),
    });
  });

  it("offers an in-card retry after a report error", () => {
    const markup = renderToStaticMarkup(
      createElement(GscCard, { projectId: "project-123", connected: true }),
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Couldn’t load Search Console data. Try again.");
    expect(markup).toContain(">Retry</button>");
  });

  it("disables the retry action while a retry is in progress", () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      isFetching: true,
      refetch: vi.fn(),
    });

    const markup = renderToStaticMarkup(
      createElement(GscCard, { projectId: "project-123", connected: true }),
    );

    expect(markup).toContain('disabled=""');
    expect(markup).toContain(">Retrying…</button>");
  });

  it("shows the exact data coverage and freshness note when connected", () => {
    const report: Report = {
      connected: true,
      range: {
        startDate: "2026-10-01",
        endDate: "2026-10-28",
        prevStartDate: "2026-09-03",
        prevEndDate: "2026-09-30",
      },
      totals: { clicks: 12, impressions: 120, ctr: 0.1, position: 4.2 },
      prevTotals: { clicks: 10, impressions: 100, ctr: 0.1, position: 5.1 },
      strikingDistance: [],
      countries: [],
    };
    mockUseQuery.mockReturnValue({
      data: report,
      isPending: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    const markup = renderToStaticMarkup(
      createElement(GscCard, { projectId: "project-123", connected: true }),
    );

    expect(markup).toContain(
      "Search Console data covers 2026-10-01 through 2026-10-28.",
    );
    expect(markup).toContain("Recent data may be delayed.");
  });
});

describe("AuditHealthCard empty results", () => {
  it("does not report a running crawl as healthy", () => {
    const markup = renderToStaticMarkup(
      createElement(AuditHealthCard, {
        projectId: "project-123",
        audit: auditSummary("running"),
      }),
    );

    expect(markup).toContain(
      "No issues found so far — the crawl is still checking your site.",
    );
    expect(markup).not.toContain("your site looks healthy");
  });

  it("does not report a failed crawl as healthy", () => {
    const markup = renderToStaticMarkup(
      createElement(AuditHealthCard, {
        projectId: "project-123",
        audit: auditSummary("failed"),
      }),
    );

    expect(markup).toContain(
      "The crawl failed, so it couldn’t confirm whether your site is healthy.",
    );
    expect(markup).not.toContain("your site looks healthy");
  });

  it("reports a completed crawl with no issues as healthy", () => {
    const markup = renderToStaticMarkup(
      createElement(AuditHealthCard, {
        projectId: "project-123",
        audit: auditSummary("completed"),
      }),
    );

    expect(markup).toContain("No issues found — your site looks healthy.");
  });
});

describe("BacklinkPulseCard freshness", () => {
  it("labels snapshots older than 24 hours", () => {
    const markup = renderToStaticMarkup(
      createElement(BacklinkPulseCard, {
        projectId: "project-123",
        backlinks: backlinkSummary(true),
        refreshing: false,
        refreshFailed: false,
        onRetry: vi.fn(),
      }),
    );

    expect(markup).toContain("over 24 hours old");
    expect(markup).toContain(">Refresh snapshot</button>");
    expect(markup).toContain(
      "Refreshing uses DataForSEO and may consume usage credits.",
    );
  });

  it("does not label a fresh snapshot as stale", () => {
    const markup = renderToStaticMarkup(
      createElement(BacklinkPulseCard, {
        projectId: "project-123",
        backlinks: backlinkSummary(false),
        refreshing: false,
        refreshFailed: false,
        onRetry: vi.fn(),
      }),
    );

    expect(markup).not.toContain("over 24 hours old");
    expect(markup).not.toContain("Refresh snapshot");
  });

  it("offers an explicit, credit-disclosed first snapshot action", () => {
    const markup = renderToStaticMarkup(
      createElement(BacklinkPulseCard, {
        projectId: "project-123",
        backlinks: null,
        refreshing: false,
        refreshFailed: false,
        onRetry: vi.fn(),
      }),
    );

    expect(markup).toContain(">Take first snapshot</button>");
    expect(markup).toContain(
      "Snapshot lookups use DataForSEO and may consume usage credits.",
    );
  });

  it("offers a retry when the first snapshot fails", () => {
    const markup = renderToStaticMarkup(
      createElement(BacklinkPulseCard, {
        projectId: "project-123",
        backlinks: null,
        refreshing: false,
        refreshFailed: true,
        onRetry: vi.fn(),
      }),
    );

    expect(markup).toContain("Couldn’t take the first backlink snapshot.");
    expect(markup).toContain(">Retry snapshot</button>");
  });

  it("preserves the last snapshot and offers retry after a refresh failure", () => {
    const markup = renderToStaticMarkup(
      createElement(BacklinkPulseCard, {
        projectId: "project-123",
        backlinks: backlinkSummary(true),
        refreshing: false,
        refreshFailed: true,
        onRetry: vi.fn(),
      }),
    );

    expect(markup).toContain("Refresh failed. Showing the last snapshot.");
    expect(markup).toContain(">Retry refresh</button>");
    expect(markup).toContain("120");
  });
});
