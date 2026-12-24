export function createEnquiryDelivery(store, { enquiryWebhookUrl, enquiryWebhookSecret, enquiryRecipient }, fetchImpl = fetch) {
  let running = null;
  let stopped = false;
  const configured = Boolean(enquiryWebhookUrl && enquiryWebhookSecret);

  function flush() {
    if (!configured || stopped || running) return running;
    running = (async () => {
      for (const { status, notes, revision, updatedAt, ...enquiry } of store.pendingEnquiryDeliveries()) {
        if (stopped) break;
        try {
          const response = await fetchImpl(enquiryWebhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ secret: enquiryWebhookSecret, recipient: enquiryRecipient, enquiry }),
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

  const interval = configured ? setInterval(flush, 60000) : null;
  interval?.unref();
  if (configured) flush();
  return {
    flush,
    async close() {
      stopped = true;
      clearInterval(interval);
      await running;
    },
  };
}
