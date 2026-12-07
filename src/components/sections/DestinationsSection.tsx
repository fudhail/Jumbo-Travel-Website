import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import type { TravelDestination, TravelPackage } from "../../types/travel";
import { WHATSAPP } from "../../config/site";

export function DestinationsSection({ destinations, packages, loading, loadError, onSelect }: {
  destinations: TravelDestination[]; packages: TravelPackage[]; loading: boolean; loadError: string;
  onSelect: (item: TravelPackage) => void;
}) {
  return (
    <section className="destinations-section" id="destinations" aria-labelledby="destinations-heading" tabIndex={-1}>
      <div className="shell">
        <div className="section-heading">
          <div>
            <Eyebrow>THE WORLD IS WAITING</Eyebrow>
            <h2 id="destinations-heading">
              Places you’ll love,
              <br />
              <em>you go next?</em>
            </h2>
          </div>
          <p>
            Some places stay with you long after you’ve returned home.
            Here are a few to dream about.
          </p>
        </div>

        {loading ? <p role="status">Loading destinations...</p> : loadError ? <p role="status">Destinations are temporarily unavailable. <a className="text-link" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Ask our team</a></p> : <div className="destination-grid">
          {destinations.map(destination => {
            const linkedPackage = packages.find(item => item.id === destination.packageId);
            if (!linkedPackage) return null;
            return <button className="destination-card" key={destination.id} onClick={() => onSelect(linkedPackage)}>
              <img src={destination.image} alt="" loading="lazy" />
              <div className="destination-overlay" />
              <div className="destination-copy">
                <span className="destination-country">{destination.country}</span>
                <strong>{destination.name}</strong>
                <p className="destination-blurb">{destination.description}</p>
                <span className="destination-link">Explore destination <Arrow /></span>
              </div>
            </button>;
          })}
        </div>}
        {!loading && !loadError && destinations.length === 0 && <p>Have a destination in mind? <a className="text-link" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Plan with our team</a></p>}
      </div>
    </section>
  );
}
