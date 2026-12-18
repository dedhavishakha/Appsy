import { z } from "zod";
import type { AppDesign } from "./design";

// App-only discount codes (Appsy's Functionality page). The store creates each code in
// Shopify with its code start, like K7Q2-POTLI, and gives shoppers POTLI. The app adds the
// start before it sends a code to Shopify, so POTLI works in the app and not on the
// website. The start isn't a secret: the app has to know it, and it's in the published
// file. It only keeps app codes away from the website's shoppers.
export const APP_CODES_FEATURE = "app-only-codes";

// Letters and digits that can't be mistaken for each other: no 0, O, 1, I or L.
export const CODE_START_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_START_LENGTH = 4;
export const codeStart = z.string().regex(/^[A-HJKMNP-Z2-9]{4}$/);

const SEPARATOR = "-";

// The store's code start, kept while app-only codes are off so it stays the same.
export function savedCodeStart(design: Pick<AppDesign, "features">): string | null {
  const start = codeStart.safeParse(design.features[APP_CODES_FEATURE]?.settings.start);
  return start.success ? start.data : null;
}

// The code start the app adds, while app-only codes are on.
export function appCodeStart(design: Pick<AppDesign, "features">): string | null {
  return design.features[APP_CODES_FEATURE]?.enabled === true ? savedCodeStart(design) : null;
}

// A code as shoppers see and type it: without the store's code start. Shopify's codes are
// case-insensitive, so the start matches in any case.
export function withoutCodeStart(code: string, start: string | null): string {
  if (!start) return code;
  const prefix = start + SEPARATOR;
  return code.length > prefix.length && code.slice(0, prefix.length).toUpperCase() === prefix
    ? code.slice(prefix.length)
    : code;
}

// The code the store creates in Shopify for one that shoppers type.
export function withCodeStart(code: string, start: string): string {
  return start + SEPARATOR + withoutCodeStart(code, start);
}

// Shopify's cart warnings (Storefront API CartWarningCode,
// https://shopify.dev/docs/api/storefront/latest/enums/CartWarningCode) that mean a discount
// code doesn't apply now, whatever is in the bag, with how the app tells shoppers. Shopify's
// other discount warnings depend on the bag or on who the shopper is, so the code can still
// apply later. Appsy's publish check (admin design.server.ts) counts only the first three, as
// its cart has no shopper.
export const UNUSABLE_CODE_WARNINGS: Readonly<Record<string, string>> = {
  DISCOUNT_NOT_FOUND: "isn't a valid discount code",
  DISCOUNT_CURRENTLY_INACTIVE: "isn't active right now",
  DISCOUNT_USAGE_LIMIT_REACHED: "has reached its usage limit",
  DISCOUNT_CUSTOMER_USAGE_LIMIT_REACHED: "has reached its usage limit for your account",
  DISCOUNT_CUSTOMER_NOT_ELIGIBLE: "isn't available to you",
  DISCOUNT_CODE_NOT_HONOURED: "can't be used",
};

// The first warning Shopify gave that means a code doesn't apply now, if any.
export function unusableCodeWarning(
  warnings: readonly { code: string }[] | null | undefined,
): string | null {
  const found = warnings?.find((warning) =>
    Object.prototype.hasOwnProperty.call(UNUSABLE_CODE_WARNINGS, warning.code),
  );
  return found?.code ?? null;
}

// Switches app-only codes on or off (Appsy's Functionality page), keeping the store's start.
export function switchAppCodes(design: AppDesign, on: boolean, start: string): AppDesign {
  return {
    ...design,
    features: { ...design.features, [APP_CODES_FEATURE]: { enabled: on, settings: { start } } },
  };
}
