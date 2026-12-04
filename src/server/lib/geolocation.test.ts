import { describe, expect, it } from "vitest";
import {
  getCountryFromHeaders,
  isBlockedUaeCountry,
  isUaeCheckoutRestricted,
  normalizeCountryCode,
} from "./geolocation";

describe("checkout geolocation", () => {
  it("normalizes edge country codes and blocks UAE", () => {
    const request = new Request("https://example.com", {
      headers: { "cf-ipcountry": " ae " },
    });

    expect(getCountryFromHeaders(request)).toBe("AE");
    expect(isBlockedUaeCountry(getCountryFromHeaders(request))).toBe(true);
  });

  it("uses Cloudflare's edge country rather than an untrusted alternate header", () => {
    const request = new Request("https://example.com", {
      headers: {
        "x-vercel-ip-country": "GB",
      },
    });

    expect(getCountryFromHeaders(request)).toBeNull();
  });

  it("treats unknown and malformed country values as unavailable", () => {
    expect(normalizeCountryCode("XX")).toBeNull();
    expect(normalizeCountryCode("UAE")).toBeNull();
    expect(
      getCountryFromHeaders(
        new Request("https://example.com", {
          headers: { "cf-ipcountry": "XX" },
        }),
      ),
    ).toBeNull();
  });

  it("restricts checkout for UAE IP or billing country only", () => {
    expect(
      isUaeCheckoutRestricted({ ipCountry: "AE", billingCountry: "US" }),
    ).toBe(true);
    expect(
      isUaeCheckoutRestricted({ ipCountry: "GB", billingCountry: "AE" }),
    ).toBe(true);
    expect(
      isUaeCheckoutRestricted({ ipCountry: "GB", billingCountry: "US" }),
    ).toBe(false);
  });
});
