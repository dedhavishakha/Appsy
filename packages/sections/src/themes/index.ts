import type { AppDesign, ThemePreset } from "@appsy/app-config";
import type { ThemeDefinition } from "./engine";
import { catalog, editorial, luxe, promo, showcase } from "./premium";
import { bold, classic, minimal } from "./standard";

export * from "./engine";

// Every theme, in the order the editor's Themes tab lists them: the plan-wide ones first.
export const THEMES: readonly [ThemeDefinition, ...ThemeDefinition[]] = [
  classic,
  bold,
  minimal,
  editorial,
  showcase,
  catalog,
  promo,
  luxe,
];

export function themeById(id: string): ThemeDefinition | undefined {
  return THEMES.find((theme) => theme.id === id);
}

// The theme a design uses: the one it was built from, or for a design from before themes the
// one whose style its preset names. Classic otherwise, the starting look of new designs.
export function themeOf(design: Pick<AppDesign, "theme">): ThemeDefinition {
  const { base, preset } = design.theme;
  return (
    (base ? themeById(base) : undefined) ??
    THEMES.find((theme) => theme.styles.some((style) => style.id === preset)) ??
    THEMES[0]
  );
}

// The theme's style the design last applied, if it's one of that theme's.
export function styleOf(
  design: Pick<AppDesign, "theme">,
  theme = themeOf(design),
): ThemePreset | undefined {
  return theme.styles.find((style) => style.id === design.theme.preset);
}
