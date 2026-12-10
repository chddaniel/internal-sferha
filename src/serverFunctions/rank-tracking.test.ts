import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  addKeywords: vi.fn(),
  triggerCheck: vi.fn(),
  refreshKeywordMetrics: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    middleware: () => ({
      validator: (schema: { parse: (data: unknown) => unknown }) => ({
        handler:
          (handler: (input: unknown) => unknown) =>
          async ({ data }: { data: unknown }) =>
            handler({
              data: schema.parse(data),
              context: { projectId: "authorized-project" },
            }),
      }),
    }),
  }),
}));
vi.mock("cloudflare:workers", () => ({ env: {}, waitUntil: vi.fn() }));
vi.mock("@/serverFunctions/middleware", () => ({ requireProjectContext: [] }));
vi.mock(
  "@/server/features/rank-tracking/repositories/RankTrackingRepository",
  () => ({ RankTrackingRepository: {} }),
);
vi.mock("@/server/features/rank-tracking/services/RankTrackingService", () => ({
  RankTrackingService: mocks,
}));
vi.mock("@/server/features/rank-tracking/services/rankTrackingResults", () => ({
  getLatestResults: vi.fn(),
}));
vi.mock("@/server/billing/subscription", () => ({
  customerHasPaidPlan: vi.fn(),
}));
vi.mock("@/server/lib/posthog", () => ({ captureServerEvent: vi.fn() }));

import { addTrackingKeywordsWithoutCheck } from "./rank-tracking";

const input = {
  projectId: "a0b6a14e-3678-4a2f-897e-a6076a96020d",
  configId: "d88c8e42-02bd-49df-ab15-0b2a33894aea",
  keywords: ["technical seo", "site audits"],
};

describe("addTrackingKeywordsWithoutCheck", () => {
  beforeEach(() => {
    mocks.addKeywords.mockReset();
  });

  it("adds keywords in the authorized project and reports the count without provider work", async () => {
    mocks.addKeywords.mockResolvedValue({ added: 1, addedIds: ["keyword-id"] });

    await expect(
      addTrackingKeywordsWithoutCheck({ data: input }),
    ).resolves.toEqual({ added: 1 });
    expect(mocks.addKeywords).toHaveBeenCalledWith(
      input.configId,
      "authorized-project",
      input.keywords,
    );
    expect(mocks.triggerCheck).not.toHaveBeenCalled();
    expect(mocks.refreshKeywordMetrics).not.toHaveBeenCalled();
  });

  it("rejects invalid keyword lists before reaching the service", async () => {
    await expect(
      addTrackingKeywordsWithoutCheck({
        data: { ...input, keywords: ["a".repeat(201)] },
      }),
    ).rejects.toThrow();
    expect(mocks.addKeywords).not.toHaveBeenCalled();
  });
});
