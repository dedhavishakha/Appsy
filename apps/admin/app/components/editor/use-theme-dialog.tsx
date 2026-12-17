import { cheapestPlanFor, plansFrom } from "@appsy/app-config";
import type { ApplyMode, ThemeDefinition } from "@appsy/sections/themes";

export const USE_THEME_DIALOG_ID = "use-theme";

// Asks how much of a theme to use: the whole design, or only its look. Opened by the Use
// this theme button above the phone (commandFor={USE_THEME_DIALOG_ID}); Undo brings the old
// design back afterwards.
export function UseThemeDialog({
  theme,
  styleTitle,
  locked,
  mode,
  onModeChange,
  onConfirm,
}: {
  // The theme being previewed; null when there's none.
  theme: ThemeDefinition | null;
  styleTitle: string;
  // When the store's plan doesn't include the theme.
  locked: boolean;
  mode: ApplyMode;
  onModeChange: (mode: ApplyMode) => void;
  onConfirm: () => void;
}) {
  const plans = theme ? plansFrom(cheapestPlanFor(theme.plans).handle) : "";
  return (
    <s-modal
      id={USE_THEME_DIALOG_ID}
      heading={theme ? `Use the ${theme.title} theme?` : "Use this theme?"}
    >
      <s-stack gap="base">
        <s-choice-list
          label={`What to take from ${styleTitle}`}
          values={[mode]}
          onChange={(event) =>
            onModeChange(
              event.currentTarget.values[0] === "look" ? "look" : "whole",
            )
          }
        >
          <s-choice value="whole">
            Whole theme
            <s-text slot="details">
              Your Home, Product and Collection pages get the theme&apos;s
              sections, filled with your products and collections, plus its
              colours and fonts. Your menu, tabs, logo and Functionality stay.
            </s-text>
          </s-choice>
          <s-choice value="look">
            Only the look
            <s-text slot="details">
              Colours, fonts, buttons and layout details. Your sections stay as
              they are.
            </s-text>
          </s-choice>
        </s-choice-list>
        {locked && theme && (
          <s-banner tone="warning">
            <s-paragraph>
              {`The ${theme.title} theme is on the ${plans} plans. You can use and save it here, but publishing it needs one of those plans. Change your plan on Appsy's Settings page.`}
            </s-paragraph>
          </s-banner>
        )}
        <s-paragraph color="subdued">
          Undo at the top brings your old design back until you close the
          editor.
        </s-paragraph>
      </s-stack>
      <s-button
        slot="primary-action"
        variant="primary"
        commandFor={USE_THEME_DIALOG_ID}
        command="--hide"
        onClick={onConfirm}
      >
        Use theme
      </s-button>
      <s-button
        slot="secondary-actions"
        commandFor={USE_THEME_DIALOG_ID}
        command="--hide"
      >
        Cancel
      </s-button>
    </s-modal>
  );
}
