import { describe, expect, it, vi } from "vitest";
import type { KeywordRow } from "@/client/features/domain/types";
import { MAX_SAVED_KEYWORDS_PER_REQUEST } from "@/types/schemas/keywords";

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("@/client/lib/posthog", () => ({ captureClientEvent: vi.fn() }));

import { saveSelectedKeywords } from "./domainActions";

function makeRow(index: number): KeywordRow {
  return {
    keyword: `keyword ${index}`,
    position: index,
    searchVolume: 100 + index,
    traffic: index,
    cpc: 1.25,
    url: `https://example.com/${index}`,
    relativeUrl: `/${index}`,
    keywordDifficulty: 20,
  };
}

describe("saveSelectedKeywords", () => {
  it("saves multi-page selections in endpoint-sized batches with their metrics", async () => {
    const selectedRows = Array.from(
      { length: MAX_SAVED_KEYWORDS_PER_REQUEST + 1 },
      (_, index) => makeRow(index),
    );
    const calls: Array<{
      keywords: string[];
      metrics?: Array<{ keyword: string; searchVolume?: number | null }>;
    }> = [];

    await saveSelectedKeywords({
      selectedKeywords: new Set(selectedRows.map((row) => row.keyword)),
      selectedRows,
      save: async (payload) => {
        calls.push(payload);
      },
      projectId: "project-1",
      locationCode: 2840,
    });

    expect(calls.map((call) => call.keywords.length)).toEqual([
      MAX_SAVED_KEYWORDS_PER_REQUEST,
      1,
    ]);
    expect(calls.flatMap((call) => call.keywords)).toEqual(
      selectedRows.map((row) => row.keyword),
    );
    expect(calls[1]?.metrics?.[0]).toMatchObject({
      keyword: selectedRows.at(-1)?.keyword,
      searchVolume: selectedRows.at(-1)?.searchVolume,
    });
  });

  it("reports partial progress when a later batch fails", async () => {
    const rows = Array.from(
      { length: MAX_SAVED_KEYWORDS_PER_REQUEST + 1 },
      (_, index) => makeRow(index),
    );
    const save = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("network unavailable"));
    const { toast } = await import("sonner");

    await saveSelectedKeywords({
      selectedKeywords: new Set(rows.map((row) => row.keyword)),
      selectedRows: rows,
      save,
      projectId: "project-1",
    });

    expect(toast.error).toHaveBeenCalledWith(
      "Saved 500 of 501 keywords. network unavailable",
    );
  });
});
