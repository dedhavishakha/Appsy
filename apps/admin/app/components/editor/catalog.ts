import type { SettingField } from "@appsy/app-config";

// How the editor sorts what it shows: sections into groups with a one-line description for
// the Add section picker, and each section's or block's settings into Content, Layout and
// Style, like the headings in Shopify's theme editor. Editor-only: phones never see this.

export type SectionGroup = {
  title: string;
  // Section ids in the order the picker lists them.
  sections: string[];
};

export const SECTION_GROUPS: SectionGroup[] = [
  {
    title: "Banners and pictures",
    sections: [
      "image-banner",
      "banner-carousel",
      "image-with-text",
      "media-grid",
      "scrolling-content",
      "collection-banner",
    ],
  },
  {
    title: "Products and collections",
    sections: [
      "product-row",
      "featured-product",
      "collection-list",
      "collection-tiles",
      "product-details",
      "product-grid",
      "related-products",
    ],
  },
  {
    title: "Text",
    sections: ["rich-text", "multi-column", "text-with-icons", "testimonials"],
  },
  {
    title: "Offers",
    sections: ["announcement-bar", "countdown", "offer"],
  },
  {
    title: "Menu",
    sections: ["menu-items", "menu-links"],
  },
  {
    title: "Layout",
    sections: ["spacer"],
  },
];

// The group for a section this list doesn't name yet, so a new one still shows up.
export const OTHER_GROUP = "More";

export const SECTION_DESCRIPTIONS: Record<string, string> = {
  "image-banner": "One big picture with a heading and a button",
  "banner-carousel": "Pictures that slide by, each with its own link",
  "image-with-text": "A picture next to a heading, text and a button",
  "media-grid": "Pictures in a grid, each with a heading and a link",
  "scrolling-content": "Cards that scroll sideways",
  "collection-banner": "The collection's picture, name and description",
  "product-row": "Products from a collection in a row",
  "featured-product": "One product with its price and a button",
  "collection-list": "Collections as cards, each with its own picture",
  "collection-tiles": "The collections you choose, as tiles",
  "product-details": "The product's pictures, price, options and buy button",
  "product-grid": "The collection's products, with filters and sorting",
  "related-products": "Products Shopify recommends with this one",
  "rich-text": "A heading, text and a button",
  "multi-column": "Columns with a picture, heading and text",
  "text-with-icons": "Short points, each with an icon",
  testimonials: "Quotes from your customers",
  "announcement-bar": "A thin bar for news, like free shipping",
  countdown: "A timer that counts down to a date",
  offer: "A discount code shoppers add to their bag",
  "menu-items": "One of your store's menus from Shopify",
  "menu-links": "Your own links, chat, call and email buttons",
  spacer: "Space between sections, with an optional line",
};

export type SettingGroup = "content" | "layout" | "style";

export const SETTING_GROUP_TITLES: Record<SettingGroup, string> = {
  content: "Content",
  layout: "Layout",
  style: "Style",
};

export const SETTING_GROUP_ORDER: SettingGroup[] = [
  "content",
  "layout",
  "style",
];

// What the merchant writes or picks (text, pictures, links, products, icons) goes under
// Content; sizes, counts and what to show under Layout; colours and looks under Style.
export function settingGroup(key: string, field: SettingField): SettingGroup {
  switch (field.input) {
    case "color":
      return "style";
    case "select":
      if (key === "icon") return "content";
      return STYLE_KEYS.has(key) ? "style" : "layout";
    case "range":
    case "checkbox":
      return "layout";
    default:
      return "content";
  }
}

const STYLE_KEYS = new Set(["style", "shape", "size"]);
