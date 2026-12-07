import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import { images } from "../../data/images";

export function CruiseSpotlight() {
  return (
    <section className="spotlight shell">
      <div className="spotlight-image">
        <img src={images.cruise} alt="Cruise ships by the sea" loading="lazy" />
        <span className="spotlight-pill">JOURNEYS WORTH SHARING</span>
      </div>

      <div className="spotlight-content">
        <Eyebrow>A DIFFERENT KIND OF AWAY</Eyebrow>
        <h2>
          Make the journey
          <br />
          <em>the destination.</em>
        </h2>
        <p>
          Wake up somewhere new. Find your favourite spot on deck.
          From family adventures to days at sea, a cruise opens up a
          world of ways to travel.
        </p>
        <a className="button teal" href="/holidays/cruises">
          Explore cruises <Arrow />
        </a>
      </div>
    </section>
  );
}
