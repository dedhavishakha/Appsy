import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CART_KEY } from "@/lib/cart";
import { useCountry } from "@/lib/country";
import { LanguageContext } from "@/lib/language";
import type { LanguageOption } from "@/lib/queries";

const KEY = "appsy.language";
const NONE: LanguageOption[] = [];

// Works out the shopper's language and shares it: their own choice, as long as the store
// offers it in their country (Shopify Markets), otherwise the country's default. A shopper who
// never chooses gets what they always got, because the app then asks Shopify for no language.
// The choice is kept on the phone, also while their country doesn't offer it, so it comes back
// with a country that does.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const { country, countries } = useCountry();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState<{ loaded: boolean; code: string | null }>({ loaded: false, code: null });
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((code) => setSaved({ loaded: true, code }))
      .catch(() => setSaved({ loaded: true, code: null }));
  }, []);

  // Until Shopify lists the store's countries, the last choice stands, as the country does.
  const languageFor = useCallback(
    (code: string) => {
      if (!saved.code || countries.length === 0) return saved.code;
      const offered = countries.find((option) => option.isoCode === code)?.availableLanguages;
      return offered?.some((option) => option.isoCode === saved.code) ? saved.code : null;
    },
    [saved.code, countries],
  );

  const option = countries.find((entry) => entry.isoCode === country);
  const language = languageFor(country);
  const languages = option?.availableLanguages ?? NONE;
  const current =
    languages.find((entry) => entry.isoCode === language) ?? option?.defaultLanguage ?? null;

  const setLanguage = useCallback((code: string) => {
    setSaved({ loaded: true, code });
    AsyncStorage.setItem(KEY, code).catch(() => {});
  }, []);

  // The bag loads again in the new language: its products' names, and its checkout.
  const asked = useRef(language);
  useEffect(() => {
    if (asked.current === language) return;
    asked.current = language;
    queryClient.invalidateQueries({ queryKey: CART_KEY });
  }, [language, queryClient]);

  const controls = useMemo(
    () => ({ language, languages, current, languageFor, setLanguage }),
    [language, languages, current, languageFor, setLanguage],
  );
  // A moment at start, so the first store queries already ask for the shopper's language.
  if (!saved.loaded) return null;
  return <LanguageContext.Provider value={controls}>{children}</LanguageContext.Provider>;
}
