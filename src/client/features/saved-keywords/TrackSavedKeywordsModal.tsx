import { useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/client/components/Modal";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import {
  addTrackingKeywordsWithoutCheck,
  getRankTrackingConfigs,
} from "@/serverFunctions/rank-tracking";
import {
  MAX_TRACKED_KEYWORD_LENGTH,
  MAX_TRACKING_KEYWORD_BATCH,
} from "@/shared/rank-tracking";

export function TrackSavedKeywordsModal({
  projectId,
  keywords,
  onClose,
}: {
  projectId: string;
  keywords: string[];
  onClose: () => void;
}) {
  const titleId = useId();
  const queryClient = useQueryClient();
  const [configId, setConfigId] = useState("");
  const configs = useQuery({
    queryKey: ["rankTrackingConfigs", projectId],
    queryFn: () => getRankTrackingConfigs({ data: { projectId } }),
  });
  const target = configs.data?.find((config) => config.id === configId);
  const eligible = keywords.filter(
    (keyword) =>
      keyword.trim().length > 0 && keyword.length <= MAX_TRACKED_KEYWORD_LENGTH,
  );
  const skipped = keywords.length - eligible.length;
  const add = useMutation({
    mutationFn: (id: string) =>
      addTrackingKeywordsWithoutCheck({
        data: { projectId, configId: id, keywords: eligible },
      }),
    onSuccess: (_result, id) => {
      for (const queryKey of [
        ["rankTrackingConfigSummaries", projectId],
        ["rankTrackingResults", projectId, id],
        ["rankTrackingCostEstimate", projectId, id],
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  return (
    <Modal
      labelledBy={titleId}
      maxWidth="max-w-md"
      onClose={add.isPending ? undefined : onClose}
    >
      <h3 id={titleId} className="text-lg font-semibold">
        Track keywords
      </h3>
      {add.isSuccess ? (
        <p role="status">
          Added {add.data.added} of {eligible.length} eligible keywords.
          {add.data.added < eligible.length
            ? " Keywords already tracked or beyond the target limit were skipped."
            : null}
        </p>
      ) : (
        <>
          <p className="text-sm text-base-content/70">
            Add {eligible.length} selected{" "}
            {eligible.length === 1 ? "keyword" : "keywords"} to a rank tracking
            target. The next check for that target will include this batch.
          </p>
          {skipped > 0 ? (
            <p className="text-sm text-warning">
              {skipped} empty or overlength keywords will be skipped. The limit
              is {MAX_TRACKED_KEYWORD_LENGTH} characters.
            </p>
          ) : null}
          {eligible.length > MAX_TRACKING_KEYWORD_BATCH ? (
            <p role="alert" className="text-sm text-warning">
              Select at most {MAX_TRACKING_KEYWORD_BATCH} keywords per request.
            </p>
          ) : null}
          {configs.isPending ? (
            <p role="status" className="text-sm">
              Loading tracking targets…
            </p>
          ) : configs.isError ? (
            <div className="flex items-center justify-between gap-2">
              <p role="alert" className="text-sm text-error">
                Could not load tracking targets.
              </p>
              <button
                type="button"
                className="btn btn-sm"
                disabled={configs.isFetching}
                onClick={() => void configs.refetch()}
              >
                Retry
              </button>
            </div>
          ) : configs.data.length === 0 ? (
            <p className="text-sm">
              <Link
                className="link"
                to="/p/$projectId/rank-tracking"
                params={{ projectId }}
              >
                Create a rank tracking target
              </Link>{" "}
              before adding keywords.
            </p>
          ) : (
            <label className="flex flex-col gap-1 text-sm">
              Tracking target
              <select
                className="select select-bordered w-full"
                value={configId}
                disabled={add.isPending}
                onChange={(event) => {
                  setConfigId(event.target.value);
                  add.reset();
                }}
              >
                <option value="" disabled>
                  Choose a target
                </option>
                {configs.data.map((config) => (
                  <option key={config.id} value={config.id}>
                    {config.domain} ·{" "}
                    {config.locationName ?? config.locationCode} ·{" "}
                    {config.languageCode} ·{" "}
                    {config.devices === "both"
                      ? "desktop + mobile"
                      : config.devices}
                  </option>
                ))}
              </select>
            </label>
          )}
          {add.isError ? (
            <p role="alert" className="text-sm text-error">
              {getStandardErrorMessage(
                add.error,
                "Could not add keywords to rank tracking",
              )}
            </p>
          ) : null}
        </>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={add.isPending}
          onClick={onClose}
        >
          {add.isSuccess ? "Done" : "Cancel"}
        </button>
        {add.isSuccess ? (
          <Link
            className="btn btn-primary btn-sm"
            to="/p/$projectId/rank-tracking/$configId"
            params={{ projectId, configId: add.variables }}
          >
            Open rank tracking
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={
              !target ||
              configs.isError ||
              eligible.length === 0 ||
              eligible.length > MAX_TRACKING_KEYWORD_BATCH ||
              add.isPending
            }
            onClick={() => add.mutate(configId)}
          >
            {add.isPending ? "Adding…" : "Add keywords"}
          </button>
        )}
      </div>
    </Modal>
  );
}
