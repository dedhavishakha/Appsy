import type { ReactNode } from "react";
import {
  MAX_BLOCKS_PER_SECTION,
  MAX_SECTIONS_PER_PAGE,
  type SectionInstance,
} from "@appsy/app-config";
import type {
  BlockType,
  SectionType,
  StoreMenu,
} from "../../models/design.server";
import { summarize } from "../setting-control";
import { Sortable } from "../sortable";
import { REMOVE_DIALOG_ID } from "./remove-dialog";

export type Selection = { sectionId: string; blockId?: string } | null;

// What a row's action applies to: a section, or one of its blocks.
export type Target = { sectionId: string; blockId?: string };

// The page's sections, like the sidebar of Shopify's theme editor: drag a section by its
// handle, open it (▸) to see and arrange its blocks, which stay folded away until then,
// and click a row to change its settings.
export function SectionTree({
  sections,
  sectionTypes,
  blockTypes,
  titles,
  menus,
  selection,
  expanded,
  onToggleExpanded,
  onSelect,
  onToggleHidden,
  onDuplicate,
  onRemove,
  onMoveSection,
  onMoveBlock,
  onAddBlock,
}: {
  sections: SectionInstance[];
  sectionTypes: SectionType[];
  blockTypes: BlockType[];
  titles: Record<string, string>;
  menus: StoreMenu[];
  selection: Selection;
  expanded: Set<string>;
  onToggleExpanded: (sectionId: string) => void;
  onSelect: (target: Target) => void;
  onToggleHidden: (target: Target) => void;
  onDuplicate: (target: Target) => void;
  // Opens the dialog that asks first (remove-dialog.tsx).
  onRemove: (target: Target) => void;
  onMoveSection: (from: number, to: number) => void;
  onMoveBlock: (sectionId: string, from: number, to: number) => void;
  onAddBlock: (sectionId: string, type: BlockType) => void;
}) {
  const sectionTitle = (type: string) =>
    sectionTypes.find((candidate) => candidate.id === type)?.title ?? type;
  const blockTitle = (type: string) =>
    blockTypes.find((candidate) => candidate.id === type)?.title ?? type;
  const pageFull = sections.length >= MAX_SECTIONS_PER_PAGE;

  return (
    <Sortable
      items={sections}
      keyOf={(item) => item.id}
      label={(item) => `Drag to move ${sectionTitle(item.type)}`}
      onMove={onMoveSection}
    >
      {(section, handle) => {
        const type = sectionTypes.find(
          (candidate) => candidate.id === section.type,
        );
        const title = type?.title ?? section.type;
        const accepted = blockTypes.filter((blockType) =>
          type?.acceptsBlocks.includes(blockType.id),
        );
        const hasBlocks = section.blocks.length > 0 || accepted.length > 0;
        const open = hasBlocks && expanded.has(section.id);
        const sectionFull = section.blocks.length >= MAX_BLOCKS_PER_SECTION;
        const count = section.blocks.length;
        return (
          <s-stack key={section.id} gap="small-200">
            <TreeRow
              id={`section-${section.id}`}
              handle={handle}
              title={title}
              subtitle={summarize(type?.form, section.settings, titles, menus)}
              hidden={section.hidden === true}
              selected={
                selection?.sectionId === section.id && !selection.blockId
              }
              expander={
                hasBlocks
                  ? {
                      open,
                      label: `${open ? "Hide" : "Show"} the ${count} block${count === 1 ? "" : "s"} in ${title}`,
                      onToggle: () => onToggleExpanded(section.id),
                    }
                  : null
              }
              onSelect={() => onSelect({ sectionId: section.id })}
              onToggleHidden={() => onToggleHidden({ sectionId: section.id })}
              onDuplicate={
                pageFull
                  ? undefined
                  : () => onDuplicate({ sectionId: section.id })
              }
              onRemove={() => onRemove({ sectionId: section.id })}
            />
            {open && (
              <s-box paddingInlineStart="large-200">
                <s-stack gap="small-200">
                  <Sortable
                    items={section.blocks}
                    keyOf={(item) => item.id}
                    label={(item) => `Drag to move ${blockTitle(item.type)}`}
                    onMove={(from, to) => onMoveBlock(section.id, from, to)}
                  >
                    {(block, blockHandle) => {
                      const blockType = blockTypes.find(
                        (candidate) => candidate.id === block.type,
                      );
                      const target = {
                        sectionId: section.id,
                        blockId: block.id,
                      };
                      return (
                        <TreeRow
                          id={`block-${block.id}`}
                          handle={blockHandle}
                          title={blockType?.title ?? block.type}
                          subtitle={summarize(
                            blockType?.form,
                            block.settings,
                            titles,
                            menus,
                          )}
                          hidden={block.hidden === true}
                          selected={selection?.blockId === block.id}
                          expander={null}
                          onSelect={() => onSelect(target)}
                          onToggleHidden={() => onToggleHidden(target)}
                          onDuplicate={
                            sectionFull ? undefined : () => onDuplicate(target)
                          }
                          onRemove={() => onRemove(target)}
                        />
                      );
                    }}
                  </Sortable>
                  {accepted.length > 0 && (
                    <>
                      <s-stack direction="inline">
                        <s-button
                          variant="tertiary"
                          icon="plus"
                          commandFor={`add-block-${section.id}`}
                          disabled={sectionFull || undefined}
                        >
                          Add block
                        </s-button>
                      </s-stack>
                      <s-menu
                        id={`add-block-${section.id}`}
                        accessibilityLabel={`Blocks for ${title}`}
                      >
                        {accepted.map((blockType) => (
                          <s-button
                            key={blockType.id}
                            onClick={() => onAddBlock(section.id, blockType)}
                          >
                            {blockType.title}
                          </s-button>
                        ))}
                      </s-menu>
                    </>
                  )}
                </s-stack>
              </s-box>
            )}
          </s-stack>
        );
      }}
    </Sortable>
  );
}

// One section or block in the list: open or fold its blocks, drag it by its handle, click
// it for its settings, hide it, or use the menu.
function TreeRow({
  id,
  handle,
  title,
  subtitle,
  hidden,
  selected,
  expander,
  onSelect,
  onToggleHidden,
  onDuplicate,
  onRemove,
}: {
  id: string;
  handle: ReactNode;
  title: string;
  subtitle: string | null;
  hidden: boolean;
  selected: boolean;
  // The ▸ button for a section with blocks; null for blocks and sections without any.
  expander: { open: boolean; label: string; onToggle: () => void } | null;
  onSelect: () => void;
  onToggleHidden: () => void;
  onDuplicate?: () => void;
  onRemove: () => void;
}) {
  const menuId = `${id}-actions`;
  return (
    <s-box
      padding="small"
      border="base"
      borderRadius="base"
      background={selected ? "subdued" : "base"}
    >
      <s-grid
        gridTemplateColumns="auto auto 1fr auto auto"
        gap="small-200"
        alignItems="center"
      >
        {expander ? (
          <s-button
            variant="tertiary"
            icon={expander.open ? "chevron-down" : "chevron-right"}
            accessibilityLabel={expander.label}
            onClick={expander.onToggle}
          />
        ) : (
          // Keeps the names in line with the sections that have the button.
          <s-box inlineSize="28px" />
        )}
        {handle}
        <s-clickable
          onClick={onSelect}
          accessibilityLabel={`Edit ${title}${selected ? " (selected)" : ""}`}
        >
          <s-stack gap="none">
            <s-text type="strong" color={hidden ? "subdued" : "base"}>
              {title}
            </s-text>
            {subtitle && <s-text color="subdued">{subtitle}</s-text>}
          </s-stack>
        </s-clickable>
        <s-button
          variant="tertiary"
          icon={hidden ? "hide" : "view"}
          accessibilityLabel={hidden ? `Show ${title}` : `Hide ${title}`}
          onClick={onToggleHidden}
        />
        <s-button
          variant="tertiary"
          icon="menu-horizontal"
          accessibilityLabel={`More actions for ${title}`}
          commandFor={menuId}
        />
      </s-grid>
      <s-menu id={menuId} accessibilityLabel={`${title} actions`}>
        <s-button
          icon="duplicate"
          disabled={!onDuplicate || undefined}
          onClick={onDuplicate}
        >
          Duplicate
        </s-button>
        <s-button
          icon="delete"
          tone="critical"
          commandFor={REMOVE_DIALOG_ID}
          command="--show"
          onClick={onRemove}
        >
          Remove
        </s-button>
      </s-menu>
    </s-box>
  );
}
