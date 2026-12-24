import { z } from "zod";
import type { buildRankTrackingMatrix } from "./rankTrackingHistory";

export const rankComparisonSchema = z.object({
  earlierId: z.string().min(1).max(128),
  laterId: z.string().min(1).max(128),
  device: z.enum(["desktop", "mobile"]),
});

export const rankTrackingSearchSchema = z.object({
  comparison: rankComparisonSchema.optional().catch(undefined),
});

export type RankComparisonLink = z.infer<typeof rankComparisonSchema>;

export function buildRankComparisonLink(
  url: string,
  comparison: RankComparisonLink,
) {
  const link = new URL(url);
  link.search = new URLSearchParams({
    comparison: JSON.stringify(comparison),
  }).toString();
  link.hash = "";
  return link.toString();
}

export function hasLinkedChecks(
  runs: ReturnType<typeof buildRankTrackingMatrix>["runs"],
  { earlierId, laterId }: RankComparisonLink,
) {
  const earlier = runs.findIndex((run) => run.runId === earlierId);
  const later = runs.findIndex((run) => run.runId === laterId);
  return earlier >= 0 && earlier < later;
}
