import { useEffect } from "react";
import { aboutSections } from "../../data/aboutUs";
import { LEISURE_PRODUCTS } from "../../config/site";
import { Arrow } from "../ui/Icon";

export function AboutUs() {
  useEffect(() => {
    document.title = "About Us | Jumbo Travel Kuwait";
  }, []);
  return (
    <article className="about-page shell">
      <header className="about-page-heading">
        <img src="/images/hero/coastal-journey.webp" alt="Sunlit coastline" />
        <h1>About Us</h1>
      </header>
      <div className="about-page-content">
        {aboutSections.map(({ title, paragraphs }) => (
          <section key={title} className="about-page-section">
            {title !== "About Us" && <h2>{title}</h2>}
            {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            {title === "Leisure Brands" && <nav className="about-product-links" aria-label="Leisure products">
              {LEISURE_PRODUCTS.map(([name, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer"><span>{name}</span><span className="leisure-link-arrow" aria-hidden="true"><Arrow direction="right" /></span></a>)}
            </nav>}
          </section>
        ))}
        <a className="button teal" href="/#contact">Contact our team</a>
      </div>
    </article>
  );
}
