import { useState } from "react";
import { RankCheckComparisonModal } from "./RankCheckComparisonModal";
import {
  type buildRankTrackingMatrix,
  type HistoryKeyword,
  rankHistoryChange,
} from "./rankTrackingHistory";

/**
 * "By date" view: keyword rows × recent check columns, each cell the position
 * on that date with its change vs the previous check. This is the pivoted
 * history table users want for client reporting ("look — we won 5 positions").
 */
export function RankTrackingHistoryMatrix({
  matrix,
  keywords,
  scope,
}: {
  matrix: ReturnType<typeof buildRankTrackingMatrix>;
  keywords: HistoryKeyword[];
  scope: { domain: string; location: string; device: "desktop" | "mobile" };
}) {
  const { runs, cellByKeyword } = matrix;
  const [showComparison, setShowComparison] = useState(false);

  if (runs.length === 0 || keywords.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-base-300 p-10 text-center text-sm text-base-content/55">
        No keywords match the current filters.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {runs.length >= 2 && (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setShowComparison(true)}
        >
          Compare checks
        </button>
      )}
      <div className="overflow-x-auto rounded-lg border border-base-300">
        <table className="table table-sm">
          <thead>
            <tr>
              {/* Unconstrained keyword column absorbs the slack when only a few
                check columns exist, so sparse history doesn't stretch oddly. */}
              <th className="sticky left-0 z-10 bg-base-100 w-full">Keyword</th>
              {runs.map((r) => (
                <th
                  key={r.runId}
                  title={r.checkedAt}
                  className="w-24 whitespace-nowrap text-right text-xs font-medium text-base-content/60"
                >
                  {formatDate(r.checkedAt)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keywords.map((kw) => {
              const byRun = cellByKeyword.get(kw.trackingKeywordId);
              return (
                <tr key={kw.trackingKeywordId}>
                  <td className="sticky left-0 z-10 bg-base-100 whitespace-nowrap font-medium">
                    {kw.keyword}
                  </td>
                  {runs.map((r, i) => {
                    const position = byRun?.get(r.runId) ?? null;
                    const previous =
                      i > 0
                        ? (byRun?.get(runs[i - 1].runId) ?? null)
                        : undefined;
                    return (
                      <td key={r.runId} className="text-right">
                        <MatrixCell position={position} previous={previous} />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showComparison && runs.length >= 2 && (
        <RankCheckComparisonModal
          matrix={matrix}
          keywords={keywords}
          scope={scope}
          onClose={() => setShowComparison(false)}
        />
      )}
    </div>
  );
}

function MatrixCell({
  position,
  previous,
}: {
  position: number | null;
  previous: number | null | undefined;
}) {
  if (position === null) {
    return <span className="text-base-content/30">—</span>;
  }
  // Only show a change arrow when both checks ranked (no subtracting through a
  // null, matching the rest of the rank-tracking UI).
  const change = rankHistoryChange(position, previous);
  return (
    <span className="inline-flex items-center justify-end gap-1 font-mono text-xs">
      <span>{position}</span>
      {change != null && change > 0 && (
        <span className="text-success">▲{change}</span>
      )}
      {change != null && change < 0 && (
        <span className="text-warning">▼{-change}</span>
      )}
    </span>
  );
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
