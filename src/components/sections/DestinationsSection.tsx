import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import type { TravelPackage } from "../../types/travel";
import { destinations } from "../../data/destinations";

export function DestinationsSection({ onSelect }: { onSelect: (item: TravelPackage) => void }) {
  return (
    <section className="destinations-section" id="destinations" aria-labelledby="destinations-heading" tabIndex={-1}>
      <div className="shell">
        <div className="section-heading">
          <div>
            <Eyebrow>THE WORLD IS WAITING</Eyebrow>
            <h2 id="destinations-heading">
              Places you’ll love,
              <br />
              <em>from Kuwait.</em>
            </h2>
          </div>
          <p>
            Some places stay with you long after you’ve returned home.
            Here are a few to dream about.
          </p>
        </div>

        <div className="destination-grid">
          {destinations.map((destination) => (
            <button
              className="destination-card"
              key={destination.name}
              onClick={() =>
                onSelect({
                  id: `destination-${destination.name}`,
                  title: destination.name,
                  destination: destination.country,
                  duration: "Tailored to you",
                  category: "Tailor-made journeys",
                  badge: "Plan your trip",
                  image: destination.image,
                  description:
                    destination.description +
                    " Let our team help you plan a journey that feels like yours.",
                  context:
                    "Speak to our team to plan your travel dates and itinerary.",
                })
              }
            >
              <img src={destination.image} alt="" loading="lazy" />
              <div className="destination-overlay" />
              <div className="destination-copy">
                <span>{destination.country}</span>
                <strong>{destination.name}</strong>
                <span className="destination-description">{destination.description}</span>
                <span className="destination-link">
                  Explore destination <Arrow />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
