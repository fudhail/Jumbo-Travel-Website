import { experiences, experienceSlug } from "../data/experiences";
import { HolidayCollection } from "../components/packages/HolidayCollection";
import { useEffect, useState } from "react";
import type { TravelDestination, TravelFilm, TravelPackage } from "../types/travel";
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
import { FaqSection } from "../components/sections/FaqSection";
import { ContactSection } from "../components/sections/ContactSection";

export default function App() {
  const [inputModality, setInputModality] = useState<"pointer" | "keyboard">("pointer");
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [destinations, setDestinations] = useState<TravelDestination[]>([]);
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
        setDestinations(content.destinations);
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

  const collection = experiences.find(item => window.location.pathname === `/holidays/${experienceSlug(item.category)}`);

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
        {collection ? <HolidayCollection experience={collection} packages={packages} loading={contentLoading} error={loadError} onSelect={setSelected} /> : <>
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

