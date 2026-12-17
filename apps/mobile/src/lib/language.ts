import { createContext, useContext } from "react";
import type { LanguageOption } from "./queries";

// The shopper's language (components/language-provider.tsx), chosen under Language in the side
// menu. Store queries and the bag ask Shopify for it (Storefront API @inContext), so products,
// collections, menus and checkout come in it, from the store's own Shopify translations. The
// app's own words stay as they are.
export type LanguageControls = {
  // The language the app asks Shopify for: the shopper's choice while the store offers it in
  // their country, else null, which gets the country's default as before languages existed.
  language: string | null;
  // The languages the store offers in the shopper's country (Shopify Markets). Empty until
  // Shopify answers.
  languages: LanguageOption[];
  // The language shown: the shopper's choice, else the country's default.
  current: LanguageOption | null;
  // The language to ask for in another country, for a bag moving there.
  languageFor: (country: string) => string | null;
  setLanguage: (code: string) => void;
};

export const LanguageContext = createContext<LanguageControls | null>(null);

// Shopify writes a language's name for the middle of a sentence ("français"); a row starts
// with it.
export function capitalised(name: string): string {
  return name.charAt(0).toLocaleUpperCase() + name.slice(1);
}

export function useLanguage(): LanguageControls {
  const controls = useContext(LanguageContext);
  if (!controls) {
    throw new Error("useLanguage needs LanguageProvider from components/language-provider.tsx");
  }
  return controls;
}
