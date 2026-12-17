import { useEffect, useState } from "react";
import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import type { DesignIssue } from "@appsy/app-config";
import { EDITOR_WINDOW_ID, EditorWindow } from "../components/editor-window";
import { authenticate } from "../shopify.server";
import { ensureShopSetup } from "../models/shop.server";
import { listVersions, liveKey, restoreVersion } from "../models/design.server";
import { publicUrl } from "../models/storage.server";

// App design, like Shopify's Themes page: which version of the design the app has, the
// button that opens the editor, and earlier versions to bring back.

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShopSetup(admin, session.shop);
  const appProjectId = shop.appProject.id;
  const versions = await listVersions(appProjectId);
  // eslint-disable-next-line no-undef
  const appUrl = process.env.SHOPIFY_APP_URL ?? "";

  return {
    versions,
    liveUrl: versions.some((version) => version.status === "published")
      ? publicUrl(appUrl, liveKey(appProjectId))
      : null,
  };
};

type ActionResult = { number: number; issues: DesignIssue[] };

// Restore: an earlier version's pages and theme become the draft. Nothing reaches phones
// until the merchant publishes it from the editor.
export const action = async ({ request }: ActionFunctionArgs): Promise<ActionResult> => {
  const { admin, session, sessionToken } = await authenticate.admin(request);
  const shop = await ensureShopSetup(admin, session.shop);
  const form = await request.formData();
  const number = Number(form.get("number"));
  if (form.get("intent") !== "restore" || !Number.isInteger(number)) {
    return { number, issues: [{ path: [], message: "Appsy couldn't tell which version to restore." }] };
  }
  const { issues } = await restoreVersion(shop.appProject.id, number, sessionToken?.sub ?? null);
  return { number, issues };
};

const RESTORE_DIALOG_ID = "confirm-restore";

export default function AppDesign() {
  const { versions, liveUrl } = useLoaderData<typeof loader>();
  const shopify = useAppBridge();
  const fetcher = useFetcher<typeof action>();
  // The version the restore dialog is asking about.
  const [restoring, setRestoring] = useState<number | null>(null);
  const live = versions.find((version) => version.status === "published");
  const draft = versions.find((version) => version.status === "draft");
  const busy = fetcher.state !== "idle";
  const result = busy ? undefined : fetcher.data;

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.issues.length === 0) {
      shopify.toast.show(`Version ${fetcher.data.number} is your draft now`);
    }
  }, [fetcher.state, fetcher.data, shopify]);

  // The draft is what the editor opens, so it can't be restored onto itself, and the live
  // version is already the starting point until there's a draft.
  const restorable = (status: string) =>
    status === "archived" || (status === "published" && Boolean(draft));

  return (
    <s-page heading="App design">
      <EditorWindow />

      <s-section heading="Your app's design">
        <s-stack gap="base">
          <s-paragraph>
            {live
              ? `Version ${live.number} is live in your app.`
              : "Your app's design hasn't been published yet."}
            {draft ? " You have saved changes that aren't published." : ""}
          </s-paragraph>
          <s-stack direction="inline">
            <s-button variant="primary" commandFor={EDITOR_WINDOW_ID} command="--show">
              Customize
            </s-button>
          </s-stack>
        </s-stack>
      </s-section>

      <s-section heading="Versions">
        <s-stack gap="small">
          {result && result.issues.length > 0 && (
            <s-banner tone="critical" heading={`Version ${result.number} wasn't restored`}>
              <s-unordered-list>
                {result.issues.map((issue, index) => (
                  <s-list-item key={index}>{issue.message}</s-list-item>
                ))}
              </s-unordered-list>
            </s-banner>
          )}
          {versions.map((version) => (
            <s-grid
              key={version.number}
              gridTemplateColumns="1fr auto"
              gap="small"
              alignItems="center"
            >
              <s-stack direction="inline" gap="small" alignItems="center">
                <s-text>Version {version.number}</s-text>
                <s-badge tone={STATUS_TONES[version.status]}>
                  {STATUS_LABELS[version.status]}
                </s-badge>
                <s-text color="subdued">
                  {formatUtc(version.publishedAt ?? version.updatedAt)}
                </s-text>
              </s-stack>
              {restorable(version.status) ? (
                <s-button
                  variant="tertiary"
                  commandFor={RESTORE_DIALOG_ID}
                  command="--show"
                  disabled={busy || undefined}
                  loading={(busy && restoring === version.number) || undefined}
                  onClick={() => setRestoring(version.number)}
                >
                  Restore
                </s-button>
              ) : (
                <s-box />
              )}
            </s-grid>
          ))}
          {liveUrl && (
            <s-link href={liveUrl} target="_blank">
              Open the live settings file
            </s-link>
          )}
        </s-stack>
      </s-section>

      <s-modal
        id={RESTORE_DIALOG_ID}
        heading={restoring === null ? "Restore this version?" : `Restore version ${restoring}?`}
        size="small"
      >
        <s-stack gap="base">
          <s-paragraph>
            Its pages and theme become your draft and replace any saved changes that aren&apos;t
            published. Your Functionality settings stay as they are.
          </s-paragraph>
          <s-paragraph>
            Nothing changes in your app until you open Customize and publish.
          </s-paragraph>
        </s-stack>
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor={RESTORE_DIALOG_ID}
          command="--hide"
          onClick={() => {
            if (restoring !== null) {
              fetcher.submit({ intent: "restore", number: restoring }, { method: "POST" });
            }
          }}
        >
          Restore
        </s-button>
        <s-button slot="secondary-actions" commandFor={RESTORE_DIALOG_ID} command="--hide">
          Cancel
        </s-button>
      </s-modal>
    </s-page>
  );
}

const STATUS_LABELS = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Live",
  archived: "Earlier",
} as const;

const STATUS_TONES = {
  draft: "info",
  scheduled: "warning",
  published: "success",
  archived: "neutral",
} as const;

// Shown in UTC so the server and browser render the same text.
function formatUtc(value: string | Date) {
  return `${new Date(value).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
