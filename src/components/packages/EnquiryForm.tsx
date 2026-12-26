import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { Arrow, SocialIcon } from "../ui/Icon";
import type { Enquiry, TravelPackage } from "../../types/travel";
import { createEmail, createWhatsApp } from "../../utils/enquiryEmail";
import { combineDialCode } from "../../utils/phone";
import { saveEnquiry } from "../../services/enquiries";
import { useMutation } from "@tanstack/react-query";

const dialCodes = [
  ["Kuwait", "+965"], ["India", "+91"], ["United Arab Emirates", "+971"],
  ["Saudi Arabia", "+966"], ["Qatar", "+974"], ["Bahrain", "+973"], ["Oman", "+968"],
  ["Egypt", "+20"], ["Jordan", "+962"], ["Lebanon", "+961"], ["Pakistan", "+92"],
  ["Bangladesh", "+880"], ["Sri Lanka", "+94"], ["Nepal", "+977"], ["Philippines", "+63"],
  ["United Kingdom", "+44"], ["United States / Canada", "+1"], ["France", "+33"],
  ["Germany", "+49"], ["Italy", "+39"], ["Türkiye", "+90"], ["Australia", "+61"],
  ["Singapore", "+65"], ["Malaysia", "+60"], ["New Zealand", "+64"], ["South Africa", "+27"],
] as const;

function normalizeDialInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "").slice(0, 4);
  if (!digits) return raw.includes("+") ? "+" : "";
  return `+${digits}`;
}

function readEnquiry(form: HTMLFormElement): Enquiry {
  const data = new FormData(form);
  const read = (key: keyof Enquiry | "dialCode") => String(data.get(key) ?? "");
  const code = normalizeDialInput(read("dialCode")) || "+965";
  return {
    name: read("name"),
    email: read("email"),
    phone: combineDialCode(code === "+" ? "+965" : code, read("phone")),
    departure: read("departure"),
    adults: read("adults"),
    children: read("children"),
    message: read("message"),
  };
}

export function EnquiryForm({ item, onSubmittingChange, onSubmitted }: {
  item: TravelPackage;
  onSubmittingChange?: (submitting: boolean) => void;
  onSubmitted?: () => void;
}) {
  const phoneId = useId();
  const { mutateAsync: submitEnquiry } = useMutation({
    mutationFn: ({ values, submissionId }: { values: Enquiry; submissionId: string }) => saveEnquiry(item, values, submissionId),
    gcTime: 0,
  });
  const general = item.id === "general-enquiry";
  const [dialCode, setDialCode] = useState("+965");
  const [codeMenuOpen, setCodeMenuOpen] = useState(false);
  const [codeQuery, setCodeQuery] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<{ id: string; reference: string; values: Enquiry } | null>(null);
  const attempts = useRef(new Map<string, { signature: string; id: string }>());
  const submittingRef = useRef(false);
  const phoneFieldRef = useRef<HTMLDivElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const codeSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!codeMenuOpen) return;
    requestAnimationFrame(() => {
      codeSearchRef.current?.focus();
      codeSearchRef.current?.closest(".phone-country-menu")?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    const onPointerDown = (event: PointerEvent) => {
      if (!phoneFieldRef.current?.contains(event.target as Node)) {
        setCodeMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setCodeMenuOpen(false);
        phoneFieldRef.current?.querySelector<HTMLButtonElement>(".phone-picker-btn")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [codeMenuOpen]);

  const normalizedCodeQuery = codeQuery.trim().toLowerCase();
  const matchingCountries = normalizedCodeQuery
    ? dialCodes.filter(([country, code]) => {
        const plainCountry = country.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return (
          country.toLowerCase().includes(normalizedCodeQuery) ||
          plainCountry.includes(normalizedCodeQuery) ||
          code.includes(normalizedCodeQuery)
        );
      })
    : dialCodes;
  const customTypedCode = /^\+?[1-9][0-9]{0,3}$/.test(codeQuery.trim())
    ? normalizeDialInput(codeQuery.trim())
    : "";

  const selectDialCode = (code: string) => {
    setDialCode(code);
    setCodeMenuOpen(false);
    setCodeQuery("");
    requestAnimationFrame(() => phoneInputRef.current?.focus());
  };

  const today = new Date();
  const minimumDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");

  function validate(form: HTMLFormElement) {
    const input = form.elements.namedItem("name");
    if (!(input instanceof HTMLInputElement)) return false;
    input.setCustomValidity(input.value.trim() ? "" : "Please enter your name.");
    return form.reportValidity();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (submittingRef.current || !validate(form)) return;
    const values = readEnquiry(form);
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const viaWhatsApp = submitter instanceof HTMLButtonElement && submitter.dataset.channel === "whatsapp";
    const followupWindow = viaWhatsApp ? window.open("about:blank", "_blank") : null;
    if (followupWindow) followupWindow.opener = null;
    const signature = JSON.stringify([item.id, values]);
    const previous = attempts.current.get(signature);
    const submissionId = previous?.id ?? crypto.randomUUID();
    attempts.current.set(signature, { signature, id: submissionId });
    submittingRef.current = true;
    setSubmitting(true);
    onSubmittingChange?.(true);
    setError(""); setStatus("Saving your enquiry securely…"); setFallback("");
    try {
      const result = await submitEnquiry({ values, submissionId });
      setSaved({ ...result, values });
      onSubmitted?.();
      setStatus(`Enquiry saved for our team. Your reference is ${result.reference}.`);
      if (viaWhatsApp) {
        const url = new URL(createWhatsApp(item, values));
        url.searchParams.set("text", `${createEmail(item, values).body}\n\nEnquiry reference: ${result.reference}`);
        if (followupWindow && !followupWindow.closed) {
          followupWindow.location.replace(url.href);
          setStatus(`Enquiry saved: ${result.reference}. Review and send the message in WhatsApp.`);
        } else {
          setStatus(`Enquiry saved: ${result.reference}. Select Open WhatsApp to continue.`);
        }
      }
      attempts.current.clear();
    } catch (reason) {
      followupWindow?.close();
      setStatus("");
      setError(reason instanceof Error ? `${reason.message} If you retry these same details, we’ll use the same submission ID.` : "We could not save your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
      onSubmittingChange?.(false);
    }
  }

  function openWhatsApp() {
    if (!saved) return;
    const draft = createEmail(item, saved.values);
    const url = new URL(createWhatsApp(item, saved.values));
    url.searchParams.set("text", `${draft.body}\n\nEnquiry reference: ${saved.reference}`);
    setStatus("Your enquiry is saved for our team. Review the optional WhatsApp draft and send it yourself.");
    window.open(url.href, "_blank", "noopener,noreferrer");
  }

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form || !validate(form)) return;
    const draft = createEmail(item, readEnquiry(form));
    const submitted = !!saved;
    try {
      await navigator.clipboard.writeText(draft.body);
      setFallback("");
      setStatus(submitted ? "Submitted website enquiry details copied to your clipboard." : "Enquiry details copied. Paste them into an email or message if you want to send them.");
    } catch {
      setFallback(draft.body);
      setStatus(submitted ? "Submitted website enquiry details are shown below for copying." : "Enquiry details are shown below for copying. Copying does not save or send them.");
    }
  }

  return <form className="enquiry-form" onSubmit={submit}>
    {!general && <label className="field">Selected package<input value={item.title} readOnly /></label>}
    <fieldset disabled={submitting || !!saved} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
    <div className="form-grid">
      <label className="field full">Full name *<input name="name" required autoComplete="name" maxLength={100} placeholder="Your full name" onInput={event => event.currentTarget.setCustomValidity("")} /></label>
      <label className="field">Email address *<input name="email" type="email" required autoComplete="email" maxLength={160} placeholder="you@example.com" /></label>
      <div className="field phone-field" ref={phoneFieldRef}>
        <label htmlFor={phoneId}>Phone / WhatsApp</label>
        <div className="phone-input-group">
          <div className="phone-code-control">
            <input
              name="dialCode"
              type="tel"
              className="phone-code-input"
              aria-label="Country calling code"
              autoComplete="tel-country-code"
              inputMode="tel"
              maxLength={5}
              pattern="\+[1-9][0-9]{0,3}"
              title="Enter + followed by your country calling code (e.g. +965)"
              value={dialCode}
              onChange={(event) => {
                setDialCode(normalizeDialInput(event.currentTarget.value));
              }}
              onBlur={() => {
                if (!dialCode || dialCode === "+") setDialCode("+965");
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setCodeMenuOpen(true);
                }
              }}
            />
            <button
              type="button"
              className="phone-picker-btn"
              aria-label="Choose country calling code"
              aria-haspopup="listbox"
              aria-expanded={codeMenuOpen}
              onClick={() => {
                setCodeQuery("");
                setCodeMenuOpen((open) => !open);
              }}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          </div>
          <input
            ref={phoneInputRef}
            id={phoneId}
            name="phone"
            type="tel"
            className="phone-number-input"
            autoComplete="tel-national"
            maxLength={33}
            placeholder="Phone number"
          />
        </div>

        {codeMenuOpen && (
          <div className="phone-country-menu" role="listbox" aria-label="Country calling codes">
            <input
              ref={codeSearchRef}
              type="search"
              className="phone-country-search"
              placeholder="Search country or +code..."
              value={codeQuery}
              onChange={(event) => setCodeQuery(event.currentTarget.value)}
            />
            <div className="phone-country-options">
              {matchingCountries.map(([country, code]) => (
                <button
                  key={code}
                  type="button"
                  role="option"
                  aria-selected={dialCode === code}
                  className={`phone-country-option ${dialCode === code ? "is-selected" : ""}`}
                  onClick={() => selectDialCode(code)}
                >
                  <span>{country}</span>
                  <span className="phone-option-code">{code}</span>
                </button>
              ))}
              {matchingCountries.length === 0 && (
                customTypedCode ? (
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="phone-country-option"
                    onClick={() => selectDialCode(customTypedCode)}
                  >
                    <span>Use custom code</span>
                    <span className="phone-option-code">{customTypedCode}</span>
                  </button>
                ) : (
                  <p className="phone-country-empty">No match found — type +code directly</p>
                )
              )}
            </div>
          </div>
        )}
      </div>
      <label className="field full">Preferred departure<input name="departure" type="date" min={minimumDate} /></label>
      <label className="field party-field">Adults<input name="adults" type="number" inputMode="numeric" min={1} max={50} defaultValue={2} required /></label>
      <label className="field party-field">Children<input name="children" type="number" inputMode="numeric" min={0} max={30} defaultValue={0} required /></label>
      <label className="field full">{general ? "How can we help?" : "Anything else we should know?"}<textarea name="message" rows={3} maxLength={700} placeholder={general ? "Destination, dates, visa or other travel requirements…" : "Preferred package option, children’s ages, or any special requests…"} /></label>
    </div>
    </fieldset>
    {!saved && <p className="email-note">Both options save your enquiry for our team. WhatsApp opens a message for you to review and send. An enquiry does not confirm a booking.</p>}
    <div className="form-actions">
      {!saved ? <>
        <button className="button teal" type="submit" data-channel="website" disabled={submitting}>{submitting ? "Submitting..." : <>Submit enquiry <Arrow direction="right" /></>}</button>
        <button className="button whatsapp-btn" type="submit" data-channel="whatsapp" disabled={submitting}><SocialIcon network="whatsapp" /> Continue on WhatsApp</button>
      </> : <button className="button whatsapp-btn" type="button" onClick={openWhatsApp}><SocialIcon network="whatsapp" /> Open WhatsApp</button>}
      {!saved && <button className="copy-button" type="button" onClick={copy}>Copy enquiry (does not save)</button>}
    </div>
    {error && <p className="form-status" role="alert">{error}</p>}
    {status && <p className="form-status" role="status">{status}</p>}
    {fallback && <label className="field">Enquiry details<textarea value={fallback} readOnly rows={6} onFocus={event => event.currentTarget.select()} /></label>}
  </form>;
}
