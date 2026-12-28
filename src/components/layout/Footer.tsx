import { SocialIcon } from "../ui/Icon";
import { ADDRESS, BRANCHES, EMAIL, HOURS, SOCIAL_LINKS, NAVIGATION, PHONE, PHONE_DISPLAY, WHITE_LOGO, WEBSITE_LICENCE, IATA_NUMBER } from "../../config/site";
import { Fragment } from "react";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src={WHITE_LOGO} alt="Jumbo Travel" width={400} height={116} loading="lazy" />
            <p>For all the places you’ll go.</p>
            <nav className="footer-socials" aria-label="Jumbo Travel social media">
              {SOCIAL_LINKS.map(({ name, icon, url }) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer"
                  aria-label={`${name} (opens in a new tab)`} title={name}>
                  <SocialIcon network={icon} />
                </a>
              ))}
            </nav>
          </div>

          <div>
            <h4>Explore</h4>
            {NAVIGATION.map(([label, href]) => (
               <Fragment key={href}><a href={href.startsWith("/") ? href : `${window.location.pathname === "/" ? "" : "/"}${href}`}>{label}</a>
                 {href === "/about" && <><a href="/#faq">FAQs</a></>}
               </Fragment>
             ))}
          </div>

          <div>
            <h4>Get in touch</h4>
            <a href={`tel:${PHONE}`}>{PHONE_DISPLAY}</a>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <p>
              {HOURS[0]}<br />{HOURS[1]}
            </p>
          </div>

          <div>
            <h4>Visit us</h4>
            <p>
              {ADDRESS.map((line, index) => (
                <Fragment key={line}>{index > 0 && <br />}{line}</Fragment>
              ))}
            </p>
            <p>
              {BRANCHES.map(branch => <Fragment key={branch}>{branch}<br /></Fragment>)}
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Jumbo Travel. All rights reserved.
          </span>
          <a href="/privacy.html">Privacy &amp; website information</a>
        </div>
        <div className="footer-registration"><span>E-commerce / website licence no. {WEBSITE_LICENCE}</span><span>IATA no. {IATA_NUMBER}</span></div>
      </div>
    </footer>
  );
}
