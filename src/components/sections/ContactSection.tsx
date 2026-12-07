import { Arrow, SocialIcon } from "../ui/Icon";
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
        <div className="contact-buttons">
          <a className="button white" href={`tel:${PHONE}`}>
            Call {PHONE_DISPLAY} <Arrow />
          </a>
          <a
            className="button contact-wa"
            href={WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
          >
            <SocialIcon network="whatsapp" /> WhatsApp us
          </a>
        </div>
        <a className="contact-email" href={`mailto:${EMAIL}`}>
          {EMAIL} <Arrow />
        </a>
      </div>
    </section>
  );
}
