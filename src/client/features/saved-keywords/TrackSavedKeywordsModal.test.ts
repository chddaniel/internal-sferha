import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

vi.mock("@/serverFunctions/rank-tracking", () => ({
  addTrackingKeywordsWithoutCheck: vi.fn(),
  getRankTrackingConfigs: vi.fn(),
}));

import { TrackSavedKeywordsModal } from "./TrackSavedKeywordsModal";
import { MAX_TRACKING_KEYWORD_BATCH } from "@/shared/rank-tracking";

it("shows the project target and eligibility before enabling submission", () => {
  const projectId = "project-1";
  const client = new QueryClient();
  client.setQueryData(
    ["rankTrackingConfigs", projectId],
    [
      {
        id: "target-1",
        domain: "example.com",
        locationName: "Bucharest",
        languageCode: "ro",
        devices: "mobile",
      },
    ],
  );
  const markup = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(TrackSavedKeywordsModal, {
        projectId,
        keywords: ["seo audit", "a".repeat(201)],
        onClose: vi.fn(),
      }),
    ),
  );
  expect(markup).toContain("example.com · Bucharest · ro · mobile");
  expect(markup).toContain("Add 1 selected keyword");
  expect(markup).toContain("200 characters");
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Add keywords<\/button>/);
});

it("warns when a selection exceeds the tracking request limit", () => {
  const client = new QueryClient();
  const markup = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(TrackSavedKeywordsModal, {
        projectId: "project-1",
        keywords: Array.from(
          { length: MAX_TRACKING_KEYWORD_BATCH + 1 },
          (_, i) => `query ${i}`,
        ),
        onClose: vi.fn(),
      }),
    ),
  );
  expect(markup).toContain(
    `Select at most ${MAX_TRACKING_KEYWORD_BATCH} keywords`,
  );
  expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Add keywords<\/button>/);
});
