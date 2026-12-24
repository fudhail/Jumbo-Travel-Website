import { WHITE_LOGO } from "../../config/site";
import "../../styles/loading.css";

export function SitePreloader() {
  return <div className="site-preloader" role="status" aria-live="polite" aria-label="Loading Jumbo Travel">
    <div className="site-preloader__content">
      <img src={WHITE_LOGO} alt="Jumbo Travel" width={220} height={72} fetchPriority="high" />
      <div className="site-preloader__bar" aria-hidden="true" />
      <p>Getting your journey ready</p>
    </div>
  </div>;
}
