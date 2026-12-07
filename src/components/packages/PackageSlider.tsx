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
  const [scrollState, setScrollState] = useState({
    canScroll: false,
    atStart: true,
    atEnd: true,
    progress: 0,
  });

  useEffect(() => {
    const element = track.current;
    if (!element) return;

    const measure = () => {
      const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
      const canScroll = maxScroll > 3;
      const left = element.scrollLeft;
      setScrollState({
        canScroll,
        atStart: left <= 4,
        atEnd: left >= maxScroll - 4,
        progress: canScroll ? Math.min(1, Math.max(0, left / maxScroll)) : 0,
      });
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", measure, { passive: true });

    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", measure);
    };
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

    const next =
      direction > 0
        ? (scrollState.atEnd ? 0 : Math.min(maximum, element.scrollLeft + step))
        : (scrollState.atStart ? maximum : Math.max(0, element.scrollLeft - step));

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
        {scrollState.canScroll && (
          <div className="slider-controls">
            <div className="slider-progress" aria-hidden="true">
              <span style={{ transform: `scaleX(${Math.max(0.25, scrollState.progress)})` }} />
            </div>
            <div className="slider-buttons">
              <button
                aria-label={scrollState.atStart ? "Go to last packages" : "Previous packages"}
                onClick={() => move(-1)}
              >
                <Arrow direction="left" />
              </button>
              <button
                aria-label={scrollState.atEnd ? "Back to first packages" : "Next packages"}
                onClick={() => move(1)}
              >
                <Arrow direction="right" />
              </button>
            </div>
          </div>
        )}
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

      {scrollState.canScroll && (
        <p className="swipe-hint">
          Swipe to explore <Arrow direction="right" />
        </p>
      )}
    </div>
  );
}
