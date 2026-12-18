import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";
import { authenticateWebhook } from "../webhooks.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  // Also works once the store's token can no longer be renewed (webhooks.server.ts).
  const { shop, topic } = await authenticateWebhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  // The store's sign-in records go now, even when its token can no longer be renewed (then
  // the webhook comes without a session). Safe to run again: webhooks can arrive more than once.
  await db.session.deleteMany({ where: { shop } });

  // Appsy's rows stay until Shopify's shop/redact webhook, 48 hours after an uninstall,
  // so a quick reinstall keeps the merchant's work. Safe to run again if the webhook repeats.
  await db.shop.updateMany({
    where: { shopDomain: shop, uninstalledAt: null },
    data: { uninstalledAt: new Date(), channelState: "disconnected" },
  });

  return new Response();
};
