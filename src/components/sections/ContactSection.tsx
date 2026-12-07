import { Arrow, PhoneIcon, SocialIcon } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import { EMAIL, PHONE, PHONE_DISPLAY, WHATSAPP } from "../../config/site";

export function ContactSection() {
  return (
    <section className="contact-band shell" id="contact">
      <div className="contact-copy">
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
        <span className="contact-panel-label">SPEAK WITH OUR TEAM</span>
        <div className="contact-buttons">
          <a className="button white contact-call" href={`tel:${PHONE}`}>
            <span className="contact-call-label">
              <PhoneIcon />
              <span>Call {PHONE_DISPLAY}</span>
            </span>
            <Arrow />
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
          <span>{EMAIL}</span>
          <Arrow />
        </a>
      </div>
    </section>
  );
}
