import { useId, useState } from "react";
import { toast } from "sonner";
import { copyTextToClipboard } from "@/client/lib/clipboard";
import {
  buildRankComparisonLink,
  type RankComparisonLink,
} from "./rankComparisonLink";
import { Modal } from "@/client/components/Modal";
import { buildCsv, downloadCsv } from "@/client/lib/csv";
import {
  compareRankChecks,
  filterRankComparison,
  summarizeRankMovements,
  RANK_CHECK_MOVEMENTS,
} from "./rankCheckComparison";
import type {
  buildRankTrackingMatrix,
  HistoryKeyword,
} from "./rankTrackingHistory";

type Matrix = ReturnType<typeof buildRankTrackingMatrix>;
const MOVEMENTS = (
  ["improved", "declined", "new", "lost", "unchanged", "unranked"] as const
).map((key) => [key, RANK_CHECK_MOVEMENTS[key]] as const);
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
  initialPair,
  onClose,
}: {
  matrix: Matrix;
  keywords: HistoryKeyword[];
  scope: { domain: string; location: string; device: "desktop" | "mobile" };
  initialPair?: RankComparisonLink;
  onClose: () => void;
}) {
  const titleId = useId();
  const [laterId, setLaterId] = useState(
    initialPair?.laterId ?? matrix.runs.at(-1)?.runId,
  );
  const [earlierId, setEarlierId] = useState(
    initialPair?.earlierId ?? matrix.runs.at(-2)?.runId,
  );
  const [movement, setMovement] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"keyword" | "largest">("keyword");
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
  const searched = filterRankComparison(rows, query, "", sort);
  const counts = summarizeRankMovements(searched);
  const visible = movement
    ? searched.filter((row) => row.movement === movement)
    : searched;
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
          Search keywords
          <input
            className="input input-bordered input-sm"
            value={query}
            placeholder="Keyword"
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE_SIZE);
            }}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Sort by
          <select
            className="select select-bordered select-sm"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value === "largest" ? "largest" : "keyword");
              setLimit(PAGE_SIZE);
            }}
          >
            <option value="keyword">Keyword</option>
            <option value="largest">Largest position change</option>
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
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {MOVEMENTS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn btn-sm h-auto justify-between gap-2 ${movement === value ? "btn-primary" : "btn-outline"}`}
            aria-pressed={movement === value}
            onClick={() => {
              setMovement(movement === value ? "" : value);
              setLimit(PAGE_SIZE);
            }}
          >
            {label}
            <span className="tabular-nums">{counts[value]}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-base-content/60">
        Movement counts reflect the keyword search.
      </p>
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
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            void copyTextToClipboard(
              buildRankComparisonLink(window.location.href, {
                earlierId: earlier.runId,
                laterId: later.runId,
                device: scope.device,
              }),
            ).then(
              () => toast.success("Comparison link copied"),
              () => toast.error("Could not copy comparison link"),
            );
          }}
        >
          Copy check comparison link
        </button>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
