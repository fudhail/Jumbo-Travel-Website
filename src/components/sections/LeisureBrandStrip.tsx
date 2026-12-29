import { leisureBrands } from "../../data/aboutUs";
import { Arrow } from "../ui/Icon";

export function LeisureBrandStrip() {
  const rows = [leisureBrands.slice(0, 4), leisureBrands.slice(4)];

  return (
    <section className="d8-shell leisure-brands" aria-labelledby="leisure-brands-title">
      <div className="leisure-brands-heading">
        <h2 id="leisure-brands-title">Our leisure brands</h2>
        <a href="/about#leisure-brands">Explore our brands <Arrow /></a>
      </div>
      <div className="leisure-brands-marquee">
        {rows.map((brands) => (
          <div className="leisure-brands-track" key={brands[0].name}>
            {[false, true].map((duplicate) => (
              <ul key={String(duplicate)} aria-hidden={duplicate || undefined}>
                {brands.map(({ name, logo }) => (
                  <li key={name}><img src={logo} alt={duplicate ? "" : name} width={160} height={64} decoding="async" /></li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
