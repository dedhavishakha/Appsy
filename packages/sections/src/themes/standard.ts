import { THEME_PRESETS } from "@appsy/app-config";
import { fill, type ThemeDefinition } from "./engine";
import { CARE_TABS, collectionTiles, productPage, slides, TRUST_BLOCKS, trustIcons } from "./pages";

// The three themes on every plan. Each one's first style is the preset of the same name that
// designs had before themes.
function preset(id: string) {
  const found = THEME_PRESETS.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No "${id}" preset in app-config theme.ts`);
  return found;
}

const classicPreset = preset("classic");
const boldPreset = preset("bold");
const minimalPreset = preset("minimal");

export const classic: ThemeDefinition = {
  id: "classic",
  title: "Classic",
  description: "Friendly and clean, with softly rounded corners. Suits most stores.",
  plans: "all",
  styles: [
    { ...classicPreset, title: "Sage", style: { corners: "soft" } },
    {
      id: "classic-navy",
      title: "Navy",
      colors: { brand: "#1E3A5F", background: "#FFFFFF", text: "#1F2937", accent: "#B45309" },
      fonts: { heading: "Jost", body: "Montserrat" },
      buttons: { shape: "rounded", style: "filled" },
      style: { corners: "soft" },
    },
    {
      id: "classic-terracotta",
      title: "Terracotta",
      colors: { brand: "#9A3412", background: "#FFFBF5", text: "#292524", accent: "#15803D" },
      fonts: { heading: "Jost", body: "Nunito" },
      buttons: { shape: "rounded", style: "filled" },
      style: { corners: "soft" },
    },
  ],
  pages: {
    home: [
      { type: "announcement-bar", settings: { text: "Free shipping on all orders" } },
      {
        type: "image-banner",
        settings: {
          image: fill.picture(0),
          heading: "New season",
          buttonLabel: "Shop now",
          link: fill.collectionLink(0),
          height: "large",
        },
      },
      {
        type: "collection-tiles",
        settings: {
          heading: "Shop by category",
          collections: fill.collections(6),
          shape: "circle",
        },
      },
      { type: "product-row", settings: { collection: fill.collection(0) } },
      {
        type: "image-with-text",
        settings: {
          image: fill.picture(1),
          heading: "Our story",
          text: "Tell shoppers what makes your brand special and why they'll love your products.",
          buttonLabel: "Shop now",
          link: fill.collectionLink(1),
        },
      },
      { type: "product-row", settings: { collection: fill.collection(1) } },
      trustIcons("stack", "soft"),
    ],
    product: productPage({ imageShape: "portrait", titleAlignment: "center" }),
    collection: [{ type: "collection-banner" }, { type: "product-grid" }],
  },
};

export const bold: ThemeDefinition = {
  id: "bold",
  title: "Bold",
  description: "Big pictures, strong colours and capital headings that stand out.",
  plans: "all",
  styles: [
    { ...boldPreset, title: "Black & red", style: { headingSize: "large", logo: "left" } },
    {
      id: "bold-blue",
      title: "Electric blue",
      colors: { brand: "#1D4ED8", background: "#FFFFFF", text: "#0F172A", accent: "#DC2626" },
      fonts: { heading: "Poppins", body: "Inter" },
      buttons: { shape: "square", style: "filled" },
      style: { headingSize: "large", logo: "left" },
    },
    {
      id: "bold-lime",
      title: "Lime",
      colors: { brand: "#1A2E05", background: "#F7FEE7", text: "#1A2E05", accent: "#4D7C0F" },
      fonts: { heading: "Poppins", body: "Inter" },
      buttons: { shape: "square", style: "filled" },
      style: { headingSize: "large", logo: "left" },
    },
  ],
  pages: {
    home: [
      {
        type: "banner-carousel",
        settings: { height: "large", overlay: 30 },
        blocks: slides(3, "Shop now"),
      },
      {
        type: "collection-tiles",
        settings: { heading: "Categories", collections: fill.collections(8), shape: "square" },
      },
      { type: "product-row", settings: { collection: fill.collection(0) } },
      {
        type: "offer",
        settings: {
          heading: "Special offer",
          text: "Add this code to your bag to save.",
          style: "filled",
        },
      },
      { type: "product-row", settings: { collection: fill.collection(1) } },
      {
        type: "media-grid",
        settings: { heading: "Shop the look", layout: "grid" },
        blocks: collectionTiles(4, 3),
      },
      { type: "product-row", settings: { collection: fill.collection(2) } },
    ],
    product: productPage({
      imageShape: "portrait",
      titleAlignment: "left",
      extras: TRUST_BLOCKS,
    }),
    collection: [
      { type: "collection-banner", settings: { height: "large" } },
      { type: "product-grid" },
    ],
  },
};

export const minimal: ThemeDefinition = {
  id: "minimal",
  title: "Minimal",
  description: "Calm and spacious, with serif headings and light outline buttons.",
  plans: "all",
  styles: [
    { ...minimalPreset, title: "Stone", style: { text: "normal", spacing: "airy" } },
    {
      id: "minimal-blush",
      title: "Blush",
      colors: { brand: "#4A2C2A", background: "#FFF7F5", text: "#3F2A28", accent: "#BE185D" },
      fonts: { heading: "Playfair Display", body: "Lato" },
      buttons: { shape: "pill", style: "outline" },
      style: { text: "normal", spacing: "airy" },
    },
    {
      id: "minimal-charcoal",
      title: "Charcoal",
      colors: { brand: "#262626", background: "#FFFFFF", text: "#262626", accent: "#B91C1C" },
      fonts: { heading: "Cormorant Garamond", body: "Lato" },
      buttons: { shape: "pill", style: "outline" },
      style: { text: "normal", spacing: "airy" },
    },
  ],
  pages: {
    home: [
      {
        type: "image-banner",
        settings: {
          image: fill.picture(0),
          link: fill.collectionLink(0),
          height: "large",
          overlay: 0,
        },
      },
      {
        type: "rich-text",
        settings: {
          heading: "Made to last",
          text: "A short line about what you make and why it matters.",
        },
      },
      { type: "product-row", settings: { collection: fill.collection(0), count: 8 } },
      {
        type: "image-with-text",
        settings: {
          image: fill.picture(1),
          heading: "Thoughtfully made",
          text: "Share the care that goes into every product.",
        },
      },
    ],
    product: productPage({
      imageShape: "portrait",
      titleAlignment: "left",
      extras: CARE_TABS,
    }),
    collection: [
      { type: "collection-banner", settings: { showImage: false } },
      { type: "product-grid" },
    ],
  },
};
