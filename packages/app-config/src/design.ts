import { z } from "zod";
import { countryCode, hexColor, httpsUrl, nodeId, shopifyGid, slug } from "./fields";
import { COLOR_SCHEMES, DEFAULT_STYLE, STYLE_OPTIONS, THEME_PRESETS } from "./theme";

// What a merchant designs in the editor. The published settings file (published.ts) is
// this design plus the details Appsy adds at publish time.
//
// Phones on older runtimes must keep working with newer files, so these changes need no
// SCHEMA_VERSION bump: new optional keys (older phones drop them), new values for the
// `.catch` enums (older phones fall back), and new tab, header, section, block or feature
// ids (older phones skip ids they don't know). Removing, renaming or retyping a key does.

export const KNOWN_TABS = ["home", "shop", "search", "wishlist", "account"] as const;
export const KNOWN_HEADER_ITEMS = [
  "menu",
  "search",
  "currency",
  "bag",
  "wishlist",
  "account",
] as const;
// "menu" is the side drawer that the ☰ button opens: its sections are what it lists.
export const PAGE_NAMES = ["home", "product", "collection", "menu"] as const;

export type Tab = (typeof KNOWN_TABS)[number];
export type HeaderItem = (typeof KNOWN_HEADER_ITEMS)[number];
export type PageName = (typeof PAGE_NAMES)[number];

// Each package checks its own settings with its manifest (manifest.ts, validate.ts).
const packageSettings = z.record(z.string(), z.unknown()).default({});

const blockSchema = z.object({
  id: nodeId,
  type: z.string().min(1),
  settings: packageSettings,
  hidden: z.boolean().optional(),
});

// One of a style option's choices (theme.ts), falling back to the first for anything else.
function choice<Labels extends Record<string, string>>(labels: Labels) {
  const keys = Object.keys(labels) as [keyof Labels & string, ...(keyof Labels & string)[]];
  return z.enum(keys).catch(keys[0]);
}

const sectionSchema = z.object({
  id: nodeId,
  type: z.string().min(1),
  settings: packageSettings,
  blocks: z.array(blockSchema).default([]),
  hidden: z.boolean().optional(),
  // The section's colours (theme.ts COLOR_SCHEMES); none means the page's own. App release 4.
  scheme: choice(COLOR_SCHEMES).optional(),
});

const pageSchema = z.object({
  sections: z.array(sectionSchema).default([]),
});

const featureSchema = z.object({
  enabled: z.boolean(),
  settings: packageSettings,
});

const fontName = z.string().min(1).max(64);

export const appDesignSchema = z.object({
  markets: z.object({
    defaultCountry: countryCode,
    // Currency conversion (Appsy's Functionality page): shoppers pick any currency and prices are
    // converted for display with daily exchange rates; checkout charges the market's currency.
    displayCurrencyConversion: z.boolean().default(false),
  }),
  theme: z.object({
    // The ready-made theme the design started from (@appsy/sections/themes), which decides
    // the plans that can publish it. Designs from before themes have none: see themeIdOf.
    base: slug.optional(),
    // Which of the theme's styles (or, before themes, which preset) was last applied.
    preset: slug,
    colors: z.object({
      brand: hexColor,
      background: hexColor,
      text: hexColor,
      accent: hexColor,
    }),
    fonts: z.object({ heading: fontName, body: fontName }),
    buttons: z.object({
      shape: z.enum(["square", "rounded", "pill"]).catch("rounded"),
      style: z.enum(["filled", "outline"]).catch("filled"),
    }),
    // App release 4's style options (theme.ts). Older phones drop them and keep the look the
    // defaults describe.
    style: z
      .object({
        corners: choice(STYLE_OPTIONS.corners),
        cards: choice(STYLE_OPTIONS.cards),
        pictures: choice(STYLE_OPTIONS.pictures),
        text: choice(STYLE_OPTIONS.text),
        headingSize: choice(STYLE_OPTIONS.headingSize),
        spacing: choice(STYLE_OPTIONS.spacing),
        logo: choice(STYLE_OPTIONS.logo),
        header: choice(STYLE_OPTIONS.header),
      })
      .default(() => ({ ...DEFAULT_STYLE })),
    logo: z
      .object({
        url: httpsUrl,
        // How tall the logo shows in the header, in points.
        height: z.number().int().min(16).max(64),
        // The picture in Shopify Files, and its width over height, so it's sized right.
        id: shopifyGid("MediaImage").optional(),
        aspectRatio: z.number().positive().max(20).optional(),
      })
      .optional(),
  }),
  navigation: z.object({
    tabs: z.array(z.string()).min(1),
    // The ☰ button ("menu") opens the side menu, which always ends with Privacy choices.
    header: z.object({
      left: z.array(z.string()),
      right: z.array(z.string()),
    }),
  }),
  features: z.record(z.string(), featureSchema).default({}),
  pages: z.object({
    home: pageSchema,
    product: pageSchema,
    collection: pageSchema,
    // Designs saved before the Menu page existed have none.
    menu: pageSchema.default({ sections: [] }),
  }),
});

export type AppDesign = z.output<typeof appDesignSchema>;
export type AppDesignInput = z.input<typeof appDesignSchema>;
export type SectionInstance = z.output<typeof sectionSchema>;
export type BlockInstance = z.output<typeof blockSchema>;
export type FeatureEntry = z.output<typeof featureSchema>;

// The Product, Collection and Menu pages every design starts with, like Shopify's "Product
// information". Phones also use the Product and Collection ones for designs published
// before templates existed. Settings fill in from each package's defaults.
export function defaultPageSections(
  page: "product" | "collection" | "menu",
): SectionInstance[] {
  if (page === "collection") {
    return [{ id: "product-grid", type: "product-grid", settings: {}, blocks: [] }];
  }
  // The merchant picks which Shopify menu it lists.
  if (page === "menu") {
    return [{ id: "menu-items", type: "menu-items", settings: {}, blocks: [] }];
  }
  const blocks = [
    "product-title",
    "product-price",
    "variant-picker",
    "buy-buttons",
    "product-description",
  ];
  return [
    {
      id: "product-details",
      type: "product-details",
      settings: {},
      blocks: blocks.map((type) => ({ id: type, type, settings: {} })),
    },
  ];
}

// A new merchant's starting design: the Classic preset, Seeaash's look (doc 03).
export function createDefaultDesign(shop: { defaultCountry: string }): AppDesign {
  const classic = THEME_PRESETS[0];
  return appDesignSchema.parse({
    markets: { defaultCountry: shop.defaultCountry },
    theme: {
      preset: classic.id,
      colors: classic.colors,
      fonts: classic.fonts,
      buttons: classic.buttons,
    },
    navigation: {
      // The Account tab joins when the store switches shopper accounts on (accounts.ts).
      tabs: ["home", "shop", "search", "wishlist"],
      header: {
        left: ["menu"],
        right: ["search", "currency", "bag"],
      },
    },
    // On for new stores (your decision, 2026-10-16); Appsy's Functionality page switches it.
    features: { wishlist: { enabled: true, settings: {} } },
    pages: {
      home: {},
      product: { sections: defaultPageSections("product") },
      collection: { sections: defaultPageSections("collection") },
      menu: { sections: defaultPageSections("menu") },
    },
  });
}
