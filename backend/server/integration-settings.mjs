import { HttpError } from './http.mjs';

const fields = ['metaAccessToken', 'metaAccountId', 'instagapiApiKey', 'instagramUsername', 'enquiryWebhookUrl', 'enquiryWebhookSecret', 'sheetUrl'];
const secrets = ['metaAccessToken', 'instagapiApiKey', 'enquiryWebhookSecret'];
export function getEffectiveIntegrationSettings(store, config) {
  return { metaAccessToken: config.metaAccessToken || '', metaAccountId: config.metaAccountId || '', instagapiApiKey: config.instagapiApiKey || '', instagramUsername: config.instagramUsername || '', enquiryWebhookUrl: config.enquiryWebhookUrl || '', enquiryWebhookSecret: config.enquiryWebhookSecret || '', sheetUrl: '', ...store.getIntegrationSettings() };
}
export function publicIntegrationSettings(settings) {
  return Object.fromEntries(fields.map(key => secrets.includes(key) ? [`${key}Configured`, Boolean(settings[key])] : [key, settings[key]]));
}
export function cleanIntegrationSettings(body, current, effective = current) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !fields.includes(key))) throw new HttpError(400, 'Invalid integration settings.');
  const result = { ...current };
  for (const [key, value] of Object.entries(body)) {
    if (typeof value !== 'string' || value.length > 4096 || /[\u0000-\u001f\u007f]/.test(value)) throw new HttpError(400, `Invalid ${key}.`);
    result[key] = value.trim();
  }
  const validation = { ...effective, ...result };
  if (validation.enquiryWebhookUrl && validation.enquiryWebhookUrl !== effective.enquiryWebhookUrl && !body.enquiryWebhookSecret?.trim()) throw new HttpError(400, "Enter the webhook secret again when changing its deployment URL.");
  if (validation.instagramUsername && !/^[A-Za-z0-9._]{1,30}$/.test(validation.instagramUsername)) throw new HttpError(400, 'Invalid Instagram username.');
  if (validation.metaAccountId && !/^\d{1,40}$/.test(validation.metaAccountId)) throw new HttpError(400, 'Invalid Meta account ID.');
  if (Boolean(validation.enquiryWebhookUrl) !== Boolean(validation.enquiryWebhookSecret)) throw new HttpError(400, 'Webhook URL and secret must be configured together.');
  for (const [key, host, path] of [['enquiryWebhookUrl', 'script.google.com', /^\/macros\/s\/[^/]+\/exec$/], ['sheetUrl', 'docs.google.com', /^\/spreadsheets\/d\/[A-Za-z0-9_-]+(?:\/|$)/]]) {
    if (!validation[key]) continue;
    try { const url = new URL(validation[key]); if (url.protocol !== 'https:' || url.hostname !== host || (key === "enquiryWebhookUrl" && (url.search || url.hash)) || url.port || url.username || url.password || !path.test(url.pathname)) throw new Error(); }
    catch { throw new HttpError(400, `Invalid ${key}.`); }
  }
  return result;
}
