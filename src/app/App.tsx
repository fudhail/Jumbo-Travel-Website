import { experiences, experienceSlug } from "../data/experiences";
import { HolidayCollection } from "../components/packages/HolidayCollection";
import { useEffect, useState } from "react";
import type { TravelDestination, TravelFilm, TravelPackage } from "../types/travel";
import { loadCategories, loadContent } from "../services/packages";
import { categories as categoryOrder } from "../data/packages";
import { PackageDialog } from "../components/packages/PackageDialog";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { Hero } from "../components/sections/Hero";
import { PackagesSection } from "../components/sections/PackagesSection";
import { DestinationsSection } from "../components/sections/DestinationsSection";
import { VideoSection } from "../components/sections/VideoSection";
import { ExperiencesSection } from "../components/sections/ExperiencesSection";
import { CruiseSpotlight } from "../components/sections/CruiseSpotlight";
import { AboutSection } from "../components/sections/AboutSection";
import { FaqSection } from "../components/sections/FaqSection";
import { ContactSection } from "../components/sections/ContactSection";

export default function App() {
  const [inputModality, setInputModality] = useState<"pointer" | "keyboard">("pointer");
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [destinations, setDestinations] = useState<TravelDestination[]>([]);
  const [videos, setVideos] = useState<TravelFilm[]>([]);
  const [configuredCategories, setConfiguredCategories] = useState<string[]>(() =>
    categoryOrder.filter((item) => item.toLowerCase() !== "all"),
  );
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<TravelPackage | null>(null);
  const [loadError, setLoadError] = useState("");
  const [contentLoading, setContentLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      loadContent(controller.signal),
      loadCategories(controller.signal).catch(() => null),
    ])
      .then(([content, fetchedCategories]) => {
        setPackages(content.packages);
        setVideos(content.videos);
        setDestinations(content.destinations);
        if (fetchedCategories && fetchedCategories.length > 0) {
          setConfiguredCategories(fetchedCategories);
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
  const filtered =
    category === "All"
      ? packages
      : packages.filter((item) => item.category === category);

  function selectCategoryFromHero(targetCategory: string) {
    setCategory(targetCategory);
    document.getElementById("holidays")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <div className="jumbo-app" data-input-modality={inputModality}
      onPointerDownCapture={() => setInputModality("pointer")}
      onKeyDownCapture={event => {
        if (["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", " "].includes(event.key)) {
          setInputModality("keyboard");
        }
      }}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        {collection ? <HolidayCollection experience={collection} categories={configuredCategories} packages={packages} loading={contentLoading} error={loadError} onSelect={setSelected} /> : <>
        <Hero
          categories={configuredCategories}
          packages={packages}
          onSelectCategory={selectCategoryFromHero}
        />
        <PackagesSection
          category={category}
          setCategory={setCategory}
          filtered={filtered}
          onSelect={setSelected}
          loadError={loadError}
          loading={contentLoading}
          categories={packageCategories}
        />
        <DestinationsSection destinations={destinations} packages={packages} loading={contentLoading} loadError={loadError} onSelect={setSelected} />
        <VideoSection films={videos} loading={contentLoading} loadError={loadError} />
        <ExperiencesSection />
        <CruiseSpotlight />
        <AboutSection />
        <FaqSection />
        <ContactSection />
        </>}
      </main>
      <Footer />
      <PackageDialog item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

