import { LOGO } from "../../config/site";
import "../../styles/brand-logo.css";

export function BrandLogo() {
  return (
    <span className="brand-logo">
      <img src={LOGO} alt="Jumbo Travel" width={515} height={168} fetchPriority="high" />
      <img src={LOGO} alt="" aria-hidden="true" width={515} height={168} />
    </span>
  );
}
