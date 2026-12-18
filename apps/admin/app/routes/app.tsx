import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";

import { authenticate } from "../shopify.server";
import { SUPPORT_EMAIL } from "../components/footer-help";
import { republishRetired } from "../models/design.server";
import {
  currentPlan,
  planPageHref,
  planPageUrl,
  type StorePlan,
} from "../models/plans.server";
import { ensureShopSetup } from "../models/shop.server";
import { ensureStorefrontToken } from "../models/storefront-token.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session, redirect } = await authenticate.admin(request);
  const shop = await ensureShopSetup(admin, session.shop);
  // A store without an active Appsy plan chooses one on Shopify's plan page first, from any
  // page (models/plans.server.ts). Shopify sends it back with plan_handle, so it's asked about
  // again then. If Shopify can't say and Appsy has no plan saved for the store (its first
  // visit), the merchant sees a message to try again rather than an error page.
  let plan: StorePlan;
  try {
    plan = await currentPlan(
      admin,
      shop,
      new URL(request.url).searchParams.has("plan_handle"),
    );
  } catch (error) {
    console.error(`Plan check for ${session.shop}:`, error);
    return {
      // eslint-disable-next-line no-undef
      apiKey: process.env.SHOPIFY_API_KEY || "",
      plansHref: "",
      planEndsAt: null,
      planUnavailable: true,
    };
  }
  if (!plan.access) {
    return redirect(await planPageUrl(admin, session.shop), {
      target: "_top",
    });
  }
  // Created the first time the store opens Appsy. If Shopify refuses, the admin still
  // loads (merchants must always be able to disconnect) and the next page load retries.
  await ensureStorefrontToken(admin, shop).catch((error) =>
    console.error(`Storefront token for ${session.shop}:`, error),
  );
  // A live design with a section Appsy no longer offers is published again without it, in
  // the background (models/design.server.ts).
  void republishRetired(admin, shop, process.env.SHOPIFY_APP_URL ?? "");

  return {
    // eslint-disable-next-line no-undef
    apiKey: process.env.SHOPIFY_API_KEY || "",
    // Where "Change plan" goes (components/plan-note.tsx, Settings).
    plansHref: await planPageHref(admin),
    // Set when Shopify will end the store's plan, for example after a reinstall (Home's notice).
    planEndsAt: plan.endsAt,
    planUnavailable: false,
  };
};

export default function App() {
  const { apiKey, planUnavailable } = useLoaderData<typeof loader>();

  return (
    <AppProvider apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Home</s-link>
        <s-link href="/app/design">App design</s-link>
        <s-link href="/app/functionality">Functionality</s-link>
        <s-link href="/app/push">Push notifications</s-link>
        <s-link href="/app/publishing">Publishing</s-link>
        <s-link href="/app/analytics">Analytics</s-link>
        <s-link href="/app/settings">Settings</s-link>
      </s-app-nav>
      {planUnavailable ? (
        <s-page heading="Appsy">
          <s-banner tone="warning" heading="Appsy couldn't check your plan">
            <s-paragraph>
              Shopify didn&apos;t answer just now. Reload the page to try again.
              If it keeps happening, email{" "}
              <s-link href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</s-link>.
            </s-paragraph>
          </s-banner>
        </s-page>
      ) : (
        <Outlet />
      )}
    </AppProvider>
  );
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
