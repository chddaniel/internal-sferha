export const UAE_COUNTRY_CODE = "AE";

export function normalizeCountryCode(
  countryCode: string | null | undefined,
): string | null {
  if (!countryCode) return null;
  const normalized = countryCode.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(normalized) && normalized !== "XX"
    ? normalized
    : null;
}

export function isBlockedUaeCountry(
  countryCode: string | null | undefined,
): boolean {
  return normalizeCountryCode(countryCode) === UAE_COUNTRY_CODE;
}

export function isUaeCheckoutRestricted(args: {
  ipCountry: string;
  billingCountry: string;
}): boolean {
  return (
    isBlockedUaeCountry(args.ipCountry) ||
    isBlockedUaeCountry(args.billingCountry)
  );
}

/** Read the visitor's country from trusted edge geolocation headers. */
export function getCountryFromHeaders(request: Request): string | null {
  return normalizeCountryCode(request.headers.get("cf-ipcountry"));
}
