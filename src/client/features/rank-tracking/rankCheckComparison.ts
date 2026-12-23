import { classifyRankMovement } from "./RankTrackingFilters.logic";
import {
  rankHistoryChange,
  type buildRankTrackingMatrix,
  type HistoryKeyword,
} from "./rankTrackingHistory";

export const RANK_CHECK_MOVEMENTS = {
  improved: "Improved",
  declined: "Declined",
  new: "Newly ranking",
  lost: "Lost ranking",
  unchanged: "Unchanged",
  unranked: "Unranked in both",
} as const;

export function compareRankChecks(
  matrix: ReturnType<typeof buildRankTrackingMatrix>,
  keywords: HistoryKeyword[],
  earlierId: string,
  laterId: string,
) {
  const rows = keywords.flatMap(({ trackingKeywordId, keyword }) => {
    const byRun = matrix.cellByKeyword.get(trackingKeywordId);
    const earlier = byRun?.get(earlierId);
    const later = byRun?.get(laterId);
    // An explicit null means checked but unranked. An absent cell means
    // there is no recorded result for that keyword in that check.
    if (earlier === undefined || later === undefined) return [];
    return [
      {
        trackingKeywordId,
        keyword,
        earlier,
        later,
        change: rankHistoryChange(later, earlier),
        movement:
          classifyRankMovement({
            position: later,
            previousPosition: earlier,
          }) ?? ("unranked" as const),
      },
    ];
  });
  return { rows, missingCount: keywords.length - rows.length };
}

export type ComparisonRow = ReturnType<
  typeof compareRankChecks
>["rows"][number];

export function filterRankComparison(
  rows: ComparisonRow[],
  query: string,
  movement: string,
  sort: "keyword" | "largest",
) {
  const term = query.trim().toLowerCase();
  return rows
    .filter(
      (row) =>
        row.keyword.toLowerCase().includes(term) &&
        (!movement || row.movement === movement),
    )
    .toSorted((a, b) => {
      if (sort === "largest") {
        const aChange = a.change == null ? -1 : Math.abs(a.change);
        const bChange = b.change == null ? -1 : Math.abs(b.change);
        if (aChange !== bChange) return bChange - aChange;
      }
      return a.keyword.localeCompare(b.keyword);
    });
}

export function summarizeRankMovements(rows: ComparisonRow[]) {
  const counts = {
    improved: 0,
    declined: 0,
    new: 0,
    lost: 0,
    unchanged: 0,
    unranked: 0,
  };
  for (const row of rows) counts[row.movement] += 1;
  return counts;
}
