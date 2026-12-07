import { createHash } from "node:crypto";
import { entryId, requireRevision } from "./content.mjs";
import { HttpError } from "./http.mjs";

export const enquiryId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const statuses = new Set(["new", "contacted", "closed"]);
const controls = /[\u0000-\u001f\u007f-\u009f]/;
const multilineControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/;
export const enquiryRetryAfter = 600;

function text(value, label, max, { required = false, multiline = false } = {}) {
  if (value === undefined && !required) return "";
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) {
    throw new HttpError(400, `${label} must contain ${required ? "1 to" : "at most"} ${max} characters.`);
  }
  if ((multiline ? multilineControls : controls).test(value)) {
    throw new HttpError(400, `${label} contains an unsupported character.`);
  }
  return value.trim();
}

function integer(value, label, min, max) {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(number) || number < min || number > max) {
    throw new HttpError(400, `${label} must be a whole number between ${min} and ${max}.`);
  }
  return number;
}

export function cleanEnquiry(body) {
  const { submissionId, packageId } = body;
  if (typeof submissionId !== "string" || !enquiryId.test(submissionId)) {
    throw new HttpError(400, "A valid submission ID is required.");
  }
  if (typeof packageId !== "string" || !entryId.test(packageId)) {
    throw new HttpError(400, "Select a valid travel package.");
  }
  const name = text(body.name, "Name", 100, { required: true });
  const email = text(body.email, "Email", 160, { required: true });
  const phone = text(body.phone, "Phone", 40);
  const departure = text(body.departure, "Departure date", 10);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  if (phone && (!/^[+\d().\s-]+$/.test(phone) || phone.replace(/\D/g, "").length < 5)) {
    throw new HttpError(400, "Enter a valid phone number.");
  }
  if (departure) {
    const date = new Date(departure);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(departure) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== departure) {
      throw new HttpError(400, "Enter a valid departure date.");
    }
  }
  return {
    submissionId: submissionId.toLowerCase(),
    packageId,
    name,
    email,
    phone,
    departure,
    adults: integer(body.adults, "Adults", 1, 50),
    children: integer(body.children, "Children", 0, 30),
    message: text(body.message, "Message", 700, { multiline: true }),
  };
}

export function enquiryQuery(target) {
  const query = new URL(target, "http://localhost").searchParams;
  const status = query.get("status") ?? "";
  if (status && !statuses.has(status)) throw new HttpError(400, "Select a valid enquiry status.");
  return {
    status,
    limit: integer(query.get("limit") ?? 50, "Limit", 1, 100),
    offset: integer(query.get("offset") ?? 0, "Offset", 0, Number.MAX_SAFE_INTEGER),
  };
}

export function cleanEnquiryUpdate(body) {
  if (!statuses.has(body.status)) throw new HttpError(400, "Select a valid enquiry status.");
  if (typeof body.notes !== "string") throw new HttpError(400, "Notes must be text.");
  return {
    status: body.status,
    notes: text(body.notes, "Notes", 2000, { multiline: true }),
    revision: requireRevision(body.revision),
  };
}

export function createEnquiryRateLimiter() {
  const windowMs = enquiryRetryAfter * 1000;
  const maxKeys = 10_000;
  const peers = new Map();
  const emails = new Map();
  let nextCleanup = 0;

  function nextEntry(entries, key, limit, now) {
    const entry = entries.get(key);
    if (entry && entry.expires > now) {
      if (entry.count < limit) return { ...entry, count: entry.count + 1 };
    } else if (entry || entries.size < maxKeys) {
      return { count: 1, expires: now + windowMs };
    }
    throw new HttpError(429, "Too many enquiries. Please try again later.");
  }

  // Limits are per process. Restarts reset them, and TCP peers can represent
  // shared proxies or NATs. Forwarded headers are untrusted.
  return function accept(peer, email) {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const entries of [peers, emails]) {
        for (const [key, entry] of entries) {
          if (entry.expires <= now) entries.delete(key);
        }
      }
      nextCleanup = now + 60_000;
    }
    const peerEntry = nextEntry(peers, peer, 100, now);
    const emailKey = createHash("sha256").update(email.toLowerCase()).digest("hex");
    const emailEntry = nextEntry(emails, emailKey, 5, now);
    peers.set(peer, peerEntry);
    emails.set(emailKey, emailEntry);
  };
}
