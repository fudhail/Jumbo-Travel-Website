import { designSevenPhoto } from "../../utils/categoryHeroSelection";
import { Arrow } from "../ui/Icon";
import type { TravelPackage } from "../../types/travel";

export function PackageCard({
  item,
  onSelect,
}: {
  item: TravelPackage;
  onSelect: (item: TravelPackage) => void;
}) {
  const inclusions = (item.inclusions ?? []).filter(value => value.trim().toLowerCase() !== item.duration.trim().toLowerCase());
  const extraCount = Math.max(0, inclusions.length - 2);

  return (
    <article className="package-card package-card-clickable">
      <div className="package-image">
        <img src={designSevenPhoto(item.image)} alt="" loading="lazy" />
        <span className="badge">{item.badge}</span>
        <span className="image-arrow">
          <Arrow />
        </span>
      </div>

      <div className="package-content">
        <div className="package-meta">
          <span>{item.destination}</span>
          <span>{item.duration}</span>
        </div>

        <h3>{item.title}</h3>

        <ul className="chips">
          {inclusions.slice(0, 2).map((inclusion) => (
            <li key={inclusion}>{inclusion}</li>
          ))}
          {extraCount > 0 && <li className="chip-more">+{extraCount} more</li>}
        </ul>

        <div className="package-bottom">
          <strong>{item.price || "Ask for current details"}</strong>
          <button type="button" className="text-button package-card-action" aria-label={`View details and enquire about ${item.title}`} onClick={() => onSelect(item)}>
            Enquire now <Arrow />
          </button>
        </div>
      </div>
    </article>
  );
}
