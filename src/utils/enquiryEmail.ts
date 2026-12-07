import { EMAIL, WHATSAPP } from "../config/site.ts";
import type { Enquiry, TravelPackage } from "../types/travel";

export function createEmail(
  item: TravelPackage,
  values: Enquiry,
) {
  const text = (key: keyof Enquiry) => values[key].trim();

  const title = item.title.replace(/[\r\n]+/g, " ");
  const subject = `Package enquiry: ${title}`;

  const body = [
    "Hello Jumbo Travel team,",
    "",
    "I would like more information about this journey:",
    `Package: ${title}`,
    `Destination: ${item.destination}`,
    `Duration: ${item.duration}`,
    ...(item.price ? [`Reference price: ${item.price}`] : []),
    "",
    `Name: ${text("name")}`,
    `Email: ${text("email")}`,
    `Phone / WhatsApp: ${text("phone") || "Not provided"}`,
    `Preferred departure: ${text("departure") || "Flexible / to discuss"}`,
    `Adults: ${text("adults")}`,
    `Children: ${text("children")}`,
    "",
    "Additional details:",
    text("message") || "Please contact me to discuss the options.",
    "",
    "Please confirm current availability, eligibility, inclusions and pricing.",
  ].join("\n");

  return {
    body,
    url: `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
}

export function createWhatsApp(item: TravelPackage, values: Enquiry) {
  const url = new URL(WHATSAPP);
  url.searchParams.set("text", createEmail(item, values).body);
  return url.href;
}
