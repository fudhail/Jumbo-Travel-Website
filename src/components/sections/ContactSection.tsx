import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import { EMAIL, PHONE, PHONE_DISPLAY, WHATSAPP } from "../../config/site";

export function ContactSection() {
  return (
    <section className="contact-band shell" id="contact">
      <div>
        <Eyebrow>READY WHEN YOU ARE</Eyebrow>
        <h2>
          Let’s go somewhere
          <br />
          <em>wonderful.</em>
        </h2>
        <p>
          Have an idea, a question, or a place you can’t stop thinking
          about? We’re all ears.
        </p>
      </div>
      <div className="contact-actions">
        <a className="button white" href={`tel:${PHONE}`}>
          Call {PHONE_DISPLAY} <Arrow />
        </a>
        <a className="button contact-whatsapp" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
          Chat on WhatsApp <Arrow />
        </a>
        <a className="contact-email" href={`mailto:${EMAIL}`}>
          {EMAIL} <Arrow />
        </a>
      </div>
    </section>
  );
}
