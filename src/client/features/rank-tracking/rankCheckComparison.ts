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
