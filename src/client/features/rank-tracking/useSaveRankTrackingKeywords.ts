import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { captureClientEvent } from "@/client/lib/posthog";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { saveKeywords } from "@/serverFunctions/keywords";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import { chunkKeywordsForSavedLibrary } from "./rankTrackingKeywordLibrary";

export function useSaveRankTrackingKeywords({
  projectId,
  locationCode,
  languageCode,
}: {
  projectId: string;
  locationCode: RankTrackingConfig["locationCode"];
  languageCode: RankTrackingConfig["languageCode"];
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (keywords: string[]) => {
      const batches = chunkKeywordsForSavedLibrary(keywords);
      for (const batch of batches) {
        await saveKeywords({
          data: {
            projectId,
            keywords: batch,
            locationCode: locationCode ?? undefined,
            languageCode: languageCode ?? undefined,
          },
        });
      }
      return batches.reduce((total, batch) => total + batch.length, 0);
    },
    onSuccess: (savedCount) => {
      captureClientEvent("keyword:save", {
        source_feature: "rank_tracking",
        keyword_count: savedCount,
      });
      toast.success(
        `${savedCount} keyword${savedCount !== 1 ? "s" : ""} saved to your keyword library`,
      );
    },
    onError: (error) => {
      toast.error(
        getStandardErrorMessage(
          error,
          "Could not save all keywords. Completed batches are saved; retry to finish.",
        ),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ["savedKeywords", projectId],
      });
    },
  });
}
