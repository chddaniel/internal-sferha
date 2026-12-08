import Papa from "papaparse";

const MAX_IMPORTED_KEYWORDS = 2000;
const KEYWORD_HEADERS = new Set([
  "keyword",
  "keywords",
  "query",
  "queries",
  "search query",
  "search term",
  "top query",
  "top queries",
  "term",
]);

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");
}

export function parseRankTrackingKeywordCsv(contents: string): string[] {
  if (!contents.trim()) return [];

  const parsed = Papa.parse<string[]>(contents, { skipEmptyLines: "greedy" });
  if (parsed.errors.some((error) => error.code !== "UndetectableDelimiter")) {
    throw new Error(
      "Could not parse that CSV. Check its formatting and try again.",
    );
  }

  const [firstRow, ...remainingRows] = parsed.data;
  if (!firstRow) return [];

  const keywordColumn = firstRow.findIndex((value) =>
    KEYWORD_HEADERS.has(normalizeHeader(value)),
  );
  const rows = keywordColumn >= 0 ? remainingRows : parsed.data;
  const column =
    keywordColumn >= 0
      ? keywordColumn
      : Math.max(
          0,
          firstRow.findIndex((value) => value.trim().length > 0),
        );
  const keywords = rows.map((row) => row[column]?.trim() ?? "").filter(Boolean);

  if (keywords.length > MAX_IMPORTED_KEYWORDS) {
    throw new Error(
      `This CSV has ${keywords.length} keywords. Import up to ${MAX_IMPORTED_KEYWORDS} at a time.`,
    );
  }

  return keywords;
}
