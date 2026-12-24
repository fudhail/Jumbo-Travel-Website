import { experiences, experienceSlug } from "../data/experiences";
import { HolidayCollection } from "../components/packages/HolidayCollection";
import { useEffect, useMemo, useState } from "react";
import type { TravelDestination, TravelFilm, TravelPackage, VideoFeedMode } from "../types/travel";
import { loadCategorySettings, loadContent } from "../services/packages";
import { InstagramFeedError, loadInstagramFeed } from "../services/instagram";
import { categories as categoryOrder } from "../data/packages";
import { PackageDialog } from "../components/packages/PackageDialog";
import { AboutUs } from "../components/sections/AboutUs";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { Hero } from "../components/sections/Hero";
import { SitePreloader } from "../components/ui/SitePreloader";
import { LOGO, WHITE_LOGO } from "../config/site";
import { categoryHeroImage } from "../utils/categoryHeroSelection";
import { designSevenPhoto } from "../utils/categoryHeroSelection";
import { DesignNine } from "../components/design9/DesignNine";

export default function App() {
  useEffect(() => {
    // Old bookmarks and saved prototype choices now resolve to the sole homepage.
    const url = new URL(window.location.href);
    if (url.searchParams.has("hero")) {
      url.searchParams.delete("hero");
      window.history.replaceState(window.history.state, "", url);
    }
    try { window.localStorage.removeItem("jumbo-hero-variant"); } catch { /* Restricted storage. */ }
  }, []);
  const [inputModality, setInputModality] = useState<"pointer" | "keyboard">("pointer");
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [destinations, setDestinations] = useState<TravelDestination[]>([]);
  const [videos, setVideos] = useState<TravelFilm[]>([]);
  const [instagramVideos, setInstagramVideos] = useState<TravelFilm[]>([]);
  const [videoFeedMode, setVideoFeedMode] = useState<VideoFeedMode>("both");
  const [instagramLoadError, setInstagramLoadError] = useState(false);
  const [configuredCategories, setConfiguredCategories] = useState<string[]>(() =>
    categoryOrder.filter((item) => item.toLowerCase() !== "all"),
  );
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>({});
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<TravelPackage | null>(null);
  const [loadError, setLoadError] = useState("");
  const [contentLoading, setContentLoading] = useState(true);
  const [startupReady, setStartupReady] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setStartupReady(true), 8000);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (contentLoading || startupReady) return;
    let cancelled = false;
    const sources = [...new Set([
      LOGO, WHITE_LOGO,
      ...configuredCategories.map(name => categoryHeroImage(name, packages, categoryImages)),
      ...packages.slice(0, 3).map(item => designSevenPhoto(item.image)),
    ])];
    const images = sources.map(src => new Promise<void>(resolve => {
      const photo = new Image();
      photo.onload = () => { photo.decode().catch(() => undefined).finally(resolve); };
      photo.onerror = () => resolve();
      photo.src = src;
    }));
    let timeout: number;
    const budget = new Promise<void>(resolve => { timeout = window.setTimeout(resolve, 5000); });
    Promise.race([Promise.all(images), budget]).finally(() => {
      window.clearTimeout(timeout);
      if (!cancelled) setStartupReady(true);
    });
    return () => { cancelled = true; window.clearTimeout(timeout); };
  }, [contentLoading, startupReady, configuredCategories, categoryImages, packages]);

  useEffect(() => {
    if (startupReady) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [startupReady]);

  useEffect(() => {
    if (!startupReady || !window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [startupReady]);

  useEffect(() => {
    const controller = new AbortController();

    loadInstagramFeed(controller.signal)
      .then(({ reels, mode }) => {
        setInstagramVideos(reels);
        setVideoFeedMode(mode);
        setInstagramLoadError(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof InstagramFeedError && error.mode) setVideoFeedMode(error.mode);
        setInstagramLoadError(true);
      });

    Promise.all([
      loadContent(controller.signal),
      loadCategorySettings(controller.signal).catch(() => null),
    ])
      .then(([content, categorySettings]) => {
        setPackages(content.packages);
        setVideos(content.videos);
        setDestinations(content.destinations);
        if (categorySettings && categorySettings.categories.length > 0) {
          setConfiguredCategories(categorySettings.categories);
          setCategoryImages(categorySettings.images);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("Travel content is temporarily unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setContentLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, []);

  const displayedVideos = useMemo(() => {
    if (videoFeedMode === "upload" || (videoFeedMode === "api" && instagramLoadError)) return videos;
    if (videoFeedMode === "api") return instagramVideos;
    const reelUrls = new Set(instagramVideos.map((film) => film.instagramUrl).filter(Boolean));
    return [
      ...instagramVideos,
      ...videos.filter((film) => !film.instagramUrl || !reelUrls.has(film.instagramUrl)),
    ];
  }, [instagramLoadError, instagramVideos, videoFeedMode, videos]);

  const matchedExperience = experiences.find(
    (item) => window.location.pathname === `/holidays/${experienceSlug(item.category)}`,
  );
  const matchedCustomCategory = !matchedExperience
    ? configuredCategories.find((item) => window.location.pathname === `/holidays/${experienceSlug(item)}`)
    : undefined;
  const collection = matchedExperience ?? (matchedCustomCategory
    ? { title: matchedCustomCategory, category: matchedCustomCategory, description: "" }
    : undefined);

  const packageCategories = [
    "All",
    ...configuredCategories,
  ];
  function selectCategoryFromHero(targetCategory: string) {
    setCategory(targetCategory);
    const section = document.getElementById("holidays");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({
      behavior: inputModality === "keyboard" || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <>
    {!startupReady && <SitePreloader />}
    <div inert={!startupReady} aria-busy={!startupReady} className="jumbo-app design-eight design-nine" data-theme="dark" data-input-modality={inputModality}
      onPointerDownCapture={() => setInputModality("pointer")}
      onKeyDownCapture={event => {
        if (["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", " "].includes(event.key)) {
          setInputModality("keyboard");
        }
      }}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        {window.location.pathname === "/about" ? <AboutUs /> : collection ? <HolidayCollection experience={collection} categories={configuredCategories} packages={packages} loading={contentLoading} error={loadError} onSelect={setSelected} /> : <>
        <Hero
          categories={configuredCategories}
          categoryImages={categoryImages}
          packages={packages}
          onSelectCategory={selectCategoryFromHero}
        />
        <DesignNine
          packages={packages} destinations={destinations} films={displayedVideos}
          categories={packageCategories} category={category} setCategory={setCategory}
          onSelect={setSelected} loading={contentLoading} loadError={loadError}
          instagramLoadError={instagramLoadError}
        />
        </>}
      </main>
      <Footer />
      <PackageDialog item={selected ? { ...selected, image: designSevenPhoto(selected.image) } : selected} onClose={() => setSelected(null)} />
    </div>
    </>
  );
}

