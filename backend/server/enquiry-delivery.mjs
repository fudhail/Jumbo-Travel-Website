export async function checkGoogleIntegration(config, fetchImpl = fetch) {
  const { enquiryWebhookUrl, enquiryWebhookSecret, enquiryRecipient, sheetUrl } = config;
  if (!enquiryWebhookUrl || !enquiryWebhookSecret) return { ok: false, error: "Google delivery is not configured." };
  const sheetId = sheetUrl ? new URL(sheetUrl).pathname.split("/")[3] : "";
  try {
    const response = await fetchImpl(enquiryWebhookUrl, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "check", secret: enquiryWebhookSecret, recipient: enquiryRecipient, sheetId }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true || result.checked !== true || typeof result.sheetId !== "string" || (sheetId && result.sheetId !== sheetId)) throw new Error();
    return { ok: true };
  } catch { return { ok: false, error: "Google connection check failed. Verify the deployment, secret, recipient, and spreadsheet link." }; }
}

export function createEnquiryDelivery(store, config, fetchImpl = fetch) {
  let running = null;
  let stopped = false;
  const getConfig = typeof config === "function" ? config : () => config;

  function flush() {
    const current = getConfig();
    const { enquiryWebhookUrl, enquiryWebhookSecret, enquiryRecipient, sheetUrl } = current;
    if (!enquiryWebhookUrl || !enquiryWebhookSecret || stopped || running) return running;
    running = (async () => {
      const pending = store.pendingEnquiryDeliveries();
      if (!pending.length) return;
      if (sheetUrl && !(await checkGoogleIntegration(current, fetchImpl)).ok) return;
      for (const { status, notes, revision, updatedAt, ...enquiry } of pending) {
        const latest = getConfig();
        if (stopped || latest.enquiryWebhookUrl !== enquiryWebhookUrl || latest.enquiryWebhookSecret !== enquiryWebhookSecret || latest.sheetUrl !== sheetUrl) break;
        try {
          const response = await fetchImpl(enquiryWebhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ secret: enquiryWebhookSecret, recipient: enquiryRecipient, sheetId: sheetUrl ? new URL(sheetUrl).pathname.split("/")[3] : "", enquiry }),
            signal: AbortSignal.timeout(15000),
          });
          const result = await response.json();
          if (!response.ok || result.ok !== true || result.reference !== enquiry.reference) throw new Error("Enquiry delivery was not acknowledged.");
          store.completeEnquiryDelivery(enquiry.id);
        } catch {
          console.error("Enquiry delivery is pending. Check the Google Apps Script deployment and retry.");
          break;
        }
      }
    })().finally(() => { running = null; });
    return running;
  }

  const interval = setInterval(flush, 60000);
  interval?.unref();
  flush();
  return {
    flush,
    async close() {
      stopped = true;
      clearInterval(interval);
      await running;
    },
  };
}
