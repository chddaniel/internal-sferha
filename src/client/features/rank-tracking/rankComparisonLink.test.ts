import { defaultParseSearch } from "@tanstack/react-router";
import { expect, it } from "vitest";
import {
  buildRankComparisonLink,
  hasLinkedChecks,
  rankTrackingSearchSchema,
} from "./rankComparisonLink";

const comparison = {
  earlierId: "older",
  laterId: "newer",
  device: "mobile",
} as const;

it("restores the original pair and device through the router search parser", () => {
  const url = new URL(
    buildRankComparisonLink(
      "https://example.com/p/project/rank-tracking/config?other=old#results",
      comparison,
    ),
  );
  expect(url.pathname).toBe("/p/project/rank-tracking/config");
  expect(url.hash).toBe("");
  expect(
    rankTrackingSearchSchema.parse(defaultParseSearch(url.search)),
  ).toEqual({ comparison });
  expect(
    rankTrackingSearchSchema.parse({
      comparison: { ...comparison, device: "unknown" },
    }).comparison,
  ).toBeUndefined();
});

it("requires both checks in chronological order and rejects unavailable or repeated checks", () => {
  const runs = [
    { runId: "older", checkedAt: "2026-12-01T10:00:00Z" },
    { runId: "middle", checkedAt: "2026-12-08T10:00:00Z" },
    { runId: "newer", checkedAt: "2026-12-15T10:00:00Z" },
  ];
  expect(hasLinkedChecks(runs, comparison)).toBe(true);
  expect(hasLinkedChecks(runs.slice(1), comparison)).toBe(false);
  expect(hasLinkedChecks(runs, { ...comparison, earlierId: "newer" })).toBe(
    false,
  );
  expect(
    hasLinkedChecks(runs, {
      ...comparison,
      laterId: "older",
      earlierId: "newer",
    }),
  ).toBe(false);
});
