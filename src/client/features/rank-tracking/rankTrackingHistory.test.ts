import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import { buildCsv } from "@/client/lib/csv";
import {
  buildRankTrackingHistoryExport,
  buildRankTrackingMatrix,
} from "./rankTrackingHistory";

describe("rank history reports", () => {
  it("exports the visible keywords with chronological checks and signed changes", () => {
    const first = "2026-12-01T08:30:00Z";
    const second = "2026-12-01T13:30:00Z";
    const third = "2026-12-03T08:00:00Z";
    const matrix = buildRankTrackingMatrix([
      { runId: "c", checkedAt: third, trackingKeywordId: "1", position: 8 },
      { runId: "a", checkedAt: first, trackingKeywordId: "1", position: 10 },
      { runId: "b", checkedAt: second, trackingKeywordId: "1", position: 5 },
      { runId: "a", checkedAt: first, trackingKeywordId: "2", position: null },
      { runId: "c", checkedAt: third, trackingKeywordId: "2", position: 20 },
      { runId: "c", checkedAt: third, trackingKeywordId: "3", position: 1 },
    ]);
    const { headers, rows } = buildRankTrackingHistoryExport(
      matrix,
      [
        { trackingKeywordId: "2", keyword: "=sample" },
        { trackingKeywordId: "1", keyword: "example query" },
      ],
      {
        domain: "example.com",
        location: "Bucharest, Romania",
        device: "mobile",
      },
    );

    expect(headers).toEqual([
      "Keyword",
      "Domain",
      "Location",
      "Device",
      `Check 1 (${first}) Position`,
      `Check 2 (${second}) Position`,
      `Check 2 (${second}) Change`,
      `Check 3 (${third}) Position`,
      `Check 3 (${third}) Change`,
    ]);
    expect(rows).toEqual([
      [
        "=sample",
        "example.com",
        "Bucharest, Romania",
        "mobile",
        null,
        null,
        null,
        20,
        null,
      ],
      [
        "example query",
        "example.com",
        "Bucharest, Romania",
        "mobile",
        10,
        5,
        5,
        8,
        -3,
      ],
    ]);

    const parsed = Papa.parse<string[]>(buildCsv(headers, rows));
    expect(parsed.errors).toEqual([]);
    expect(parsed.data[1]).toEqual([
      "'=sample",
      "example.com",
      "Bucharest, Romania",
      "mobile",
      "",
      "",
      "",
      "20",
      "",
    ]);
    expect(parsed.data[2].at(-1)).toBe("-3");
  });
});
