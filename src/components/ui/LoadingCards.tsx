export function LoadingCards({ kind }: { kind: "packages" | "films" }) {
  const packages = kind === "packages";
  return (
    <div className={packages ? "package-loading-grid" : "video-grid"} role="status" aria-label={packages ? "Loading journeys" : "Loading travel films"}>
      <span className="sr-only">{packages ? "Loading journeys..." : "Loading travel films..."}</span>
      {[0, 1, 2].map(index => (
        <div key={index} className={packages ? "package-skeleton" : "film-card film-skeleton"} aria-hidden="true">
          {packages && <><div className="skeleton-image" /><div className="skeleton-copy"><span /><span /><span /></div></>}
        </div>
      ))}
    </div>
  );
}
