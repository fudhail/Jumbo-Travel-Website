import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { Arrow, SocialIcon } from "../ui/Icon";
import type { Enquiry, TravelPackage } from "../../types/travel";
import { createEmail, createWhatsApp } from "../../utils/enquiryEmail";
import { saveEnquiry } from "../../services/enquiries";

function readEnquiry(form: HTMLFormElement): Enquiry {
  const data = new FormData(form);
  const read = (key: keyof Enquiry) => String(data.get(key) ?? "");
  return { name: read("name"), email: read("email"), phone: read("phone"), departure: read("departure"), adults: read("adults"), children: read("children"), message: read("message") };
}

export function EnquiryForm({ item, onSubmittingChange, onSubmitted }: {
  item: TravelPackage;
  onSubmittingChange?: (submitting: boolean) => void;
  onSubmitted?: () => void;
}) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<{ id: string; reference: string; values: Enquiry } | null>(null);
  const attempts = useRef(new Map<string, { signature: string; id: string }>());
  const submittingRef = useRef(false);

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
    const signature = JSON.stringify([item.id, values]);
    const previous = attempts.current.get(signature);
    const submissionId = previous?.id ?? crypto.randomUUID();
    attempts.current.set(signature, { signature, id: submissionId });
    submittingRef.current = true;
    setSubmitting(true);
    onSubmittingChange?.(true);
    setError(""); setStatus("Saving your enquiry securely…"); setFallback("");
    try {
      const result = await saveEnquiry(item, values, submissionId);
      setSaved({ ...result, values });
      onSubmitted?.();
      setStatus(`Enquiry saved for our team. Your reference is ${result.reference}.`);
      attempts.current.clear();
    } catch (reason) {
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
    <label className="field">Selected package<input value={item.title} readOnly /></label>
    <fieldset disabled={submitting || !!saved} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
    <div className="form-grid">
      <label className="field full">Full name *<input name="name" required autoComplete="name" maxLength={100} placeholder="Your full name" onInput={event => event.currentTarget.setCustomValidity("")} /></label>
      <label className="field">Email address *<input name="email" type="email" required autoComplete="email" maxLength={160} placeholder="you@example.com" /></label>
      <label className="field">Phone / WhatsApp<input name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="Include country code" /></label>
      <label className="field full">Preferred departure<input name="departure" type="date" min={minimumDate} /></label>
      <label className="field">Adults<input name="adults" type="number" inputMode="numeric" min={1} max={50} defaultValue={2} required /></label>
      <label className="field">Children<input name="children" type="number" inputMode="numeric" min={0} max={30} defaultValue={0} required /></label>
      <label className="field full">Anything else we should know?<textarea name="message" rows={3} maxLength={700} placeholder="Preferred package option, children’s ages, or any special requests…" /></label>
    </div>
    </fieldset>
    {!saved && <p className="email-note">Your details go directly to our travel team. Sending an enquiry does not confirm a booking.</p>}
    <div className="form-actions">
      {!saved ? <button className="button teal" type="submit" disabled={submitting}>{submitting ? "Saving…" : <>Send enquiry <Arrow direction="right" /></>}</button> : <>
        <button className="button whatsapp-btn" type="button" onClick={openWhatsApp}><SocialIcon network="whatsapp" /> WhatsApp draft</button>
      </>}
      {!saved && <button className="copy-button" type="button" onClick={copy}>Copy enquiry (does not save)</button>}
    </div>
    {error && <p className="form-status" role="alert">{error}</p>}
    {status && <p className="form-status" role="status">{status}</p>}
    {fallback && <label className="field">Enquiry details<textarea value={fallback} readOnly rows={6} onFocus={event => event.currentTarget.select()} /></label>}
  </form>;
}
