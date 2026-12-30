import { BrandLogo } from "./BrandLogo";
import "../../styles/loading.css";

export function SitePreloader() {
  return <div className="site-preloader" role="status" aria-live="polite" aria-label="Loading Jumbo Travel">
    <div className="site-preloader__content">
      <BrandLogo />
      <div className="site-preloader__bar" aria-hidden="true" />
      <p>Getting your journey ready</p>
    </div>
  </div>;
}
