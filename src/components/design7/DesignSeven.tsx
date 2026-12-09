import { useEffect, useState } from "react";
import { designSevenPhoto } from "../../utils/categoryHeroSelection";
import { Arrow, PhoneIcon, SocialIcon } from "../ui/Icon";
import { VideoSection } from "../sections/VideoSection";
import { questions } from "../sections/FaqSection";
import { experienceSlug } from "../../data/experiences";
import { ADDRESS, BRANCHES, EMAIL, HOURS, PHONE, PHONE_DISPLAY, SOCIAL_LINKS, WHATSAPP, WHITE_LOGO } from "../../config/site";
import type { TravelDestination, TravelFilm, TravelPackage } from "../../types/travel";
import "../../styles/design-seven.css";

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

export function DesignSeven({ packages, destinations, films, categories, category, setCategory, onSelect, loading, loadError, instagramLoadError }: Props) {
  const [limit, setLimit] = useState(6);
  const [destinationId, setDestinationId] = useState("");
  useEffect(() => setLimit(6), [category]);

  const filtered = category === "All" ? packages : packages.filter(item => item.category === category);
  const featured = filtered[0];
  const rows = filtered.slice(1, limit);
  const places = destinations.flatMap(destination => {
    const item = packages.find(pkg => pkg.id === destination.packageId);
    return item ? [{ destination, item }] : [];
  });
  const selectedPlace = places.find(place => place.destination.id === destinationId) ?? places[0];

  return <div className="d7-content">
    <section className="d7-holidays d7-shell d7-section" id="holidays" aria-labelledby="d7-holidays-title" tabIndex={-1}>
      <div className="d7-section-head">
        <div><h2 id="d7-holidays-title">Holidays,<br /><em>made yours.</em></h2>
          <p>Choose a starting point. We’ll help you make it your own.</p></div>
        <div className="d7-category" id="experiences">
          <label htmlFor="d7-category">Travel style</label>
          <select id="d7-category" value={category} onChange={event => setCategory(event.target.value)}>
            {categories.map(value => <option key={value} value={value}>{value === "All" ? "All holidays" : value}</option>)}
          </select>
          {category !== "All" && <a href={`/holidays/${experienceSlug(category)}`}>Explore this collection <Arrow /></a>}
        </div>
      </div>
      <div className={`d7-inventory${filtered.length === 1 ? " d7-inventory--single" : ""}`}>
        {loading ? <p className="d7-status" role="status">Loading holidays…</p> : loadError ? <div className="d7-status" role="status">
          <p>{loadError}</p><a href={WHATSAPP} target="_blank" rel="noopener noreferrer">Plan with our team <Arrow /></a>
        </div> : !featured ? <div className="d7-status" role="status"><p>No holidays are listed in this style yet.</p>
          {category !== "All" ? <button type="button" onClick={() => setCategory("All")}>See all holidays <Arrow /></button> : <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">Ask our team <Arrow /></a>}
        </div> : <>
          <article className="d7-featured">
            <img className="d7-featured-image" src={designSevenPhoto(featured.image)} alt="" loading="lazy" />
            <div className="d7-featured-copy">
              <p className="d7-package-meta">{featured.destination}<span>{featured.duration}</span></p>
              <h3>{featured.title}</h3>
              <div className="d7-featured-bottom"><strong>{featured.price || "Ask for a tailored quote"}</strong>
                <button type="button" onClick={() => onSelect(featured)} aria-label={`Enquire about ${featured.title}`}>Enquire now <Arrow /></button></div>
              {featured.badge.toLowerCase().includes("sample") && <p className="d7-itinerary-note">Sample itinerary · tailored to your dates</p>}
            </div>
          </article>
          {filtered.length > 1 && <div className="d7-package-list">
            <p className="d7-results-count" role="status">{filtered.length} {filtered.length === 1 ? "holiday" : "holidays"} {category === "All" ? "to explore" : `in ${category.toLowerCase()}`}</p>
            {rows.map(item => <button className="d7-package-row" type="button" key={item.id} onClick={() => onSelect(item)} aria-label={`View details and enquire about ${item.title}`}>
              <img src={designSevenPhoto(item.image)} alt="" loading="lazy" />
              <span className="d7-row-copy"><span>{item.destination} · {item.duration}</span><strong>{item.title}</strong>
                {item.badge.toLowerCase().includes("sample") && <span>Sample itinerary</span>}
                <span className="d7-row-price">{item.price || "Ask for a tailored quote"}</span></span><Arrow />
            </button>)}
            {filtered.length > limit && <button className="d7-show-more" type="button" onClick={() => setLimit(value => value + 6)}>Show more holidays <span>+{Math.min(6, filtered.length - limit)}</span></button>}
          </div>}
        </>}
      </div>
    </section>

    <section className="d7-destinations d7-section" id="destinations" aria-labelledby="d7-destinations-title" tabIndex={-1}>
      <div className="d7-shell">
        <div className="d7-section-head"><h2 id="d7-destinations-title">A change<br /><em>of scene.</em></h2>
          <p>Different places. Different ways to spend your days.</p></div>
        {loading ? <p className="d7-status" role="status">Loading destinations…</p> : loadError ? <p role="status">Destinations are unavailable right now. <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">Ask our team</a>.</p> : selectedPlace ? <div className="d7-place-grid">
          <figure className="d7-place-preview"><img src={designSevenPhoto(selectedPlace.destination.image)} alt="" loading="lazy" />
            <figcaption>{selectedPlace.destination.name}</figcaption></figure>
          <div className="d7-place-list">
            {places.map(({ destination, item }) => <button type="button" key={destination.id} className={`d7-place-row${selectedPlace.destination.id === destination.id ? " is-selected" : ""}`}
              onPointerEnter={event => { if (event.pointerType === "mouse") setDestinationId(destination.id); }}
              onFocus={() => setDestinationId(destination.id)} onClick={() => onSelect(item)} aria-label={`View holidays in ${destination.name}`}>
              <img src={designSevenPhoto(destination.image)} alt="" loading="lazy" />
              <span><strong>{destination.name}</strong><span className="d7-place-country">{destination.country}</span><span className="d7-place-description">{destination.description}</span></span><Arrow />
            </button>)}
          </div>
        </div> : <p>Have somewhere in mind? <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">Tell our team</a>.</p>}
      </div>
    </section>

    <VideoSection compact films={films} loading={loading && films.length === 0} loadError={loadError} instagramLoadError={instagramLoadError} />

    <section className="d7-planning d7-shell d7-section" id="about" aria-labelledby="d7-about-title" tabIndex={-1}>
      <div className="d7-about">
        <h2 id="d7-about-title">A little local<br /><em>know-how.</em></h2>
        <p>From Kuwait to the world, since the early 1970s. Our team brings a personal touch to the journeys that matter to you.</p>
        <dl className="d7-services">
          <div><dt>The essentials</dt><dd>Flights, hotels, transfers, visa services and travel insurance.</dd></div>
          <div><dt>Your time away</dt><dd>Holidays, activities, Disney experiences, cruises and rail journeys.</dd></div>
          <div><dt>Travel for work</dt><dd>Corporate travel with BCD Travel, event management and private jet charters.</dd></div>
        </dl>
      </div>
      <div className="d7-faq" id="faq" aria-labelledby="d7-faq-title"><h3 id="d7-faq-title">Before you go</h3>
        {questions.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}
      </div>
    </section>

    <section className="d7-contact d7-shell" id="contact" aria-labelledby="d7-contact-title" tabIndex={-1}>
      <div><h2 id="d7-contact-title">Where are<br /><em>you headed?</em></h2><p>Tell us your dates, your people, and your idea of away.</p></div>
      <div className="d7-contact-actions">
        <a className="d7-contact-primary" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><SocialIcon network="whatsapp" />Plan with us on WhatsApp <Arrow /></a>
        <a href={`tel:${PHONE}`}><PhoneIcon />Call {PHONE_DISPLAY}<Arrow /></a>
        <a href={`mailto:${EMAIL}`}>{EMAIL}<Arrow /></a>
      </div>
    </section>
  </div>;
}

export function DesignSevenFooter() {
  const homePrefix = window.location.pathname === "/" ? "" : "/";
  return <footer className="d7-footer"><div className="d7-shell">
    <div className="d7-footer-grid"><div className="d7-footer-brand"><a href={`${homePrefix}#top`} aria-label="Jumbo Travel home"><img src={WHITE_LOGO} alt="Jumbo Travel" loading="lazy" width={400} height={116} /></a>
      <nav aria-label="Jumbo Travel social media">{SOCIAL_LINKS.filter(item => item.icon !== "whatsapp").map(({ name, icon, url }) => <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${name} (opens in a new tab)`}><SocialIcon network={icon} /></a>)}</nav></div>
      <div><h3>Visit us</h3><address>{ADDRESS.slice(0, 4).map(line => <span key={line}>{line}</span>)}</address><p>{BRANCHES.map(line => <span key={line}>{line}</span>)}</p></div>
      <div><h3>Opening hours</h3><p>{HOURS.map(line => <span key={line}>{line}</span>)}</p><a href={`${homePrefix}#faq`}>Questions before you go <Arrow /></a></div>
    </div>
    <div className="d7-footer-bottom"><span>© {new Date().getFullYear()} Jumbo Travel</span><a href="/privacy.html">Privacy &amp; website information</a></div>
  </div></footer>;
}
