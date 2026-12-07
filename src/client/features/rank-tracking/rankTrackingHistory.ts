import type { RankPositionMatrixCell } from "@/serverFunctions/rank-tracking";
import type { CsvValue } from "@/client/lib/csv";

export type HistoryKeyword = { trackingKeywordId: string; keyword: string };

export function rankHistoryChange(
  position: number | null,
  previous: number | null | undefined,
): number | null {
  return position == null || previous == null ? null : previous - position;
}

interface MatrixRun {
  runId: string;
  checkedAt: string;
}

export function buildRankTrackingMatrix(cells: RankPositionMatrixCell[]): {
  runs: MatrixRun[];
  cellByKeyword: Map<string, Map<string, number | null>>;
} {
  const runMap = new Map<string, string>(); // runId -> checkedAt
  const cellByKeyword = new Map<string, Map<string, number | null>>();
  for (const c of cells) {
    runMap.set(c.runId, c.checkedAt);
    let byRun = cellByKeyword.get(c.trackingKeywordId);
    if (!byRun) {
      byRun = new Map();
      cellByKeyword.set(c.trackingKeywordId, byRun);
    }
    byRun.set(c.runId, c.position);
  }
  const runs = [...runMap.entries()]
    .map(([runId, checkedAt]) => ({ runId, checkedAt }))
    .toSorted((a, b) => a.checkedAt.localeCompare(b.checkedAt));
  return { runs, cellByKeyword };
}

export function buildRankTrackingHistoryExport(
  matrix: ReturnType<typeof buildRankTrackingMatrix>,
  keywords: HistoryKeyword[],
  scope: { domain: string; location: string; device: "desktop" | "mobile" },
) {
  const { runs, cellByKeyword } = matrix;
  const headers = [
    "Keyword",
    "Domain",
    "Location",
    "Device",
    ...runs.flatMap(({ checkedAt }, index) => {
      const check = `Check ${index + 1} (${checkedAt})`;
      return index === 0
        ? [`${check} Position`]
        : [`${check} Position`, `${check} Change`];
    }),
  ];
  const rows = keywords.map(({ trackingKeywordId, keyword }): CsvValue[] => {
    const byRun = cellByKeyword.get(trackingKeywordId);
    return [
      keyword,
      scope.domain,
      scope.location,
      scope.device,
      ...runs.flatMap(({ runId }, index) => {
        const position = byRun?.get(runId) ?? null;
        if (index === 0) return [position];
        return [
          position,
          rankHistoryChange(position, byRun?.get(runs[index - 1].runId)),
        ];
      }),
    ];
  });
  return { headers, rows };
}
