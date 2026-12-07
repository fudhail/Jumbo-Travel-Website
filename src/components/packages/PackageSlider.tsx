import { useEffect, useRef, useState } from "react";
import { Arrow } from "../ui/Icon";
import type { TravelPackage } from "../../types/travel";
import { PackageCard } from "./PackageCard";

export function PackageSlider({
  items,
  onSelect,
}: {
  items: TravelPackage[];
  onSelect: (item: TravelPackage) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  useEffect(() => {
    const element = track.current;
    if (!element) return;

    const measure = () => {
      const maximum = element.scrollWidth - element.clientWidth;
      setCanScroll(maximum > 3);
      setAtStart(element.scrollLeft <= 3);
      setAtEnd(element.scrollLeft >= maximum - 3);
    };
    element.addEventListener("scroll", measure, { passive: true });

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);

    return () => { observer.disconnect(); element.removeEventListener("scroll", measure); };
  }, [items.length]);

  function move(direction: number) {
    const element = track.current;
    if (!element) return;

    const first = element.children[0] as HTMLElement | undefined;
    const second = element.children[1] as HTMLElement | undefined;

    const step =
      first && second
        ? second.offsetLeft - first.offsetLeft
        : element.clientWidth;

    const maximum = element.scrollWidth - element.clientWidth;
    if (maximum <= 0) return;

    const next = Math.max(0, Math.min(maximum, element.scrollLeft + direction * step));

    element.scrollTo({
      left: next,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Holiday packages"
    >
      <div className="slider-toolbar">
        <span>{items.length} {items.length === 1 ? "journey" : "journeys"} to discover</span>
        <div className="slider-buttons">
          <button
            aria-label="Previous packages"
            disabled={atStart}
            onClick={() => move(-1)}
          >
            <Arrow direction="left" />
          </button>
          <button
            aria-label="Next packages"
            disabled={atEnd}
            onClick={() => move(1)}
          >
            <Arrow direction="right" />
          </button>
        </div>
      </div>

      <div
        className="package-track"
        ref={track}
        tabIndex={0}
        role="group"
        aria-label="Browse packages using the left and right arrow keys"
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;

          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            move(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        {items.map((item) => (
          <PackageCard key={item.id} item={item} onSelect={onSelect} />
        ))}
      </div>

      {canScroll && (
        <p className="swipe-hint">
          Swipe to explore <Arrow direction="right" />
        </p>
      )}
    </div>
  );
}
