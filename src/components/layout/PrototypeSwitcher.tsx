import type { Design } from "../../types/travel";

export function PrototypeSwitcher({ design, switchDesign }: { design: Design; switchDesign: (next: Design) => void }) {
  return (
    <div className="prototype-switch">
      <span>Compare designs</span>
      {([1, 2, 3, 4, 5] as const).map((option) => (
        <button key={option} aria-pressed={design === option} onClick={() => switchDesign(option)}>
          Design {option}
        </button>
      ))}
    </div>
  );
}
