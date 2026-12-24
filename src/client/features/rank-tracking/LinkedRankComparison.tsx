import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/client/components/Modal";
import {
  getLatestRankResults,
  getRankPositionMatrix,
} from "@/serverFunctions/rank-tracking";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import { hasLinkedChecks, type RankComparisonLink } from "./rankComparisonLink";
import { buildRankTrackingMatrix } from "./rankTrackingHistory";
import { RankCheckComparisonModal } from "./RankCheckComparisonModal";

export function LinkedRankComparison({
  comparison,
  config,
  projectId,
  onClose,
}: {
  comparison: RankComparisonLink;
  config: RankTrackingConfig;
  projectId: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const { device } = comparison;
  const configId = config.id;
  const supported = config.devices === "both" || config.devices === device;
  const history = useQuery({
    queryKey: ["rankPositionMatrix", projectId, configId, device],
    queryFn: () =>
      getRankPositionMatrix({ data: { projectId, configId, device } }),
    enabled: supported,
  });
  const keywords = useQuery({
    queryKey: ["rankTrackingResults", projectId, configId, "7d"],
    queryFn: () =>
      getLatestRankResults({
        data: { projectId, configId, comparePeriod: "7d" },
      }),
    enabled: supported,
  });
  const failed = supported && (history.isError || keywords.isError);
  const pending =
    supported && !failed && (history.isPending || keywords.isPending);

  if (supported && history.data && keywords.data) {
    const matrix = buildRankTrackingMatrix(history.data);
    if (hasLinkedChecks(matrix.runs, comparison)) {
      return (
        <RankCheckComparisonModal
          matrix={matrix}
          keywords={keywords.data.rows}
          scope={{
            domain: config.domain,
            location: config.locationName ?? String(config.locationCode),
            device,
          }}
          initialPair={comparison}
          onClose={onClose}
        />
      );
    }
  }

  return (
    <Modal labelledBy={titleId} maxWidth="max-w-md" onClose={onClose}>
      <h3 id={titleId} className="text-lg font-semibold">
        Compare rank checks
      </h3>
      {pending ? (
        <p role="status">Loading saved checks…</p>
      ) : failed ? (
        <p role="alert">Couldn’t load the saved comparison.</p>
      ) : (
        <p role="alert">
          These checks are no longer available for this device in Rank Tracking
          history.
        </p>
      )}
      <div className="flex justify-end gap-2">
        {failed && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={history.isFetching || keywords.isFetching}
            onClick={() => {
              if (history.isError) void history.refetch();
              if (keywords.isError) void keywords.refetch();
            }}
          >
            Retry
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
