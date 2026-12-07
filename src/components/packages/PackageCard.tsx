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
    <article className="package-card">
      <button
        className="package-image"
        onClick={() => onSelect(item)}
        aria-label={`Enquire about ${item.title}`}
      >
        <img src={item.image} alt="" loading="lazy" />
        <span className="badge">{item.badge}</span>
        <span className="image-arrow">
          <Arrow />
        </span>
      </button>

      <div className="package-content">
        <div className="package-meta">
          <span>{item.destination}</span>
          <span>{item.duration}</span>
        </div>

        <h3>
          <button onClick={() => onSelect(item)}>{item.title}</button>
        </h3>

        <ul className="chips">
          {inclusions.slice(0, 2).map((inclusion) => (
            <li key={inclusion}>{inclusion}</li>
          ))}
          {extraCount > 0 && <li className="chip-more">+{extraCount} more</li>}
        </ul>

        <div className="package-bottom">
          <strong>{item.price || "Ask for current details"}</strong>
          <button className="text-button" onClick={() => onSelect(item)}>
            Enquire now <Arrow />
          </button>
        </div>
      </div>
    </article>
  );
}
