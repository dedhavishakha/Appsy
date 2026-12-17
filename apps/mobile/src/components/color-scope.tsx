import type { ReactNode } from "react";
import { View } from "react-native";
import { schemeColors, type ColorScheme } from "@appsy/app-config";
import { ColorsContext, useSettings } from "@/lib/app-settings";
import { useHeaderColors } from "@/lib/theme-style";

// A section with its own colour scheme (the editor's Colour scheme setting; app release 4):
// its background, and its colours for everything drawn inside it. Page colours need neither.
export function SchemeSection({
  scheme,
  children,
}: {
  scheme: ColorScheme | undefined;
  children: ReactNode;
}) {
  const { colors } = useSettings().theme;
  if (!scheme || scheme === "main") return children;
  const own = schemeColors(colors, scheme);
  return (
    <ColorsContext.Provider value={own}>
      <View style={{ backgroundColor: own.background }}>{children}</View>
    </ColorsContext.Provider>
  );
}

// Buttons and the logo in the header, in the header's colours (Header colour in the editor).
export function InHeader({ children }: { children: ReactNode }) {
  const colors = useHeaderColors();
  return <ColorsContext.Provider value={colors}>{children}</ColorsContext.Provider>;
}
