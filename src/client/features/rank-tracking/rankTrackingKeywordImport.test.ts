import { describe, expect, it } from "vitest";
import { parseRankTrackingKeywordCsv } from "./rankTrackingKeywordImport";

describe("parseRankTrackingKeywordCsv", () => {
  it("uses a keyword or query header and preserves quoted commas", () => {
    expect(
      parseRankTrackingKeywordCsv(
        'Position,Search Query,Clicks\n1,"seo, tools",24\n2,site audit,10',
      ),
    ).toEqual(["seo, tools", "site audit"]);
  });

  it("uses the first column for a headerless CSV", () => {
    expect(
      parseRankTrackingKeywordCsv('"seo, tools",US\nsite audit,US'),
    ).toEqual(["seo, tools", "site audit"]);
  });

  it("recognizes keyword headers with a UTF-8 BOM", () => {
    expect(parseRankTrackingKeywordCsv("\uFEFFKeyword,Clicks\nseo,24")).toEqual(
      ["seo"],
    );
  });

  it("returns an empty list for an empty file", () => {
    expect(parseRankTrackingKeywordCsv(" \n , \n")).toEqual([]);
  });

  it("rejects malformed or oversized CSV input", () => {
    expect(() => parseRankTrackingKeywordCsv('"unfinished')).toThrow(
      "Could not parse that CSV",
    );

    const oversized = Array.from(
      { length: 2001 },
      (_, index) => `term ${index}`,
    ).join("\n");
    expect(() => parseRankTrackingKeywordCsv(oversized)).toThrow(
      "Import up to 2000 at a time",
    );
  });
});
