import { useEffect, useState } from "react";
import type { Design, TravelFilm, TravelPackage } from "../types/travel";
import { loadContent } from "../services/packages";
import { categories as categoryOrder } from "../data/packages";
import { PackageDialog } from "../components/packages/PackageDialog";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { PrototypeSwitcher } from "../components/layout/PrototypeSwitcher";
import { Hero } from "../components/sections/Hero";
import { BrandProof } from "../components/sections/BrandProof";
import { DesignThreeTrust, designThreeProduction } from "../components/sections/DesignThreeTrust";
import { PackagesSection } from "../components/sections/PackagesSection";
import { DestinationsSection } from "../components/sections/DestinationsSection";
import { VideoSection } from "../components/sections/VideoSection";
import { ExperiencesSection } from "../components/sections/ExperiencesSection";
import { CruiseSpotlight } from "../components/sections/CruiseSpotlight";
import { AboutSection } from "../components/sections/AboutSection";
import { ContactSection } from "../components/sections/ContactSection";

export default function App() {
  const [design, setDesign] = useState<Design>(() => {
    if (typeof window === "undefined") return 1;

    const query = new URLSearchParams(window.location.search);
    const requested = query.get("design");
    if (requested === "1" || requested === "2" || requested === "3" || requested === "4" || requested === "5") {
      return Number(requested) as Design;
    }
    const path = window.location.pathname.match(/^\/design-([1-5])\/?$/);
    return path ? Number(path[1]) as Design : 1;
  });

  const [menuOpen, setMenuOpen] = useState(false);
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

  useEffect(() => {
    document.title = designThreeProduction ? "Jumbo Travel | Kuwait" : `Jumbo Travel — Design ${design}`;
  }, [design]);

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

  function switchDesign(next: Design) {
    setDesign(next);
    setMenuOpen(false);

    const url = new URL(window.location.href);
    url.searchParams.set("design", String(next));
    window.history.replaceState(null, "", url);

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function explore(nextCategory: string) {
    setCategory(nextCategory);

    document.getElementById("holidays")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <div className={`jumbo-app design-${design}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header design={design} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <main id="main" tabIndex={-1}>
        <Hero design={design} />
        {(design === 2 || design === 4 || design === 5) && <BrandProof />}
        {design === 3 && <DesignThreeTrust />}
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
      {!designThreeProduction && (
        <PrototypeSwitcher design={design} switchDesign={switchDesign} />
      )}
      <PackageDialog item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

