import { leisureBrands } from "../../data/aboutUs";
import { Arrow } from "../ui/Icon";

export function LeisureBrandStrip() {
  return (
    <section className="d8-shell leisure-brands" aria-labelledby="leisure-brands-title">
      <div className="leisure-brands-heading">
        <h2 id="leisure-brands-title">Our leisure brands</h2>
        <a href="/about#leisure-brands">Explore our brands <Arrow /></a>
      </div>
      <ul>
        {leisureBrands.map(({ name, logo }) => (
          <li key={name}><img src={logo} alt={name} width={160} height={64} decoding="async" /></li>
        ))}
      </ul>
    </section>
  );
}
