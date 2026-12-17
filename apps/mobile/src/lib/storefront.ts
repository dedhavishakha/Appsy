import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { PublishedSettings } from "@appsy/app-config";
import { useSettings } from "./app-settings";
import { useCountry } from "./country";
import { useLanguage } from "./language";

// Seeaash's Storefront client, pointed at the store named in the settings file.
export async function storefront<T>(
  shop: PublishedSettings["shop"],
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(`https://${shop.domain}/api/${shop.apiVersion}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Shopify-Storefront-Access-Token": shop.storefrontToken,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "The store is busy right now. Please try again in a moment."
        : `Couldn't reach the store (${response.status}).`,
    );
  }
  const json = (await response.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(json.errors.map((error) => error.message).join("\n"));
  if (!json.data) throw new Error("The store returned an empty response.");
  return json.data;
}

// The country and language every store query asks for (lib/queries.ts). No language unless the
// shopper chose one: an absent variable leaves Shopify on the country's default.
export function inContext(country: string, language: string | null) {
  return language ? { country, language } : { country };
}

// Store data for a screen or section, priced for the shopper's country (Shopify Markets) and
// in their language. A new country or language reloads it.
export function useStorefront<T>(
  key: readonly unknown[],
  query: string,
  variables: Record<string, unknown>,
  enabled = true,
) {
  const settings = useSettings();
  const { country } = useCountry();
  const { language } = useLanguage();
  return useQuery({
    queryKey: ["storefront", country, language, ...key],
    queryFn: () =>
      storefront<T>(settings.shop, query, { ...variables, ...inContext(country, language) }),
    enabled,
  });
}

// A list that loads a page at a time (Shopify's cursor pagination). Changing the key, for
// a new sort or filter, starts again from the first page while showing the last results.
export function useStorefrontPages<T>(
  key: readonly unknown[],
  query: string,
  variables: Record<string, unknown>,
  nextCursor: (page: T) => string | null | undefined,
  enabled = true,
) {
  const settings = useSettings();
  const { country } = useCountry();
  const { language } = useLanguage();
  return useInfiniteQuery({
    queryKey: ["storefront", country, language, ...key],
    queryFn: ({ pageParam }) =>
      storefront<T>(settings.shop, query, {
        ...variables,
        ...inContext(country, language),
        after: pageParam,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (page: T) => nextCursor(page) ?? null,
    placeholderData: keepPreviousData,
    enabled,
  });
}
