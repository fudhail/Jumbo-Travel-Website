import { LOGO } from "../../config/site";

export function BrandLogo() {
  return <img className="brand-logo" src={LOGO} alt="Jumbo Travel" width={515} height={168} fetchPriority="high" />;
}
