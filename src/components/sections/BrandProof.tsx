import { CompassIcon, PlaneIcon, ConciergeIcon } from "../ui/Icon";


export function BrandProof() {
  return (
      <section className="brand-proof shell" aria-label="The Jumbo approach">
        {[
          ["Rooted in Kuwait.", "A travel story since the early 1970s."],
          ["Built around you.", "Holidays, business trips and beyond."],
          ["Here for the details.", "From your first idea to your itinerary."],
        ].map(([title, description], index) => (
          <div key={title}>
            <span className={`trust-icon trust-icon-${index}`}>{index === 0 ? <CompassIcon /> : index === 1 ? <PlaneIcon /> : <ConciergeIcon />}</span>
            <p>
              <strong>{title}</strong>
              <span>{description}</span>
            </p>
          </div>
        ))}
      </section>
  );
}
