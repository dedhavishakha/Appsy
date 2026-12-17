import { useState } from "react";
import type { SectionType } from "../../models/design.server";
import { OTHER_GROUP, SECTION_DESCRIPTIONS, SECTION_GROUPS } from "./catalog";

export const SECTION_PICKER_ID = "add-section-picker";

// Add section, like Shopify's theme editor: the sections this page can have, in groups,
// each with what it's for, and a search box. Opened by a button with
// commandFor={SECTION_PICKER_ID}.
export function SectionPicker({
  sections,
  heading,
  onPick,
}: {
  // The sections this page allows.
  sections: SectionType[];
  // Says where the new section goes, e.g. "Adds after Image banner".
  heading: string;
  onPick: (type: SectionType) => void;
}) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const matches = sections.filter(
    (type) =>
      !words ||
      type.title.toLowerCase().includes(words) ||
      (SECTION_DESCRIPTIONS[type.id] ?? "").toLowerCase().includes(words),
  );
  const named = new Set(SECTION_GROUPS.flatMap((group) => group.sections));
  const groups = [
    ...SECTION_GROUPS.map((group) => ({
      title: group.title,
      types: group.sections.flatMap((id) =>
        matches.filter((type) => type.id === id),
      ),
    })),
    {
      title: OTHER_GROUP,
      types: matches.filter((type) => !named.has(type.id)),
    },
  ].filter((group) => group.types.length > 0);

  return (
    <s-popover id={SECTION_PICKER_ID} inlineSize="320px">
      <s-box padding="base">
        <s-stack gap="base">
          <s-stack gap="small-200">
            <s-text type="strong">Add section</s-text>
            <s-text color="subdued">{heading}</s-text>
          </s-stack>
          <s-search-field
            label="Search sections"
            labelAccessibilityVisibility="exclusive"
            placeholder="Search sections"
            value={query}
            onInput={(event) => setQuery(event.currentTarget.value)}
          />
          {groups.length === 0 && (
            <s-paragraph color="subdued">
              No sections match “{query.trim()}”.
            </s-paragraph>
          )}
          {groups.map((group) => (
            <s-stack key={group.title} gap="small-200">
              <s-text color="subdued">{group.title}</s-text>
              {group.types.map((type) => (
                <s-clickable
                  key={type.id}
                  padding="small"
                  borderRadius="base"
                  commandFor={SECTION_PICKER_ID}
                  command="--hide"
                  onClick={() => {
                    onPick(type);
                    setQuery("");
                  }}
                >
                  <s-stack gap="none">
                    <s-text type="strong">{type.title}</s-text>
                    {SECTION_DESCRIPTIONS[type.id] && (
                      <s-text color="subdued">
                        {SECTION_DESCRIPTIONS[type.id]}
                      </s-text>
                    )}
                  </s-stack>
                </s-clickable>
              ))}
            </s-stack>
          ))}
        </s-stack>
      </s-box>
    </s-popover>
  );
}
