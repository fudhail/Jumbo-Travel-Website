import { Arrow } from "../ui/Icon";
import type { TravelPackage } from "../../types/travel";

export function PackageCard({
  item,
  onSelect,
}: {
  item: TravelPackage;
  onSelect: (item: TravelPackage) => void;
}) {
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
          {item.inclusions?.slice(0, 2).map((inclusion) => (
            <li key={inclusion}>{inclusion}</li>
          ))}
          {(item.inclusions?.length ?? 0) > 2 && <li className="more-inclusions">+{item.inclusions!.length - 2} more</li>}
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
