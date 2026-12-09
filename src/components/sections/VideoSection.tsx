import { useEffect, useRef, useState } from "react";
import { Arrow, CloseIcon, InstagramIcon } from "../ui/Icon";
import { INSTAGRAM, INSTAGRAM_HANDLE } from "../../config/site";
import type { TravelFilm } from "../../types/travel";
import { UploadedStory } from "./UploadedStory";
import "../../styles/video.css";

export function VideoSection({ films, loading, loadError, instagramLoadError = false, compact = false }: {
  films: TravelFilm[];
  loading: boolean;
  loadError: string;
  instagramLoadError?: boolean;
  compact?: boolean;
}) {
  const [activePhoto, setActivePhoto] = useState<TravelFilm | null>(null);
  const [expandedVideoIds, setExpandedVideoIds] = useState<Record<string, boolean>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({
    canScroll: false,
    atStart: true,
    atEnd: true,
    progress: 0,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (activePhoto && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [activePhoto]);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) {
      setScrollState({ canScroll: false, atStart: true, atEnd: true, progress: 0 });
      return;
    }

    const measure = () => {
      const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
      const canScroll = maxScroll > 3;
      const left = element.scrollLeft;
      setScrollState({
        canScroll,
        atStart: left <= 4,
        atEnd: left >= maxScroll - 4,
        progress: canScroll ? Math.min(1, Math.max(0, left / maxScroll)) : 0,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", measure, { passive: true });

    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [films.length, loading, loadError]);

  function move(direction: number, instant = false) {
    const element = trackRef.current;
    if (!element) return;

    const first = element.children[0] as HTMLElement | undefined;
    const second = element.children[1] as HTMLElement | undefined;
    const step = first && second ? second.offsetLeft - first.offsetLeft : element.clientWidth;
    const maximum = element.scrollWidth - element.clientWidth;
    if (maximum <= 0) return;

    const next =
      direction > 0
        ? (scrollState.atEnd ? 0 : Math.min(maximum, element.scrollLeft + step))
        : (scrollState.atStart ? maximum : Math.max(0, element.scrollLeft - step));

    element.scrollTo({
      left: next,
      behavior: instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <section className="video-section" id="stories" aria-labelledby="stories-heading" tabIndex={-1}>
      <div className="shell">
        <div className="section-heading">
          <div>
            <h2 id="stories-heading">
              {compact ? "Travel, in motion." : <>A little travel<br /><em>inspiration. On repeat.</em></>}
            </h2>
          </div>
          {!compact && <p>
            Destination highlights, holiday ideas and more from Jumbo Travel.
            Follow the journey on Instagram.
          </p>}
        </div>

        <div className="social-row">
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
            <InstagramIcon /> {INSTAGRAM_HANDLE} <Arrow />
          </a>
        </div>
        {instagramLoadError && (
          <p className="video-feed-note" role="status">
            The latest Instagram reels are unavailable right now. Showing featured travel films instead.
          </p>
        )}

        {loadError && films.length === 0 ? (
          <div className="section-feedback dark" role="status">
            <p>{loadError}</p>
            <button type="button" className="button white" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : loading && films.length === 0 ? (
          <div className="video-grid video-loading-grid" role="status" aria-label="Loading travel stories">
            <span className="sr-only">Loading travel stories…</span>
            {[0, 1, 2].map((index) => (
              <div key={index} className="film-card film-skeleton" aria-hidden="true" />
            ))}
          </div>
        ) : films.length === 0 ? (
          <p role="status">No travel films are available right now.</p>
        ) : (
          <div className="video-carousel" role="region" aria-roledescription="carousel" aria-label="Travel stories">
            {scrollState.canScroll && (!compact || films.length > 1) && (
              <div className="slider-toolbar video-toolbar">
                {!compact && <span>{films.length} {films.length === 1 ? "story" : "stories"} to explore</span>}
                <div className="slider-controls">
                  {!compact && <div className="slider-progress" aria-hidden="true">
                    <span style={{ transform: `scaleX(${Math.max(0.25, scrollState.progress)})` }} />
                  </div>}
                  <div className="slider-buttons">
                    <button
                      type="button"
                      aria-label={scrollState.atStart ? "Go to last stories" : "Previous stories"}
                      onClick={() => move(-1)}
                    >
                      <Arrow direction="left" />
                    </button>
                    <button
                      type="button"
                      aria-label={scrollState.atEnd ? "Back to first stories" : "Next stories"}
                      onClick={() => move(1)}
                    >
                      <Arrow direction="right" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div
              className="video-grid"
              ref={trackRef}
              tabIndex={0}
              role="group"
              aria-label="Browse travel stories using the left and right arrow keys"
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  move(event.key === "ArrowRight" ? 1 : -1, true);
                }
              }}
            >
              {films.map((film) => (
                  <article className="film-card" key={film.id} aria-label={compact ? `${film.title}. ${film.location}` : `${film.title}. ${film.location}. ${film.subtitle}`}>
                    <div className="film-visual">
                      {film.src ? (
                        <>
                          <UploadedStory key={film.src} film={film} />
                          <div className={`film-shade ${expandedVideoIds[film.id] ? "is-expanded" : ""}`} aria-hidden="true" />
                          <div className={`film-overlay-title has-duration ${expandedVideoIds[film.id] ? "is-expanded" : ""}`}>
                            <span>{film.location}</span>
                            <h3>{film.title}</h3>
                            {film.subtitle && (
                              <>
                                <p className={expandedVideoIds[film.id] ? "" : "is-clamped"}>{film.subtitle}</p>
                                {film.subtitle.length > 48 && (
                                  <button
                                    type="button"
                                    className="film-expand-btn"
                                    aria-expanded={!!expandedVideoIds[film.id]}
                                    onClick={() =>
                                      setExpandedVideoIds((prev) => ({
                                        ...prev,
                                        [film.id]: !prev[film.id],
                                      }))
                                    }
                                  >
                                    {expandedVideoIds[film.id] ? "Show less" : "Read more"}
                                  </button>
                                )}
                              </>
                            )}
                            {film.instagramUrl && (
                              <a className="film-instagram-link" href={film.instagramUrl} target="_blank" rel="noopener noreferrer">
                                View reel on Instagram <Arrow />
                              </a>
                            )}
                          </div>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="film-photo-trigger"
                          aria-label={`View story: ${film.title}`}
                          onClick={() => setActivePhoto(film)}
                        >
                          <img src={film.poster} alt="" loading="lazy" />
                          <div className="film-shade" aria-hidden="true" />
                          <div className="film-overlay-title" aria-hidden="true">
                            <span>{film.location}</span>
                            <h3>{film.title}</h3>
                            {film.subtitle && <p className="is-clamped">{film.subtitle}</p>}
                          </div>
                        </button>
                      )}
                    </div>
                  </article>
              ))}
            </div>
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="story-dialog"
        aria-labelledby="story-dialog-title"
        onClose={() => setActivePhoto(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        {activePhoto && (
          <div className="story-dialog-inner">
            <button
              type="button"
              className="close-button"
              aria-label="Close story preview"
              autoFocus
              onClick={() => dialogRef.current?.close()}
            >
              <CloseIcon />
            </button>
            <img src={activePhoto.poster} alt={activePhoto.title} />
            <div className="story-dialog-copy">
              <span>{activePhoto.location}</span>
              <h3 id="story-dialog-title">{activePhoto.title}</h3>
              <p>{activePhoto.subtitle}</p>
              {activePhoto.instagramUrl && (
                <a className="film-instagram-link" href={activePhoto.instagramUrl} target="_blank" rel="noopener noreferrer">
                  View on Instagram <Arrow />
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
