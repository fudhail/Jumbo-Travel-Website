import { useEffect, useState } from "react";
import { Arrow, ArrowDownIcon, CompassIcon, GlobeIcon, MapPinIcon, PlaneIcon, PlayIcon, SocialIcon } from "../ui/Icon";
import { experienceSlug } from "../../data/experiences";
import { images } from "../../data/images";
import { SOCIAL_LINKS } from "../../config/site";
import { MorphBackdrop, type MorphSlide } from "../ui/MorphBackdrop";
import "../../styles/hero-refresh.css";
import "../../styles/hero-explorer.css";
import "../../styles/hero-horizon.css";
import "../../styles/hero-vista.css";
import "../../styles/hero-summit.css";

type HeroVariant = "1" | "2" | "3" | "4" | "5";

const STORAGE_KEY = "jumbo-hero-variant";

const sizedImage = (src: string, width: number) => {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  return url.href;
};

const explorerSlides = [
  {
    id: "aerial-island",
    kicker: "Explore",
    title: "Tropical Islands",
    region: "Azure Lagoons",
    description:
      "Clear shallow coral lagoons, quiet white-sand bays, and unhurried days shaped around your rhythm.",
    image: "/images/hero/aerial-island.webp",
    mobileImage: "/images/hero/aerial-island-960.webp",
    cardPosition: "center center",
    cardLabel: "Islands",
    category: "Beach",
    cta: "Explore beach holidays",
  },
  {
    id: "sunrise-ridge",
    kicker: "Explore",
    title: "Highland Sunrises",
    region: "Volcanic Peaks",
    description:
      "Golden light above the clouds, scenic mountain routes, and memorable escapes with guided transfers.",
    image: "/images/hero/sunrise-ridge.webp",
    mobileImage: "/images/hero/sunrise-ridge-960.webp",
    cardPosition: "center center",
    cardLabel: "Summits",
    category: "Winter escapes",
    cta: "Explore mountain escapes",
  },
  {
    id: "alpine-valley",
    kicker: "Explore",
    title: "Alpine Lakes",
    region: "Green Valleys",
    description:
      "Crisp blue skies, emerald pine meadows, and mirror-still alpine lakes curated for slow summer days.",
    image: "/images/hero/alpine-valley.webp",
    mobileImage: "/images/hero/alpine-valley-960.webp",
    cardPosition: "center center",
    cardLabel: "Alps",
    category: "City breaks",
    cta: "Explore scenic escapes",
  },
  {
    id: "coastal",
    kicker: "Explore",
    title: "Mediterranean",
    region: "Sunlit Coasts",
    description:
      "Sun-drenched terraces above sapphire bays, small coastal villages, and warm harbour evenings.",
    image: "/images/hero/coastal-journey.webp",
    mobileImage: "/images/hero/coastal-journey-960.webp",
    cardPosition: "80% 42%",
    cardLabel: "Coastal",
    category: "Beach",
    cta: "Explore coastal trips",
  },
  {
    id: "maldives",
    kicker: "Explore",
    title: "Maldives",
    region: "Indian Ocean",
    description:
      "Overwater calm, reef snorkelling at sunrise, and resort stays arranged from Kuwait end to end.",
    image: sizedImage(images.maldives, 1800),
    mobileImage: sizedImage(images.maldives, 960),
    cardPosition: "center center",
    cardLabel: "Maldives",
    category: "Beach",
    cta: "Explore Maldives",
  },
  {
    id: "switzerland",
    kicker: "Explore",
    title: "Switzerland",
    region: "Scenic Rail",
    description:
      "Panoramic mountain trains, lakeside towns, and cool summer peaks planned around your pace.",
    image: sizedImage(images.switzerland, 1800),
    mobileImage: sizedImage(images.switzerland, 960),
    cardPosition: "center center",
    cardLabel: "Swiss Rail",
    category: "Family",
    cta: "Explore rail & lakes",
  },
] as const;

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

const summitChapters = [
  {
    id: "summit-ridge",
    badge: "Golden Horizons",
    headingLead: "Golden horizons,",
    headingLight: "everywhere you go.",
    description:
      "Handpicked mountain lodges, sunrise routes, and unhurried stays tailored with personal care in Kuwait.",
    backdrop: "/images/hero/sunrise-ridge.webp",
    thumb: "/images/hero/sunrise-ridge-960.webp",
    title: "Sunrise Lookouts",
    subtitle: "Highland retreats",
    category: "Winter escapes",
  },
  {
    id: "summit-island",
    badge: "Sunny Escapes",
    headingLead: "Blue waters,",
    headingLight: "unhurried mornings.",
    description:
      "Turquoise coral reefs, quiet sandy islands, and coastal resorts shaped around families and couples.",
    backdrop: "/images/hero/aerial-island.webp",
    thumb: "/images/hero/aerial-island-960.webp",
    title: "Tropical Islands",
    subtitle: "Clear lagoons",
    category: "Beach",
  },
  {
    id: "summit-alpine",
    badge: "Mountain Valleys",
    headingLead: "Fresh air,",
    headingLight: "farther afield.",
    description:
      "Wildflower alpine passes, panoramic scenic trains, and cool summer valley retreats arranged around you.",
    backdrop: "/images/hero/alpine-valley.webp",
    thumb: "/images/hero/alpine-valley-960.webp",
    title: "Alpine Lakes",
    subtitle: "Scenic valleys",
    category: "Family",
  },
  {
    id: "summit-coastal",
    badge: "Sunlit Coasts",
    headingLead: "Go somewhere",
    headingLight: "unforgettable.",
    description:
      "Sun-drenched Mediterranean terraces, harbour towns, and relaxed coastal journeys from Kuwait to the world.",
    backdrop: "/images/hero/coastal-journey.webp",
    thumb: "/images/hero/coastal-journey-960.webp",
    title: "Coastal Routes",
    subtitle: "Harbour stays",
    category: "Cruises",
  },
] as const;

function readInitialVariant(): HeroVariant {
  if (typeof window === "undefined") return "5";
  const param = new URLSearchParams(window.location.search).get("hero");
  if (param === "1" || param === "2" || param === "3" || param === "4" || param === "5") return param;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "1" || saved === "2" || saved === "3" || saved === "4" || saved === "5") return saved;
  } catch {
    // Ignore restricted storage contexts.
  }
  return "5";
}

function CoastalHero() {
  return (
    <section className="hero hero-refresh" id="top" aria-labelledby="hero-title">
      <div className="hero-refresh__scene">
        <img
          className="hero-refresh__photo"
          src="/images/hero/coastal-journey.webp"
          srcSet="/images/hero/coastal-journey-960.webp 960w, /images/hero/coastal-journey.webp 1536w"
          sizes="(max-width: 600px) calc(100vw - 24px), calc(100vw - 64px)"
          alt="A traveller looking out over a sunlit turquoise coast"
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

const explorerMorphSlides: MorphSlide[] = explorerSlides.map((slide) => ({
  id: slide.id,
  image: slide.image,
  position: [0.5, 0.45],
}));

const horizonMorphSlides: MorphSlide[] = horizonChapters.map((chapter) => ({
  id: chapter.id,
  image: chapter.image,
  position: [0.65, 0.42],
}));

const vistaMorphSlides: MorphSlide[] = vistaChapters.map((chapter) => ({
  id: chapter.id,
  image: chapter.backdrop,
  position: [0.5, 0.45],
}));

const vistaPortalSlides: MorphSlide[] = vistaChapters.map((chapter) => ({
  id: `${chapter.id}-portal`,
  image: chapter.portalImage,
  position: [0.5, 0.45],
}));

const summitMorphSlides: MorphSlide[] = summitChapters.map((chapter) => ({
  id: chapter.id,
  image: chapter.backdrop,
  position: [0.5, 0.42],
}));

function ExplorerHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % explorerSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex]);

  const active = explorerSlides[activeIndex];
  const visibleOffsets = [0, 1, 2];

  const moveBy = (delta: number) => {
    setActiveIndex((current) => (current + delta + explorerSlides.length) % explorerSlides.length);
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
        slides={explorerMorphSlides}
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
                href={`/holidays/${experienceSlug(active.category)}`}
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
              {String(activeIndex + 1).padStart(2, "0")} / {String(explorerSlides.length).padStart(2, "0")}
            </span>
          </div>

          <div className="hero-explorer__cards">
            {visibleOffsets.map((offset) => {
              const index = (activeIndex + offset) % explorerSlides.length;
              const slide = explorerSlides[index];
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
                  <img
                    src={slide.mobileImage}
                    style={{ objectPosition: slide.cardPosition }}
                    alt=""
                  />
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

function HorizonHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % horizonChapters.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex]);

  const active = horizonChapters[activeIndex];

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
          slides={horizonMorphSlides}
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
            {horizonChapters.map((chapter, index) => {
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

function VistaHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % vistaChapters.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex]);

  const active = vistaChapters[activeIndex];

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
        slides={vistaMorphSlides}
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
              <MorphBackdrop slides={vistaPortalSlides} activeIndex={activeIndex} />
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
          {vistaChapters.map((chapter, index) => (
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

function SummitHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % summitChapters.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex]);

  const active = summitChapters[activeIndex];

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
        slides={summitMorphSlides}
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
          <a className="hero-summit__cta" href="#holidays">
            <span>Plan your journey</span>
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
            {summitChapters.map((chapter, index) => {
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

export function Hero() {
  const [variant, setVariant] = useState<HeroVariant>(readInitialVariant);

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
        <CoastalHero />
      ) : variant === "2" ? (
        <ExplorerHero />
      ) : variant === "3" ? (
        <HorizonHero />
      ) : variant === "4" ? (
        <VistaHero />
      ) : (
        <SummitHero />
      )}

      <div className="hero-switcher" role="group" aria-label="Hero style selector">
        {(["1", "2", "3", "4", "5"] as const).map((id) => (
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
