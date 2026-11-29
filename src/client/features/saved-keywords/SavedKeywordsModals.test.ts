import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RefreshSavedKeywordMetricsModal } from "./SavedKeywordsModals";

describe("RefreshSavedKeywordMetricsModal", () => {
  it("explains full-project scope and metered usage before confirmation", () => {
    const markup = renderToStaticMarkup(
      createElement(RefreshSavedKeywordMetricsModal, {
        isPending: false,
        onClose: () => {},
        onConfirm: () => {},
      }),
    );

    expect(markup).toContain("every saved keyword in this project");
    expect(markup).toContain("hidden by your current filters");
    expect(markup).toContain("DataForSEO lookups are metered");
    expect(markup).toContain(">Refresh metrics</button>");
  });
});
