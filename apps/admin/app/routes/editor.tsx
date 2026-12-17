import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { useFetcher, useLoaderData, useRouteError } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import {
  buildPublishedSettings,
  MAX_BLOCKS_PER_SECTION,
  MAX_SECTIONS_PER_PAGE,
  type AppDesign,
  type BlockInstance,
  type ColorScheme,
  type DesignIssue,
  type PageName,
  type SectionInstance,
  type ThemePreset,
} from "@appsy/app-config";
import {
  applyTheme,
  themeById,
  themeOf,
  type ApplyMode,
  type ThemeFill,
} from "@appsy/sections/themes";
import type { SettingTools } from "../components/setting-control";
import { SaveBar } from "../components/save-bar";
import { ThemeSettings } from "../components/theme-settings";
import { usePickImage } from "../components/use-pick-image";
import { useDesignHistory } from "../components/editor/history";
import { LAYOUT_CSS, useWideWindow } from "../components/editor/layout";
import {
  decodePath,
  MENU_PATH,
  PhonePreview,
} from "../components/editor/phone-preview";
import { RemoveDialog } from "../components/editor/remove-dialog";
import {
  SectionPicker,
  SECTION_PICKER_ID,
} from "../components/editor/section-picker";
import {
  SectionTree,
  type Selection,
  type Target,
} from "../components/editor/section-tree";
import { SettingsPanel } from "../components/editor/settings-panel";
import {
  ThemesPanel,
  themeLocked,
  type ThemeChoice,
} from "../components/editor/themes-panel";
import {
  UseThemeDialog,
  USE_THEME_DIALOG_ID,
} from "../components/editor/use-theme-dialog";
import { authenticate } from "../shopify.server";
import { ensureShopSetup } from "../models/shop.server";
import { planAccessOf } from "../models/plan-access.server";
import { ensureStorefrontToken } from "../models/storefront-token.server";
import {
  BLOCK_TYPES,
  loadResourceTitles,
  loadDesign,
  loadMenus,
  loadPages,
  loadPreview,
  loadStatus,
  publishDraft,
  saveEditorDraft,
  SECTION_TYPES,
  type BlockType,
  type PreviewItem,
  type SectionType,
} from "../models/design.server";
import { previewBuilt } from "../models/preview.server";

// The full-screen editor, opened in Shopify's App window from Home and App design
// (components/editor-window.tsx). Like Shopify's theme editor: pick a page in the toolbar,
// arrange its sections on the left (each section's blocks fold away until it's opened),
// change the selected one's settings on the right, and watch the phone in the middle.
// Clicking a section in the phone selects it; undo and redo cover every change.

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session, scopes } = await authenticate.admin(request);
  const setup = await ensureShopSetup(admin, session.shop);
  const shop = await ensureStorefrontToken(admin, setup).catch((error) => {
    console.error(`Storefront token for ${session.shop}:`, error);
    return setup;
  });
  const appProjectId = shop.appProject.id;
  // Pictures and menus need permissions added in later app versions, which a store has
  // only once it approves the update; Shopify says what's granted. If it can't say, try.
  const granted = await scopes
    .query()
    .then((result) => result.granted)
    .catch((error) => {
      console.error(`Scopes for ${session.shop}:`, error);
      return null;
    });
  const has = (...names: string[]) =>
    granted === null || names.some((name) => granted.includes(name));
  // Reading files is all Appsy does; an older grant of write_files includes it.
  const filesAccess = has("read_files", "write_files");
  const menusAccess = has("read_online_store_navigation");

  const design = await loadDesign(appProjectId);
  const [collectionTitles, status, preview, pages, menus] = await Promise.all([
    loadResourceTitles(admin, design),
    loadStatus(appProjectId),
    // The editor still works without these, so a Storefront hiccup doesn't block it.
    loadPreview(shop).catch((error) => {
      console.error(`Preview details for ${session.shop}:`, error);
      return null;
    }),
    loadPages(shop).catch((error) => {
      console.error(`Pages for ${session.shop}:`, error);
      return [];
    }),
    menusAccess
      ? loadMenus(admin).catch((error) => {
          console.error(`Menus for ${session.shop}:`, error);
          return [];
        })
      : [],
  ]);

  return {
    // eslint-disable-next-line no-undef
    apiKey: process.env.SHOPIFY_API_KEY || "",
    design,
    sectionTypes: SECTION_TYPES,
    blockTypes: BLOCK_TYPES,
    collectionTitles,
    status,
    preview,
    pages,
    menus,
    filesAccess,
    menusAccess,
    // Which themes the store's plan can publish (the Themes tab marks the others).
    access: planAccessOf(shop),
    previewBuilt: previewBuilt(),
  };
};

type ActionResult = {
  intent: "save" | "publish";
  // Whether the design was saved as the draft (Publish saves first).
  saved: boolean;
  issues: DesignIssue[];
  number?: number;
};

export const action = async ({
  request,
}: ActionFunctionArgs): Promise<ActionResult> => {
  const { admin, session, sessionToken } = await authenticate.admin(request);
  const shop = await ensureShopSetup(admin, session.shop);
  const form = await request.formData();
  const intent = form.get("intent") === "publish" ? "publish" : "save";

  let design: unknown;
  try {
    design = JSON.parse(String(form.get("design")));
  } catch {
    return {
      intent,
      saved: false,
      issues: [
        {
          path: [],
          message: "Appsy couldn't read the design. Reload and try again.",
        },
      ],
    };
  }
  // Only the pages and theme come from the editor, so Functionality changes made while it
  // was open aren't undone.
  const { issues } = await saveEditorDraft(
    shop.appProject.id,
    design,
    sessionToken?.sub ?? null,
  );
  if (issues.length > 0) return { intent, saved: false, issues };
  if (intent === "save") return { intent, saved: true, issues };

  // eslint-disable-next-line no-undef
  const published = await publishDraft(
    admin,
    shop,
    process.env.SHOPIFY_APP_URL ?? "",
  );
  return {
    intent,
    saved: true,
    issues: published.issues,
    number: published.number,
  };
};

// App Bridge and Polaris for this page: the window loads it as its own document.
export default function EditorRoute() {
  const { apiKey } = useLoaderData<typeof loader>();
  return (
    <AppProvider apiKey={apiKey}>
      <Editor />
    </AppProvider>
  );
}

const PAGES: { name: PageName; label: string }[] = [
  { name: "home", label: "Home" },
  { name: "product", label: "Product" },
  { name: "collection", label: "Collection" },
  { name: "menu", label: "Menu" },
];

const SAVE_BAR_ID = "design-save-bar";

// The product and collection that the Product and Collection pages show in the preview.
type Samples = Record<"product" | "collection", PreviewItem | null>;

// What themes fill their spots with when the store's products couldn't be read.
const NO_FILL: ThemeFill = { products: [], collections: [] };

function Editor() {
  const data = useLoaderData<typeof loader>();
  const { sectionTypes, blockTypes, status, preview } = data;
  const shopify = useAppBridge();
  const pickImage = usePickImage();
  const fetcher = useFetcher<typeof action>();
  const wide = useWideWindow();

  const history = useDesignHistory<AppDesign>(data.design);
  const design = history.present;
  const change = history.change;
  const [initialJson] = useState(() => JSON.stringify(data.design));
  const [savedJson, setSavedJson] = useState(initialJson);
  const [page, setPage] = useState<PageName>("home");
  // The left column shows the page's sections, the themes, or Theme settings.
  const [tab, setTab] = useState<"sections" | "themes" | "theme">("sections");
  // The theme and style the phone is previewing from the Themes tab, and how much of it.
  const [trying, setTrying] = useState<ThemeChoice | null>(null);
  const [applyMode, setApplyMode] = useState<ApplyMode>("whole");
  const [selection, setSelection] = useState<Selection>(null);
  // Sections whose blocks are showing in the list.
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  // What the remove dialog is asking about.
  const [removing, setRemoving] = useState<Target | null>(null);
  // Whether clicking in the phone selects sections, as Shopify's preview inspector does.
  const [inspecting, setInspecting] = useState(true);
  const [titles, setTitles] = useState<Record<string, string>>(
    data.collectionTitles,
  );
  const [samples, setSamples] = useState<Samples>({
    product: preview?.product ?? null,
    collection: preview?.collection ?? null,
  });
  const pendingJson = useRef<string | null>(null);

  const designJson = useMemo(() => JSON.stringify(design), [design]);
  const dirty = designJson !== savedJson;
  const busy = fetcher.state !== "idle";
  const pendingIntent = busy ? fetcher.formData?.get("intent") : null;
  const result = busy ? undefined : fetcher.data;
  const issues = result?.issues ?? [];

  // Shopify's save bar shows while the design differs from the saved one (components/
  // save-bar.tsx). A form's data-save-bar can't see changes in a hidden field, which is why
  // it stayed away until the first save (found 2026-10-26).
  useEffect(() => {
    shopify.loading(busy);
  }, [busy, shopify]);

  useEffect(() => {
    if (
      fetcher.state !== "idle" ||
      !fetcher.data ||
      pendingJson.current === null
    )
      return;
    const { intent, saved, issues, number } = fetcher.data;
    if (saved) setSavedJson(pendingJson.current);
    if (issues.length === 0) {
      shopify.toast.show(
        intent === "publish" ? `Version ${number} is live` : "Saved",
      );
    }
    pendingJson.current = null;
  }, [fetcher.state, fetcher.data, shopify]);

  // Publish saves first, then publishes.
  const send = (intent: "save" | "publish") => {
    pendingJson.current = designJson;
    fetcher.submit({ intent, design: designJson }, { method: "POST" });
  };
  const save = () => send("save");
  const publish = () => send("publish");

  const discard = () => {
    history.reset(JSON.parse(savedJson) as AppDesign);
    setSelection(null);
    setTrying(null);
  };

  // Keyboard shortcuts from Shopify's theme editor: Ctrl or ⌘ with S to save, Z to undo,
  // and Y (or Shift+Z) to redo. While a field has the keyboard, Z and Y stay the field's own.
  const shortcuts = useRef({
    save,
    dirty,
    busy,
    undo: history.undo,
    redo: history.redo,
  });
  shortcuts.current = {
    save,
    dirty,
    busy,
    undo: history.undo,
    redo: history.redo,
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const current = shortcuts.current;
      if (key === "s") {
        event.preventDefault();
        if (current.dirty && !current.busy) current.save();
        return;
      }
      if (inField(event)) return;
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        current.undo();
      } else if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        current.redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sections = design.pages[page].sections;

  // `key` joins quick changes to the same thing into one undo step (history.ts).
  const updateSections = (
    update: (current: SectionInstance[]) => SectionInstance[],
    key: string | null = null,
  ) =>
    change(
      (current) => ({
        ...current,
        pages: {
          ...current.pages,
          [page]: { sections: update(current.pages[page].sections) },
        },
      }),
      key,
    );

  const updateSection = (
    id: string,
    update: (section: SectionInstance) => SectionInstance,
    key: string | null = null,
  ) =>
    updateSections(
      (current) =>
        current.map((section) =>
          section.id === id ? update(section) : section,
        ),
      key,
    );

  const updateBlocks = (
    sectionId: string,
    update: (blocks: BlockInstance[]) => BlockInstance[],
    key: string | null = null,
  ) =>
    updateSection(
      sectionId,
      (section) => ({ ...section, blocks: update(section.blocks) }),
      key,
    );

  const updateBlock = (
    sectionId: string,
    blockId: string,
    update: (block: BlockInstance) => BlockInstance,
    key: string | null = null,
  ) =>
    updateBlocks(
      sectionId,
      (blocks) =>
        blocks.map((block) => (block.id === blockId ? update(block) : block)),
      key,
    );

  // Leaving the Themes tab stops its preview, so the phone shows the design again.
  const showTab = (next: typeof tab) => {
    setTab(next);
    if (next !== "themes") setTrying(null);
    if (next !== "sections") setSelection(null);
  };

  const select = (target: Selection) => {
    setSelection(target);
    if (target) {
      setTab("sections");
      setTrying(null);
      setExpanded((current) =>
        current.has(target.sectionId)
          ? current
          : new Set(current).add(target.sectionId),
      );
    }
  };

  const toggleExpanded = (sectionId: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });

  // A new section goes after the selected one, or at the end of the page.
  const addSection = (type: SectionType) => {
    const section: SectionInstance = {
      id: crypto.randomUUID(),
      type: type.id,
      settings: structuredClone(type.defaults),
      // Starts with its manifest's blocks and their sample settings, like a Shopify preset.
      blocks: type.defaultBlocks.flatMap(({ type: blockId, settings }) => {
        const blockType = blockTypes.find(
          (candidate) => candidate.id === blockId,
        );
        return blockType
          ? [
              {
                id: crypto.randomUUID(),
                type: blockId,
                settings: structuredClone({
                  ...blockType.defaults,
                  ...settings,
                }),
              },
            ]
          : [];
      }),
    };
    const after = selection?.sectionId;
    updateSections((current) => {
      const index = current.findIndex((candidate) => candidate.id === after);
      return index === -1
        ? [...current, section]
        : [
            ...current.slice(0, index + 1),
            section,
            ...current.slice(index + 1),
          ];
    });
    select({ sectionId: section.id });
  };

  const addBlock = (sectionId: string, type: BlockType) => {
    const block: BlockInstance = {
      id: crypto.randomUUID(),
      type: type.id,
      settings: structuredClone(type.defaults),
    };
    updateBlocks(sectionId, (blocks) => [...blocks, block]);
    select({ sectionId, blockId: block.id });
  };

  const toggleHidden = ({ sectionId, blockId }: Target) =>
    blockId
      ? updateBlock(sectionId, blockId, (block) => ({
          ...block,
          hidden: !block.hidden,
        }))
      : updateSection(sectionId, (section) => ({
          ...section,
          hidden: !section.hidden,
        }));

  // The copy goes right after the original.
  const duplicate = ({ sectionId, blockId }: Target) =>
    blockId
      ? updateBlocks(sectionId, (blocks) =>
          blocks.flatMap((block) =>
            block.id === blockId ? [block, copyBlock(block)] : [block],
          ),
        )
      : updateSections((current) =>
          current.flatMap((section) =>
            section.id === sectionId
              ? [section, copySection(section)]
              : [section],
          ),
        );

  const remove = ({ sectionId, blockId }: Target) => {
    if (blockId) {
      updateBlocks(sectionId, (blocks) =>
        blocks.filter((block) => block.id !== blockId),
      );
      if (selection?.blockId === blockId) setSelection(null);
    } else {
      updateSections((current) =>
        current.filter((section) => section.id !== sectionId),
      );
      if (selection?.sectionId === sectionId) setSelection(null);
    }
  };

  // App Bridge's resource picker; returns the chosen collection IDs, or null if cancelled.
  const pickCollections = async (
    current: string[],
    multiple: boolean | number,
  ) => {
    const picked = await shopify.resourcePicker({
      type: "collection",
      action: "select",
      multiple,
      selectionIds: current.map((id) => ({ id })),
    });
    if (!picked) return null;
    setTitles((known) => ({
      ...known,
      ...Object.fromEntries(
        picked.map((collection) => [collection.id, collection.title]),
      ),
    }));
    return picked.map((collection) => collection.id);
  };

  // One product or collection from Shopify's resource picker. Products the app can't show
  // (drafts, archived, or on no sales channel) aren't offered.
  const pickResource = async (
    type: "product" | "collection",
    current?: string,
  ) => {
    const selectionIds = current ? [{ id: current }] : [];
    const picked =
      type === "product"
        ? await shopify.resourcePicker({
            type: "product",
            action: "select",
            selectionIds,
            filter: {
              variants: false,
              draft: false,
              archived: false,
              hidden: false,
            },
          })
        : await shopify.resourcePicker({
            type: "collection",
            action: "select",
            selectionIds,
          });
    const item = picked?.[0];
    return item
      ? { id: item.id, handle: item.handle, title: item.title }
      : null;
  };

  // Chooses which product or collection the preview shows, like Shopify's theme editor.
  const pickSample = async (kind: "product" | "collection") => {
    const item = await pickResource(kind);
    if (item) setSamples((current) => ({ ...current, [kind]: item }));
  };

  // A product for a product setting: its id, with its name remembered for the editor.
  const pickProduct = async (current?: string) => {
    const item = await pickResource("product", current);
    if (!item) return null;
    setTitles((known) => ({ ...known, [item.id]: item.title }));
    return item.id;
  };

  const tools: SettingTools = {
    titles,
    pages: data.pages,
    menus: data.menus,
    filesAccess: data.filesAccess,
    menusAccess: data.menusAccess,
    pickCollections,
    pickResource,
    pickProduct,
    pickImage,
  };

  const switchPage = (next: PageName) => {
    setPage(next);
    setSelection(null);
  };

  const updateTheme = (
    update: (theme: AppDesign["theme"]) => AppDesign["theme"],
  ) =>
    change(
      (current) => ({ ...current, theme: update(current.theme) }),
      "theme",
    );

  // A style replaces the colours, fonts and buttons, so Shopify's toast offers Undo.
  const presetApplied = (preset: ThemePreset, previous: AppDesign["theme"]) =>
    shopify.toast.show(`${preset.title} style applied`, {
      action: "Undo",
      onAction: () => updateTheme(() => previous),
    });

  // A section's or block's package defaults, which a theme's settings go on top of.
  const packageDefaults = (kind: "section" | "block", type: string) =>
    kind === "section"
      ? sectionTypes.find((candidate) => candidate.id === type)?.defaults
      : blockTypes.find((candidate) => candidate.id === type)?.defaults;
  const fill = preview?.fill ?? NO_FILL;
  const tryingTheme = trying ? (themeById(trying.themeId) ?? null) : null;
  const tryingStyle = tryingTheme
    ? (tryingTheme.styles.find((style) => style.id === trying?.styleId) ??
      tryingTheme.styles[0])
    : null;
  const currentTheme = themeOf(design);

  // What the phone shows: the design, or the design with the theme being previewed.
  const shown = useMemo(() => {
    if (!tryingTheme || !tryingStyle) return design;
    let next = 0;
    return applyTheme(design, tryingTheme, tryingStyle.id, {
      mode: applyMode,
      fill,
      newId: () => `preview-${next++}`,
      defaults: packageDefaults,
    });
    // packageDefaults reads the loader's section types, which don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, tryingTheme, tryingStyle, applyMode, fill]);

  // Use this theme in the dialog: one undo step, and Shopify's toast offers Undo too.
  const useTheme = () => {
    if (!tryingTheme || !tryingStyle) return;
    const previous = design;
    change((current) =>
      applyTheme(current, tryingTheme, tryingStyle.id, {
        mode: applyMode,
        fill,
        newId: () => crypto.randomUUID(),
        defaults: packageDefaults,
      }),
    );
    // The names of what the theme picked, for the settings that show them.
    if (applyMode === "whole")
      setTitles((known) => ({
        ...known,
        ...Object.fromEntries(
          [...fill.collections, ...fill.products].map((item) => [
            item.id,
            item.title,
          ]),
        ),
      }));
    setTrying(null);
    setSelection(null);
    setExpanded(new Set());
    shopify.toast.show(
      applyMode === "whole"
        ? `${tryingTheme.title} theme applied`
        : `${tryingTheme.title} look applied`,
      { action: "Undo", onAction: () => change(() => previous) },
    );
  };

  // The merchant tapped around in the preview: show that page's sections.
  const followPreview = (path: string) => {
    if (path === "/" || path === MENU_PATH) {
      const next = path === "/" ? "home" : "menu";
      if (page !== next) switchPage(next);
      return;
    }
    const match = /^\/(products|collections)\/([^/?#]+)$/.exec(path);
    if (!match) return; // The bag, which the editor doesn't design yet.
    const kind = match[1] === "products" ? "product" : "collection";
    const handle = decodePath(match[2] ?? "");
    setSamples((current) =>
      current[kind]?.handle === handle
        ? current
        : { ...current, [kind]: { handle, title: handle } },
    );
    if (page !== kind) switchPage(kind);
  };

  // The merchant clicked a section in the phone: select it on whichever page has it.
  const selectFromPreview = (sectionId: string) => {
    const owner = PAGES.find(({ name }) =>
      design.pages[name].sections.some((section) => section.id === sectionId),
    );
    if (!owner) return;
    if (owner.name !== page) setPage(owner.name);
    select({ sectionId });
  };

  const previewSettings = useMemo(() => {
    if (!preview) return null;
    try {
      return buildPublishedSettings({
        design: shown,
        version: 1,
        publishedAt: new Date(),
        shop: preview.shop,
        links: preview.links,
        app: preview.app,
      });
    } catch (error) {
      // The phone keeps the last design it could draw; saving shows what to fix.
      console.error("Phone preview:", error);
      return null;
    }
  }, [shown, preview]);

  const pageInfo =
    PAGES.find((candidate) => candidate.name === page) ?? PAGES[0];
  const allowedSections = sectionTypes.filter((type) =>
    type.pages.includes(page),
  );
  // The product or collection the preview shows on those pages.
  const samplePage = page === "product" || page === "collection" ? page : null;
  const sectionTitle = (type: string) =>
    sectionTypes.find((candidate) => candidate.id === type)?.title ?? type;
  const blockTitle = (type: string) =>
    blockTypes.find((candidate) => candidate.id === type)?.title ?? type;

  const sectionIndex = selection
    ? sections.findIndex((section) => section.id === selection.sectionId)
    : -1;
  const selectedSection = sections[sectionIndex];
  const blockIndex =
    selection?.blockId && selectedSection
      ? selectedSection.blocks.findIndex(
          (block) => block.id === selection.blockId,
        )
      : -1;
  const selectedBlock = selectedSection?.blocks[blockIndex];
  const editing =
    selectedSection && (!selection?.blockId || selectedBlock)
      ? selectedSection
      : null;

  const fieldErrors: Record<string, string> = Object.fromEntries(
    issues.flatMap((issue) => {
      const [root, pageName, , index, part, partIndex, blockPart, blockKey] =
        issue.path;
      if (root !== "pages" || pageName !== page || index !== sectionIndex)
        return [];
      if (selectedBlock) {
        return part === "blocks" &&
          partIndex === blockIndex &&
          blockPart === "settings"
          ? [[String(blockKey), issue.message]]
          : [];
      }
      return part === "settings" ? [[String(partIndex), issue.message]] : [];
    }),
  );
  // Theme problems by their path inside the theme, e.g. "colors.brand".
  const themeErrors: Record<string, string> = Object.fromEntries(
    issues.flatMap((issue) =>
      issue.path[0] === "theme"
        ? [[issue.path.slice(1).join("."), issue.message]]
        : [],
    ),
  );

  // What's waiting in the remove dialog, by name.
  const removingSection = removing
    ? sections.find((section) => section.id === removing.sectionId)
    : undefined;
  const removingBlock = removing?.blockId
    ? removingSection?.blocks.find((block) => block.id === removing.blockId)
    : undefined;
  const removingTitle = removingBlock
    ? blockTitle(removingBlock.type)
    : removingSection
      ? sectionTitle(removingSection.type)
      : null;

  const settingsPanel = editing
    ? (() => {
        const sectionType = sectionTypes.find(
          (type) => type.id === editing.type,
        );
        const blockType = selectedBlock
          ? blockTypes.find((type) => type.id === selectedBlock.type)
          : undefined;
        const item = selectedBlock ?? editing;
        const target: Target = {
          sectionId: editing.id,
          blockId: selectedBlock?.id,
        };
        const full = selectedBlock
          ? editing.blocks.length >= MAX_BLOCKS_PER_SECTION
          : sections.length >= MAX_SECTIONS_PER_PAGE;
        const setSetting = (key: string, value: unknown) =>
          selectedBlock
            ? updateBlock(
                editing.id,
                selectedBlock.id,
                (block) => ({
                  ...block,
                  settings: { ...block.settings, [key]: value },
                }),
                `${selectedBlock.id}:${key}`,
              )
            : updateSection(
                editing.id,
                (section) => ({
                  ...section,
                  settings: { ...section.settings, [key]: value },
                }),
                `${editing.id}:${key}`,
              );
        return (
          <SettingsPanel
            key={item.id}
            title={
              (selectedBlock ? blockType?.title : sectionType?.title) ??
              item.type
            }
            context={
              selectedBlock ? (sectionType?.title ?? editing.type) : null
            }
            kind={selectedBlock ? "block" : "section"}
            itemId={item.id}
            settings={item.settings}
            hidden={item.hidden === true}
            form={selectedBlock ? blockType?.form : sectionType?.form}
            errors={fieldErrors}
            tools={tools}
            onChange={setSetting}
            scheme={
              selectedBlock
                ? undefined
                : {
                    value: editing.scheme ?? "main",
                    onChange: (scheme: ColorScheme) =>
                      updateSection(editing.id, (section) => {
                        const next: SectionInstance = { ...section, scheme };
                        // Page colours are the default, so the key goes.
                        if (scheme === "main") delete next.scheme;
                        return next;
                      }),
                  }
            }
            onToggleHidden={() => toggleHidden(target)}
            onDuplicate={full ? undefined : () => duplicate(target)}
            onRemove={() => setRemoving(target)}
            onBack={wide ? undefined : () => setSelection(null)}
          />
        );
      })()
    : null;

  const sectionsView = (
    <s-stack gap="small">
      <s-heading>{pageInfo.label} page</s-heading>
      {page === "home" && sections.length === 0 && (
        <s-paragraph color="subdued">
          This page is empty. Add a section to start.
        </s-paragraph>
      )}
      {page === "menu" && (
        <s-paragraph color="subdued">
          The side menu opens from the ☰ button on your app&apos;s home screen.
          It always ends with Privacy choices, where shoppers change their
          usage-data answer.
        </s-paragraph>
      )}
      {/* Phones draw an empty Product or Collection page from its template. */}
      {samplePage && sections.every((section) => section.hidden) && (
        <s-paragraph color="subdued">
          With nothing showing on this page, your app uses the standard{" "}
          {pageInfo.label} page.
        </s-paragraph>
      )}
      <SectionTree
        sections={sections}
        sectionTypes={sectionTypes}
        blockTypes={blockTypes}
        titles={titles}
        menus={data.menus}
        selection={selection}
        expanded={expanded}
        onToggleExpanded={toggleExpanded}
        onSelect={select}
        onToggleHidden={toggleHidden}
        onDuplicate={duplicate}
        onRemove={setRemoving}
        onMoveSection={(from, to) =>
          updateSections((current) => moveTo(current, from, to))
        }
        onMoveBlock={(sectionId, from, to) =>
          updateBlocks(sectionId, (current) => moveTo(current, from, to))
        }
        onAddBlock={addBlock}
      />
      <s-stack direction="inline">
        <s-button
          icon="plus"
          commandFor={SECTION_PICKER_ID}
          disabled={sections.length >= MAX_SECTIONS_PER_PAGE || undefined}
        >
          Add section
        </s-button>
      </s-stack>
      <SectionPicker
        sections={allowedSections}
        heading={
          selectedSection
            ? `Adds after ${sectionTitle(selectedSection.type)}`
            : `Adds at the end of the ${pageInfo.label} page`
        }
        onPick={addSection}
      />
    </s-stack>
  );

  return (
    <s-page heading="App design" inlineSize="large">
      {/* `|| undefined` leaves the attribute off: React 18 would write disabled="false". */}
      <s-button
        slot="primary-action"
        variant="primary"
        disabled={(!dirty && !status.hasDraft) || busy || undefined}
        loading={pendingIntent === "publish" || undefined}
        onClick={publish}
      >
        Publish
      </s-button>
      <s-button
        slot="secondary-actions"
        disabled={!dirty || busy || undefined}
        loading={pendingIntent === "save" || undefined}
        onClick={save}
      >
        Save
      </s-button>
      <s-badge slot="accessory" tone={status.hasDraft ? "info" : "success"}>
        {status.hasDraft
          ? status.liveVersion
            ? "Unpublished changes"
            : "Not published yet"
          : "Live"}
      </s-badge>

      {/* Shopify's save bar: Save and Discard while there are unsaved changes. */}
      <SaveBar
        id={SAVE_BAR_ID}
        dirty={dirty}
        busy={busy}
        onSave={save}
        onDiscard={discard}
      />
      <UseThemeDialog
        theme={tryingTheme}
        styleTitle={tryingStyle?.title ?? ""}
        locked={tryingTheme ? themeLocked(tryingTheme, data.access) : false}
        mode={applyMode}
        onModeChange={setApplyMode}
        onConfirm={useTheme}
      />
      <RemoveDialog
        title={removingTitle}
        kind={removing?.blockId ? "block" : "section"}
        onConfirm={() => {
          if (removing) remove(removing);
          setRemoving(null);
        }}
      />

      <s-stack gap="base">
        {issues.length > 0 && (
          <s-banner
            tone="critical"
            heading={
              result?.saved
                ? "Saved, but your app wasn't published"
                : "Your changes weren't saved"
            }
          >
            <s-unordered-list>
              {issues.map((issue, index) => (
                <s-list-item key={index}>
                  {describeIssue(issue, design, sectionTypes, blockTypes)}
                </s-list-item>
              ))}
            </s-unordered-list>
          </s-banner>
        )}
        {result?.intent === "publish" && issues.length === 0 && (
          <s-banner tone="success" heading={`Version ${result.number} is live`}>
            <s-paragraph>
              Your app shows it the next time a customer opens it.
            </s-paragraph>
          </s-banner>
        )}

        {/* The toolbar: which page, where things stand, undo and redo, and the preview's
            select tool. While there are unsaved changes, Shopify's save bar covers the
            title bar, so the status line says what to press. */}
        <s-section padding="base">
          <s-grid
            gridTemplateColumns="minmax(160px, 220px) 1fr auto"
            gap="base"
            alignItems="center"
          >
            <s-select
              label="Page"
              labelAccessibilityVisibility="exclusive"
              value={page}
              onChange={(event) =>
                switchPage(event.currentTarget.value as PageName)
              }
            >
              {PAGES.map((candidate) => (
                <s-option key={candidate.name} value={candidate.name}>
                  {`${candidate.label} page`}
                </s-option>
              ))}
            </s-select>
            <s-text color="subdued">
              {dirty
                ? "Unsaved changes. Press Save at the top, then Publish to send them to your app."
                : status.hasDraft
                  ? "Saved. Press Publish to send these changes to your app."
                  : "Your app shows this design."}
            </s-text>
            <s-stack direction="inline" gap="small-200" alignItems="center">
              <s-button
                variant="tertiary"
                icon="undo"
                accessibilityLabel="Undo (Ctrl+Z)"
                disabled={!history.canUndo || undefined}
                onClick={history.undo}
              />
              <s-button
                variant="tertiary"
                icon="redo"
                accessibilityLabel="Redo (Ctrl+Y)"
                disabled={!history.canRedo || undefined}
                onClick={history.redo}
              />
              <s-press-button
                icon="cursor"
                pressed={inspecting}
                accessibilityLabel="Select sections by clicking them in the preview"
                onClick={() => setInspecting((current) => !current)}
              >
                Select
              </s-press-button>
            </s-stack>
          </s-grid>
        </s-section>

        <style>{LAYOUT_CSS}</style>
        <div className="appsy-editor">
          <div className="appsy-editor__side">
            <s-section padding="base">
              {!wide && settingsPanel ? (
                settingsPanel
              ) : (
                <s-stack gap="base">
                  {/* A plain row, not s-button-group: a group decides itself which buttons
                      fit and hid Themes and Theme settings in this narrow column. */}
                  <s-stack direction="inline" gap="small-200">
                    <s-button
                      variant={tab === "sections" ? "secondary" : "tertiary"}
                      onClick={() => showTab("sections")}
                    >
                      Sections
                    </s-button>
                    <s-button
                      variant={tab === "themes" ? "secondary" : "tertiary"}
                      onClick={() => showTab("themes")}
                    >
                      Themes
                    </s-button>
                    <s-button
                      variant={tab === "theme" ? "secondary" : "tertiary"}
                      onClick={() => showTab("theme")}
                    >
                      Theme settings
                    </s-button>
                  </s-stack>
                  {tab === "themes" ? (
                    <ThemesPanel
                      current={currentTheme}
                      access={data.access}
                      trying={trying}
                      onTry={setTrying}
                    />
                  ) : tab === "theme" ? (
                    <ThemeSettings
                      theme={design.theme}
                      errors={themeErrors}
                      tools={tools}
                      onChange={updateTheme}
                      onPresetApplied={presetApplied}
                    />
                  ) : (
                    sectionsView
                  )}
                </s-stack>
              )}
            </s-section>
          </div>

          <div className="appsy-editor__preview">
            {!data.previewBuilt ? (
              <s-banner
                tone="warning"
                heading="The phone preview isn't built yet"
              >
                <s-paragraph>
                  In the Appsy folder, run npm run preview:build, then open the
                  editor again.
                </s-paragraph>
              </s-banner>
            ) : !preview ? (
              <s-banner
                tone="warning"
                heading="The preview can't reach your store right now"
              >
                <s-paragraph>
                  You can keep designing. Close the editor and open it again to
                  retry.
                </s-paragraph>
              </s-banner>
            ) : null}
            {preview && !previewSettings && (
              <s-banner
                tone="warning"
                heading="The preview can't show this design"
              >
                <s-paragraph>
                  Save your changes to see what needs fixing.
                </s-paragraph>
              </s-banner>
            )}
            {/* The banner only says what's showing: Shopify's banner takes at most two
                secondary buttons, so the main Use this theme button sits below it. */}
            {tryingTheme && tryingStyle && (
              <s-stack gap="small">
                <s-banner
                  tone="info"
                  heading={`Previewing ${tryingTheme.title}, ${tryingStyle.title} style`}
                >
                  <s-paragraph>
                    {fill.products.length > 0
                      ? "With your own products and collections. Nothing has changed yet."
                      : "Nothing has changed yet. Once your app has products, they fill the theme's spots."}
                  </s-paragraph>
                </s-banner>
                <s-stack direction="inline" gap="small-200" alignItems="center">
                  <s-text color="subdued">Show:</s-text>
                  <s-button
                    variant={applyMode === "whole" ? "secondary" : "tertiary"}
                    onClick={() => setApplyMode("whole")}
                  >
                    Whole theme
                  </s-button>
                  <s-button
                    variant={applyMode === "look" ? "secondary" : "tertiary"}
                    onClick={() => setApplyMode("look")}
                  >
                    Only the look
                  </s-button>
                </s-stack>
                <s-stack direction="inline" gap="small-200">
                  <s-button
                    variant="primary"
                    commandFor={USE_THEME_DIALOG_ID}
                    command="--show"
                  >
                    Use this theme
                  </s-button>
                  <s-button onClick={() => setTrying(null)}>
                    Stop previewing
                  </s-button>
                </s-stack>
              </s-stack>
            )}
            {preview && samplePage && (
              <s-stack direction="inline" gap="small" alignItems="center">
                <s-text color="subdued">
                  {samples[samplePage]
                    ? `Previewing ${samples[samplePage].title}`
                    : `No ${samplePage} to preview yet`}
                </s-text>
                <s-button
                  variant="tertiary"
                  onClick={() => pickSample(samplePage)}
                >
                  {samples[samplePage] ? "Change" : `Choose a ${samplePage}`}
                </s-button>
              </s-stack>
            )}
            {preview && samplePage && !samples[samplePage] && (
              <s-paragraph color="subdued">
                Only products and collections available to the Appsy sales
                channel show in your app.
              </s-paragraph>
            )}
            {data.previewBuilt && (
              <PhonePreview
                settings={previewSettings}
                path={pagePath(page, samples)}
                background={shown.theme.colors.background}
                inspecting={inspecting && !trying}
                selectedSectionId={editing?.id ?? null}
                onLocation={followPreview}
                onSelect={selectFromPreview}
              />
            )}
          </div>

          {wide && (
            <div className="appsy-editor__side">
              <s-section padding="base">
                {settingsPanel ?? (
                  <s-stack gap="small">
                    <s-heading>Settings</s-heading>
                    <s-paragraph color="subdued">
                      Select a section or block on the left, or click a section
                      in the preview, to change its settings here.
                    </s-paragraph>
                  </s-stack>
                )}
              </s-section>
            </div>
          )}
        </div>
      </s-stack>
    </s-page>
  );
}

// Whether a key press is meant for a text field, where Ctrl+Z undoes typing.
function inField(event: KeyboardEvent) {
  return event
    .composedPath()
    .some(
      (target) =>
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable),
    );
}

// The phone app's address for a page in the editor, or null when there's nothing to show.
function pagePath(page: PageName, samples: Samples): string | null {
  if (page === "home") return "/";
  if (page === "menu") return MENU_PATH;
  const item = samples[page];
  if (!item) return null;
  return `/${page === "product" ? "products" : "collections"}/${encodeURIComponent(item.handle)}`;
}

function moveTo<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

function copyBlock(block: BlockInstance): BlockInstance {
  return { ...structuredClone(block), id: crypto.randomUUID() };
}

function copySection(section: SectionInstance): SectionInstance {
  return {
    ...structuredClone(section),
    id: crypto.randomUUID(),
    blocks: section.blocks.map(copyBlock),
  };
}

// Says where a problem is, e.g. "Home › Product row: …", using the design's current order.
function describeIssue(
  issue: DesignIssue,
  design: AppDesign,
  sectionTypes: SectionType[],
  blockTypes: BlockType[],
) {
  const [root, pageName, , index, part, blockIndex] = issue.path;
  if (root === "theme") return `Theme settings: ${issue.message}`;
  const page = PAGES.find((candidate) => candidate.name === pageName);
  if (root !== "pages" || !page || typeof index !== "number")
    return issue.message;
  const section = design.pages[page.name].sections[index];
  const where = [
    page.label,
    sectionTypes.find((type) => type.id === section?.type)?.title ?? "Section",
  ];
  if (part === "blocks" && typeof blockIndex === "number") {
    const block = section?.blocks[blockIndex];
    where.push(
      blockTypes.find((type) => type.id === block?.type)?.title ?? "Block",
    );
  }
  return `${where.join(" › ")}: ${issue.message}`;
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
