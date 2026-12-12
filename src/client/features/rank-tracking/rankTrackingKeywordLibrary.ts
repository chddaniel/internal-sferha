import { MAX_SAVED_KEYWORDS_PER_REQUEST } from "@/types/schemas/keywords";

export function chunkKeywordsForSavedLibrary(keywords: string[]): string[][] {
  const uniqueKeywords = [
    ...new Set(
      keywords.map((keyword) => keyword.trim().toLowerCase()).filter(Boolean),
    ),
  ];

  const batches: string[][] = [];
  for (
    let start = 0;
    start < uniqueKeywords.length;
    start += MAX_SAVED_KEYWORDS_PER_REQUEST
  ) {
    batches.push(
      uniqueKeywords.slice(start, start + MAX_SAVED_KEYWORDS_PER_REQUEST),
    );
  }
  return batches;
}
