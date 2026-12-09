import { useRef, useState } from "react";
import { ADDRESS, BRANCHES, EMAIL, HOURS, LOGO, PHONE, PHONE_DISPLAY, SOCIAL_LINKS, WHATSAPP } from "../../config/site";
import { experienceSlug } from "../../data/experiences";
import { destinations as defaultDestinations } from "../../data/destinations";
import type { TravelDestination, TravelFilm, TravelPackage } from "../../types/travel";
import { designSevenPhoto } from "../../utils/categoryHeroSelection";
import { questions } from "../sections/FaqSection";
import { PackagesSection } from "../sections/PackagesSection";
import { VideoSection } from "../sections/VideoSection";
import { LoadingCards } from "../ui/LoadingCards";
import { Arrow, SocialIcon } from "../ui/Icon";
import "../../styles/design-eight.css";

type Props = {
  useDesign6Packages?: boolean;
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

export function DesignEight({ useDesign6Packages = false, packages, destinations, films, categories, category, setCategory, onSelect, loading, loadError, instagramLoadError }: Props) {
  const [holidayLimit, setHolidayLimit] = useState({ category: "", count: 5 });
  const [activePlace, setActivePlace] = useState(2);
  const [destinationDrag, setDestinationDrag] = useState(0);
  const destinationTouch = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const suppressDestinationClick = useRef(false);
  const filtered = category === "All" ? packages : packages.filter(item => item.category === category);
  const [featured, ...otherPackages] = filtered;
  const count = holidayLimit.category === category ? holidayLimit.count : 5;
  const packagesById = new Map(packages.map(item => [item.id, item]));
  const matchesPlace = (destination: TravelDestination, item: TravelPackage) => {
    const place = `${destination.name} ${destination.country}`.toLowerCase();
    const location = item.destination.toLowerCase();
    const aliases: Record<string, string[]> = {
      georgia: ["georgia", "caucasus"], "sri lanka": ["sri lanka"], france: ["france", "paris"],
      greece: ["greece", "greek", "santorini"], singapore: ["singapore"],
      "t?rkiye": ["t?rkiye", "turkey", "istanbul"], turkey: ["t?rkiye", "turkey", "istanbul"],
    };
    const names = aliases[location] ?? Object.entries(aliases).find(([name]) => location.includes(name))?.[1];
    return !names || names.some(name => place.includes(name));
  };
  const places = destinations.flatMap(destination => {
    const item = packagesById.get(destination.packageId);
    return item && matchesPlace(destination, item) ? [{ destination, item }] : [];
  });
  if (places.length < 6) {
    const seen = new Set(places.map(p => p.destination.id));
    for (const fallback of defaultDestinations) {
      if (seen.has(fallback.id)) continue;
      const item = packagesById.get(fallback.packageId);
      if (item && matchesPlace(fallback, item)) {
        places.push({ destination: fallback, item });
        seen.add(fallback.id);
      }
    }
  }
  const safeActivePlace = places.length > 0 ? Math.min(activePlace, places.length - 1) : 0;

  const destinationsSection = (
    <section className="d8-section d8-destinations-section" id="destinations" aria-labelledby="d8-destinations-title" tabIndex={-1}>
        <header className="d8-dest-header">
          <h2 id="d8-destinations-title" className="d8-dest-title">
            Somewhere <span className="d8-dest-title-muted">you’ll love</span>
          </h2>
          <p className="d8-dest-subtitle">From mountain escapes to island stays and city breaks, crafted around your pace.</p>
        </header>
        {loading ? <LoadingCards kind="packages" /> : loadError || places.length === 0 ? (
          <div className="d8-status">
            <p role="status">{loadError ? "Destinations are unavailable right now." : "Have somewhere in mind?"}</p>
            <a className="d8-text-action" href="#contact">Talk to our team <Arrow /></a>
          </div>
        ) : (
          <div className="d8-dest-carousel">
            <div className="d8-dest-viewport"
              onPointerDown={event => {
                if (event.pointerType !== "mouse" || event.button !== 0) return;
                suppressDestinationClick.current = false;
                destinationTouch.current = { x: event.clientX, y: event.clientY, dragging: false };
              }}
              onPointerMove={event => {
                if (event.pointerType !== "mouse" || event.buttons !== 1) return;
                const start = destinationTouch.current;
                if (!start) return;
                const dx = event.clientX - start.x;
                if (Math.abs(dx) > 6 || start.dragging) {
                  start.dragging = true;
                  suppressDestinationClick.current = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setDestinationDrag(Math.max(-246, Math.min(246, dx)));
                }
              }}
              onPointerUp={event => {
                if (event.pointerType !== "mouse") return;
                const start = destinationTouch.current;
                if (start?.dragging) {
                  const dx = event.clientX - start.x;
                  if (Math.abs(dx) >= 40) setActivePlace(current => (current + (dx < 0 ? 1 : -1) + places.length) % places.length);
                }
                destinationTouch.current = null;
                setDestinationDrag(0);
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onPointerCancel={() => { destinationTouch.current = null; setDestinationDrag(0); }}
              onDragStart={event => event.preventDefault()}
              onTouchStart={event => {
                suppressDestinationClick.current = false;
                const touch = event.touches[0];
                destinationTouch.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, dragging: false } : null;
              }}
              onTouchMove={event => {
                const start = destinationTouch.current;
                if (!start || event.touches.length !== 1) return;
                const dx = event.touches[0].clientX - start.x;
                const dy = event.touches[0].clientY - start.y;
                if (!start.dragging && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
                  destinationTouch.current = null;
                  return;
                }
                if (Math.abs(dx) > 8 || start.dragging) {
                  start.dragging = true;
                  suppressDestinationClick.current = true;
                  setDestinationDrag(Math.max(-246, Math.min(246, dx)));
                }
              }}
              onTouchEnd={event => {
                const start = destinationTouch.current;
                if (start?.dragging) {
                  const dx = event.changedTouches[0].clientX - start.x;
                  if (Math.abs(dx) >= 40) setActivePlace(current => (current + (dx < 0 ? 1 : -1) + places.length) % places.length);
                }
                destinationTouch.current = null;
                setDestinationDrag(0);
              }}
              onTouchCancel={() => { destinationTouch.current = null; setDestinationDrag(0); }}
              onClickCapture={event => {
                if (suppressDestinationClick.current) { event.preventDefault(); event.stopPropagation(); suppressDestinationClick.current = false; }
              }}>
              <div
                className="d8-dest-track"
                style={{ transform: `translate3d(calc(50% - 115px - ${places.length + safeActivePlace} * 246px + ${destinationDrag}px), 0, 0)`, transition: destinationDrag ? "none" : undefined }}
              >
                {[...places, ...places, ...places].map(({ destination, item }, rawIndex) => {
                  const index = rawIndex % places.length;
                  const isActive = rawIndex === places.length + safeActivePlace;
                  return (
                    <article
                      key={`${destination.id}-${rawIndex}`}
                      className={`d8-dest-card${isActive ? " is-active" : ""}`}
                    >
                      <button
                        type="button"
                        className="d8-dest-photo-btn"
                        onClick={() => {
                          if (isActive) onSelect(item);
                          else setActivePlace(index);
                        }}
                        aria-label={isActive ? `View holiday details for ${destination.name}` : `Focus ${destination.name}`}
                      >
                        <img src={designSevenPhoto(destination.image)} alt={destination.name} loading="eager" decoding="async" />
                      </button>
                      {isActive && (
                        <div className="d8-dest-active-meta">
                          <div className="d8-dest-active-copy">
                            <h3>{destination.name}</h3>
                            <p>{destination.description}</p>
                          </div>
                          <button
                            type="button"
                            className="d8-dest-open-btn"
                            onClick={() => onSelect(item)}
                            aria-label={`Explore ${destination.name}`}
                          >
                            <Arrow />
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
            <div className="d8-dest-controls" role="group" aria-label="Destinations carousel controls">
              <button
                type="button"
                className="d8-dest-nav-btn"
                onClick={() => setActivePlace(prev => (prev - 1 + places.length) % places.length)}
                aria-label="Previous destination"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="d8-dest-progress" aria-hidden="true">
                <span
                  className="d8-dest-progress-fill"
                  style={{ width: `${((safeActivePlace + 1) / places.length) * 100}%` }}
                />
              </div>
              <button
                type="button"
                className="d8-dest-nav-btn"
                onClick={() => setActivePlace(prev => (prev + 1) % places.length)}
                aria-label="Next destination"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </section>
  );

  return (
    <div className="d8-content">
      {!useDesign6Packages && destinationsSection}

      {useDesign6Packages ? (
        <>
          <PackagesSection
            filtered={filtered}
            category={category}
            setCategory={setCategory}
            onSelect={onSelect}
            loadError={loadError}
            loading={loading}
            categories={categories}
          />
          {destinationsSection}
        </>
      ) : (
      <section className="d8-section d8-holidays" id="holidays" aria-labelledby="d8-holidays-title" tabIndex={-1}>
        <div className="d8-shell">
          <header className="d8-heading">
            <h2 id="d8-holidays-title"><strong>Holidays</strong> <span className="d8-light">to make your own</span></h2>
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
          {loading ? <LoadingCards kind="packages" /> : loadError || !featured ? (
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
      )}

      <VideoSection films={films} loading={loading && films.length === 0} loadError={loadError} instagramLoadError={instagramLoadError} />


      <section className="d8-section d8-planning" id="about" aria-labelledby="d8-about-title" tabIndex={-1}>
        <div className="d8-shell d8-planning-grid">
          <picture className="d8-planning-photo">
            <source media="(max-width: 760px)" srcSet="/images/hero/coastal-journey-960.webp" />
            <img src="/images/hero/coastal-journey.webp" alt="" loading="eager" decoding="async" />
          </picture>
          <div className="d8-planning-copy">
            <h2 id="d8-about-title"><strong>Plan your trip</strong> <span className="d8-light">with Jumbo Travel</span></h2>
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
            <h2 id="d8-faq-title"><strong>Before</strong> <span className="d8-light">you go</span></h2>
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
          <h2 id="d8-contact-title"><strong>Where would you</strong> <span className="d8-light">like to go?</span></h2>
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
