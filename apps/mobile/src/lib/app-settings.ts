import { createContext, useContext } from "react";
import type { PublishedSettings } from "@appsy/app-config";

// The published settings file, loaded once in app/_layout.tsx.
export const SettingsContext = createContext<PublishedSettings | null>(null);

export function useSettings(): PublishedSettings {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error("useSettings needs SettingsContext from app/_layout.tsx");
  return settings;
}

type Colors = PublishedSettings["theme"]["colors"];

// The colours for what's drawn inside a section with its own colour scheme, or inside the
// header (components/color-scope.tsx). Null everywhere else.
export const ColorsContext = createContext<Colors | null>(null);

// The merchant's colours from the design, or the section's or header's own around them.
export function useColors(): Colors {
  const own = useContext(ColorsContext);
  const { colors } = useSettings().theme;
  return own ?? colors;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

// Horizontal page gutter used by every screen.
export const gutter = space.lg;
