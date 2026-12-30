import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { aboutBrief, aboutSections, leisureBrands, offices } from "../../data/aboutUs";
import { LEISURE_PRODUCTS } from "../../config/site";
import { Arrow } from "../ui/Icon";

const navigation = [
  ["Our story", "our-story"],
  ["Travel services", "travel-services"],
  ["Leisure brands", "leisure-brands"],
  ["Our offices", "our-offices"],
  ["Careers", "careers"],
] as const;

type AboutTab = (typeof navigation)[number][1];

function getActiveTab(): AboutTab {
  const hash = window.location.hash.slice(1);
  return navigation.find(([, id]) => id === hash)?.[1] ?? "our-story";
}

const sectionsByTitle = new Map(aboutSections.map(section => [section.title, section.paragraphs]));

function LinkedText({ text }: { text: string }) {
  const parts = text.split(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}|www\.bcdtravel\.com|\+965[ -]?\d{4}-?\d{4}|\b1801234\b|\b98978079\b)/g);
  return <>{parts.map((part, index) => {
    const href = part.includes("@") ? `mailto:${part}` : part.startsWith("+965") ? `tel:${part.replace(/[^+\d]/g, "")}` : part === "1801234" || part === "98978079" ? `tel:+965${part}` : part === "www.bcdtravel.com" ? "https://www.bcdtravel.com" : undefined;
    return href ? <a key={index} href={href} target={href.startsWith("https:") ? "_blank" : undefined} rel={href.startsWith("https:") ? "noopener noreferrer" : undefined}>{part}</a> : part;
  })}</>;
}

function AboutCopy({ title }: { title: string }) {
  return <>{(sectionsByTitle.get(title) ?? []).map(paragraph => (
    <p key={paragraph}><LinkedText text={paragraph} /></p>
  ))}</>;
}

function ServiceCard({ title, copyTitle = title, image }: { title: string; copyTitle?: string; image?: string }) {
  return (
    <article className="about-service-card">
      {image && <img className="about-service-image" src={image} alt="" loading="lazy" />}
      <div className="about-card-copy">
        <h3>{title}</h3>
        <AboutCopy title={copyTitle} />
      </div>
    </article>
  );
}

export function AboutUs() {
  const [activeTab, setActiveTab] = useState<AboutTab>(getActiveTab);
  const tabList = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = "About Us | Jumbo Travel Kuwait";
    const syncTab = () => setActiveTab(getActiveTab());
    window.addEventListener("hashchange", syncTab);
    if (window.location.hash && navigation.some(([, id]) => window.location.hash === `#${id}`)) {
      tabList.current?.scrollIntoView({ block: "start" });
    }
    return () => window.removeEventListener("hashchange", syncTab);
  }, []);

  useEffect(() => {
    const tab = tabList.current?.querySelector<HTMLButtonElement>(`[aria-controls="${activeTab}"]`);
    if (tab && tabList.current) {
      const list = tabList.current;
      list.scrollLeft = tab.offsetLeft - list.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
    }
  }, [activeTab]);

  function selectTab(id: AboutTab) {
    if (id === activeTab) return;
    window.history.pushState(null, "", `#${id}`);
    setActiveTab(id);
    tabList.current?.scrollIntoView({ block: "start" });
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % navigation.length; break;
      case "ArrowLeft": next = (index - 1 + navigation.length) % navigation.length; break;
      case "Home": next = 0; break;
      case "End": next = navigation.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const id = navigation[next][1];
    selectTab(id);
    tabList.current?.querySelector<HTMLButtonElement>(`[aria-controls="${id}"]`)?.focus({ preventScroll: true });
  }

  return (
    <article className="about-page shell">
      <header className="about-page-heading">
        <div className="about-hero-copy">
          <h1>About <span>Jumbo Travel</span></h1>
          <p>{aboutBrief}</p>
          <a className="button teal" href="/#contact">Contact our team <Arrow /></a>
        </div>
        <img src="/images/hero/coastal-journey.webp" alt="Sunlit coastline overlooking the sea" />
      </header>

      <nav ref={tabList} className="about-page-nav" role="tablist" aria-label="About us sections">
        {navigation.map(([label, id], index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`about-tab-${id}`}
            aria-controls={id}
            aria-selected={activeTab === id}
            tabIndex={activeTab === id ? 0 : -1}
            onClick={() => selectTab(id)}
            onKeyDown={event => handleTabKey(event, index)}
          >
            {label}
          </button>
        ))}
      </nav>

      <section className="about-page-section about-story" id="our-story" role="tabpanel" aria-labelledby="about-tab-our-story" hidden={activeTab !== "our-story"} tabIndex={0}>
        <div>
          <h2>Our story</h2>
          <AboutCopy title="About Us" />
        </div>
        <div className="about-story-panel">
          <h3>Why choose Jumbo Travel?</h3>
          <AboutCopy title="Why Choose Jumbo Travel?" />
        </div>
      </section>

      <section className="about-page-section" id="travel-services" role="tabpanel" aria-labelledby="about-tab-travel-services" hidden={activeTab !== "travel-services"} tabIndex={0}>
        <h2>Travel services</h2>
        <div className="about-services-grid">
          <ServiceCard title="Holidays" image="/images/design7/beach.webp" />
          <ServiceCard title="Business Travel" image="/images/design7/city.webp" />
          <ServiceCard title="BCD Travel" />
          <ServiceCard title="Event Management" />
          <ServiceCard title="Private Jet" />
          <ServiceCard title="Visa Services" />
          <ServiceCard title="Travel Insurance" copyTitle="Safe Travels" />
        </div>
      </section>

      <section className="about-page-section" id="leisure-brands" role="tabpanel" aria-labelledby="about-tab-leisure-brands" hidden={activeTab !== "leisure-brands"} tabIndex={0}>
        <h2>Leisure brands</h2>
        <AboutCopy title="Leisure Brands" />
        <div className="about-brand-list">
          {leisureBrands.map(({ name, logo, description }) => {
            const product = LEISURE_PRODUCTS.find(([label]) => label === name || label === `${name} Cruise`);
            return (
              <article className="about-brand" key={name}>
                <div className="about-brand-logo"><img src={logo} alt={name} width={260} height={108} decoding="async" /></div>
                <div className="about-card-copy">
                  <h3>{name}</h3>
                  <p>{description}</p>
                  {product && <a href={product[1]} target="_blank" rel="noopener noreferrer" className="about-brand-link">Explore {name} <Arrow /></a>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="about-page-section" id="our-offices" role="tabpanel" aria-labelledby="about-tab-our-offices" hidden={activeTab !== "our-offices"} tabIndex={0}>
        <h2>Our Offices</h2>
        <AboutCopy title="Our Offices" />
        <div className="about-offices-grid">
          {offices.map(({ title, address, phones, whatsapp, fax, hours }) => (
            <article className="about-service-card about-office" key={title}>
              <div className="about-card-copy">
                <h3>{title}</h3>
                <address>{address.join("\n")}</address>
                <h4>Contact details</h4>
                <dl className="office-contacts">
                  <dt>Phone</dt>
                  <dd>{phones.map(phone => <LinkedText key={phone} text={phone} />)}</dd>
                  {whatsapp && <>
                    <dt>WhatsApp</dt>
                    <dd><a href={`https://wa.me/965${whatsapp}`}>+965 {whatsapp.slice(0, 4)}-{whatsapp.slice(4)}</a></dd>
                  </>}
                  <dt>Fax</dt>
                  <dd>{fax.map(number => <span key={number}>{number}</span>)}</dd>
                  <dt>Email</dt>
                  <dd>
                    <LinkedText text="holidays@jumbotravels.com" />
                    <LinkedText text="info@jumbotravels.com" />
                  </dd>
                </dl>
                <h4>Opening hours</h4>
                <dl className="office-hours">
                  {hours.map(({ days, time }) => (
                    <div key={days}><dt>{days}</dt><dd>{time}</dd></div>
                  ))}
                </dl>
                <a className="about-brand-link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Jumbo Travel ${title} Kuwait`)}`} target="_blank" rel="noopener noreferrer">Get directions <Arrow /></a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about-page-section about-careers" id="careers" role="tabpanel" aria-labelledby="about-tab-careers" hidden={activeTab !== "careers"} tabIndex={0}>
        <div>
          <h2>Careers</h2>
          <AboutCopy title="Careers" />
        </div>
        <a className="button teal" href="mailto:hr@jumbotravels.com">Email our HR team <Arrow /></a>
      </section>
    </article>
  );
}
