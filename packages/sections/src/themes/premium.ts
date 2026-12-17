import { fill, type ThemeDefinition } from "./engine";
import {
  CARE_TABS,
  collectionTiles,
  productPage,
  REVIEWS,
  slides,
  TRUST_BLOCKS,
  trustIcons,
} from "./pages";

// The themes on Pro and Advanced (your decision, 2026-12-16). Standard stores can try them in
// the editor; publishing one needs one of these plans.
const PRO_PLANS = ["pro", "advanced"] as const;

export const editorial: ThemeDefinition = {
  id: "editorial",
  title: "Editorial",
  description: "Magazine style: tall pictures, serif headings and room to tell your story.",
  plans: PRO_PLANS,
  styles: [
    {
      id: "editorial",
      title: "Ink",
      colors: { brand: "#1F2937", background: "#FFFFFF", text: "#111827", accent: "#9F1239" },
      fonts: { heading: "DM Serif Display", body: "Lato" },
      buttons: { shape: "square", style: "outline" },
      style: { text: "normal", headingSize: "large", spacing: "airy" },
    },
    {
      id: "editorial-cream",
      title: "Cream",
      colors: { brand: "#3B2F2F", background: "#FBF6EE", text: "#2B2522", accent: "#A16207" },
      fonts: { heading: "Cormorant Garamond", body: "Raleway" },
      buttons: { shape: "square", style: "outline" },
      style: { text: "normal", headingSize: "large", spacing: "airy" },
    },
    {
      id: "editorial-forest",
      title: "Forest",
      colors: { brand: "#1F3D2B", background: "#F7F7F2", text: "#1C2B22", accent: "#B45309" },
      fonts: { heading: "Playfair Display", body: "Lato" },
      buttons: { shape: "square", style: "filled" },
      style: { text: "normal", headingSize: "large", spacing: "airy" },
    },
  ],
  pages: {
    home: [
      {
        type: "image-banner",
        settings: {
          image: fill.picture(0),
          heading: fill.collectionTitle(0),
          buttonLabel: "Discover",
          link: fill.collectionLink(0),
          height: "large",
        },
      },
      {
        type: "rich-text",
        settings: {
          heading: "The new edit",
          text: "Introduce this season's pieces and the ideas behind them.",
          alignment: "left",
        },
      },
      {
        type: "image-with-text",
        settings: {
          image: fill.picture(1),
          heading: "Behind the collection",
          text: "Where it started, who makes it and what inspired it.",
          buttonLabel: "Read more",
          link: fill.collectionLink(1),
        },
      },
      { type: "product-row", settings: { collection: fill.collection(0) } },
      {
        type: "image-with-text",
        settings: {
          image: fill.picture(2),
          heading: "Crafted with care",
          text: "Share the materials, the making and the people.",
          imageFirst: false,
        },
      },
      { type: "product-row", settings: { collection: fill.collection(1) } },
      { type: "testimonials", scheme: "soft", blocks: REVIEWS },
    ],
    product: productPage({
      imageShape: "portrait",
      titleAlignment: "left",
      extras: CARE_TABS,
    }),
    collection: [
      { type: "collection-banner", settings: { height: "large" } },
      { type: "product-grid" },
    ],
  },
};

export const showcase: ThemeDefinition = {
  id: "showcase",
  title: "Showcase",
  description: "Pictures first: big, edge-to-edge images with very little text.",
  plans: PRO_PLANS,
  styles: [
    {
      id: "showcase",
      title: "Gallery",
      colors: { brand: "#111111", background: "#FFFFFF", text: "#111111", accent: "#DC2626" },
      fonts: { heading: "Raleway", body: "Inter" },
      buttons: { shape: "square", style: "filled" },
      style: { headingSize: "small", spacing: "compact" },
    },
    {
      id: "showcase-midnight",
      title: "Midnight",
      colors: { brand: "#F5F5F5", background: "#0B0B0C", text: "#F5F5F5", accent: "#F59E0B" },
      fonts: { heading: "Raleway", body: "Inter" },
      buttons: { shape: "square", style: "filled" },
      style: { headingSize: "small", spacing: "compact" },
    },
    {
      id: "showcase-sand",
      title: "Sand",
      colors: { brand: "#5C4033", background: "#F6F1EA", text: "#2E2A26", accent: "#B45309" },
      fonts: { heading: "Jost", body: "Lato" },
      buttons: { shape: "square", style: "filled" },
      style: { headingSize: "small", spacing: "compact" },
    },
  ],
  pages: {
    home: [
      {
        type: "banner-carousel",
        settings: { height: "large", overlay: 10 },
        blocks: slides(3, "Explore"),
      },
      { type: "media-grid", settings: { layout: "mosaic" }, blocks: collectionTiles(5, 3) },
      {
        type: "scrolling-content",
        settings: { heading: "Featured", cardSize: "large" },
        blocks: [0, 1, 2].map((index) => ({
          type: "card",
          settings: {
            image: fill.picture(index + 1),
            heading: fill.collectionTitle(index),
            link: fill.collectionLink(index),
          },
        })),
      },
      { type: "product-row", settings: { collection: fill.collection(0) } },
      {
        type: "image-banner",
        settings: { image: fill.picture(4), link: fill.collectionLink(1), overlay: 0 },
      },
      { type: "product-row", settings: { collection: fill.collection(1) } },
    ],
    product: productPage({ imageShape: "portrait", titleAlignment: "center" }),
    collection: [
      { type: "collection-banner", settings: { height: "large", overlay: 20 } },
      { type: "product-grid" },
    ],
  },
};

const CATALOG_STYLE = {
  corners: "soft",
  cards: "bordered",
  pictures: "square",
  text: "normal",
  headingSize: "small",
  spacing: "compact",
  logo: "left",
} as const;

export const catalog: ThemeDefinition = {
  id: "catalog",
  title: "Catalog",
  description: "Lots of products, fast: compact rows, bordered cards and quick category links.",
  plans: PRO_PLANS,
  styles: [
    {
      id: "catalog",
      title: "Clean",
      colors: { brand: "#0F172A", background: "#FFFFFF", text: "#0F172A", accent: "#DC2626" },
      fonts: { heading: "Inter", body: "Inter" },
      buttons: { shape: "rounded", style: "filled" },
      style: CATALOG_STYLE,
    },
    {
      id: "catalog-market",
      title: "Market green",
      colors: { brand: "#166534", background: "#FFFFFF", text: "#14532D", accent: "#C2410C" },
      fonts: { heading: "Nunito", body: "Nunito" },
      buttons: { shape: "rounded", style: "filled" },
      style: CATALOG_STYLE,
    },
    {
      id: "catalog-cobalt",
      title: "Cobalt",
      colors: { brand: "#1E40AF", background: "#F8FAFC", text: "#0F172A", accent: "#BE185D" },
      fonts: { heading: "Poppins", body: "Inter" },
      buttons: { shape: "rounded", style: "filled" },
      style: CATALOG_STYLE,
    },
  ],
  pages: {
    home: [
      { type: "announcement-bar", settings: { text: "New products added every week" } },
      {
        type: "collection-tiles",
        settings: {
          heading: "Shop by category",
          collections: fill.collections(8),
          layout: "grid",
          shape: "rounded",
        },
      },
      { type: "product-row", settings: { collection: fill.collection(0) } },
      { type: "product-row", settings: { collection: fill.collection(1) } },
      { type: "product-row", settings: { collection: fill.collection(2) } },
      {
        type: "collection-list",
        settings: { heading: "All collections", ratio: "square" },
        blocks: [0, 1, 2, 3].map((index) => ({
          type: "collection",
          settings: { collection: fill.collection(index) },
        })),
      },
      trustIcons("row"),
    ],
    product: productPage({
      imageShape: "square",
      titleAlignment: "left",
      extras: TRUST_BLOCKS,
    }),
    collection: [{ type: "product-grid", settings: { columns: "3" } }],
  },
};

const PROMO_STYLE = {
  corners: "round",
  cards: "shadow",
  pictures: "square",
  headingSize: "large",
  logo: "left",
} as const;

export const promo: ThemeDefinition = {
  id: "promo",
  title: "Promo",
  description: "Built to sell: offers, a countdown and best sellers up front.",
  plans: PRO_PLANS,
  styles: [
    {
      id: "promo",
      title: "Flash red",
      colors: { brand: "#DC2626", background: "#FFFFFF", text: "#111827", accent: "#DC2626" },
      fonts: { heading: "Poppins", body: "Inter" },
      buttons: { shape: "rounded", style: "filled" },
      style: { ...PROMO_STYLE, header: "brand" },
    },
    {
      id: "promo-sunshine",
      title: "Sunshine",
      colors: { brand: "#111827", background: "#FFFBEB", text: "#111827", accent: "#C2410C" },
      fonts: { heading: "Montserrat", body: "Nunito" },
      buttons: { shape: "rounded", style: "filled" },
      style: PROMO_STYLE,
    },
    {
      id: "promo-purple",
      title: "Purple",
      colors: { brand: "#6D28D9", background: "#FFFFFF", text: "#1F2937", accent: "#BE185D" },
      fonts: { heading: "Poppins", body: "Lato" },
      buttons: { shape: "pill", style: "filled" },
      style: { ...PROMO_STYLE, header: "brand" },
    },
  ],
  pages: {
    home: [
      {
        type: "announcement-bar",
        settings: { text: "Sale now on", background: "#111827", scrolling: true },
      },
      // Shows once the merchant sets when the sale ends.
      { type: "countdown", settings: { heading: "Sale ends in" } },
      {
        type: "image-banner",
        settings: {
          image: fill.picture(0),
          heading: "The big sale",
          buttonLabel: "Shop the sale",
          link: fill.collectionLink(0),
          height: "medium",
        },
      },
      {
        type: "offer",
        settings: {
          heading: "Extra savings",
          text: "Add this code to your bag at checkout.",
          style: "filled",
        },
      },
      { type: "product-row", settings: { collection: fill.collection(0) } },
      {
        type: "collection-tiles",
        settings: { collections: fill.collections(6), shape: "circle" },
      },
      { type: "product-row", settings: { collection: fill.collection(1) } },
      trustIcons("row", "brand"),
    ],
    product: productPage({
      imageShape: "square",
      titleAlignment: "left",
      extras: TRUST_BLOCKS,
    }),
    collection: [{ type: "collection-banner" }, { type: "product-grid" }],
  },
};

export const luxe: ThemeDefinition = {
  id: "luxe",
  title: "Luxe",
  description: "Premium and dark, with gold details, a centred logo and plenty of space.",
  plans: PRO_PLANS,
  styles: [
    {
      id: "luxe",
      title: "Noir & gold",
      colors: { brand: "#C9A227", background: "#0E0E0E", text: "#F5F1E6", accent: "#C9A227" },
      fonts: { heading: "Cormorant Garamond", body: "Lato" },
      buttons: { shape: "square", style: "outline" },
      style: { spacing: "airy" },
    },
    {
      id: "luxe-ivory",
      title: "Ivory",
      colors: { brand: "#8B6F2F", background: "#FBF8F1", text: "#1C1A17", accent: "#8B6F2F" },
      fonts: { heading: "DM Serif Display", body: "Lato" },
      buttons: { shape: "square", style: "outline" },
      style: { spacing: "airy" },
    },
    {
      id: "luxe-emerald",
      title: "Emerald",
      colors: { brand: "#D4AF37", background: "#0F2A22", text: "#F3EFE2", accent: "#D4AF37" },
      fonts: { heading: "Playfair Display", body: "Raleway" },
      buttons: { shape: "square", style: "outline" },
      style: { spacing: "airy" },
    },
  ],
  pages: {
    home: [
      {
        type: "image-banner",
        settings: {
          image: fill.picture(0),
          heading: fill.collectionTitle(0),
          buttonLabel: "Discover",
          link: fill.collectionLink(0),
          height: "large",
          overlay: 30,
        },
      },
      {
        type: "rich-text",
        settings: {
          heading: "Timeless pieces",
          text: "A few words about your craft, your materials and your promise.",
        },
      },
      { type: "product-row", settings: { collection: fill.collection(0), count: 6 } },
      {
        type: "image-with-text",
        settings: {
          image: fill.picture(1),
          heading: "The art of detail",
          text: "Show the finishing touches that make your products special.",
        },
      },
      { type: "featured-product", settings: { product: fill.product(0) } },
      { type: "testimonials", blocks: REVIEWS },
    ],
    product: productPage({
      imageShape: "portrait",
      titleAlignment: "center",
      extras: CARE_TABS,
    }),
    collection: [
      { type: "collection-banner", settings: { height: "large", overlay: 40 } },
      { type: "product-grid" },
    ],
  },
};
