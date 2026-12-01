import { beforeEach, describe, expect, it, vi } from "vitest";

const { getLatestSnapshot, insertSnapshot, fetchBacklinkSummary } = vi.hoisted(
  () => ({
    getLatestSnapshot: vi.fn(),
    insertSnapshot: vi.fn(),
    fetchBacklinkSummary: vi.fn(),
  }),
);

vi.mock(
  "@/server/features/activation/repositories/ActivationRepository",
  () => ({
    ActivationRepository: {},
  }),
);
vi.mock("@/server/features/audit/repositories/AuditRepository", () => ({
  AuditRepository: {},
}));
vi.mock("@/server/features/audit/repositories/auditSummaryQueries", () => ({
  getIssueTypePageCountsForAudit: vi.fn(),
}));
vi.mock(
  "@/server/features/dashboard/repositories/BacklinkSnapshotRepository",
  () => ({
    BacklinkSnapshotRepository: {
      getLatestForProject: getLatestSnapshot,
      insert: insertSnapshot,
    },
  }),
);
vi.mock("@/server/features/gsc/repositories/GscConnectionRepository", () => ({
  GscConnectionRepository: {},
}));
vi.mock(
  "@/server/features/rank-tracking/repositories/RankTrackingRepository",
  () => ({
    RankTrackingRepository: {},
  }),
);
vi.mock("@/server/features/rank-tracking/services/rankTrackingResults", () => ({
  getLatestResults: vi.fn(),
}));
vi.mock("@/server/lib/dataforseo", () => ({
  createDataforseoClient: () => ({
    backlinks: { summary: fetchBacklinkSummary },
  }),
  normalizeBacklinksTarget: (domain: string) => ({ apiTarget: domain }),
}));

import { DashboardService } from "./DashboardService";

describe("DashboardService.ensureBacklinkSnapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getLatestSnapshot.mockResolvedValue({
      domain: "example.com",
      capturedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    });
    fetchBacklinkSummary.mockRejectedValue(new Error("provider unavailable"));
  });

  it("rejects refresh failures when a stale snapshot already exists", async () => {
    await expect(
      DashboardService.ensureBacklinkSnapshot({
        projectId: "project-123",
        domain: "example.com",
        billingCustomer: {
          organizationId: "org-123",
          userEmail: "test@example.com",
          userId: "user-123",
        },
      }),
    ).rejects.toThrow("provider unavailable");

    expect(insertSnapshot).not.toHaveBeenCalled();
  });
});
