import { useId, useState } from "react";
import { Modal } from "@/client/components/Modal";
import { buildCsv, downloadCsv } from "@/client/lib/csv";
import { compareRankChecks, RANK_CHECK_MOVEMENTS } from "./rankCheckComparison";
import type {
  buildRankTrackingMatrix,
  HistoryKeyword,
} from "./rankTrackingHistory";

type Matrix = ReturnType<typeof buildRankTrackingMatrix>;
const MOVEMENTS = Object.entries(RANK_CHECK_MOVEMENTS);
const PAGE_SIZE = 50;

function checkLabel(checkedAt: string) {
  return new Date(checkedAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function RankCheckComparisonModal({
  matrix,
  keywords,
  scope,
  onClose,
}: {
  matrix: Matrix;
  keywords: HistoryKeyword[];
  scope: { domain: string; location: string; device: "desktop" | "mobile" };
  onClose: () => void;
}) {
  const titleId = useId();
  const [laterId, setLaterId] = useState(matrix.runs.at(-1)?.runId);
  const [earlierId, setEarlierId] = useState(matrix.runs.at(-2)?.runId);
  const [movement, setMovement] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const laterOptions = matrix.runs.slice(1).toReversed();
  const later =
    laterOptions.find((run) => run.runId === laterId) ?? laterOptions[0];
  const earlierOptions = matrix.runs
    .slice(0, matrix.runs.indexOf(later))
    .toReversed();
  const earlier =
    earlierOptions.find((run) => run.runId === earlierId) ?? earlierOptions[0];

  if (!earlier || !later) return null;
  const { rows, missingCount } = compareRankChecks(
    matrix,
    keywords,
    earlier.runId,
    later.runId,
  );
  const visible = rows.filter(
    (row) => movement === "" || row.movement === movement,
  );
  function exportRows() {
    downloadCsv(
      `rank-check-comparison-${scope.domain}-${scope.device}.csv`,
      buildCsv(
        [
          "Keyword",
          "Domain",
          "Location",
          "Device",
          "Earlier check ID",
          "Earlier check time",
          "Later check ID",
          "Later check time",
          "Earlier position",
          "Later position",
          "Positions gained",
          "Movement",
        ],
        visible.map((row) => [
          row.keyword,
          scope.domain,
          scope.location,
          scope.device,
          earlier.runId,
          earlier.checkedAt,
          later.runId,
          later.checkedAt,
          row.earlier,
          row.later,
          row.change,
          RANK_CHECK_MOVEMENTS[row.movement],
        ]),
      ),
    );
  }
  return (
    <Modal labelledBy={titleId} maxWidth="max-w-3xl" onClose={onClose}>
      <div>
        <h3 id={titleId} className="text-lg font-semibold">
          Compare rank checks
        </h3>
        <p className="text-sm text-base-content/70">
          {scope.domain} · {scope.location} · {scope.device}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="grid gap-1 text-sm">
          Earlier check
          <select
            className="select select-bordered select-sm"
            value={earlier.runId}
            onChange={(event) => {
              setEarlierId(event.target.value);
              setLimit(PAGE_SIZE);
            }}
          >
            {earlierOptions.map((run) => (
              <option key={run.runId} value={run.runId}>
                {checkLabel(run.checkedAt)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Later check
          <select
            className="select select-bordered select-sm"
            value={later.runId}
            onChange={(event) => {
              setLaterId(event.target.value);
              setLimit(PAGE_SIZE);
            }}
          >
            {laterOptions.map((run) => (
              <option key={run.runId} value={run.runId}>
                {checkLabel(run.checkedAt)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Movement
          <select
            className="select select-bordered select-sm"
            value={movement}
            onChange={(event) => {
              setMovement(event.target.value);
              setLimit(PAGE_SIZE);
            }}
          >
            <option value="">All movements</option>
            {MOVEMENTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="text-sm text-base-content/70">
        {visible.length} of {rows.length} comparable keywords.
        {missingCount > 0 &&
          ` ${missingCount} excluded because a check has no recorded result.`}
      </p>
      {visible.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-base-300">
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Earlier</th>
                <th>Later</th>
                <th>Positions gained</th>
                <th>Movement</th>
              </tr>
            </thead>
            <tbody>
              {visible.slice(0, limit).map((row) => (
                <tr key={row.trackingKeywordId}>
                  <td>{row.keyword}</td>
                  <td>{row.earlier ?? "Unranked"}</td>
                  <td>{row.later ?? "Unranked"}</td>
                  <td>
                    {row.change == null
                      ? "—"
                      : row.change > 0
                        ? `+${row.change}`
                        : row.change}
                  </td>
                  <td>{RANK_CHECK_MOVEMENTS[row.movement]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {visible.length > limit && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setLimit(limit + PAGE_SIZE)}
          >
            Show more
          </button>
        )}
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={visible.length === 0}
          onClick={exportRows}
        >
          Download comparison CSV
        </button>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
