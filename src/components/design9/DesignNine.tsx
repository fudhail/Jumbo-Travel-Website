import { useRef, useState } from "react";
import { EMAIL, PHONE, PHONE_DISPLAY, WHATSAPP } from "../../config/site";
import type { TravelDestination, TravelFilm, TravelPackage } from "../../types/travel";
import { designSevenPhoto } from "../../utils/categoryHeroSelection";
import { questions } from "../../data/faq";
import { PackagesSection } from "../sections/PackagesSection";
import { VideoSection } from "../sections/VideoSection";
import { LoadingCards } from "../ui/LoadingCards";
import { Arrow, SocialIcon } from "../ui/Icon";
import { EnquiryForm } from "../packages/EnquiryForm";
import "../../styles/design-nine.css";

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

const generalEnquiry: TravelPackage = {
  id: "general-enquiry", title: "General travel enquiry", destination: "To be decided",
  category: "General", duration: "Flexible", image: "", badge: "", description: "", context: "",
};

export function DesignNine({ packages, destinations, films, categories, category, setCategory, onSelect, loading, loadError, instagramLoadError }: Props) {
  const [activePlace, setActivePlace] = useState(2);
  const [destinationDrag, setDestinationDrag] = useState(0);
  const destinationTouch = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const suppressDestinationClick = useRef(false);
  const filtered = category === "All" ? packages : packages.filter(item => item.category === category);
  const packagesById = new Map(packages.map(item => [item.id, item]));
  const places = destinations.flatMap(destination => {
    const item = packagesById.get(destination.packageId);
    return item ? [{ destination, item }] : [];
  });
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
      <PackagesSection
        filtered={filtered} category={category} setCategory={setCategory} onSelect={onSelect}
        loadError={loadError} loading={loading} categories={categories}
      />
      {destinationsSection}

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

      <section className="d8-shell contact-panel" id="contact" aria-labelledby="d8-contact-title" tabIndex={-1}>
        <div className="contact-panel-intro">
          <picture className="contact-panel-photo">
            <source media="(max-width: 760px)" srcSet="/images/hero/aerial-island-960.webp" />
            <img src="/images/hero/aerial-island.webp" alt="" loading="lazy" decoding="async" />
          </picture>
          <h2 id="d8-contact-title">Where would you <span className="d8-light">like to go?</span></h2>
          <p>Our Kuwait travel team can help with holidays, flights, visas and insurance.</p>
          <div className="contact-panel-links">
            <a href={`tel:${PHONE}`}><span>Call us</span><strong>{PHONE_DISPLAY}</strong></a>
            <a href={`mailto:${EMAIL}`}><span>Email us</span><strong>{EMAIL}</strong></a>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"><SocialIcon network="whatsapp" /> Chat on WhatsApp <Arrow /></a>
          </div>
        </div>
        <div className="general-enquiry" id="general-enquiry" aria-labelledby="general-enquiry-title">
          <h3 id="general-enquiry-title">Send an enquiry</h3>
          <p>Tell us what you have in mind.</p>
          <EnquiryForm item={generalEnquiry} />
        </div>
      </section>
    </div>
  );
}

