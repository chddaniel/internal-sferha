import { useState } from "react";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import {
  LOCATION_OPTIONS,
  getIsoCountryCode,
} from "@/shared/keyword-locations";
import { startHostedCheckout } from "@/serverFunctions/billing";

const BILLING_COUNTRIES = LOCATION_OPTIONS.map((location) => ({
  code: getIsoCountryCode(location.code).toUpperCase(),
  label: location.label,
}));

export function HostedCheckoutDialog({
  open,
  plan,
  amountUsd,
  successUrl,
  isPending,
  onPendingChange,
  onClose,
}: {
  open: boolean;
  plan: "base" | "topup";
  amountUsd?: number;
  successUrl: () => string;
  isPending: boolean;
  onPendingChange: (pending: boolean) => void;
  onClose: () => void;
}) {
  const [billingCountry, setBillingCountry] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!open) return null;

  const isUaeBillingCountry = billingCountry === "AE";

  async function beginCheckout() {
    setError(null);
    onPendingChange(true);
    try {
      const result = await startHostedCheckout({
        data: {
          plan,
          ...(plan === "topup" && amountUsd !== undefined ? { amountUsd } : {}),
          billingCountry,
          successUrl: successUrl(),
        },
      });
      captureClientEvent("billing:checkout_start");
      window.location.assign(result.paymentUrl ?? successUrl());
    } catch (checkoutError) {
      setError(
        getStandardErrorMessage(
          checkoutError,
          "We couldn't start checkout. Please try again.",
        ),
      );
      onPendingChange(false);
    }
  }

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Before checkout</h2>
          <p className="mt-1 text-sm text-base-content/65">
            Choose the country on your billing address. We check it and your
            network location before creating a payment session. Your card’s
            issuing country does not affect eligibility.
          </p>
        </div>

        <label className="form-control w-full">
          <span className="label-text mb-1.5 text-sm font-medium">
            Billing address country
          </span>
          <select
            autoFocus
            className="select select-bordered w-full"
            value={billingCountry}
            disabled={isPending}
            onChange={(event) => setBillingCountry(event.target.value)}
          >
            <option value="">Choose a country</option>
            {BILLING_COUNTRIES.map((country) => (
              <option key={country.code} value={country.code}>
                {country.label}
              </option>
            ))}
          </select>
        </label>

        {isUaeBillingCountry ? (
          <p role="alert" className="text-sm text-error">
            Checkout isn’t available for customers with a UAE billing address.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        ) : null}

        <div className="modal-action">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={isPending}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isPending || !billingCountry || isUaeBillingCountry}
            onClick={() => void beginCheckout()}
          >
            {isPending ? "Checking…" : "Continue to checkout"}
          </button>
        </div>
      </div>
      <div className="modal-backdrop">
        <button type="button" onClick={onClose} disabled={isPending}>
          close
        </button>
      </div>
    </div>
  );
}
