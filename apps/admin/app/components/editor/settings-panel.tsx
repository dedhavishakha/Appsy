import { useState } from "react";
import {
  COLOR_SCHEMES,
  type ColorScheme,
  type SettingField,
  type SettingsForm,
} from "@appsy/app-config";
import { SettingControl, type SettingTools } from "../setting-control";
import {
  SETTING_GROUP_ORDER,
  SETTING_GROUP_TITLES,
  settingGroup,
  type SettingGroup,
} from "./catalog";
import { REMOVE_DIALOG_ID } from "./remove-dialog";

// Sections with only a few settings show them in one list; longer ones split them under
// Content, Layout and Style headings that fold away, like Shopify's theme editor.
const GROUP_FROM = 4;

// The selected section's or block's settings: in the right-hand column on wide windows,
// or in place of the sections list (with a back arrow) on narrower ones.
export function SettingsPanel({
  title,
  context,
  kind,
  itemId,
  settings,
  hidden,
  form,
  errors,
  tools,
  onChange,
  scheme,
  onToggleHidden,
  onDuplicate,
  onRemove,
  onBack,
}: {
  title: string;
  // For a block, the section it's in.
  context: string | null;
  kind: "section" | "block";
  itemId: string;
  settings: Record<string, unknown>;
  hidden: boolean;
  form: SettingsForm | undefined;
  errors: Record<string, string>;
  tools: SettingTools;
  onChange: (key: string, value: unknown) => void;
  // Sections only: which theme colours the section uses.
  scheme?: { value: ColorScheme; onChange: (scheme: ColorScheme) => void };
  onToggleHidden: () => void;
  // Missing when the page or section is full.
  onDuplicate?: () => void;
  // Opens the dialog that asks first (remove-dialog.tsx).
  onRemove: () => void;
  // Only where the panel replaces the list.
  onBack?: () => void;
}) {
  const [folded, setFolded] = useState<Set<SettingGroup>>(new Set());
  const fields = Object.entries(form?.properties ?? {});
  const groups = SETTING_GROUP_ORDER.map((group) => ({
    group,
    fields: fields.filter(([key, field]) => settingGroup(key, field) === group),
  })).filter(({ fields: inGroup }) => inGroup.length > 0);
  const grouped = groups.length > 1 && fields.length >= GROUP_FROM;

  const toggle = (group: SettingGroup) =>
    setFolded((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });

  const control = ([key, field]: [string, SettingField]) => (
    <SettingControl
      key={`${itemId}-${key}`}
      field={field}
      value={settings[key]}
      error={errors[key]}
      tools={tools}
      onChange={(value) => onChange(key, value)}
    />
  );

  return (
    <s-stack gap="base">
      <s-grid
        gridTemplateColumns={onBack ? "auto 1fr" : "1fr"}
        gap="small"
        alignItems="center"
      >
        {onBack && (
          <s-button
            variant="tertiary"
            icon="arrow-left"
            accessibilityLabel="Back to the sections"
            onClick={onBack}
          />
        )}
        <s-stack gap="none">
          <s-heading>{title}</s-heading>
          {context && <s-text color="subdued">In {context}</s-text>}
        </s-stack>
      </s-grid>
      {hidden && (
        <s-banner tone="info">
          Hidden: customers don&apos;t see this {kind}.
        </s-banner>
      )}
      {fields.length === 0 && !scheme && (
        <s-paragraph color="subdued">This {kind} has no settings.</s-paragraph>
      )}
      {grouped
        ? groups.map(({ group, fields: inGroup }) => {
            const open = !folded.has(group);
            return (
              <s-stack key={group} gap="small">
                <s-clickable
                  onClick={() => toggle(group)}
                  accessibilityLabel={`${open ? "Fold" : "Open"} ${SETTING_GROUP_TITLES[group]}`}
                >
                  <s-grid
                    gridTemplateColumns="1fr auto"
                    gap="small"
                    alignItems="center"
                  >
                    <s-text type="strong">{SETTING_GROUP_TITLES[group]}</s-text>
                    <s-icon type={open ? "chevron-up" : "chevron-down"} />
                  </s-grid>
                </s-clickable>
                {open && <s-stack gap="base">{inGroup.map(control)}</s-stack>}
                <s-divider />
              </s-stack>
            );
          })
        : fields.map(control)}
      {scheme && (
        <s-select
          label="Colour scheme"
          details="The section's background and text. Your app shows this after its next update."
          value={scheme.value}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (value in COLOR_SCHEMES) scheme.onChange(value as ColorScheme);
          }}
        >
          {Object.entries(COLOR_SCHEMES).map(([value, label]) => (
            <s-option key={value} value={value}>
              {label}
            </s-option>
          ))}
        </s-select>
      )}
      {((!grouped && fields.length > 0) || scheme) && <s-divider />}
      <s-stack direction="inline" gap="small">
        <s-button icon={hidden ? "view" : "hide"} onClick={onToggleHidden}>
          {hidden ? `Show ${kind}` : `Hide ${kind}`}
        </s-button>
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
          {`Remove ${kind}`}
        </s-button>
      </s-stack>
    </s-stack>
  );
}
