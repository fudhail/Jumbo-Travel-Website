import { Arrow } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import { experiences } from "../../data/experiences";

export function ExperiencesSection({ explore }: { explore: (category: string) => void }) {
  return (
    <section className="section shell" id="experiences" aria-labelledby="experiences-heading" tabIndex={-1}>
      <div className="section-heading">
        <div>
          <Eyebrow>TRAVEL YOUR WAY</Eyebrow>
          <h2 id="experiences-heading">
            What are you
            <br />
            <em>in the mood for?</em>
          </h2>
        </div>
        <p>
          Every traveller has their own idea of the perfect escape.
          Find the one that feels like you.
        </p>
      </div>

      <div className="experience-list">
        {experiences.map((experience, index) => (
          <button
            className="experience-row"
            key={experience.title}
            onClick={() => explore(experience.category)}
          >
            <span className="experience-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="experience-copy">
              <strong>{experience.title}</strong>
              <span className="experience-description">{experience.description}</span>
            </span>
            <span className="experience-arrow">
              <Arrow />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
