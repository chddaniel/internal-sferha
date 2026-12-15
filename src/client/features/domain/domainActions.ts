import { toast } from "sonner";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import type { KeywordRow } from "@/client/features/domain/types";
import { MAX_SAVED_KEYWORDS_PER_REQUEST } from "@/types/schemas/keywords";

type SavePayload = {
  projectId: string;
  keywords: string[];
  locationCode?: number;
  metrics?: Array<{
    keyword: string;
    searchVolume?: number | null;
    cpc?: number | null;
    keywordDifficulty?: number | null;
  }>;
};

type SaveMutation = (payload: SavePayload) => Promise<unknown>;

export async function saveSelectedKeywords({
  selectedKeywords,
  selectedRows,
  save,
  projectId,
  locationCode,
}: {
  selectedKeywords: Set<string>;
  selectedRows: KeywordRow[];
  save: SaveMutation;
  projectId: string;
  locationCode?: number;
}) {
  if (selectedKeywords.size === 0) {
    toast.error("Select at least one keyword first");
    return;
  }

  const rowsByKeyword = new Map(selectedRows.map((row) => [row.keyword, row]));
  const keywords = [...selectedKeywords];
  let savedCount = 0;

  try {
    for (
      let start = 0;
      start < keywords.length;
      start += MAX_SAVED_KEYWORDS_PER_REQUEST
    ) {
      const batch = keywords.slice(
        start,
        start + MAX_SAVED_KEYWORDS_PER_REQUEST,
      );
      await save({
        projectId,
        keywords: batch,
        locationCode,
        metrics: batch.flatMap((keyword) => {
          const row = rowsByKeyword.get(keyword);
          return row
            ? [
                {
                  keyword,
                  searchVolume: row.searchVolume,
                  cpc: row.cpc,
                  keywordDifficulty: row.keywordDifficulty,
                },
              ]
            : [];
        }),
      });
      savedCount += batch.length;
    }
  } catch (error) {
    const message = getStandardErrorMessage(error, "Save failed.");
    toast.error(
      savedCount > 0
        ? `Saved ${savedCount} of ${keywords.length} keywords. ${message}`
        : message,
    );
    return;
  }

  captureClientEvent("keyword:save", {
    source_feature: "domain_overview",
    keyword_count: savedCount,
  });
  toast.success(`Saved ${savedCount} keywords`);
}
