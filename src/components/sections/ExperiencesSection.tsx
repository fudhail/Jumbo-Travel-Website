import { Arrow } from "../ui/Icon";
import { experiences, experienceSlug } from "../../data/experiences";

export function ExperiencesSection() {
  return (
    <section className="section shell" id="experiences" aria-labelledby="experiences-heading" tabIndex={-1}>
      <div className="section-heading">
        <div>
          <h2 id="experiences-heading">
            What are you
            <br />
            <em>in the mood for?</em>
          </h2>
        </div>

      </div>

      <div className="experience-list">
        {experiences.map((experience) => (
          <a
            className="experience-row"
            key={experience.title}
            href={`/holidays/${experienceSlug(experience.category)}`}
          >
            <div className="experience-copy">
              <strong>{experience.title}</strong>
              <span className="experience-description">
                {experience.description}
              </span>
            </div>
            <span className="experience-arrow">
              <Arrow />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
