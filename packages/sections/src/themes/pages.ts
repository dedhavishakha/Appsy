import { fill, type BlockTemplate, type SectionTemplate } from "./engine";

// Pieces several themes share.

// The product page: Shopify's "Product information" blocks, with extras some themes add.
export function productPage(options: {
  imageShape: "portrait" | "square";
  titleAlignment: "center" | "left";
  extras?: BlockTemplate[];
  related?: boolean;
}): SectionTemplate[] {
  const details: SectionTemplate = {
    type: "product-details",
    settings: { imageShape: options.imageShape },
    blocks: [
      { type: "product-title", settings: { alignment: options.titleAlignment } },
      { type: "product-price" },
      { type: "variant-picker" },
      { type: "buy-buttons" },
      ...(options.extras ?? []),
      { type: "product-description" },
    ],
  };
  return options.related === false ? [details] : [details, { type: "related-products" }];
}

// Delivery and returns reassurance under the buy button.
export const TRUST_BLOCKS: BlockTemplate[] = [
  { type: "feature-with-icon", settings: { icon: "delivery", text: "Fast delivery" } },
  { type: "feature-with-icon", settings: { icon: "returns", text: "Easy returns" } },
];

export const CARE_TABS: BlockTemplate[] = [
  {
    type: "collapsible-tab",
    settings: {
      heading: "Delivery and returns",
      content: "Explain how you deliver and how returns work.",
    },
  },
];

// Shipping, returns and secure checkout, with icons.
export function trustIcons(
  layout: "row" | "grid" | "stack",
  scheme?: SectionTemplate["scheme"],
): SectionTemplate {
  return {
    type: "text-with-icons",
    scheme,
    settings: { layout },
    blocks: [
      iconText("delivery", "Shipping", "Describe your delivery options."),
      iconText("returns", "Returns", "Explain your returns policy."),
      iconText("secure", "Secure checkout", "Checkout is handled securely by Shopify."),
    ],
  };
}

function iconText(icon: string, heading: string, text: string): BlockTemplate {
  return { type: "icon-text", settings: { icon, heading, text } };
}

// Picture tiles that open the store's collections, named after them.
export function collectionTiles(count: number, offset = 0): BlockTemplate[] {
  return Array.from({ length: count }, (_, index) => ({
    type: "tile",
    settings: {
      image: fill.picture(offset + index),
      heading: fill.collectionTitle(index),
      link: fill.collectionLink(index),
    },
  }));
}

// Carousel slides, each opening one of the store's collections.
export function slides(count: number, buttonLabel: string): BlockTemplate[] {
  return Array.from({ length: count }, (_, index) => ({
    type: "slide",
    settings: {
      image: fill.picture(index),
      heading: fill.collectionTitle(index),
      buttonLabel,
      link: fill.collectionLink(index),
    },
  }));
}

export const REVIEWS: BlockTemplate[] = [
  {
    type: "testimonial",
    settings: { quote: "Share a review from a happy customer here.", author: "Customer name" },
  },
  {
    type: "testimonial",
    settings: { quote: "Add another customer review.", author: "Customer name" },
  },
];
