import { describe, expect, it } from "vitest";
import { MAX_SAVED_KEYWORDS_PER_REQUEST } from "@/types/schemas/keywords";
import { chunkKeywordsForSavedLibrary } from "./rankTrackingKeywordLibrary";

describe("chunkKeywordsForSavedLibrary", () => {
  it("returns no batches for an empty list", () => {
    expect(chunkKeywordsForSavedLibrary([])).toEqual([]);
  });

  it("normalizes and deduplicates keywords before batching", () => {
    expect(
      chunkKeywordsForSavedLibrary(["  SEO tools ", "seo tools", "Rankings"]),
    ).toEqual([["seo tools", "rankings"]]);
  });

  it("splits large rank tracking configs at the save endpoint limit", () => {
    const keywords = Array.from(
      { length: MAX_SAVED_KEYWORDS_PER_REQUEST + 1 },
      (_, index) => `keyword ${index}`,
    );
    const batches = chunkKeywordsForSavedLibrary(keywords);

    expect(batches.map((batch) => batch.length)).toEqual([
      MAX_SAVED_KEYWORDS_PER_REQUEST,
      1,
    ]);
    expect(batches.flat()).toEqual(keywords);
  });
});
