import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";

export function AboutSection() {
  return (
    <section className="about-section section" id="about" aria-labelledby="about-heading" tabIndex={-1}>
      <div className="shell">
        <div className="about-grid">
          <div>
            <Eyebrow>GET TO KNOW JUMBO</Eyebrow>
            <h2 id="about-heading">
              Going places
              <br />
              <em>
                together, since the
                <br />
                early 1970s.
              </em>
            </h2>
          </div>
          <div className="about-copy">
            <p>
              We believe the best journeys begin with a conversation.
              From Kuwait to the world, our team brings a personal
              touch to the plans that matter to you.
            </p>
            <p>
              Family holidays, business trips, unforgettable celebrations
              and everything in between: tell us where you want to go,
              and we’ll help you get there.
            </p>
            <a className="text-link" href="#contact">
              Get in touch <Arrow />
            </a>
          </div>
        </div>

        <div className="services-grid">
          {[
            [
              "01 / THE ESSENTIALS",
              "Every detail, considered.",
              "Flights, hotels, transfers, visa services and travel insurance.",
            ],
            [
              "02 / YOUR TIME AWAY",
              "More ways to explore.",
              "Holidays, activities, Disneyland Paris, Disney cruises, Center Parcs and rail journeys.",
            ],
            [
              "03 / BUSINESS & BEYOND",
              "Travel that works for you.",
              "Corporate travel with BCD Travel, event management and private jet charters.",
            ],
          ].map(([label, title, description]) => (
            <div key={label}>
              <span>{label}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
