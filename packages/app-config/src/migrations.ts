import { SCHEMA_VERSION } from "./version";

type Migration = (design: Record<string, unknown>) => Record<string, unknown>;

// Upgrades a saved design by one schemaVersion: the entry for 1 turns a version 1 design
// into version 2. Add one each time SCHEMA_VERSION goes up.
const migrations: Partial<Record<number, Migration>> = {};

// Sections and blocks Appsy no longer offers. Saved designs lose them when they're read, so
// the editor, publishing and the Functionality page's switches never meet a type the
// catalog doesn't know. Testimonials were removed on 2026-12-18 for Shopify's App Store
// requirement 1.1.4 (merchants could type customer names and star ratings with no proof
// that they're real).
export const RETIRED_SECTIONS: readonly string[] = ["testimonials"];
export const RETIRED_BLOCKS: readonly string[] = ["testimonial"];

// Brings a saved draft up to the current SCHEMA_VERSION before the editor opens it, without
// the retired sections and blocks.
export function migrateDesign(design: unknown, fromVersion: number): unknown {
  if (!Number.isInteger(fromVersion) || fromVersion < 1 || fromVersion > SCHEMA_VERSION) {
    throw new Error(`Can't migrate a design from schemaVersion ${fromVersion}`);
  }
  let current = design;
  for (let version = fromVersion; version < SCHEMA_VERSION; version++) {
    const migrate = migrations[version];
    if (!migrate) throw new Error(`No migration from schemaVersion ${version}`);
    current = migrate(current as Record<string, unknown>);
  }
  return withoutRetired(current);
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function isRetired(item: unknown, retired: readonly string[]) {
  return isObject(item) && typeof item.type === "string" && retired.includes(item.type);
}

// The section without retired blocks, or the same object when it has none.
function withoutRetiredBlocks(section: unknown): unknown {
  if (!isObject(section) || !Array.isArray(section.blocks)) return section;
  const blocks = section.blocks.filter((block) => !isRetired(block, RETIRED_BLOCKS));
  return blocks.length === section.blocks.length ? section : { ...section, blocks };
}

// The design without retired sections or blocks on any page, or the same object when there
// are none.
function withoutRetired(design: unknown): unknown {
  if (!isObject(design) || !isObject(design.pages)) return design;
  let changed = false;
  const pages: Record<string, unknown> = {};
  for (const [name, page] of Object.entries(design.pages)) {
    if (!isObject(page) || !Array.isArray(page.sections)) {
      pages[name] = page;
      continue;
    }
    const before: unknown[] = page.sections;
    const sections = before
      .filter((section) => !isRetired(section, RETIRED_SECTIONS))
      .map(withoutRetiredBlocks);
    const same =
      sections.length === before.length && sections.every((s, index) => s === before[index]);
    if (same) {
      pages[name] = page;
    } else {
      pages[name] = { ...page, sections };
      changed = true;
    }
  }
  return changed ? { ...design, pages } : design;
}

// Whether a saved design still has a retired section or block, so its published file needs
// publishing again without it (apps/admin models/design.server.ts republishRetired).
export function hasRetired(design: unknown): boolean {
  return withoutRetired(design) !== design;
}
