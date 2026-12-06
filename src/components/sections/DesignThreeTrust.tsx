/// <reference types="vite/client" />

export const designThreeProduction = import.meta.env.PROD;

const items = [
  ["Rooted in Kuwait.", "A travel story since the early 1970s."],
  ["Built around you.", "Holidays, business trips and beyond."],
  ["Here for the details.", "From your first idea to your itinerary."],
] as const;

export function DesignThreeTrust() {
  return (
    <section className="design-three-trust shell" aria-label="The Jumbo approach">
      {items.map(([title, description], index) => (
        <div key={title}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            {index === 0 ? (
              <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>
            ) : index === 1 ? (
              <><circle cx="12" cy="7" r="3" /><path d="M5 21v-2a7 7 0 0 1 14 0v2M9 16l3 3 3-3" /></>
            ) : (
              <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9zM9 12l2 2 4-4M9 17h6" /></>
            )}
          </svg>
          <p><strong>{title}</strong><span>{description}</span></p>
        </div>
      ))}
    </section>
  );
}
