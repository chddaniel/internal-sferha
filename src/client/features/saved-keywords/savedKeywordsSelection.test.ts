import { describe, expect, it } from "vitest";
import { updateSelectedSavedKeywords } from "./savedKeywordsUtils";
import type { SavedKeywordRow } from "@/types/keywords";

const row = (id: string, keyword: string): SavedKeywordRow => ({
  id,
  keyword,
  projectId: "project",
  locationCode: 2840,
  languageCode: "en",
  createdAt: "2026-01-01",
  searchVolume: null,
  cpc: null,
  competition: null,
  keywordDifficulty: null,
  intent: null,
  monthlySearches: [],
  fetchedAt: null,
  tags: [],
});

describe("updateSelectedSavedKeywords", () => {
  it("keeps selections from earlier pages and updates the current page", () => {
    const firstPage = [row("1", "seo audit")];
    const firstSelection = updateSelectedSavedKeywords(new Map(), firstPage, {
      "1": true,
    });
    const secondPage = [row("2", "site audit")];

    const selected = updateSelectedSavedKeywords(firstSelection, secondPage, {
      "1": true,
      "2": true,
    });
    expect([...selected.values()].map(({ keyword }) => keyword)).toEqual([
      "seo audit",
      "site audit",
    ]);

    const afterDeselect = updateSelectedSavedKeywords(selected, secondPage, {
      "1": true,
      "2": false,
    });
    expect([...afterDeselect.keys()]).toEqual(["1"]);
  });
});
