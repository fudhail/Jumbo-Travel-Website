import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import { images } from "../../data/images";
import { PHONE } from "../../config/site";

const heroSources = [480, 800, 1200].map(width => {
  const url = new URL(images.greece);
  url.searchParams.set("w", String(width));
  return `${url.href} ${width}w`;
}).join(", ");

export function Hero() {
  return (
    <section className="hero shell" id="top">
      <img
        className="hero-image"
        src={images.greece}
        srcSet={heroSources}
        sizes="(max-width: 900px) 92vw, (min-width: 1566px) 720px, 46vw"
        alt="Sunlit coastal view of the Greek Islands"
        fetchPriority="high"
      />

      <div className="hero-overlay" />

      <div className="hero-content">
        <Eyebrow>YOUR WORLD. OUR EXPERTISE.</Eyebrow>

        <h1>
          Go further.
          <br />
          Feel closer.
          <br />
          <em>Travel Jumbo.</em>
        </h1>

        <p>
          From a family adventure to your next business journey, discover a
          world of possibilities with the people who know travel.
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
