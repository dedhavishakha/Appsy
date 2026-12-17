// The app's look: the fonts merchants can choose and the starter presets (doc 03, section D).

// Google Fonts under the SIL Open Font License, which allows bundling them in apps as long
// as the licence goes with them. Every Appsy app carries all of them, so a new choice needs
// no new build. "System" is the phone's own font; phones show it for names they don't know.
export const FONT_OPTIONS = {
  System: "Phone's standard font",
  Jost: "Jost",
  Montserrat: "Montserrat",
  Inter: "Inter",
  Poppins: "Poppins",
  Lato: "Lato",
  Raleway: "Raleway",
  Nunito: "Nunito",
  "Playfair Display": "Playfair Display",
  "Cormorant Garamond": "Cormorant Garamond",
  "DM Serif Display": "DM Serif Display",
} as const;

export type FontName = keyof typeof FONT_OPTIONS;

// Style options from app release 4 (doc 03, section B): what makes one theme look unlike
// another beyond colours and fonts. Each option's first choice is how apps looked before, so
// a design without them, or a phone that doesn't know them, keeps that look.
export const STYLE_OPTIONS = {
  // Corners of product pictures and cards.
  corners: { square: "Square", soft: "Slightly rounded", round: "Rounded" },
  // Product cards: just the picture and text, with a thin border, or raised with a shadow.
  cards: { plain: "Plain", bordered: "Bordered", shadow: "Shadow" },
  // The shape of product pictures in rows and grids.
  pictures: { portrait: "Portrait (3:4)", square: "Square (1:1)" },
  // Section titles, product names and buttons in capitals, or as typed.
  text: { capitals: "Capitals", normal: "As typed" },
  headingSize: { medium: "Medium", small: "Small", large: "Large" },
  // Space between sections.
  spacing: { normal: "Normal", compact: "Compact", airy: "Airy" },
  // Where the logo sits in the home header.
  logo: { centre: "Centre", left: "Left" },
  // The header and status bar on the page background, or on the brand colour.
  header: { plain: "Page background", brand: "Brand colour" },
} as const;

export type ThemeStyle = { [Key in keyof typeof STYLE_OPTIONS]: keyof (typeof STYLE_OPTIONS)[Key] };

export const DEFAULT_STYLE: ThemeStyle = {
  corners: "square",
  cards: "plain",
  pictures: "portrait",
  text: "capitals",
  headingSize: "medium",
  spacing: "normal",
  logo: "centre",
  header: "plain",
};

// A section's colours (its "Colour scheme" setting): the page's own, a soft tint of the
// brand colour, or a band in the brand or accent colour with readable text on it.
export const COLOR_SCHEMES = {
  main: "Page colours",
  soft: "Soft tint",
  brand: "Brand colour",
  accent: "Accent colour",
} as const;

export type ColorScheme = keyof typeof COLOR_SCHEMES;

export type ThemePreset = {
  id: string;
  title: string;
  colors: { brand: string; background: string; text: string; accent: string };
  fonts: { heading: FontName; body: FontName };
  buttons: { shape: "square" | "rounded" | "pill"; style: "filled" | "outline" };
  // Leaves out options that stay as they are.
  style?: Partial<ThemeStyle>;
};

type Colors = ThemePreset["colors"];

// Black or white, whichever reads better on a colour (WCAG relative luminance).
export function readableOn(hex: string): string {
  const channel = (index: number) => {
    const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
  return luminance > 0.179 ? "#111111" : "#FFFFFF";
}

// Whether a colour is dark enough to need light text (and a light status bar).
export function isDark(hex: string): boolean {
  return readableOn(hex) === "#FFFFFF";
}

// `amount` of `top` laid over `bottom`, both #RRGGBB.
export function mixColors(top: string, bottom: string, amount: number): string {
  const part = (hex: string, index: number) =>
    parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  return `#${[0, 1, 2]
    .map((index) =>
      Math.round(part(top, index) * amount + part(bottom, index) * (1 - amount))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
}

// The colours a section draws with under a scheme. On a brand or accent band, buttons and
// sale prices use the text colour, so they stay readable.
export function schemeColors(colors: Colors, scheme: ColorScheme | undefined): Colors {
  if (scheme === "soft") {
    return { ...colors, background: mixColors(colors.brand, colors.background, 0.08) };
  }
  if (scheme === "brand" || scheme === "accent") {
    const background = scheme === "brand" ? colors.brand : colors.accent;
    const text = readableOn(background);
    return { background, text, brand: text, accent: text };
  }
  return colors;
}

// One tap sets colours, fonts and buttons together; merchants can change each afterwards.
// Shopify asks app builders for a theme builder or presets (App Store requirement 5.9.3).
// The first is every new design's starting look.
export const THEME_PRESETS: readonly [ThemePreset, ...ThemePreset[]] = [
  {
    id: "classic",
    title: "Classic",
    colors: { brand: "#42523D", background: "#FFFFFF", text: "#1F2937", accent: "#C2410C" },
    fonts: { heading: "Jost", body: "Montserrat" },
    buttons: { shape: "rounded", style: "filled" },
  },
  {
    id: "bold",
    title: "Bold",
    colors: { brand: "#111111", background: "#FFFFFF", text: "#111111", accent: "#E11D48" },
    fonts: { heading: "Poppins", body: "Inter" },
    buttons: { shape: "square", style: "filled" },
  },
  {
    id: "minimal",
    title: "Minimal",
    colors: { brand: "#1C1917", background: "#FAFAF9", text: "#1C1917", accent: "#B45309" },
    fonts: { heading: "Playfair Display", body: "Lato" },
    buttons: { shape: "pill", style: "outline" },
  },
];
