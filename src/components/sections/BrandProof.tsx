import { CompassIcon, ConciergeIcon, GlobeIcon, PhoneIcon } from "../ui/Icon";

const proofItems = [
  {
    title: "Rooted in Kuwait.",
    description: "A travel story since the early 1970s.",
    icon: <GlobeIcon />,
    tone: "navy",
  },
  {
    title: "Built around you.",
    description: "Holidays, business trips and beyond.",
    icon: <CompassIcon />,
    tone: "orange",
  },
  {
    title: "Here for the details.",
    description: "From your first idea to your itinerary.",
    icon: <ConciergeIcon />,
    tone: "teal",
  },
  {
    title: "People you can reach.",
    description: "Our Kuwait team is a call away.",
    icon: <PhoneIcon />,
    tone: "navy",
  },
] as const;

export function BrandProof() {
  return (
    <section className="brand-proof shell" aria-label="The Jumbo approach">
      {proofItems.map(({ title, description, icon, tone }) => (
        <div key={title} className="proof-item">
          <span className={`proof-badge proof-${tone}`} aria-hidden="true">
            {icon}
          </span>
          <p>
            <strong>{title}</strong>
            <span>{description}</span>
          </p>
        </div>
      ))}
    </section>
  );
}
