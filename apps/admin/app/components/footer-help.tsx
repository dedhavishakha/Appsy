// Where merchants get help with Appsy: one address everywhere. The privacy and terms pages
// and the App Store listing give the same one.
export const SUPPORT_EMAIL = "support@scopegen.in";

// The help footer at the bottom of every Appsy page. Shopify's best practices for sales
// channels: "Include a help footer on every page linking to your support resources"
// (https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices), laid out as
// Polaris's Footer help composition
// (https://shopify.dev/docs/api/app-home/patterns/compositions/footer-help).
export function FooterHelp() {
  return (
    <s-stack alignItems="center">
      <s-text>
        Need help with Appsy? Email{" "}
        <s-link href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</s-link>.
      </s-text>
    </s-stack>
  );
}
