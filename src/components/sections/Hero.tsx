import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import { Arrow, SocialIcon } from "../ui/Icon";
import { categories as defaultFilterList } from "../../data/packages";
import { experienceSlug } from "../../data/experiences";
import { CATEGORY_HERO_IMAGES, FALLBACK_CATEGORY_HERO_IMAGES } from "../../data/categoryHeroImages";
import { SOCIAL_LINKS } from "../../config/site";
import type { TravelPackage } from "../../types/travel";
import { MorphBackdrop, type MorphSlide } from "../ui/MorphBackdrop";
import { categoryHeroImage, sizedCategoryPhoto } from "../../utils/categoryHeroSelection";
import "../../styles/hero-explorer.css";
import "../../styles/hero-cascade.css";
import "../../styles/hero-eight.css";
import "../../styles/hero-nine.css";

const HERO_VARIANTS = ["2", "9"] as const;
export type HeroVariant = (typeof HERO_VARIANTS)[number];

type HeroProps = {
  categories?: string[];
  categoryImages?: Record<string, string>;
  packages?: TravelPackage[];
  onSelectCategory?: (category: string) => void;
  onVariantChange?: (variant: HeroVariant) => void;
};

type CategoryChapter = {
  id: string;
  badge: string;
  headingLead: string;
  headingLight: string;
  description: string;
  backdrop: string;
  thumb: string;
  title: string;
  subtitle: string;
  caption: string;
  category: string;
};

const STORAGE_KEY = "jumbo-hero-variant";

const CATEGORY_VISUALS: Record<string, Omit<CategoryChapter, "id" | "category" | "title">> = {
  "winter escapes": {
    badge: "Golden Horizons",
    headingLead: "Golden horizons,",
    headingLight: "everywhere you go.",
    description:
      "Handpicked mountain lodges, sunrise routes, and unhurried winter stays tailored with personal care in Kuwait.",
    ...CATEGORY_HERO_IMAGES["winter escapes"],
    subtitle: "Highland retreats",
    caption: "Crisp highland air, scenic mountain passes, and warm boutique stays arranged end to end.",
  },
  family: {
    badge: "Family Journeys",
    headingLead: "Fresh air,",
    headingLight: "shared together.",
    description:
      "Connected rooms, scenic rail passes, theme parks, and unhurried family itineraries planned cleanly from day one.",
    ...CATEGORY_HERO_IMAGES.family,
    subtitle: "Family & valleys",
    caption: "Relaxed schedules built around families, with direct flights, transfers, and handpicked stays.",
  },
  beach: {
    badge: "Sunny Escapes",
    headingLead: "Blue waters,",
    headingLight: "unhurried mornings.",
    description:
      "Turquoise coral reefs, quiet sandy islands, and coastal resorts shaped around families and couples.",
    ...CATEGORY_HERO_IMAGES.beach,
    subtitle: "Clear lagoons",
    caption: "Direct reef access, warm shallow bays, and sunlit beachfront villas shaped around your pace.",
  },
  "city breaks": {
    badge: "Sunlit Cities",
    headingLead: "Go somewhere",
    headingLight: "unforgettable.",
    description:
      "Walkable historic quarters, waterfront dining, and handpicked hotels across Europe, Türkiye, and beyond.",
    ...CATEGORY_HERO_IMAGES["city breaks"],
    subtitle: "Harbour & culture",
    caption: "Central stays close to neighbourhoods, galleries, and waterfront cafés at your own rhythm.",
  },
  cruises: {
    badge: "Days at Sea",
    headingLead: "Make the way",
    headingLight: "the destination.",
    description:
      "Wake up to new harbours and open horizons, with cabin selection, ports, and flights coordinated smoothly.",
    ...CATEGORY_HERO_IMAGES.cruises,
    subtitle: "Multi-stop voyages",
    caption: "Family cruise sailings and Mediterranean voyages with transfers and cabin planning handled.",
  },
};

function categoryImageFor(category: string, categoryImages: Record<string, string>): string | undefined {
  const key = category.trim().toLowerCase();
  return Object.entries(categoryImages).find(([name, image]) =>
    name.trim().toLowerCase() === key && image.trim().length > 0,
  )?.[1];
}

function buildCategoryChapters(
  categories: string[],
  packages: TravelPackage[],
  categoryImages: Record<string, string>,
): CategoryChapter[] {
  const activeNames = categories.filter((item) => item.trim() && item.trim().toLowerCase() !== "all");
  const list = activeNames.length ? activeNames : defaultFilterList.filter((item) => item !== "All");
  return list.map((categoryName, index) => {
    const key = categoryName.trim().toLowerCase();
    const preset = CATEGORY_VISUALS[key];
    const pkg = packages.find((item) => item.category.trim().toLowerCase() === key);
    const categoryImage = categoryImageFor(categoryName, categoryImages);
    const fallback = FALLBACK_CATEGORY_HERO_IMAGES[index % FALLBACK_CATEGORY_HERO_IMAGES.length];
    if (preset) {
      return {
        id: `cat-${experienceSlug(categoryName) || index}`,
        title: categoryName,
        category: categoryName,
        ...preset,
        ...(categoryImage ? { backdrop: categoryImage, thumb: categoryImage } : {}),
      };
    }
    return {
      id: `cat-${experienceSlug(categoryName) || index}`,
      badge: categoryName,
      headingLead: `${categoryName},`,
      headingLight: "tailored around you.",
      description:
        pkg?.description ||
        `Curated ${categoryName.toLowerCase()} journeys arranged from Kuwait with flights, stays, and personal support.`,
      backdrop: categoryImage || pkg?.image || fallback.backdrop,
      thumb: categoryImage || pkg?.image || fallback.thumb,
      title: categoryName,
      subtitle: pkg?.destination || "Curated holidays",
      caption:
        pkg?.description ||
        `Handpicked ${categoryName.toLowerCase()} itineraries planned to match your pace from Kuwait.`,
      category: categoryName,
    };
  });
}

export function readInitialVariant(): HeroVariant {
  if (typeof window === "undefined") return "9";
  const param = new URLSearchParams(window.location.search).get("hero");
  const requested = HERO_VARIANTS.find((id) => id === param);
  if (requested) return requested;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return HERO_VARIANTS.find((id) => id === saved) ?? "9";
  } catch {
    // Ignore restricted storage contexts.
  }
  return "9";
}

function ExplorerHero({ categories = [], categoryImages = {}, packages = [], onSelectCategory }: HeroProps) {
  const slides = useMemo(() => {
    const categoryChapters = buildCategoryChapters(categories, packages, categoryImages);
    return categoryChapters.map((chapter) => ({
      id: chapter.id,
      kicker: "Explore",
      title: chapter.title,
      region: chapter.subtitle,
      description: chapter.description,
      image: chapter.backdrop,
      mobileImage: chapter.thumb,
      cardLabel: chapter.title,
      category: chapter.category,
      cta: `Explore ${chapter.title.toLowerCase()}`,
    }));
  }, [categories, categoryImages, packages]);

  const morphSlides = useMemo<MorphSlide[]>(
    () =>
      slides.map((slide) => ({
        id: slide.id,
        image: slide.image,
        position: [0.5, 0.45],
      })),
    [slides],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndex((current) => (current >= slides.length ? 0 : current));
  }, [slides.length]);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, slides.length]);

  const active = slides[activeIndex] ?? slides[0];
  const visibleOffsets = slides.length >= 3 ? [0, 1, 2] : slides.map((_, idx) => idx);

  const moveBy = (delta: number) => {
    setActiveIndex((current) => (current + delta + slides.length) % slides.length);
  };

  return (
    <section
      className="hero hero-explorer"
      id="top"
      aria-labelledby="hero-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <MorphBackdrop
        className="hero-explorer__backdrops"
        slides={morphSlides}
        activeIndex={activeIndex}
      />

      <div className="hero-explorer__stage">
        <div className="hero-explorer__copy">
          <div key={active.id} className="hero-explorer__copy-inner">
            <p className="hero-explorer__kicker">{active.kicker}</p>
            <h1 id="hero-title">{active.title}</h1>
            <p className="hero-explorer__lead">{active.description}</p>
            <div className="hero-explorer__actions">
              <a
                className="hero-explorer__cta"
                href="#holidays"
                onClick={(event) => {
                  if (onSelectCategory) {
                    event.preventDefault();
                    onSelectCategory(active.category);
                  }
                }}
              >
                <span>{active.cta}</span>
                <Arrow direction="right" />
              </a>
            </div>
          </div>
        </div>

        <div className="hero-explorer__deck">
          <div className="hero-explorer__controls">
            <button
              className="hero-explorer__nav-btn"
              type="button"
              aria-label="Previous destination"
              onClick={() => moveBy(-1)}
            >
              <Arrow direction="left" />
            </button>
            <button
              className="hero-explorer__nav-btn"
              type="button"
              aria-label="Next destination"
              onClick={() => moveBy(1)}
            >
              <Arrow direction="right" />
            </button>
            <span className="hero-explorer__counter" aria-live="polite">
              {String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
          </div>

          <div className="hero-explorer__cards">
            {visibleOffsets.map((offset) => {
              const index = (activeIndex + offset) % slides.length;
              const slide = slides[index];
              const featured = offset === 0;
              return (
                <button
                  key={`${slide.id}-${offset}`}
                  type="button"
                  className={`hero-explorer__card${featured ? " is-featured" : ""}`}
                  aria-pressed={featured}
                  aria-label={`Preview ${slide.title}`}
                  onClick={() => setActiveIndex(index)}
                >
                  <img src={slide.mobileImage} alt="" />
                  <span className="hero-explorer__card-scrim" aria-hidden="true" />
                  <span className="hero-explorer__card-label">
                    {slide.cardLabel}
                    <small>{slide.region}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hero-explorer__socials" aria-label="Jumbo Travel channels">
          {SOCIAL_LINKS.map((item) => (
            <a
              key={item.name}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.name}
            >
              <SocialIcon network={item.icon} />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function CascadeHero({ categories = [], categoryImages = {}, packages = [], onSelectCategory, eight = false, nine = false }: HeroProps & { eight?: boolean; nine?: boolean }) {
  const chapters = useMemo(() => {
    const base = buildCategoryChapters(categories, packages, categoryImages);
    return eight ? base.map((chapter) => {
      const image = categoryHeroImage(chapter.category, packages, categoryImages);
      const winter = chapter.category.trim().toLowerCase() === "winter escapes";
      return { ...chapter, backdrop: image, thumb: sizedCategoryPhoto(image, 480),
        ...(winter ? { headingLead: "A little winter,", headingLight: "a different world." } : {}) };
    }) : base;
  }, [categories, categoryImages, packages, eight]);
  const morphSlides = useMemo<MorphSlide[]>(
    () =>
      chapters.map((chapter) => ({
        id: chapter.id,
        image: chapter.backdrop,
        position: [0.5, 0.42],
      })),
    [chapters],
  );
  const [carouselPosition, setCarouselPosition] = useState(0);
  const [paused, setPaused] = useState(false);
  const [deckStart, setDeckStart] = useState(0);
  const previousDeckStart = useRef(0);
  const [mobilePosition, setMobilePosition] = useState(chapters.length);
  const recenteringMobile = useRef(false);
  const [mobileDeck, setMobileDeck] = useState(() => nine && window.matchMedia("(max-width: 780px)").matches);
  useEffect(() => {
    if (!nine) return;
    const media = window.matchMedia("(max-width: 780px)");
    const update = () => setMobileDeck(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [nine]);
  const trackRef = useRef<HTMLDivElement>(null);
  const tileScrollBehavior = useRef<ScrollBehavior>("auto");
  const activeIndex = chapters.length ? carouselPosition : 0;

  function selectCascade(index: number) {
    if (nine && mobileDeck && chapters.length && index !== activeIndex) {
      const forward = (index - activeIndex + chapters.length) % chapters.length;
      const delta = forward <= chapters.length / 2 ? forward : forward - chapters.length;
      setMobilePosition(current => current + delta);
    }
    if (nine && !mobileDeck && chapters.length) {
      const track = trackRef.current;
      if (track) {
        const selectedTile = track.querySelector<HTMLElement>(".is-active");
        const smallTile = track.querySelector<HTMLElement>(".hero-cascade__tile:not(.is-active)");
        const style = getComputedStyle(track);
        const gap = parseFloat(style.columnGap) || 0;
        const available = track.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
        const largeWidth = selectedTile?.offsetWidth ?? available;
        const smallWidth = smallTile?.offsetWidth ?? largeWidth;
        setDeckStart(current => {
          let start = current % chapters.length;
          let position = (index - start + chapters.length) % chapters.length;
          while (position > 0 && position * (smallWidth + gap) + largeWidth > available + 1) {
            const moving = Math.min(2, position);
            start = (start + moving) % chapters.length;
            position -= moving;
          }
          return start;
        });
      }
    }
    setCarouselPosition(index);
  }


  useEffect(() => {
    if (!chapters.length) return;
    setDeckStart(current => current % chapters.length);
    setMobilePosition(current => chapters.length + (current % chapters.length));
    setCarouselPosition((current) => {
      return current >= chapters.length ? 0 : current;
    });
  }, [chapters.length, nine]);

  useEffect(() => {
    if (paused || !chapters.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (nine) tileScrollBehavior.current = "smooth";
      selectCascade((activeIndex + 1) % chapters.length);
    }, nine ? 3500 : 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, chapters.length, nine, deckStart]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (nine) {
      if (mobileDeck) return;
      track.scrollLeft = 0;
      const moved = previousDeckStart.current !== deckStart;
      previousDeckStart.current = deckStart;
      if (moved && tileScrollBehavior.current === "smooth" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (const tile of Array.from(track.children)) {
          tile.animate(
            [{ translate: "32px 0", opacity: .75 }, { translate: "0px 0", opacity: 1 }],
            { duration: 460, easing: "cubic-bezier(.23, 1, .32, 1)" },
          );
        }
      }
      return;
    }
    const activePosition = activeIndex;
    const activeTile = track?.children[activePosition] as HTMLElement | undefined;
    if (!track || !activeTile) return;
    const targetLeft = track.scrollLeft + activeTile.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const left = Math.max(0, Math.min(maxScroll, targetLeft));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left,
      behavior: reduceMotion ? "auto" : eight ? tileScrollBehavior.current : "smooth",
    });
  }, [activeIndex, carouselPosition, chapters.length, eight, nine, deckStart, mobileDeck]);

  useEffect(() => {
    if (!nine) return;
    const resize = () => {
      tileScrollBehavior.current = "auto";
      selectCascade(activeIndex);
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [nine, activeIndex, chapters.length, mobileDeck]);

  useLayoutEffect(() => {
    if (!nine || !mobileDeck) return;
    const track = trackRef.current;
    const tile = track?.querySelector<HTMLElement>(".is-active");
    if (!track || !tile) return;
    const instant = recenteringMobile.current || tileScrollBehavior.current !== "smooth" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = () => track.scrollLeft + tile.getBoundingClientRect().left - track.getBoundingClientRect().left + tile.getBoundingClientRect().width / 2 - track.clientWidth / 2;
    if (instant) {
      track.scrollLeft = target();
      if (!recenteringMobile.current && (mobilePosition < chapters.length || mobilePosition >= chapters.length * 2)) {
        track.classList.add("is-recentering");
        recenteringMobile.current = true;
        setMobilePosition(chapters.length + ((mobilePosition % chapters.length) + chapters.length) % chapters.length);
        return;
      }
      if (recenteringMobile.current) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          track.classList.remove("is-recentering");
          recenteringMobile.current = false;
        }));
      }
      return;
    }
    const from = track.scrollLeft;
    const started = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / 520);
      const eased = 1 - Math.pow(1 - progress, 3);
      // The destination follows the same card while its width interpolates.
      // One animation owns scroll position, with no delayed corrective scroll.
      track.scrollLeft = from + (target() - from) * eased;
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else if (mobilePosition < chapters.length || mobilePosition >= chapters.length * 2) {
        // Switch to the identical offscreen copy only after the slide settles.
        track.classList.add("is-recentering");
        recenteringMobile.current = true;
        setMobilePosition(chapters.length + ((mobilePosition % chapters.length) + chapters.length) % chapters.length);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [activeIndex, mobileDeck, mobilePosition, nine, chapters.length]);

  const visibleStart = deckStart;
  const active = chapters[activeIndex] ?? chapters[0];

  const handleExplore = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onSelectCategory) {
      event.preventDefault();
      onSelectCategory(active.category);
    }
  };

  return (
    <section
      className={`hero hero-cascade${eight ? " hero-eight" : ""}${nine ? " hero-nine" : ""}`}
      id="top"
      aria-labelledby="hero-title"
      onMouseEnter={() => { if (!nine) setPaused(true); }}
      onMouseLeave={() => { if (!nine) setPaused(false); }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      {eight && !nine ? (
        <div className="hero-cascade__backdrops" aria-hidden="true">
          <img className="hero-eight__photo" src={active.backdrop} alt="" fetchPriority="high" onError={(event) => {
            if (!event.currentTarget.src.endsWith("/images/hero/coastal-journey.webp")) {
              event.currentTarget.src = "/images/hero/coastal-journey.webp";
            }
          }} />
        </div>
      ) : (
        <MorphBackdrop className="hero-cascade__backdrops" slides={morphSlides} activeIndex={activeIndex} />
      )}

      <div className="hero-cascade__overlay">
        <div className="hero-cascade__center">
          <span className="hero-cascade__eyebrow">{active.badge}</span>
          <h1 id="hero-title" key={active.id}>
            {active.headingLead}
            <span>{active.headingLight}</span>
          </h1>
          <p key={`${active.id}-lead`} className="hero-cascade__lead">
            {eight ? "Your holiday, planned with personal care by our Kuwait team." : active.description}
          </p>
          <a className="hero-cascade__cta" href="#holidays" onClick={handleExplore}>
            <span>Explore {active.category.toLowerCase()}</span>
            <span className="hero-cascade__cta-badge" aria-hidden="true">
              <Arrow />
            </span>
          </a>
        </div>

        <div className="hero-cascade__lower">
          <div className="hero-cascade__glass">
            <div className="hero-cascade__trust">
              <div className="hero-cascade__avatars" aria-hidden="true">
                <img className="hero-cascade__avatar" src={chapters[0]?.thumb || "/images/hero/coastal-journey-960.webp"} alt="" />
                <img className="hero-cascade__avatar" src={chapters[1]?.thumb || "/images/hero/alpine-valley-960.webp"} alt="" />
                <img className="hero-cascade__avatar" src={chapters[2]?.thumb || "/images/hero/aerial-island-960.webp"} alt="" />
                <span className="hero-cascade__avatar-badge">70s</span>
              </div>
              <span className="hero-cascade__trust-text">Kuwait · Since 1970s</span>
            </div>

            <p>
              {eight ? "Discover a holiday shaped around the way you want to travel." : "Travel through sunlit coastlines, mountain peaks, and tailored stays shaped around you in Kuwait."}
            </p>

            <a className="hero-cascade__glass-actions" href="#holidays" onClick={handleExplore}>
              <span className="hero-cascade__pill-btn">{eight ? "View holidays" : "Book now"}</span>
              <span className="hero-cascade__circle-btn" aria-hidden="true">
                <Arrow />
              </span>
            </a>
          </div>

          <div ref={trackRef} className="hero-cascade__track" role="group" aria-label="Holiday categories"
            onMouseEnter={() => { if (nine) setPaused(true); }}
            onMouseLeave={() => { if (nine) setPaused(false); }}>
            {(nine && mobileDeck ? [...chapters, ...chapters, ...chapters] : nine ? [...chapters.slice(visibleStart), ...chapters.slice(0, visibleStart)] : chapters).map((chapter, position) => {
              const index = chapters.indexOf(chapter);
              const isActive = nine && mobileDeck ? position === mobilePosition : index === activeIndex;
              return (
                <button
                  key={mobileDeck ? `${chapter.id}-${position}` : chapter.id}
                  type="button"
                  className={`hero-cascade__tile${isActive ? " is-active" : ""}`}
                  aria-pressed={isActive}
                  aria-label={`Select ${chapter.title}`}
                  tabIndex={nine ? (isActive ? 0 : -1) : undefined}
                  onKeyDown={(event) => {
                    if (!nine || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                    event.preventDefault();
                    tileScrollBehavior.current = "auto";
                    const next = event.key === "Home" ? 0 : event.key === "End" ? chapters.length - 1
                      : (activeIndex + (event.key === "ArrowRight" ? 1 : -1) + chapters.length) % chapters.length;
                    selectCascade(next);
                    requestAnimationFrame(() => {
                      trackRef.current?.querySelector<HTMLButtonElement>(".is-active")?.focus({ preventScroll: true });
                    });
                  }}
                  onClick={(event) => {
                    if (eight) tileScrollBehavior.current = event.detail > 0 ? "smooth" : "auto";
                    selectCascade(index);
                  }}
                >
                  <span className="hero-cascade__tile-media">
                    <img src={chapter.thumb} alt="" />
                    {!isActive && (
                      <>
                        <span className="hero-cascade__tile-scrim" aria-hidden="true" />
                        <span className="hero-cascade__tile-label">{chapter.title}</span>
                      </>
                    )}
                  </span>
                  {isActive && (
                    <span className="hero-cascade__tile-caption">
                      <strong>{chapter.title}</strong>
                      <span>{chapter.caption}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Hero({ categories = [], categoryImages = {}, packages = [], onSelectCategory, onVariantChange }: HeroProps) {
  const [variant, setVariant] = useState<HeroVariant>(readInitialVariant);
  const switcherRef = useRef<HTMLDivElement>(null);
  const switcherBehavior = useRef<ScrollBehavior>("auto");

  useEffect(() => {
    const switcher = switcherRef.current;
    const activeButton = switcher?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!switcher || !activeButton || !activeButton.offsetWidth || switcher.scrollWidth <= switcher.clientWidth) return;

    const switcherBounds = switcher.getBoundingClientRect();
    const buttonBounds = activeButton.getBoundingClientRect();
    const left = buttonBounds.left - switcherBounds.left;
    const right = buttonBounds.right - switcherBounds.right;
    const delta = left < 0 ? left : Math.max(0, right);
    if (delta) switcher.scrollTo({ left: switcher.scrollLeft + delta, behavior: switcherBehavior.current });
  }, [variant]);

  useEffect(() => {
    onVariantChange?.(variant);
  }, [onVariantChange, variant]);

  function chooseVariant(next: HeroVariant, pointer = false) {
    switcherBehavior.current = pointer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto";
    setVariant(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore restricted storage contexts.
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("hero", next);
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // Ignore restricted history contexts.
    }
  }

  return (
    <>
      {variant === "2" ? (
        <ExplorerHero categories={categories} categoryImages={categoryImages} packages={packages} onSelectCategory={onSelectCategory} />
      ) : (
        <CascadeHero categories={categories} categoryImages={categoryImages} packages={packages} onSelectCategory={onSelectCategory} eight nine />
      )}

      <div ref={switcherRef} className="hero-switcher" role="group" aria-label="Hero style selector">
        {HERO_VARIANTS.map((id) => (
          <button
            key={id}
            type="button"
            className="hero-switcher__btn"
            aria-pressed={variant === id}
            onClick={(event) => chooseVariant(id, event.detail > 0)}
          >
            Design {id}
          </button>
        ))}
        <select
          className="hero-switcher__select"
          aria-label="Hero design"
          value={variant}
          onChange={(event) => {
            const next = HERO_VARIANTS.find((id) => id === event.target.value);
            if (next) chooseVariant(next);
          }}
        >
          {HERO_VARIANTS.map((id) => <option key={id} value={id}>Design {id}</option>)}
        </select>
      </div>
    </>
  );
}
