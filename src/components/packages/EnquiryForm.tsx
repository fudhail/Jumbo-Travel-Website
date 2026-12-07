import { useState, type FormEvent, type MouseEvent } from "react";
import { Arrow } from "../ui/Icon";
import { EMAIL } from "../../config/site";
import type { Enquiry, TravelPackage } from "../../types/travel";
import { createEmail, createWhatsApp } from "../../utils/enquiryEmail";

function readEnquiry(form: HTMLFormElement): Enquiry {
  const data = new FormData(form);
  const read = (key: keyof Enquiry) => String(data.get(key) ?? "");
  return {
    name: read("name"),
    email: read("email"),
    phone: read("phone"),
    departure: read("departure"),
    adults: read("adults"),
    children: read("children"),
    message: read("message"),
  };
}

export function EnquiryForm({ item }: { item: TravelPackage }) {
  const [status, setStatus] = useState("");
  const [fallback, setFallback] = useState("");

  const today = new Date();
  const minimumDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  function validate(form: HTMLFormElement) {
    const nameInput = form.elements.namedItem("name");
    if (!(nameInput instanceof HTMLInputElement)) return false;
    nameInput.setCustomValidity(
      nameInput.value.trim() ? "" : "Please enter your name.",
    );
    return form.reportValidity();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    if (!validate(form)) return;

    const email = createEmail(
      item,
      readEnquiry(form),
    );

    setFallback(email.body);
    setStatus(
      "Your email app will open with the details filled in. Review the message and send it to complete your enquiry.",
    );

    window.location.href = email.url;
  }

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form || !validate(form)) return;

    const email = createEmail(
      item,
      readEnquiry(form),
    );

    try {
      await navigator.clipboard.writeText(email.body);
      setFallback("");
      setStatus(`Enquiry copied. Paste it into an email to ${EMAIL}.`);
    } catch {
      setFallback(email.body);
      setStatus(`Copy the text below into an email to ${EMAIL}.`);
    }
  }

  function whatsapp(event: MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form || !validate(form)) return;
    window.open(createWhatsApp(item, readEnquiry(form)), "_blank", "noopener,noreferrer");
    setStatus("WhatsApp opens with your enquiry. Review the message and send it when ready.");
  }

  return (
    <form className="enquiry-form" onSubmit={submit}>
      <label className="field">
        Selected package
        <input value={item.title} readOnly />
      </label>

      <div className="form-grid">
        <label className="field full">
          Full name *
          <input
            name="name"
            required
            autoComplete="name"
            maxLength={100}
            placeholder="Your full name"
            onInput={(event) => event.currentTarget.setCustomValidity("")}
          />
        </label>

        <label className="field">
          Email address *
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={160}
            placeholder="you@example.com"
          />
        </label>

        <label className="field">
          Phone / WhatsApp
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={40}
            placeholder="Include country code"
          />
        </label>

        <label className="field full">
          Preferred departure
          <input name="departure" type="date" min={minimumDate} />
        </label>

        <label className="field">
          Adults
          <input
            name="adults"
            type="number"
            inputMode="numeric"
            min={1}
            max={50}
            defaultValue={2}
            required
          />
        </label>

        <label className="field">
          Children
          <input
            name="children"
            type="number"
            inputMode="numeric"
            min={0}
            max={30}
            defaultValue={0}
            required
          />
        </label>

        <label className="field full">
          Anything else we should know?
          <textarea
            name="message"
            rows={3}
            maxLength={700}
            placeholder="Preferred package option, children’s ages, or any special requests…"
          />
        </label>
      </div>

      <p className="email-note">
        Send to <strong>{EMAIL}</strong>. Opens your email app so you can
        review and send.
      </p>

      <div className="form-actions">
        <button className="button teal" type="submit">
          Continue to email <Arrow direction="right" />
        </button>
        <button className="button whatsapp-enquiry" type="button" onClick={whatsapp}>
          Enquire on WhatsApp <Arrow direction="right" />
        </button>
        <button className="copy-button" type="button" onClick={copy}>
          Copy enquiry instead
        </button>
      </div>

      <p className="form-status" role="status">
        {status}
      </p>

      {fallback && (
        <label className="field">
          Enquiry text
          <textarea
            value={fallback}
            readOnly
            rows={6}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      )}
    </form>
  );
}
