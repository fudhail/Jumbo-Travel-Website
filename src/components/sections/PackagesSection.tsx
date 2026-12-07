import { LoadingCards } from "../ui/LoadingCards";
import { Eyebrow } from "../ui/Eyebrow";
import type { TravelPackage } from "../../types/travel";
import { PackageSlider } from "../packages/PackageSlider";

export function PackagesSection({ category, setCategory, filtered, onSelect, loadError, loading, categories }: {
  category: string;
  setCategory: (category: string) => void;
  filtered: TravelPackage[];
  onSelect: (item: TravelPackage) => void;
  loadError: string;
  loading: boolean;
  categories: string[];
}) {
  return (
    <section className="section shell" id="holidays" aria-labelledby="holidays-heading" tabIndex={-1}>
      <div className="section-heading">
        <div>
          <Eyebrow>A LITTLE INSPIRATION</Eyebrow>
          <h2 id="holidays-heading">
            Good things happen
            <br />
            <em>when you get away.</em>
          </h2>
        </div>
        <p>
          Whether it’s a long-awaited family adventure or a change of
          scenery, your next great story starts here.
        </p>
      </div>

      <div className="filters" role="group" aria-label="Filter journeys">
        {categories.map((value) => (
          <button
            key={value}
            className={category === value ? "active" : ""}
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
          >
            {value}
          </button>
        ))}
      </div>

      {loadError ? (
        <div role="status"><p>{loadError}</p><button type="button" className="button teal" onClick={() => window.location.reload()}>Try again</button></div>
      ) : loading ? (
        <LoadingCards kind="packages" />
      ) : filtered.length === 0 ? (
        <p role="status">No journeys are available in this category right now.</p>
      ) : (
        <PackageSlider
          key={category}
          items={filtered}
          onSelect={onSelect}
        />
      )}

    </section>
  );
}
