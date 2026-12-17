import {
  DEFAULT_STYLE,
  type AppDesign,
  type BlockInstance,
  type ColorScheme,
  type ImageValue,
  type PlanHandle,
  type SectionInstance,
  type ThemePreset,
} from "@appsy/app-config";

// Ready-made themes (doc 03, section B): a whole app design made of Appsy's own sections, in
// three styles. Applying one fills its product rows, tiles and pictures from the store, so
// merchants see their own products straight away. The editor offers them in its Themes tab;
// a theme's plans decide which stores can publish it (models/design.server.ts).

// A setting a theme fills from the store when it's applied: the store's newest collections
// (or one of them, its link or its name), one of its best sellers, or a best seller's photo.
// Left out when the store has none to give, so the setting keeps its default.
export type FillValue =
  | { $fill: "collection" | "collectionLink" | "collectionTitle"; index: number }
  | { $fill: "collections"; count: number }
  | { $fill: "product" | "picture"; index: number };

export type BlockTemplate = { type: string; settings?: Record<string, unknown> };

export type SectionTemplate = {
  type: string;
  scheme?: ColorScheme;
  settings?: Record<string, unknown>;
  blocks?: BlockTemplate[];
};

export type ThemeDefinition = {
  id: string;
  title: string;
  // One line for the Themes tab.
  description: string;
  // The plans that can publish it.
  plans: "all" | readonly PlanHandle[];
  // The first style's id is the theme's own, so designs from before themes (whose preset is
  // "classic", "bold" or "minimal") belong to the matching theme.
  styles: readonly [ThemePreset, ThemePreset, ThemePreset];
  pages: {
    home: SectionTemplate[];
    product: SectionTemplate[];
    collection: SectionTemplate[];
  };
};

// What the store gives a theme, read with Appsy's Storefront token so it's only what the app
// can show (models/design.server.ts loadPreview).
export type ThemeFill = {
  products: { id: string; handle: string; title: string; image: ImageValue | null }[];
  collections: { id: string; handle: string; title: string }[];
};

export type ApplyMode = "whole" | "look";

export type ApplyOptions = {
  mode: ApplyMode;
  fill: ThemeFill;
  // New section and block ids.
  newId: () => string;
  // A package's default settings, which a theme's settings go on top of.
  defaults: (kind: "section" | "block", type: string) => Record<string, unknown> | undefined;
};

// The theme's style on the design: colours, fonts, buttons and style options. The logo stays.
export function withThemeLook(
  theme: AppDesign["theme"],
  definition: ThemeDefinition,
  style: ThemePreset,
): AppDesign["theme"] {
  return {
    ...theme,
    base: definition.id,
    preset: style.id,
    colors: { ...style.colors },
    fonts: { ...style.fonts },
    buttons: { ...style.buttons },
    style: { ...DEFAULT_STYLE, ...style.style },
  };
}

// The design with a theme applied. "look" changes only the theme settings; "whole" also
// replaces the Home, Product and Collection pages. The side menu, navigation, features and
// markets always stay the merchant's.
export function applyTheme(
  design: AppDesign,
  definition: ThemeDefinition,
  styleId: string,
  options: ApplyOptions,
): AppDesign {
  const style =
    definition.styles.find((candidate) => candidate.id === styleId) ?? definition.styles[0];
  const theme = withThemeLook(design.theme, definition, style);
  if (options.mode === "look") return { ...design, theme };
  const page = (templates: SectionTemplate[], current: SectionInstance[]) =>
    templates.length > 0 ? templates.map((template) => section(template, options)) : current;
  return {
    ...design,
    theme,
    pages: {
      ...design.pages,
      home: { sections: page(definition.pages.home, []) },
      product: { sections: page(definition.pages.product, design.pages.product.sections) },
      collection: {
        sections: page(definition.pages.collection, design.pages.collection.sections),
      },
    },
  };
}

function section(template: SectionTemplate, options: ApplyOptions): SectionInstance {
  const blocks: BlockInstance[] = (template.blocks ?? []).map((block) => ({
    id: options.newId(),
    type: block.type,
    settings: settingsFor("block", block.type, block.settings, options),
  }));
  return {
    id: options.newId(),
    type: template.type,
    settings: settingsFor("section", template.type, template.settings, options),
    blocks,
    ...(template.scheme && template.scheme !== "main" ? { scheme: template.scheme } : {}),
  };
}

function settingsFor(
  kind: "section" | "block",
  type: string,
  settings: Record<string, unknown> | undefined,
  options: ApplyOptions,
): Record<string, unknown> {
  const result = clone(options.defaults(kind, type) ?? {});
  for (const [key, value] of Object.entries(settings ?? {})) {
    const resolved = isFill(value) ? resolveFill(value, options.fill) : clone(value);
    if (resolved !== undefined) result[key] = resolved;
  }
  return result;
}

// Settings are plain JSON, so a JSON copy is a full copy.
function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function isFill(value: unknown): value is FillValue {
  return typeof value === "object" && value !== null && "$fill" in value;
}

function resolveFill(value: FillValue, fill: ThemeFill): unknown {
  if (value.$fill === "collections") {
    const ids = fill.collections.slice(0, value.count).map((collection) => collection.id);
    return ids.length > 0 ? ids : undefined;
  }
  if (value.$fill === "product") return fill.products[value.index]?.id;
  if (value.$fill === "picture") {
    // Photos repeat when the store has fewer best sellers than the theme has picture spots.
    const photos = fill.products.flatMap((product) => (product.image ? [product.image] : []));
    const photo = photos[value.index % Math.max(photos.length, 1)];
    return photo ? clone(photo) : undefined;
  }
  const collection = fill.collections[value.index];
  if (!collection) return undefined;
  if (value.$fill === "collection") return collection.id;
  if (value.$fill === "collectionTitle") return collection.title;
  const { id, handle, title } = collection;
  return { type: "collection", id, handle, title };
}

// Shorthands for theme files.
export const fill = {
  collection: (index: number): FillValue => ({ $fill: "collection", index }),
  collections: (count: number): FillValue => ({ $fill: "collections", count }),
  collectionLink: (index: number): FillValue => ({ $fill: "collectionLink", index }),
  collectionTitle: (index: number): FillValue => ({ $fill: "collectionTitle", index }),
  product: (index: number): FillValue => ({ $fill: "product", index }),
  picture: (index: number): FillValue => ({ $fill: "picture", index }),
};
