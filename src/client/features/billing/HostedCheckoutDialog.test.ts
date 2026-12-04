import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/serverFunctions/billing", () => ({
  startHostedCheckout: vi.fn(),
}));
vi.mock("@/client/lib/posthog", () => ({ captureClientEvent: vi.fn() }));

import { HostedCheckoutDialog } from "./HostedCheckoutDialog";

describe("HostedCheckoutDialog", () => {
  it("collects billing country and explains the UAE restriction", () => {
    const markup = renderToStaticMarkup(
      createElement(HostedCheckoutDialog, {
        open: true,
        plan: "base",
        successUrl: () => "https://example.com/billing?checkout=success",
        isPending: false,
        onPendingChange: vi.fn(),
        onClose: vi.fn(),
      }),
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain("Billing address country");
    expect(markup).toContain('value="AE"');
    expect(markup).toContain(
      "card’s issuing country does not affect eligibility",
    );
    expect(markup).toContain("Continue to checkout");
  });
});
