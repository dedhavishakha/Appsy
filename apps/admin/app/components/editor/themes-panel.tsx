import { cheapestPlanFor, onPlan, type PlanAccess } from "@appsy/app-config";
import { THEMES, type ThemeDefinition } from "@appsy/sections/themes";
import { Swatches } from "../theme-settings";
import { USE_THEME_DIALOG_ID } from "./use-theme-dialog";

export type ThemeChoice = { themeId: string; styleId: string };

// Whether the store's plan leaves a theme out. Stores without a plan can look at every theme;
// publishing asks them to choose a plan first (models/design.server.ts).
export function themeLocked(theme: ThemeDefinition, access: PlanAccess | null) {
  return access !== null && !onPlan(theme.plans, access);
}

// The editor's Themes tab: Appsy's ready-made designs (packages/sections/src/themes), each in
// three styles. Clicking a style shows it on the phone with the store's own products; nothing
// changes until the merchant chooses Use this theme, on the theme's card or above the phone.
export function ThemesPanel({
  current,
  access,
  trying,
  onTry,
}: {
  // The theme the design is based on now.
  current: ThemeDefinition;
  access: PlanAccess | null;
  // What the phone is previewing, if anything.
  trying: ThemeChoice | null;
  onTry: (choice: ThemeChoice) => void;
}) {
  return (
    <s-stack gap="base">
      <s-stack gap="small-200">
        <s-heading>Themes</s-heading>
        <s-paragraph color="subdued">
          Ready-made designs, each in 3 styles. Click a style to see it on the
          phone with your own products. Nothing changes until you choose Use
          this theme.
        </s-paragraph>
      </s-stack>
      {THEMES.map((theme) => {
        const locked = themeLocked(theme, access);
        return (
          <s-box
            key={theme.id}
            border="base"
            borderRadius="base"
            padding="small"
          >
            <s-stack gap="small">
              <s-stack gap="small-300">
                <s-stack direction="inline" gap="small-200" alignItems="center">
                  <s-text type="strong">{theme.title}</s-text>
                  {theme.id === current.id && (
                    <s-badge tone="success">Your theme</s-badge>
                  )}
                  {theme.plans !== "all" && (
                    <s-badge icon={locked ? "lock" : undefined}>
                      {cheapestPlanFor(theme.plans).name}
                    </s-badge>
                  )}
                </s-stack>
                <s-text color="subdued">{theme.description}</s-text>
              </s-stack>
              <s-grid gridTemplateColumns="1fr 1fr 1fr" gap="small-200">
                {theme.styles.map((style) => {
                  const previewing =
                    trying?.themeId === theme.id && trying.styleId === style.id;
                  return (
                    <s-clickable
                      key={style.id}
                      border="base"
                      borderColor={previewing ? "strong" : undefined}
                      borderRadius="base"
                      padding="small-200"
                      background={previewing ? "subdued" : undefined}
                      accessibilityLabel={`Preview the ${theme.title} theme in its ${style.title} style`}
                      onClick={() =>
                        onTry({ themeId: theme.id, styleId: style.id })
                      }
                    >
                      <s-stack gap="small-300">
                        <Swatches colors={style.colors} />
                        <s-text>{style.title}</s-text>
                      </s-stack>
                    </s-clickable>
                  );
                })}
              </s-grid>
              {trying?.themeId === theme.id && (
                <s-stack direction="inline" gap="small-200">
                  <s-button
                    variant="primary"
                    commandFor={USE_THEME_DIALOG_ID}
                    command="--show"
                  >
                    Use this theme
                  </s-button>
                </s-stack>
              )}
            </s-stack>
          </s-box>
        );
      })}
    </s-stack>
  );
}
