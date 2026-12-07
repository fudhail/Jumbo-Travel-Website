import { useEffect, useState } from "react";
import type { TravelFilm, TravelPackage } from "../types/travel";
import { loadContent } from "../services/packages";
import { categories as categoryOrder } from "../data/packages";
import { PackageDialog } from "../components/packages/PackageDialog";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { Hero } from "../components/sections/Hero";
import { BrandProof } from "../components/sections/BrandProof";
import { PackagesSection } from "../components/sections/PackagesSection";
import { DestinationsSection } from "../components/sections/DestinationsSection";
import { VideoSection } from "../components/sections/VideoSection";
import { ExperiencesSection } from "../components/sections/ExperiencesSection";
import { CruiseSpotlight } from "../components/sections/CruiseSpotlight";
import { AboutSection } from "../components/sections/AboutSection";
import { ContactSection } from "../components/sections/ContactSection";

export default function App() {
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [videos, setVideos] = useState<TravelFilm[]>([]);
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<TravelPackage | null>(null);
  const [loadError, setLoadError] = useState("");
  const [contentLoading, setContentLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    loadContent(controller.signal)
      .then((content) => {
        setPackages(content.packages);
        setVideos(content.videos);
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

  const filtered =
    category === "All"
      ? packages
      : packages.filter((item) => item.category === category);
  const packageCategories = [
    ...new Set([
      ...categoryOrder,
      ...packages.map((item) => item.category),
    ]),
  ];

  function explore(nextCategory: string) {
    setCategory(nextCategory);
    const holidays = document.getElementById("holidays");
    holidays?.focus({ preventScroll: true });
    holidays?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <div className="jumbo-app">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <BrandProof />
        <PackagesSection
          category={category}
          setCategory={setCategory}
          filtered={filtered}
          onSelect={setSelected}
          loadError={loadError}
          loading={contentLoading}
          categories={packageCategories}
        />
        <DestinationsSection onSelect={setSelected} />
        <VideoSection films={videos} loading={contentLoading} loadError={loadError} />
        <ExperiencesSection explore={explore} />
        <CruiseSpotlight explore={explore} />
        <AboutSection />
        <ContactSection />
      </main>
      <Footer />
      <PackageDialog item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

