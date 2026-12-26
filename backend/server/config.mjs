import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const developmentOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];

export function getConfig(options = {}) {
  const production = process.env.NODE_ENV === "production";
  const onRender = process.env.RENDER === "true";
  const publicOrigin = process.env.PUBLIC_ORIGIN || (onRender ? process.env.RENDER_EXTERNAL_URL : undefined);
  const dataDir = resolve(options.dataDir ?? process.env.DATA_DIR ?? resolve(projectRoot, "backend/data"));
  const origins = options.origins ?? (publicOrigin ? [publicOrigin] : developmentOrigins);
  const port = Number(options.port ?? process.env.PORT ?? 3001);
  const host = options.host ?? process.env.HOST ?? (onRender ? "0.0.0.0" : "127.0.0.1");
  const enquiryWebhookUrl = options.enquiryWebhookUrl ?? process.env.ENQUIRY_WEBHOOK_URL;
  const enquiryWebhookSecret = options.enquiryWebhookSecret ?? process.env.ENQUIRY_WEBHOOK_SECRET;
  if (enquiryWebhookUrl || enquiryWebhookSecret) {
    const webhook = new URL(enquiryWebhookUrl ?? "");
    if (webhook.origin !== "https://script.google.com" || !/^\/macros\/s\/[^/]+\/exec$/.test(webhook.pathname) || !enquiryWebhookSecret) {
      throw new Error("Configure an HTTPS Google Apps Script deployment URL and its enquiry webhook secret together.");
    }
  }

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("PORT must be an integer from 0 to 65535.");
  }

  const allowedOrigins = new Set(origins.map((value) => {
    const parsed = new URL(value);
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.origin !== value) {
      throw new Error("PUBLIC_ORIGIN must be an exact HTTP or HTTPS origin without a path or trailing slash.");
    }
    return parsed.origin;
  }));
  if (options.requireProductionOrigin && production
      && (!allowedOrigins.size || [...allowedOrigins].some((origin) => !origin.startsWith("https://")))) {
    throw new Error("Set PUBLIC_ORIGIN to the HTTPS origin before starting in production.");
  }

  return {
    production,
    dataDir,
    dbPath: options.dbPath ?? resolve(dataDir, "content.sqlite"),
    mediaDir: resolve(options.mediaDir ?? resolve(dataDir, "media")),
    distDir: resolve(options.distDir ?? resolve(projectRoot, "dist")),
    passwordHash: options.passwordHash ?? process.env.ADMIN_PASSWORD_HASH,
    metaAccessToken: options.metaAccessToken ?? process.env.META_ACCESS_TOKEN,
    metaAccountId: options.metaAccountId ?? process.env.META_ACCOUNT_ID,
    instagapiApiKey: options.instagapiApiKey ?? process.env.INSTAGAPI_API_KEY,
    instagramUsername: options.instagramUsername ?? process.env.INSTAGAPI_USERNAME ?? "jumbotravels",
    enquiryWebhookUrl,
    enquiryWebhookSecret,
    enquiryRecipient: production ? "holidays@jumbotravels.com" : "fudhailmrahman@gmail.com",
    allowedOrigins,
    port,
    host,
  };
}
