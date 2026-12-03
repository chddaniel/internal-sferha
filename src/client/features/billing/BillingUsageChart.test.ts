import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTUMN_SEO_DATA_BALANCE_FEATURE_ID } from "@/shared/billing";

const { mockUseAggregateEvents } = vi.hoisted(() => ({
  mockUseAggregateEvents: vi.fn(),
}));

vi.mock("autumn-js/react", () => ({
  useAggregateEvents: mockUseAggregateEvents,
}));

import { BillingUsageChart } from "./BillingUsageChart";

describe("BillingUsageChart load state", () => {
  beforeEach(() => {
    mockUseAggregateEvents.mockReset();
  });

  it("does not show zero spend or no usage when loading fails", () => {
    mockUseAggregateEvents.mockReturnValue({
      list: undefined,
      isError: true,
      isFetching: false,
      isLoading: false,
      refetch: vi.fn(),
    });

    const markup = renderToStaticMarkup(createElement(BillingUsageChart));

    expect(markup).toContain("—");
    expect(markup).toContain("Couldn&#x27;t load usage right now.");
    expect(markup).toContain("Try again</button>");
    expect(markup).not.toContain("$0.00");
    expect(markup).not.toContain("No usage recorded yet");
  });

  it("shows cached spend when refreshing usage fails", () => {
    mockUseAggregateEvents.mockReturnValue({
      list: [
        {
          period: 1_798_761_600_000,
          values: { [AUTUMN_SEO_DATA_BALANCE_FEATURE_ID]: 1_000 },
        },
      ],
      isError: true,
      isFetching: false,
      isLoading: false,
      refetch: vi.fn(),
    });

    const markup = renderToStaticMarkup(createElement(BillingUsageChart));

    expect(markup).toContain("Couldn&#x27;t refresh usage.");
    expect(markup).toContain("$1.00");
  });
});
