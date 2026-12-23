import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { RankTrackingHistoryMatrix } from "./RankTrackingHistoryMatrix";
import { RankCheckComparisonModal } from "./RankCheckComparisonModal";
import {
  compareRankChecks,
  filterRankComparison,
  summarizeRankMovements,
} from "./rankCheckComparison";
import { buildRankTrackingMatrix } from "./rankTrackingHistory";

const keywords = [
  { trackingKeywordId: "winner", keyword: "SEO audit" },
  { trackingKeywordId: "lost", keyword: "SEO tools" },
  { trackingKeywordId: "missing", keyword: "Missing check" },
];
const matrix = buildRankTrackingMatrix([
  {
    runId: "a",
    checkedAt: "2026-12-01T10:00:00Z",
    trackingKeywordId: "winner",
    position: 15,
  },
  {
    runId: "b",
    checkedAt: "2026-12-08T10:00:00Z",
    trackingKeywordId: "winner",
    position: 7,
  },
  {
    runId: "a",
    checkedAt: "2026-12-01T10:00:00Z",
    trackingKeywordId: "lost",
    position: 12,
  },
  {
    runId: "b",
    checkedAt: "2026-12-08T10:00:00Z",
    trackingKeywordId: "lost",
    position: null,
  },
  {
    runId: "a",
    checkedAt: "2026-12-01T10:00:00Z",
    trackingKeywordId: "missing",
    position: 5,
  },
]);

it("compares two recorded checks and distinguishes lost rank from missing data", () => {
  const result = compareRankChecks(matrix, keywords, "a", "b");
  expect(result.missingCount).toBe(1);
  expect(result.rows).toHaveLength(2);
  expect(result.rows[0]).toMatchObject({ movement: "improved", change: 8 });
  expect(result.rows[1]).toMatchObject({ movement: "lost", change: null });
});

it("renders the default two-check report with filter and export controls", () => {
  const html = renderToStaticMarkup(
    createElement(RankCheckComparisonModal, {
      matrix,
      keywords,
      scope: { domain: "example.com", location: "Bucharest", device: "mobile" },
      onClose: vi.fn(),
    }),
  );
  expect(html).toContain("2 of 2 comparable keywords.");
  expect(html).toContain("1 excluded");
  expect(html).toContain("Download comparison CSV");
  expect(html).toContain("SEO audit");
  expect(html).toContain("+8");
  expect(html).not.toContain("Missing check");
});

it("offers check comparison from the rank history table", () => {
  const html = renderToStaticMarkup(
    createElement(RankTrackingHistoryMatrix, {
      matrix,
      keywords,
      scope: { domain: "example.com", location: "Bucharest", device: "mobile" },
    }),
  );
  expect(html).toContain("Compare checks");
  expect(html).toContain("SEO audit");
});

it("searches and sorts the same rows used for export", () => {
  const rows = compareRankChecks(matrix, keywords, "a", "b").rows;
  expect(
    filterRankComparison(rows, " SEO ", "", "largest").map(
      (row) => row.keyword,
    ),
  ).toEqual(["SEO audit", "SEO tools"]);
  expect(filterRankComparison(rows, "tools", "lost", "keyword")).toHaveLength(
    1,
  );
  expect(
    filterRankComparison(rows, "tools", "improved", "keyword"),
  ).toHaveLength(0);
});

it("summarizes comparable keywords after search and supports movement filtering", () => {
  const rows = compareRankChecks(matrix, keywords, "a", "b").rows;
  const searched = filterRankComparison(rows, "tools", "", "keyword");
  expect(summarizeRankMovements(searched)).toEqual({
    improved: 0,
    declined: 0,
    new: 0,
    lost: 1,
    unchanged: 0,
    unranked: 0,
  });
  expect(summarizeRankMovements(rows)).toMatchObject({ improved: 1, lost: 1 });
  expect(summarizeRankMovements([]).lost).toBe(0);
});
