import { useEffect, useMemo, useRef, useState } from "react";
import { Arrow, ArrowDownIcon, CompassIcon, GlobeIcon, MapPinIcon, PlaneIcon, PlayIcon, SocialIcon } from "../ui/Icon";
import { categories as defaultFilterList } from "../../data/packages";
import { experienceSlug } from "../../data/experiences";
import { images } from "../../data/images";
import { SOCIAL_LINKS } from "../../config/site";
import type { TravelPackage } from "../../types/travel";
import { MorphBackdrop, type MorphSlide } from "../ui/MorphBackdrop";
import "../../styles/hero-refresh.css";
import "../../styles/hero-explorer.css";
import "../../styles/hero-horizon.css";
import "../../styles/hero-vista.css";
import "../../styles/hero-summit.css";
import "../../styles/hero-cascade.css";

type HeroVariant = "1" | "2" | "3" | "4" | "5" | "6";

type HeroProps = {
  categories?: string[];
  categoryImages?: Record<string, string>;
  packages?: TravelPackage[];
  onSelectCategory?: (category: string) => void;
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

const sizedImage = (src: string, width: number) => {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  return url.href;
};

const horizonChapters = [
  {
    id: "island",
    badge: "Jumbo Travel · Kuwait",
    headingLine1: "Go further to find",
    headingHighlight: "brighter coastlines",
    asideTitle: "Tailored travel",
    asideDetail: "From Kuwait, since the early 1970s.",
    image: "/images/hero/aerial-island.webp",
    tileTitle: "Island Escapes",
    tileBody: "White-sand reefs, turquoise bays, and sunlit stays tailored around your schedule.",
    category: "Beach",
    icon: <CompassIcon />,
  },
  {
    id: "alpine",
    badge: "Handpicked Routes",
    headingLine1: "Every detail planned for",
    headingHighlight: "unhurried journeys",
    asideTitle: "Beyond the map",
    asideDetail: "Alpine valleys, rail & lakes.",
    image: "/images/hero/alpine-valley.webp",
    tileTitle: "Alpine & Rail",
    tileBody: "Mountain passes, emerald lakes, and family-friendly routes without the stress.",
    category: "Family",
    icon: <GlobeIcon />,
  },
  {
    id: "sunrise",
    badge: "Voyages & Skies",
    headingLine1: "Awaken every morning",
    headingHighlight: "somewhere unforgettable",
    asideTitle: "Curated escapes",
    asideDetail: "Cruises, peaks & cities.",
    image: "/images/hero/sunrise-ridge.webp",
    tileTitle: "Sunrise & Seas",
    tileBody: "Above the clouds or out on open water — crafted to feel effortless from day one.",
    category: "Cruises",
    icon: <PlaneIcon />,
  },
] as const;

const vistaChapters = [
  {
    id: "vista-island",
    pill: "Brighter horizons",
    titleLine1: "Travel Beyond",
    titleHighlight: "the Everyday.",
    description:
      "Lagoon afternoons, mountain air, and thoughtful stays arranged around how you actually love to travel.",
    backdrop: "/images/hero/aerial-island.webp",
    portalImage: "/images/hero/coastal-journey-960.webp",
    thumbImage: "/images/hero/aerial-island-960.webp",
    location: "Mediterranean & Tropics",
    portalTitle: "Sunlit Coasts",
    portalSub: "Beach & island escapes",
    thumbTitle: "Island Lagoons",
    thumbSub: "Turquoise bays & sun",
    category: "Beach",
  },
  {
    id: "vista-alpine",
    pill: "Mountains & Lakes",
    titleLine1: "Fresh Air",
    titleHighlight: "Farther Afield.",
    description:
      "Clear glacial waters, wildflower peaks, and scenic rail links across Europe’s most iconic valleys.",
    backdrop: "/images/hero/alpine-valley.webp",
    portalImage: sizedImage(images.switzerland, 960),
    thumbImage: "/images/hero/alpine-valley-960.webp",
    location: "Alpine Peaks",
    portalTitle: "Valley Overlook",
    portalSub: "Lakes & scenic rail",
    thumbTitle: "Alpine Valleys",
    thumbSub: "Peaks & green trails",
    category: "Family",
  },
  {
    id: "vista-sunrise",
    pill: "Golden Horizons",
    titleLine1: "Start Where",
    titleHighlight: "the Day Begins.",
    description:
      "Volcanic lookouts above sea clouds, warm coastal sunrises, and custom itineraries shaped by specialists.",
    backdrop: "/images/hero/sunrise-ridge.webp",
    portalImage: "/images/hero/sunrise-ridge-960.webp",
    thumbImage: "/images/hero/sunrise-ridge-960.webp",
    location: "Highland Lookouts",
    portalTitle: "Sunrise Peaks",
    portalSub: "Winter & hill escapes",
    thumbTitle: "Sunrise Ridges",
    thumbSub: "Cloud seas & hikes",
    category: "Winter escapes",
  },
  {
    id: "vista-cruise",
    pill: "Days at Sea",
    titleLine1: "Make the Way",
    titleHighlight: "the Destination.",
    description:
      "Wake up to new skylines from coastal harbours and reef waters with every transfer handled quietly.",
    backdrop: sizedImage(images.santorini, 1800),
    portalImage: sizedImage(images.maldives, 960),
    thumbImage: "/images/hero/coastal-journey-960.webp",
    location: "Aegean & Beyond",
    portalTitle: "Blue Horizons",
    portalSub: "Cruises & city coasts",
    thumbTitle: "Cruises & Ports",
    thumbSub: "Multi-stop voyages",
    category: "Cruises",
  },
] as const;

const CATEGORY_VISUALS: Record<string, Omit<CategoryChapter, "id" | "category" | "title">> = {
  "winter escapes": {
    badge: "Golden Horizons",
    headingLead: "Golden horizons,",
    headingLight: "everywhere you go.",
    description:
      "Handpicked mountain lodges, sunrise routes, and unhurried winter stays tailored with personal care in Kuwait.",
    backdrop: "/images/hero/sunrise-ridge.webp",
    thumb: "/images/hero/sunrise-ridge-960.webp",
    subtitle: "Highland retreats",
    caption: "Crisp highland air, scenic mountain passes, and warm boutique stays arranged end to end.",
  },
  family: {
    badge: "Family Journeys",
    headingLead: "Fresh air,",
    headingLight: "shared together.",
    description:
      "Connected rooms, scenic rail passes, theme parks, and unhurried family itineraries planned cleanly from day one.",
    backdrop: "/images/hero/alpine-valley.webp",
    thumb: "/images/hero/alpine-valley-960.webp",
    subtitle: "Family & valleys",
    caption: "Relaxed schedules built around families, with direct flights, transfers, and handpicked stays.",
  },
  beach: {
    badge: "Sunny Escapes",
    headingLead: "Blue waters,",
    headingLight: "unhurried mornings.",
    description:
      "Turquoise coral reefs, quiet sandy islands, and coastal resorts shaped around families and couples.",
    backdrop: "/images/hero/aerial-island.webp",
    thumb: "/images/hero/aerial-island-960.webp",
    subtitle: "Clear lagoons",
    caption: "Direct reef access, warm shallow bays, and sunlit beachfront villas shaped around your pace.",
  },
  "city breaks": {
    badge: "Sunlit Cities",
    headingLead: "Go somewhere",
    headingLight: "unforgettable.",
    description:
      "Walkable historic quarters, waterfront dining, and handpicked hotels across Europe, Türkiye, and beyond.",
    backdrop: "/images/hero/coastal-journey.webp",
    thumb: "/images/hero/coastal-journey-960.webp",
    subtitle: "Harbour & culture",
    caption: "Central stays close to neighbourhoods, galleries, and waterfront cafés at your own rhythm.",
  },
  cruises: {
    badge: "Days at Sea",
    headingLead: "Make the way",
    headingLight: "the destination.",
    description:
      "Wake up to new harbours and open horizons, with cabin selection, ports, and flights coordinated smoothly.",
    backdrop: sizedImage(images.santorini, 1800),
    thumb: sizedImage(images.cruise, 960),
    subtitle: "Multi-stop voyages",
    caption: "Family cruise sailings and Mediterranean voyages with transfers and cabin planning handled.",
  },
};

const FALLBACK_BACKDROPS = [
  { backdrop: "/images/hero/aerial-island.webp", thumb: "/images/hero/aerial-island-960.webp" },
  { backdrop: "/images/hero/alpine-valley.webp", thumb: "/images/hero/alpine-valley-960.webp" },
  { backdrop: "/images/hero/sunrise-ridge.webp", thumb: "/images/hero/sunrise-ridge-960.webp" },
  { backdrop: "/images/hero/coastal-journey.webp", thumb: "/images/hero/coastal-journey-960.webp" },
];

function categoryImageFor(category: string, categoryImages: Record<string, string>): string | undefined {
  const key = category.trim().toLowerCase();
  return Object.entries(categoryImages).find(([name, image]) =>
    name.trim().toLowerCase() === key && image.trim().length > 0,
  )?.[1];
}

function firstCategoryImage(categories: string[], categoryImages: Record<string, string>): string | undefined {
  return categories.map((category) => categoryImageFor(category, categoryImages)).find(Boolean);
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
    const fallback = FALLBACK_BACKDROPS[index % FALLBACK_BACKDROPS.length];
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

function readInitialVariant(): HeroVariant {
  if (typeof window === "undefined") return "6";
  const param = new URLSearchParams(window.location.search).get("hero");
  if (param === "1" || param === "2" || param === "3" || param === "4" || param === "5" || param === "6") return param;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "1" || saved === "2" || saved === "3" || saved === "4" || saved === "5" || saved === "6") return saved;
  } catch {
    // Ignore restricted storage contexts.
  }
  return "6";
}

function CoastalHero({ categories = [], categoryImages = {} }: HeroProps) {
  const customImage = firstCategoryImage(categories, categoryImages);
  return (
    <section className="hero hero-refresh" id="top" aria-labelledby="hero-title">
      <div className="hero-refresh__scene">
        <img
          className="hero-refresh__photo"
          src={customImage || "/images/hero/coastal-journey.webp"}
          srcSet={customImage ? undefined : "/images/hero/coastal-journey-960.webp 960w, /images/hero/coastal-journey.webp 1536w"}
          sizes="(max-width: 600px) calc(100vw - 24px), calc(100vw - 64px)"
          alt={customImage ? "" : "A traveller looking out over a sunlit turquoise coast"}
          fetchPriority="high"
          width={1536}
          height={1024}
        />
      </div>

      <div className="hero-refresh__layout">
        <div className="hero-refresh__copy">
          <h1 id="hero-title">
            Go somewhere
            <br />
            <span>that stays with you.</span>
          </h1>
          <p className="hero-refresh__lead">
            Tailor-made holidays from Kuwait, at your pace.
          </p>
          <a className="hero-refresh__primary" href="#holidays">
            Find your next escape <Arrow />
          </a>
        </div>
      </div>

      <a className="hero-refresh__inspiration" href="#films">
        <span className="hero-refresh__play" aria-hidden="true">
          <PlayIcon />
        </span>
        <span>Travel films</span>
        <Arrow />
      </a>
    </section>
  );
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

function HorizonHero({ categoryImages = {} }: HeroProps) {
  const chapters = useMemo(
    () => horizonChapters.map((chapter) => ({
      ...chapter,
      image: categoryImageFor(chapter.category, categoryImages) || chapter.image,
    })),
    [categoryImages],
  );
  const morphSlides = useMemo<MorphSlide[]>(
    () => chapters.map((chapter) => ({
      id: chapter.id,
      image: chapter.image,
      position: [0.65, 0.42],
    })),
    [chapters],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % chapters.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, chapters.length]);

  const active = chapters[activeIndex];

  return (
    <section
      className="hero hero-horizon"
      id="top"
      aria-labelledby="hero-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <div className="hero-horizon__frame">
        <MorphBackdrop
          className="hero-horizon__backdrops"
          slides={morphSlides}
          activeIndex={activeIndex}
        />

        <div className="hero-horizon__content">
          <div className="hero-horizon__copy">
            <div key={active.id} className="hero-horizon__copy-inner">
              <span className="hero-horizon__pill">{active.badge}</span>
              <h1 id="hero-title">
                {active.headingLine1}
                <br />
                <strong>{active.headingHighlight}</strong>
              </h1>
              <div className="hero-horizon__actions">
                <a className="hero-horizon__cta" href="#holidays">
                  <span>Explore journeys</span>
                  <Arrow />
                </a>
              </div>
            </div>
          </div>

          <p className="hero-horizon__aside">
            <strong>{active.asideTitle}</strong>
            <span>{active.asideDetail}</span>
          </p>
        </div>

        <div className="hero-horizon__cutout">
          <div className="hero-horizon__tiles">
            {chapters.map((chapter, index) => {
              const isActive = index === activeIndex;
              return (
                <div
                  key={chapter.id}
                  className={`hero-horizon__tile${isActive ? " is-active" : ""}`}
                >
                  <button
                    type="button"
                    className="hero-horizon__tile-trigger"
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                  >
                    <div className="hero-horizon__tile-media" aria-hidden="true">
                      <img src={chapter.image} alt="" />
                    </div>
                    <span className="hero-horizon__tile-icon" aria-hidden="true">
                      {chapter.icon}
                    </span>
                    <div className="hero-horizon__tile-text">
                      <strong>{chapter.tileTitle}</strong>
                      <span>{chapter.tileBody}</span>
                    </div>
                  </button>
                  <a
                    className="hero-horizon__tile-corner"
                    href={`/holidays/${experienceSlug(chapter.category)}`}
                    aria-label={`Open ${chapter.tileTitle}`}
                  >
                    <Arrow />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="hero-horizon__foot">
        Flights, stays, ocean cruises, and bespoke itineraries — tailored in Kuwait for every season
        of travel.
      </p>
    </section>
  );
}

function VistaHero({ categoryImages = {} }: HeroProps) {
  const chapters = useMemo(
    () => vistaChapters.map((chapter) => {
      const image = categoryImageFor(chapter.category, categoryImages);
      return image ? { ...chapter, backdrop: image, portalImage: image, thumbImage: image } : chapter;
    }),
    [categoryImages],
  );
  const morphSlides = useMemo<MorphSlide[]>(
    () => chapters.map((chapter) => ({
      id: chapter.id,
      image: chapter.backdrop,
      position: [0.5, 0.45],
    })),
    [chapters],
  );
  const portalSlides = useMemo<MorphSlide[]>(
    () => chapters.map((chapter) => ({
      id: `${chapter.id}-portal`,
      image: chapter.portalImage,
      position: [0.5, 0.45],
    })),
    [chapters],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % chapters.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, chapters.length]);

  const active = chapters[activeIndex];

  return (
    <section
      className="hero hero-vista"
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
        className="hero-vista__backdrops"
        slides={morphSlides}
        activeIndex={activeIndex}
      />

      <span className="hero-vista__watermark" aria-hidden="true">
        JUMBO
      </span>

      <div className="hero-vista__overlay">
        <div className="hero-vista__main">
          <div className="hero-vista__copy">
            <div key={active.id} className="hero-vista__copy-inner">
              <h1 id="hero-title">
                {active.titleLine1}
                <em>{active.titleHighlight}</em>
              </h1>
              <p className="hero-vista__lead">{active.description}</p>
              <div className="hero-vista__actions">
                <a className="hero-vista__cta" href="#holidays">
                  <span>Explore journeys</span>
                  <span className="hero-vista__cta-dot" aria-hidden="true">
                    <Arrow />
                  </span>
                </a>
                <a className="hero-vista__film-btn" href="#films">
                  <span className="hero-vista__film-circle" aria-hidden="true">
                    <PlayIcon />
                  </span>
                  <span>Travel films</span>
                </a>
              </div>
            </div>
          </div>

          <div className="hero-vista__portal">
            <div className="hero-vista__portal-media">
              <MorphBackdrop slides={portalSlides} activeIndex={activeIndex} />
              <span className="hero-vista__portal-loc">
                <MapPinIcon />
                <span>{active.location}</span>
              </span>
            </div>
            <div className="hero-vista__portal-foot">
              <div>
                <strong>{active.portalTitle}</strong>
                <span>{active.portalSub}</span>
              </div>
              <a
                className="hero-vista__portal-go"
                href={`/holidays/${experienceSlug(active.category)}`}
                aria-label={`Explore ${active.portalTitle}`}
              >
                <Arrow />
              </a>
            </div>
          </div>
        </div>

        <div className="hero-vista__strip" role="group" aria-label="Travel highlights">
          {chapters.map((chapter, index) => (
            <button
              key={chapter.id}
              type="button"
              className={`hero-vista__thumb${index === activeIndex ? " is-active" : ""}`}
              aria-pressed={index === activeIndex}
              onClick={() => setActiveIndex(index)}
            >
              <img src={chapter.thumbImage} alt="" />
              <div className="hero-vista__thumb-copy">
                <strong>{chapter.thumbTitle}</strong>
                <span>{chapter.thumbSub}</span>
              </div>
            </button>
          ))}
          <a
            className="hero-vista__scroll"
            href="#holidays"
            aria-label="Scroll down to holidays"
          >
            <ArrowDownIcon />
          </a>
        </div>
      </div>
    </section>
  );
}

function SummitHero({ categories = [], categoryImages = {}, packages = [], onSelectCategory }: HeroProps) {
  const chapters = useMemo(() => buildCategoryChapters(categories, packages, categoryImages), [categories, categoryImages, packages]);
  const morphSlides = useMemo<MorphSlide[]>(
    () =>
      chapters.map((chapter) => ({
        id: chapter.id,
        image: chapter.backdrop,
        position: [0.5, 0.42],
      })),
    [chapters],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndex((current) => (current >= chapters.length ? 0 : current));
  }, [chapters.length]);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % chapters.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, chapters.length]);

  const active = chapters[activeIndex] ?? chapters[0];

  return (
    <section
      className="hero hero-summit"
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
        className="hero-summit__backdrops"
        slides={morphSlides}
        activeIndex={activeIndex}
      />

      <div className="hero-summit__overlay">
        <div className="hero-summit__center">
          <h1 id="hero-title" key={active.id}>
            {active.headingLead}
            <span>{active.headingLight}</span>
          </h1>
          <p key={`${active.id}-lead`} className="hero-summit__lead">
            {active.description}
          </p>
          <a
            className="hero-summit__cta"
            href="#holidays"
            onClick={(event) => {
              if (onSelectCategory) {
                event.preventDefault();
                onSelectCategory(active.category);
              }
            }}
          >
            <span>Explore {active.category.toLowerCase()}</span>
            <span className="hero-summit__cta-badge" aria-hidden="true">
              <Arrow />
            </span>
          </a>
        </div>

        <div className="hero-summit__lower">
          <div className="hero-summit__glass">
            <div className="hero-summit__glass-head">
              <span className="hero-summit__glass-tag">
                <span className="hero-summit__glass-dot" aria-hidden="true" />
                Kuwait · Since 1970s
              </span>
              <strong>Tailored travel, end to end</strong>
              <p>Holidays, flights, stays &amp; routes shaped around you.</p>
            </div>
            <a className="hero-summit__film-link" href="#films">
              <span className="hero-summit__film-badge" aria-hidden="true">
                <PlayIcon />
              </span>
              <span>Watch travel films</span>
            </a>
          </div>

          <div className="hero-summit__cards">
            {chapters.map((chapter, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  className={`hero-summit__card${isActive ? " is-active" : ""}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveIndex(index)}
                >
                  <img src={chapter.thumb} alt="" />
                  <span className="hero-summit__card-scrim" aria-hidden="true" />
                  <span className="hero-summit__card-copy">
                    <strong>{chapter.title}</strong>
                    <span>{chapter.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function CascadeHero({ categories = [], categoryImages = {}, packages = [], onSelectCategory }: HeroProps) {
  const chapters = useMemo(() => buildCategoryChapters(categories, packages, categoryImages), [categories, categoryImages, packages]);
  const morphSlides = useMemo<MorphSlide[]>(
    () =>
      chapters.map((chapter) => ({
        id: chapter.id,
        image: chapter.backdrop,
        position: [0.5, 0.42],
      })),
    [chapters],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveIndex((current) => (current >= chapters.length ? 0 : current));
  }, [chapters.length]);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % chapters.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, chapters.length]);

  useEffect(() => {
    const track = trackRef.current;
    const activeTile = track?.children[activeIndex] as HTMLElement | undefined;
    if (!track || !activeTile) return;
    const targetLeft = activeTile.offsetLeft - track.clientWidth / 2 + activeTile.offsetWidth / 2;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    track.scrollTo({
      left: Math.max(0, Math.min(maxScroll, targetLeft)),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [activeIndex, chapters.length]);

  const active = chapters[activeIndex] ?? chapters[0];

  const handleExplore = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onSelectCategory) {
      event.preventDefault();
      onSelectCategory(active.category);
    }
  };

  return (
    <section
      className="hero hero-cascade"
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
        className="hero-cascade__backdrops"
        slides={morphSlides}
        activeIndex={activeIndex}
      />

      <div className="hero-cascade__overlay">
        <div className="hero-cascade__center">
          <span className="hero-cascade__eyebrow">{active.badge}</span>
          <h1 id="hero-title" key={active.id}>
            {active.headingLead}
            <span>{active.headingLight}</span>
          </h1>
          <p key={`${active.id}-lead`} className="hero-cascade__lead">
            {active.description}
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
              Travel through sunlit coastlines, mountain peaks, and tailored stays shaped around you in Kuwait.
            </p>

            <a className="hero-cascade__glass-actions" href="#holidays" onClick={handleExplore}>
              <span className="hero-cascade__pill-btn">Book now</span>
              <span className="hero-cascade__circle-btn" aria-hidden="true">
                <Arrow />
              </span>
            </a>
          </div>

          <div ref={trackRef} className="hero-cascade__track" role="group" aria-label="Holiday categories">
            {chapters.map((chapter, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  className={`hero-cascade__tile${isActive ? " is-active" : ""}`}
                  aria-pressed={isActive}
                  aria-label={`Select ${chapter.title}`}
                  onClick={() => setActiveIndex(index)}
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

export function Hero({ categories = [], categoryImages = {}, packages = [], onSelectCategory }: HeroProps) {
  const [variant, setVariant] = useState<HeroVariant>(readInitialVariant);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeButton = switcherRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    activeButton?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [variant]);

  function chooseVariant(next: HeroVariant) {
    setVariant(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      const url = new URL(window.location.href);
      url.searchParams.set("hero", next);
      window.history.replaceState(null, "", url);
    } catch {
      // Ignore restricted history/storage contexts.
    }
  }

  return (
    <>
      {variant === "1" ? (
        <CoastalHero categories={categories} categoryImages={categoryImages} />
      ) : variant === "2" ? (
        <ExplorerHero categories={categories} categoryImages={categoryImages} packages={packages} onSelectCategory={onSelectCategory} />
      ) : variant === "3" ? (
        <HorizonHero categoryImages={categoryImages} />
      ) : variant === "4" ? (
        <VistaHero categoryImages={categoryImages} />
      ) : variant === "5" ? (
        <SummitHero categories={categories} categoryImages={categoryImages} packages={packages} onSelectCategory={onSelectCategory} />
      ) : (
        <CascadeHero categories={categories} categoryImages={categoryImages} packages={packages} onSelectCategory={onSelectCategory} />
      )}

      <div ref={switcherRef} className="hero-switcher" role="group" aria-label="Hero style selector">
        {(["1", "2", "3", "4", "5", "6"] as const).map((id) => (
          <button
            key={id}
            type="button"
            className="hero-switcher__btn"
            aria-pressed={variant === id}
            onClick={() => chooseVariant(id)}
          >
            Design {id}
          </button>
        ))}
      </div>
    </>
  );
}
