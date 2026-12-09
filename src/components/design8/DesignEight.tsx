import { useState } from "react";
import { ADDRESS, BRANCHES, EMAIL, HOURS, LOGO, PHONE, PHONE_DISPLAY, SOCIAL_LINKS, WHATSAPP } from "../../config/site";
import { experienceSlug } from "../../data/experiences";
import type { TravelDestination, TravelFilm, TravelPackage } from "../../types/travel";
import { designSevenPhoto } from "../../utils/categoryHeroSelection";
import { questions } from "../sections/FaqSection";
import { VideoSection } from "../sections/VideoSection";
import { Arrow, SocialIcon } from "../ui/Icon";
import "../../styles/design-eight.css";

type Props = {
  packages: TravelPackage[];
  destinations: TravelDestination[];
  films: TravelFilm[];
  categories: string[];
  category: string;
  setCategory: (category: string) => void;
  onSelect: (item: TravelPackage) => void;
  loading: boolean;
  loadError: string;
  instagramLoadError: boolean;
};

function PackageTile({ item, onSelect, featured = false }: {
  item: TravelPackage;
  onSelect: Props["onSelect"];
  featured?: boolean;
}) {
  return (
    <article className={featured ? "d8-package d8-package-featured" : "d8-package"}>
      <img src={designSevenPhoto(item.image)} alt="" loading="eager" decoding="async" />
      <div className="d8-package-copy">
        <p className="d8-package-meta">{[item.destination, item.duration].filter(Boolean).join(" · ")}</p>
        <h3>{item.title}</h3>
        {item.badge.toLowerCase().includes("sample") && <p className="d8-package-meta">Sample itinerary</p>}
        <p className="d8-package-price">{item.price || "Ask for a tailored quote"}</p>
        <button type="button" className="d8-text-action" onClick={() => onSelect(item)} aria-label={`View details for ${item.title}`}>
          View details <Arrow />
        </button>
      </div>
    </article>
  );
}

export function DesignEight({ packages, destinations, films, categories, category, setCategory, onSelect, loading, loadError, instagramLoadError }: Props) {
  const [holidayLimit, setHolidayLimit] = useState({ category: "", count: 5 });
  const [placeLimit, setPlaceLimit] = useState(3);
  const filtered = category === "All" ? packages : packages.filter(item => item.category === category);
  const [featured, ...otherPackages] = filtered;
  const count = holidayLimit.category === category ? holidayLimit.count : 5;
  const packagesById = new Map(packages.map(item => [item.id, item]));
  const places = destinations.flatMap(destination => {
    const item = packagesById.get(destination.packageId);
    return item ? [{ destination, item }] : [];
  });

  return (
    <div className="d8-content">
      <section className="d8-shell d8-section" id="destinations" aria-labelledby="d8-destinations-title" tabIndex={-1}>
        <header className="d8-heading">
          <h2 id="d8-destinations-title">Somewhere<br />you’ll love.</h2>
          <p>From mountain escapes to island stays and city breaks.</p>
        </header>
        {loading ? <p className="d8-status" role="status">Loading destinations…</p> : loadError || places.length === 0 ? (
          <div className="d8-status">
            <p role="status">{loadError ? "Destinations are unavailable right now." : "Have somewhere in mind?"}</p>
            <a className="d8-text-action" href="#contact">Talk to our team <Arrow /></a>
          </div>
        ) : (
          <>
            <div className="d8-destination-grid">
              {places.slice(0, placeLimit).map(({ destination, item }) => (
                <button className="d8-destination" type="button" key={destination.id} onClick={() => onSelect(item)} aria-label={`View holiday details for ${destination.name}`}>
                  <img src={designSevenPhoto(destination.image)} alt="" loading="eager" decoding="async" />
                  <span className="d8-destination-caption">
                    <span>
                      {destination.country !== destination.name && <span className="d8-destination-country">{destination.country}</span>}
                      <strong>{destination.name}</strong>
                    </span>
                    <span className="d8-destination-arrow"><Arrow /></span>
                  </span>
                </button>
              ))}
            </div>
            {places.length > placeLimit && (
              <button className="d8-outline d8-more" type="button" onClick={() => setPlaceLimit(limit => limit + 3)}>More destinations <Arrow /></button>
            )}
          </>
        )}
      </section>

      <section className="d8-section d8-holidays" id="holidays" aria-labelledby="d8-holidays-title" tabIndex={-1}>
        <div className="d8-shell">
          <header className="d8-heading">
            <h2 id="d8-holidays-title">Holidays to make your own</h2>
            <p>Start with an itinerary and tell us how you’d like to spend your time away.</p>
          </header>
          <div className="d8-category" id="experiences">
            <label htmlFor="d8-category">Travel style</label>
            <select id="d8-category" value={category} onChange={event => {
              setCategory(event.target.value);
              setHolidayLimit({ category: event.target.value, count: 5 });
            }}>
              {categories.map(value => <option key={value} value={value}>{value === "All" ? "All holidays" : value}</option>)}
            </select>
            {category !== "All" && <a className="d8-text-action" href={`/holidays/${experienceSlug(category)}`}>Explore this collection <Arrow /></a>}
          </div>
          {loading ? <p className="d8-status" role="status">Loading holidays…</p> : loadError || !featured ? (
            <div className="d8-status">
              <p role="status">{loadError || "No holidays are listed in this style yet."}</p>
              {!loadError && category !== "All"
                ? <button className="d8-text-action" type="button" onClick={() => setCategory("All")}>See all holidays <Arrow /></button>
                : <a className="d8-text-action" href="#contact">Plan with our team <Arrow /></a>}
            </div>
          ) : (
            <>
              <div className={otherPackages.length ? "d8-holiday-grid" : "d8-holiday-grid d8-holiday-grid-single"}>
                <PackageTile item={featured} onSelect={onSelect} featured />
                {otherPackages.length > 0 && <div className="d8-package-grid">
                  {otherPackages.slice(0, 4).map(item => <PackageTile key={item.id} item={item} onSelect={onSelect} />)}
                </div>}
              </div>
              {count > 5 && (
                <div className="d8-package-grid d8-expanded-packages">
                  {otherPackages.slice(4, count - 1).map(item => <PackageTile key={item.id} item={item} onSelect={onSelect} />)}
                </div>
              )}
              {filtered.length > count && (
                <button className="d8-outline d8-more" type="button" onClick={() => setHolidayLimit({ category, count: count + 4 })}>More holidays <Arrow /></button>
              )}
            </>
          )}
        </div>
      </section>

      <VideoSection compact films={films} loading={loading && films.length === 0} loadError={loadError} instagramLoadError={instagramLoadError} />

      <section className="d8-section d8-planning" id="about" aria-labelledby="d8-about-title" tabIndex={-1}>
        <div className="d8-shell d8-planning-grid">
          <picture className="d8-planning-photo">
            <source media="(max-width: 760px)" srcSet="/images/hero/coastal-journey-960.webp" />
            <img src="/images/hero/coastal-journey.webp" alt="" loading="eager" decoding="async" />
          </picture>
          <div className="d8-planning-copy">
            <h2 id="d8-about-title">Plan your trip with Jumbo Travel</h2>
            <p>Our Kuwait team has been helping travellers plan holidays and business trips since the early 1970s.</p>
            <ol className="d8-steps">
              <li><div><h3>Choose a starting point</h3><p>Explore our holidays or come to us with a place you already have in mind.</p></div></li>
              <li><div><h3>Tell us what works for you</h3><p>Open a holiday to enquire, or share your dates, group and preferences on WhatsApp.</p></div></li>
              <li><div><h3>Review your options</h3><p>We’ll check availability and talk through your itinerary and quote before you decide.</p></div></li>
            </ol>
            <a className="d8-solid" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><SocialIcon network="whatsapp" /> Start planning</a>
          </div>
        </div>
        <div className="d8-shell d8-faq" id="faq" aria-labelledby="d8-faq-title">
          <div>
            <h2 id="d8-faq-title">Before you go</h2>
            <p>We can help with flights, hotels, transfers, visas and travel insurance, as well as holidays, activities, cruises and rail.</p>
            <p>For business, we offer corporate travel with BCD Travel, event management and private jet charters.</p>
          </div>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<span aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="d8-shell d8-contact" id="contact" aria-labelledby="d8-contact-title" tabIndex={-1}>
        <picture className="d8-contact-photo">
          <source media="(max-width: 760px)" srcSet="/images/hero/aerial-island-960.webp" />
          <img src="/images/hero/aerial-island.webp" alt="" loading="eager" decoding="async" />
        </picture>
        <div className="d8-contact-copy">
          <h2 id="d8-contact-title">Where would you like to go?</h2>
          <p>Share your ideas with our Kuwait travel team.</p>
          <div className="d8-contact-actions">
            <a className="d8-solid" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><SocialIcon network="whatsapp" /> Chat on WhatsApp</a>
            <a className="d8-outline" href={`tel:${PHONE}`}>Call {PHONE_DISPLAY}</a>
          </div>
        </div>
      </section>
    </div>
  );
}

export function DesignEightFooter() {
  const home = window.location.pathname === "/" ? "" : "/";
  return (
    <footer className="d8-footer">
      <div className="d8-shell">
        <div className="d8-footer-grid">
          <div className="d8-footer-brand">
            <a href={`${home}#top`} aria-label="Jumbo Travel home"><img src={LOGO} alt="Jumbo Travel" loading="eager" width={400} height={116} /></a>
            <nav aria-label="Jumbo Travel social media">
              {SOCIAL_LINKS.filter(item => item.icon !== "whatsapp").map(({ name, icon, url }) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${name} (opens in a new tab)`}><SocialIcon network={icon} /></a>
              ))}
            </nav>
          </div>
          <div>
            <h3>Visit us</h3>
            <address>{ADDRESS.map(line => <span key={line}>{line}</span>)}</address>
            <p>{BRANCHES.map(line => <span key={line}>{line}</span>)}</p>
          </div>
          <div>
            <h3>Get in touch</h3>
            <p>{HOURS.map(line => <span key={line}>{line}</span>)}</p>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <a href={`${home}#faq`}>Frequently asked questions</a>
          </div>
        </div>
        <div className="d8-footer-bottom"><span>© {new Date().getFullYear()} Jumbo Travel</span><a href="/privacy.html">Privacy &amp; website information</a></div>
      </div>
    </footer>
  );
}
