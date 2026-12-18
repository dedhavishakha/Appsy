import { useEffect } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { EDITOR_WINDOW_ID, EditorWindow } from "../components/editor-window";
import {
  formatCount,
  formatMoney,
  MetricsCard,
  percentChange,
} from "../components/metrics-card";
import { PlanEnding, usePlanEndsAt } from "../components/plan-note";
import { authenticate } from "../shopify.server";
import { hasOrdersAccess, loadReport } from "../models/analytics.server";
import { appRebuildReasons } from "../models/build-contents.server";
import { ensureShopSetup } from "../models/shop.server";
import {
  connectChannel,
  disconnectChannel,
  loadChannel,
  reportSetup,
} from "../models/channel.server";
import { loadStatus } from "../models/design.server";
import { FooterHelp } from "../components/footer-help";

// Appsy's home: the account and publishing sections that Shopify requires of sales
// channel apps (App Store requirements 5.7.x; docs/01, Phase 1).

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session, scopes } = await authenticate.admin(request);
  const shop = await ensureShopSetup(admin, session.shop);
  const ordersAccess = await hasOrdersAccess(scopes);
  const [channel, week, rebuild] = await Promise.all([
    loadChannel(admin, shop),
    // The page still loads if the numbers can't be read.
    loadReport(admin, shop.appProject.id, 7, ordersAccess).catch((error) => {
      console.error(`Analytics for ${session.shop}:`, error);
      return null;
    }),
    // What each platform's last build lacks; nothing if that can't be worked out.
    appRebuildReasons(shop.appProject.id, {
      android: shop.appProject.androidPackage,
      ios: shop.appProject.iosBundleId,
    }).catch((error) => {
      console.error(`Build check for ${session.shop}:`, error);
      return { android: [], ios: [] };
    }),
  ]);

  return {
    channel,
    week,
    rebuild,
    androidPackage: shop.appProject.androidPackage,
    // Shopify's bulk editor for products, at the address Shopify's Help Center gives
    // (admin.shopify.com/store/STORENAME/bulk?…&resource_name=Product).
    bulkEditorUrl: `https://admin.shopify.com/store/${encodeURIComponent(session.shop.replace(".myshopify.com", ""))}/bulk?resource_name=Product`,
  };
};

const APP_NAMES = { android: "Android app", ios: "iPhone app" } as const;

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShopSetup(admin, session.shop);
  const intent = (await request.formData()).get("intent");

  if (intent === "connect") {
    const errors = await connectChannel(admin, shop.id, shop.appProject.id);
    if (errors.length === 0) {
      const { liveVersion } = await loadStatus(shop.appProject.id);
      await reportSetup(admin, liveVersion !== null);
    }
    return { intent, errors };
  }
  if (intent === "disconnect") {
    const channel = await loadChannel(admin, shop);
    return {
      intent,
      errors: channel
        ? await disconnectChannel(admin, shop.id, channel.id)
        : [],
    };
  }
  return { intent, errors: [`Unknown action "${intent}"`] };
};

export default function Home() {
  const { channel, week, rebuild, androidPackage, bulkEditorUrl } =
    useLoaderData<typeof loader>();
  const planEndsAt = usePlanEndsAt();
  const outdated = (["android", "ios"] as const).filter(
    (platform) => rebuild[platform].length > 0,
  );
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const pendingIntent =
    fetcher.state === "idle" ? null : fetcher.formData?.get("intent");
  const errors = fetcher.state === "idle" ? (fetcher.data?.errors ?? []) : [];
  const connected = channel !== null;
  const count = channel?.productsCount;
  // Null when Shopify didn't give the count, which isn't shown as 0.
  const countText = count
    ? `${count.count.toLocaleString("en")}${count.precision === "AT_LEAST" ? "+" : ""}`
    : null;

  useEffect(() => {
    if (
      fetcher.state !== "idle" ||
      !fetcher.data ||
      fetcher.data.errors.length > 0
    ) {
      return;
    }
    shopify.toast.show(
      fetcher.data.intent === "connect"
        ? "Appsy connected"
        : "Appsy disconnected",
    );
  }, [fetcher.state, fetcher.data, shopify]);

  const submit = (intent: "connect" | "disconnect") =>
    fetcher.submit({ intent }, { method: "POST" });

  return (
    <s-page heading="Appsy">
      {planEndsAt && <PlanEnding endsAt={planEndsAt} />}

      {errors.length > 0 && (
        <s-banner tone="critical" heading="Appsy couldn't finish that">
          {errors.map((message) => (
            <s-paragraph key={message}>{message}</s-paragraph>
          ))}
        </s-banner>
      )}

      {/* Appsy approves every store straight away, so the banner shows the connection (5.7.8, 5.7.15). */}
      {connected ? (
        <s-banner tone="success" heading="Your store is connected to Appsy">
          <s-paragraph>
            Products you make available to the Appsy sales channel can appear in
            your mobile app.
          </s-paragraph>
        </s-banner>
      ) : (
        <s-banner tone="info" heading="Connect your store to get started">
          <s-paragraph>
            Connect Appsy below so your products can appear in your mobile app.
          </s-paragraph>
        </s-banner>
      )}

      {/* Changes that reach phones only with a new build (models/build-contents.server.ts). */}
      {outdated.length > 0 && (
        <s-banner tone="warning" heading="Your app needs a new build">
          {outdated.map((platform) => (
            <s-stack key={platform} gap="small-200">
              <s-paragraph>{`${APP_NAMES[platform]}, since its last build:`}</s-paragraph>
              <s-unordered-list>
                {rebuild[platform].map((change) => (
                  <s-list-item key={change}>{change}</s-list-item>
                ))}
              </s-unordered-list>
            </s-stack>
          ))}
          <s-button slot="secondary-actions" href="/app/publishing">
            Go to Publishing
          </s-button>
        </s-banner>
      )}

      {/* Account section: always visible and labelled with the channel name (5.7.13). */}
      <s-section>
        <s-stack gap="base">
          <s-grid gridTemplateColumns="1fr auto" gap="base" alignItems="center">
            <s-grid-item>
              <s-stack gap="small">
                <s-heading>Appsy</s-heading>
                <s-text color="subdued">
                  {connected
                    ? `Connected. Orders placed in your app show as "${channel.accountName ?? "Mobile app"}".`
                    : "No account connected"}
                </s-text>
              </s-stack>
            </s-grid-item>
            <s-grid-item>
              {connected ? (
                <s-button
                  variant="secondary"
                  tone="critical"
                  commandFor="disconnect-modal"
                  command="--show"
                  loading={pendingIntent === "disconnect"}
                >
                  Disconnect
                </s-button>
              ) : (
                <s-button
                  variant="primary"
                  loading={pendingIntent === "connect"}
                  onClick={() => submit("connect")}
                >
                  Connect
                </s-button>
              )}
            </s-grid-item>
          </s-grid>

          {/* Terms open in a new window and stay reachable after connecting (5.7.7);
              commission (5.7.6). Settings links to them too. */}
          <s-paragraph>
            {connected
              ? "Your store uses Appsy under Appsy's "
              : "By clicking Connect, you agree to Appsy's "}
            <s-link href="/terms" target="_blank">
              terms and conditions
            </s-link>
            . Appsy doesn&apos;t take a commission on sales made through your
            app.
          </s-paragraph>

          {/* Eligibility, shown in the account section (5.7.17). */}
          <s-paragraph color="subdued">
            Any Shopify store can connect. To publish your app, you&apos;ll need
            your own Apple Developer and Google Play developer accounts.
          </s-paragraph>
        </s-stack>

        <s-modal id="disconnect-modal" heading="Disconnect Appsy?">
          <s-paragraph>
            Your products will stop appearing in your mobile app. Orders already
            placed through the app stay in Shopify.
          </s-paragraph>
          <s-button
            slot="primary-action"
            variant="primary"
            tone="critical"
            commandFor="disconnect-modal"
            command="--hide"
            onClick={() => submit("disconnect")}
          >
            Disconnect
          </s-button>
          <s-button
            slot="secondary-actions"
            commandFor="disconnect-modal"
            command="--hide"
          >
            Cancel
          </s-button>
        </s-modal>
      </s-section>

      {/* The editor opens in Shopify's App window, only when the merchant asks. */}
      <s-section heading="Design your app">
        <s-stack gap="base">
          <s-paragraph>
            Choose what your app&apos;s Home, Product and Collection pages show,
            and see each change on a phone as you make it.
          </s-paragraph>
          <s-stack direction="inline">
            <s-button
              variant="primary"
              commandFor={EDITOR_WINDOW_ID}
              command="--show"
            >
              Design your app
            </s-button>
          </s-stack>
        </s-stack>
        <EditorWindow />
      </s-section>

      {/* This week at a glance; the Analytics page has the rest (Built for Shopify asks for
          reporting on the app's home). */}
      {week && (
        <s-stack gap="small">
          <s-grid gridTemplateColumns="1fr auto" alignItems="center">
            <s-heading>Your app in the last 7 days</s-heading>
            <s-link href="/app/analytics?days=7">View analytics</s-link>
          </s-grid>
          <MetricsCard
            href="/app/analytics?days=7"
            metrics={[
              {
                label: "Sessions",
                value: formatCount(week.current.sessions),
                change: percentChange(
                  week.current.sessions,
                  week.previous.sessions,
                ),
              },
              {
                label: "Added to bag",
                value: formatCount(week.current.addedToBag),
                change: percentChange(
                  week.current.addedToBag,
                  week.previous.addedToBag,
                ),
              },
              week.sales.available
                ? {
                    label: "Sales",
                    value: formatMoney(week.sales.amount, week.sales.currency),
                    note: `${formatCount(week.sales.orders)} ${week.sales.orders === 1 ? "order" : "orders"}`,
                    change: week.previousSales.available
                      ? percentChange(
                          week.sales.amount,
                          week.previousSales.amount,
                        )
                      : null,
                  }
                : {
                    label: "Sales",
                    value: "—",
                    note:
                      week.sales.reason === "error"
                        ? "Couldn't be read just now"
                        : "Needs Shopify's order permission",
                  },
            ]}
          />
        </s-stack>
      )}

      {/* Publishing section: a card in the annotated layout, with the published-product count
          (5.7.4, 5.7.9), why no product has a publishing error (5.7.11), and where shoppers
          find the products: the store's app on Google Play (5.7.5). */}
      {connected && (
        <s-query-container>
          <s-grid
            gridTemplateColumns="@container (inline-size > 640px) 1fr 2fr, 1fr"
            gap="base"
          >
            <s-grid-item>
              <s-stack gap="small">
                <s-heading>Product publishing</s-heading>
                <s-paragraph color="subdued">
                  Products you make available to the Appsy sales channel appear
                  in your app.
                </s-paragraph>
              </s-stack>
            </s-grid-item>
            <s-grid-item>
              <s-section>
                <s-stack gap="base">
                  <s-paragraph>
                    {countText === null ? (
                      "Appsy couldn't read how many products are available in your app just now."
                    ) : (
                      <>
                        <s-text type="strong">{countText}</s-text>{" "}
                        {count?.count === 1 ? "product is" : "products are"}{" "}
                        available in your app.
                      </>
                    )}{" "}
                    Appsy doesn&apos;t reject products, so it reports no
                    publishing errors.
                  </s-paragraph>
                  <s-link href="shopify://admin/products">
                    Manage products
                  </s-link>
                  {/* Shopify's bulk editor, at the address Shopify's Help Center gives for it
                      (help.shopify.com/en/manual/online-store/storefront-search/managing-searchability),
                      opened in the admin itself; then the Help Center's own steps for only the
                      app's products (5.7.4). */}
                  <s-link href={bulkEditorUrl} target="_top">
                    Edit products in bulk
                  </s-link>
                  <s-paragraph color="subdued">
                    To edit only your app&apos;s products, filter Products by
                    the Appsy sales channel, select them, then click Bulk edit.
                  </s-paragraph>
                  {androidPackage ? (
                    <s-paragraph>
                      Shoppers find your products in your app on Google Play
                      once it&apos;s published there:{" "}
                      <s-link
                        href={`https://play.google.com/store/apps/details?id=${encodeURIComponent(androidPackage)}`}
                        target="_blank"
                      >
                        your app on Google Play
                      </s-link>
                      .
                    </s-paragraph>
                  ) : (
                    <s-paragraph>
                      Shoppers find your products in your mobile app.{" "}
                      <s-link href="/app/publishing">Publish your app</s-link>{" "}
                      on Google Play to get it to them.
                    </s-paragraph>
                  )}
                </s-stack>
              </s-section>
            </s-grid-item>
          </s-grid>
        </s-query-container>
      )}
      <FooterHelp />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
