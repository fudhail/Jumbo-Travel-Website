import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import { images } from "../../data/images";
import type { Design } from "../../types/travel";
import { PHONE } from "../../config/site";

export function Hero({ design }: { design: Design }) {
  return (
    <section className="hero shell" id="top">
      <img
        className="hero-image"
        src={design === 2 || design === 4 || design === 5 ? images.greece : images.hero}
        alt=""
        fetchPriority="high"
      />

      <div className="hero-overlay" />

      <div className="hero-content">
        <Eyebrow>
          {design !== 1
            ? "YOUR WORLD. OUR EXPERTISE."
            : "YOUR WORLD, YOUR WAY"}
        </Eyebrow>

        <h1>
          {design !== 1 ? (
            <>
              Go further.
              <br />
              Feel closer.
              <br />
              <em>Travel Jumbo.</em>
            </>
          ) : (
            <>
              A world of
              <br />
              possibilities.
              <br />
              <em>Made for you.</em>
            </>
          )}
        </h1>

        <p>
          {design !== 1
            ? "From a family adventure to your next business journey, discover a world of possibilities with the people who know travel."
            : "Extraordinary places. Thoughtful planning. Let’s make your next journey one to remember."}
        </p>

        <div className="hero-actions">
          <a className="button white" href="#holidays">
            Explore holidays <Arrow />
          </a>
          <a className="hero-contact" href={`tel:${PHONE}`}>
            Talk to our team <Arrow />
          </a>
        </div>
      </div>

      <div className="hero-caption">
        <span>TRAVEL BEYOND THE EXPECTED</span>
        <span>KUWAIT → THE WORLD</span>
      </div>
    </section>
  );
}
