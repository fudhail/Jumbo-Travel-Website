import { useEffect } from "react";
import { experiences, experienceSlug } from "../../data/experiences";
import type { TravelPackage } from "../../types/travel";
import { PackageCard } from "./PackageCard";
import { Eyebrow } from "../ui/Eyebrow";
import { Arrow } from "../ui/Icon";
import { LoadingCards } from "../ui/LoadingCards";

const guidance: Record<string, { intro: string }> = {
  Family: { intro: "Make room for everyone's kind of holiday. Compare family escapes, then let us help with the details that matter to your family." },
  "Winter escapes": { intro: "Snowy scenery, mountain towns or time on the slopes. Start with an escape below and shape the trip around your pace." },
  Beach: { intro: "Find your balance of island time, coastal exploring and days by the water. Explore the options, then make the itinerary your own." },
  "City breaks": { intro: "More time for neighbourhoods, food and the places you came to see. Choose a starting point and build a city stay around your interests." },
  Cruises: { intro: "Compare sailings and give every stop room to surprise you. Our team can help you choose the itinerary and cabin that suit your group." },
};

export function HolidayCollection({ experience, packages, loading, error, onSelect }: {
  experience: typeof experiences[number]; packages: TravelPackage[]; loading: boolean; error: string;
  onSelect: (item: TravelPackage) => void;
}) {
  const items = packages.filter(item => item.category === experience.category);
  const details = guidance[experience.category];
  useEffect(() => {
    const previous = document.title;
    document.title = `${experience.title} from Kuwait | Jumbo Travel`;
    return () => { document.title = previous; };
  }, [experience.title]);
  return <div className="holiday-collection shell">
    <nav className="collection-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/#experiences">Travel your way</a><span aria-hidden="true">/</span><span aria-current="page">{experience.title}</span></nav>
    <header className="collection-intro">
      <Eyebrow>YOUR NEXT JOURNEY</Eyebrow>
      <h1>{experience.title}<em> from Kuwait.</em></h1>
      <p>{details.intro}</p>
    </header>
    <nav className="collection-nav" aria-label="Holiday collections">{experiences.map(item => <a key={item.category} href={`/holidays/${experienceSlug(item.category)}`} aria-current={item.category === experience.category ? "page" : undefined}>{item.title}</a>)}</nav>
    <section aria-labelledby="collection-packages-heading" className="collection-results">
      <div className="collection-results-head"><h2 id="collection-packages-heading">Explore the collection</h2>{!loading && !error && <span>{items.length} {items.length === 1 ? "journey" : "journeys"}</span>}</div>
      {loading ? <LoadingCards kind="packages" /> : error ? <div role="status"><p>{error}</p><button className="button orange" onClick={() => window.location.reload()}>Try again</button></div> : items.length ? <div className="collection-grid">{items.map(item => <PackageCard key={item.id} item={item} onSelect={onSelect} />)}</div> : <p>No packages are listed in this collection right now. Tell our team what you have in mind and we can help you explore the options.</p>}
    </section>
    <a className="collection-back" href="/#experiences">Back to all travel styles <Arrow direction="left" /></a>
  </div>;
}
