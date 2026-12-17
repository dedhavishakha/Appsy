import { describe, expect, it } from "vitest";
import {
  appDesignSchema,
  createDefaultDesign,
  DEFAULT_STYLE,
  isDark,
  mixColors,
  readableOn,
  schemeColors,
} from "./index";

const colors = { brand: "#42523D", background: "#FFFFFF", text: "#1F2937", accent: "#C2410C" };

describe("theme colours", () => {
  it("picks text that reads on a colour", () => {
    expect(readableOn("#FFFFFF")).toBe("#111111");
    expect(readableOn("#0B0B0C")).toBe("#FFFFFF");
    expect(readableOn("#C9A227")).toBe("#111111");
    expect(isDark("#0E0E0E")).toBe(true);
    expect(isDark("#F5F5F5")).toBe(false);
  });

  it("mixes one colour over another", () => {
    expect(mixColors("#000000", "#FFFFFF", 0)).toBe("#FFFFFF");
    expect(mixColors("#000000", "#FFFFFF", 1)).toBe("#000000");
    expect(mixColors("#000000", "#FFFFFF", 0.5)).toBe("#808080");
  });

  it("gives each section scheme readable colours", () => {
    expect(schemeColors(colors, undefined)).toBe(colors);
    expect(schemeColors(colors, "main")).toBe(colors);
    const soft = schemeColors(colors, "soft");
    expect(soft.background).toBe(mixColors(colors.brand, colors.background, 0.08));
    expect(soft.text).toBe(colors.text);
    const brand = schemeColors(colors, "brand");
    expect(brand).toEqual({
      background: colors.brand,
      text: "#FFFFFF",
      brand: "#FFFFFF",
      accent: "#FFFFFF",
    });
    expect(schemeColors(colors, "accent").background).toBe(colors.accent);
  });
});

describe("style options in designs", () => {
  it("gives designs from before them the look phones always had", () => {
    const design = createDefaultDesign({ defaultCountry: "IN" });
    const { style: _style, ...oldTheme } = design.theme;
    const parsed = appDesignSchema.parse({ ...design, theme: oldTheme });
    expect(parsed.theme.style).toEqual(DEFAULT_STYLE);
  });

  it("falls back to the first choice for values it doesn't know", () => {
    const design = createDefaultDesign({ defaultCountry: "IN" });
    const section = { id: "s1", type: "rich-text", settings: {}, blocks: [], scheme: "neon" };
    const parsed = appDesignSchema.parse({
      ...design,
      theme: { ...design.theme, style: { ...DEFAULT_STYLE, corners: "wavy", spacing: "airy" } },
      pages: { ...design.pages, home: { sections: [section] } },
    });
    expect(parsed.theme.style.corners).toBe("square");
    expect(parsed.theme.style.spacing).toBe("airy");
    expect(parsed.pages.home.sections[0]?.scheme).toBe("main");
  });
});
