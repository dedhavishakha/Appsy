import { useContext, useMemo } from "react";
import {
  isDark,
  mixColors,
  schemeColors,
  type PublishedSettings,
  type ThemeStyle,
} from "@appsy/app-config";
import type { ViewStyle } from "react-native";
import { ColorsContext, space, useColors, useSettings } from "./app-settings";

// Behind a picture while it loads: a touch of the text colour on the background, so dark
// themes stay dark.
export function placeholderOn(colors: { text: string; background: string }): string {
  return mixColors(colors.text, colors.background, 0.06);
}

// The design's style options (Theme settings › Layout and details in the editor; app release
// 4). Files from before them get the first choice of each, which is the look this app always
// had, so nothing changes for those stores.
export function useThemeStyle(): ThemeStyle {
  return useSettings().theme.style;
}

const SECTION_GAPS = { compact: 20, normal: space.xxl, airy: 48 } as const;

// The space above a section, and below it too when it has its own colour scheme, so its
// content doesn't touch the edge of its background.
export function useSectionPadding() {
  const { spacing } = useThemeStyle();
  const ownColors = useContext(ColorsContext) !== null;
  const gap = SECTION_GAPS[spacing];
  return { paddingTop: gap, paddingBottom: ownColors ? gap : 0 };
}

const CORNERS = { square: 0, soft: 8, round: 16 } as const;
const HEADING_SIZES = { small: 14, medium: 16, large: 20 } as const;

// How product cards look: picture corners and shape, a border or shadow, and capitals.
export function useCardStyle() {
  const style = useThemeStyle();
  const colors = useColors();
  return useMemo(() => {
    const radius = CORNERS[style.corners];
    const card: ViewStyle | null =
      style.cards === "bordered"
        ? {
            borderRadius: radius,
            borderWidth: 1,
            borderColor: mixColors(colors.text, colors.background, 0.15),
            backgroundColor: colors.background,
            overflow: "hidden",
          }
        : style.cards === "shadow"
          ? {
              borderRadius: radius,
              backgroundColor: colors.background,
              boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.12)",
            }
          : null;
    return {
      radius,
      card,
      // What a card's border takes from its picture's width.
      inset: style.cards === "bordered" ? 2 : 0,
      // Width over height.
      ratio: style.pictures === "square" ? 1 : 3 / 4,
      capitals: style.text === "capitals",
      placeholder: placeholderOn(colors),
    };
  }, [style, colors]);
}

// Section titles: their size, and capitals or as typed.
export function useHeadingStyle() {
  const style = useThemeStyle();
  const capitals = style.text === "capitals";
  return {
    fontSize: HEADING_SIZES[style.headingSize],
    letterSpacing: capitals ? 1.6 : 0.2,
    textTransform: capitals ? ("uppercase" as const) : ("none" as const),
  };
}

// The header's colours: the page's, or the brand colour with text that reads on it.
export function headerColorsOf(theme: PublishedSettings["theme"]) {
  return schemeColors(theme.colors, theme.style.header === "brand" ? "brand" : "main");
}

export function useHeaderColors() {
  const { theme } = useSettings();
  return useMemo(() => headerColorsOf(theme), [theme]);
}

// Light status bar icons on a dark background, dark ones on a light background.
export function statusBarStyleOn(background: string): "light" | "dark" {
  return isDark(background) ? "light" : "dark";
}
