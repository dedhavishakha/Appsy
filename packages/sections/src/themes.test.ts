import { describe, expect, it } from "vitest";
import {
  createCatalog,
  createDefaultDesign,
  FONT_OPTIONS,
  slug,
  validateDesign,
  type AppDesign,
} from "@appsy/app-config";
import { BLOCK_MANIFESTS } from "@appsy/blocks/manifests";
import { SECTION_MANIFESTS } from "./manifests";
import {
  applyTheme,
  styleOf,
  themeById,
  themeOf,
  THEMES,
  type ApplyOptions,
  type ThemeDefinition,
  type ThemeFill,
} from "./themes";

const catalog = createCatalog([...SECTION_MANIFESTS, ...BLOCK_MANIFESTS]);

// A new store's design without the wishlist, whose feature package isn't in this catalog.
function baseDesign(): AppDesign {
  const design = createDefaultDesign({ defaultCountry: "IN" });
  return {
    ...design,
    features: {},
    navigation: { ...design.navigation, tabs: ["home", "shop", "search"] },
  };
}

const picture = (n: number) => ({
  id: `gid://shopify/MediaImage/${n}`,
  url: `https://cdn.shopify.com/s/files/${n}.jpg`,
  width: 800,
  height: 1000,
  alt: "",
});

const FULL_FILL: ThemeFill = {
  products: [1, 2, 3].map((n) => ({
    id: `gid://shopify/Product/${n}`,
    handle: `product-${n}`,
    title: `Product ${n}`,
    image: picture(n),
  })),
  collections: [1, 2, 3, 4].map((n) => ({
    id: `gid://shopify/Collection/${n}`,
    handle: `collection-${n}`,
    title: `Collection ${n}`,
  })),
};

const EMPTY_FILL: ThemeFill = { products: [], collections: [] };

function theme(id: string): ThemeDefinition {
  const found = themeById(id);
  if (!found) throw new Error(`No theme "${id}"`);
  return found;
}

function options(mode: ApplyOptions["mode"], fill: ThemeFill): ApplyOptions {
  let next = 0;
  return {
    mode,
    fill,
    newId: () => `node-${(next += 1)}`,
    defaults: (kind, type) => {
      const manifest = catalog.get(kind, type);
      return manifest
        ? (manifest.settings.parse(manifest.defaults) as Record<string, unknown>)
        : undefined;
    },
  };
}

describe("themes", () => {
  it("are eight, three on every plan and five on Pro and Advanced", () => {
    expect(THEMES).toHaveLength(8);
    expect(THEMES.filter((theme) => theme.plans === "all").map((theme) => theme.id)).toEqual([
      "classic",
      "bold",
      "minimal",
    ]);
    for (const theme of THEMES.filter((candidate) => candidate.plans !== "all")) {
      expect(theme.plans).toEqual(["pro", "advanced"]);
    }
  });

  it("each have three styles with valid, unique ids, the first named after the theme", () => {
    const ids = THEMES.flatMap((theme) => theme.styles.map((style) => style.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const theme of THEMES) {
      expect(slug.safeParse(theme.id).success).toBe(true);
      expect(theme.styles[0].id).toBe(theme.id);
      for (const style of theme.styles) {
        expect(slug.safeParse(style.id).success, style.id).toBe(true);
        expect(Object.keys(FONT_OPTIONS)).toContain(style.fonts.heading);
        expect(Object.keys(FONT_OPTIONS)).toContain(style.fonts.body);
      }
    }
  });

  it("make valid designs in every style, whole or look only, with or without store items", () => {
    for (const theme of THEMES) {
      for (const style of theme.styles) {
        for (const mode of ["whole", "look"] as const) {
          for (const fill of [FULL_FILL, EMPTY_FILL]) {
            const design = applyTheme(baseDesign(), theme, style.id, options(mode, fill));
            const check = validateDesign(design, catalog);
            const label = `${style.id} ${mode} ${fill === FULL_FILL ? "full" : "empty"}`;
            expect(check.success ? [] : check.issues, label).toEqual([]);
          }
        }
      }
    }
  });

  it("fill product rows, tiles and pictures from the store", () => {
    const design = applyTheme(baseDesign(), THEMES[0], "classic", options("whole", FULL_FILL));
    const [, banner, tiles, row] = design.pages.home.sections;
    expect(banner?.settings.image).toEqual(picture(1));
    expect(banner?.settings.link).toEqual({
      type: "collection",
      id: "gid://shopify/Collection/1",
      handle: "collection-1",
      title: "Collection 1",
    });
    expect(tiles?.settings.collections).toHaveLength(4);
    expect(row?.settings.collection).toBe("gid://shopify/Collection/1");
  });

  it("leave settings at their defaults when the store has nothing to fill them", () => {
    const design = applyTheme(baseDesign(), THEMES[0], "classic", options("whole", EMPTY_FILL));
    const [, banner, tiles, row] = design.pages.home.sections;
    expect(banner?.settings.image).toBeNull();
    expect(banner?.settings.link).toBeNull();
    expect(tiles?.settings.collections).toEqual([]);
    expect(row?.settings.collection).toBeNull();
  });

  it("keep the merchant's sections, logo, menu and features with only the look", () => {
    const before = baseDesign();
    before.pages.home.sections = [{ id: "mine", type: "rich-text", settings: {}, blocks: [] }];
    const after = applyTheme(before, theme("luxe"), "luxe-emerald", options("look", FULL_FILL));
    expect(after.pages).toEqual(before.pages);
    expect(after.navigation).toEqual(before.navigation);
    expect(after.theme).toMatchObject({ base: "luxe", preset: "luxe-emerald" });
    expect(after.theme.colors.background).toBe("#0F2A22");
    expect(after.theme.style.spacing).toBe("airy");
  });

  it("keep the side menu when the whole theme is applied", () => {
    const before = baseDesign();
    const after = applyTheme(before, theme("editorial"), "editorial", options("whole", FULL_FILL));
    expect(after.pages.menu).toEqual(before.pages.menu);
    expect(after.pages.home.sections.length).toBeGreaterThan(0);
  });

  it("know the theme of designs from before themes by their preset", () => {
    const design = baseDesign();
    expect(themeOf(design).id).toBe("classic");
    expect(themeOf({ ...design, theme: { ...design.theme, preset: "minimal" } }).id).toBe(
      "minimal",
    );
    const luxe = { ...design, theme: { ...design.theme, base: "luxe", preset: "luxe-ivory" } };
    expect(themeOf(luxe).id).toBe("luxe");
    expect(styleOf(luxe)?.title).toBe("Ivory");
  });
});
