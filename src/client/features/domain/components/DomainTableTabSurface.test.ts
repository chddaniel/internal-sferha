import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/client/components/table/TableBulkActionBar", () => ({
  TableExportMenu: () => null,
}));
vi.mock("@/client/features/domain/components/TableLoadingRows", () => ({
  TableLoadingRows: () => null,
}));

import { DomainTableTabSurface } from "./DomainTableTabSurface";

describe("DomainTableTabSurface", () => {
  it("shows a retryable error instead of an empty table when data fails", () => {
    const markup = renderToStaticMarkup(
      createElement(
        DomainTableTabSurface,
        {
          showFilters: false,
          onToggleFilters: vi.fn(),
          activeFilterCount: 0,
          countLabel: "keywords",
          totalCount: null,
          fallbackCount: 0,
          exportActions: [],
          isLoading: false,
          showTableLoading: false,
          errorMessage: "Couldn't load keyword data. Please try again.",
          isRetrying: false,
          onRetry: vi.fn(),
          pagination: createElement("div", null, "pagination controls"),
        },
        createElement("div", null, "empty table"),
      ),
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Couldn&#x27;t load keyword data.");
    expect(markup).toContain("keywords unavailable");
    expect(markup).toContain("Retry");
    expect(markup).not.toContain("0 keywords");
    expect(markup).not.toContain("empty table");
    expect(markup).not.toContain("pagination controls");
  });

  it("disables retry while the query is fetching again", () => {
    const markup = renderToStaticMarkup(
      createElement(
        DomainTableTabSurface,
        {
          showFilters: false,
          onToggleFilters: vi.fn(),
          activeFilterCount: 0,
          countLabel: "pages",
          totalCount: null,
          fallbackCount: 0,
          exportActions: [],
          isLoading: true,
          showTableLoading: false,
          errorMessage: "Couldn't load page data.",
          isRetrying: true,
          onRetry: vi.fn(),
          pagination: null,
        },
        createElement("div", null, "table"),
      ),
    );

    expect(markup).toContain("Retrying…");
    expect(markup).toContain('disabled=""');
  });
});
