import { useEffect, useRef, useState } from "react";
import { LOGO, PHONE, PHONE_DISPLAY, NAVIGATION, LEISURE_PRODUCTS, WHATSAPP, WHITE_LOGO } from "../../config/site";
import { Arrow, CloseIcon, MenuIcon, PhoneIcon, SocialIcon } from "../ui/Icon";

export function Header() {
  const homePrefix = window.location.pathname === "/" ? "" : "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const leisureMenu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (leisureMenu.current?.open && event.target instanceof Node && !leisureMenu.current.contains(event.target)) leisureMenu.current.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 24);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveId(visible.target.id);
      },
      { rootMargin: "-28% 0px -55% 0px", threshold: [0.1, 0.35] },
    );

    let sections = new Set<HTMLElement>();
    const bindSections = () => {
      const current = new Set(NAVIGATION.filter(([, href]) => href.startsWith("#")).map(([, href]) => document.getElementById(href.slice(1))).filter(
        (element): element is HTMLElement => Boolean(element),
      ));
      for (const section of sections) if (!current.has(section)) observer.unobserve(section);
      for (const section of current) if (!sections.has(section)) observer.observe(section);
      sections = current;
    };
    setActiveId("");
    bindSections();
    const mutations = new MutationObserver(bindSections);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(min-width: 901px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    desktop.addEventListener("change", closeOnDesktop);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [menuOpen]);

  return (
    <>
      <div className="header-reserve" aria-hidden="true" />
      <header
        ref={headerRef}
        className={`site-header${scrolled ? " is-scrolled" : ""}`}
        onKeyDown={(event) => {
          if (menuOpen && event.key === "Escape") {
            setMenuOpen(false);
            menuButton.current?.focus();
          }
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            setMenuOpen(false);
          }
        }}
      >
        <div className="shell header-inner">
          <a className="logo" href={`${homePrefix}#top`} aria-label="Jumbo Travel home">
            <img className="logo-color" src={LOGO} alt="Jumbo Travel" width={515} height={168} />
            <img className="logo-white" src={WHITE_LOGO} alt="" aria-hidden="true" width={515} height={168} />
          </a>

          <nav
            ref={navigation}
            id="main-navigation"
            className={menuOpen ? "navigation open" : "navigation"}
            aria-label="Main navigation"
          >
            {NAVIGATION.map(([label, href]) => {
              const id = href.slice(1);
              const isActive = href.startsWith("#") ? activeId === id : href === window.location.pathname;
              return (
                <a
                  key={href}
                  href={href.startsWith("/") ? href : `${homePrefix}${href}`}
                  className={isActive ? "is-active" : undefined}
                  aria-current={href === window.location.pathname ? "page" : isActive ? "location" : undefined}
                  onClick={() => {
                    setMenuOpen(false);
                    setActiveId(id);
                    document.getElementById(id)?.focus({ preventScroll: true });
                  }}
                >
                  {label}
                </a>
              );
            })}

            <details ref={leisureMenu} className="leisure-menu" onKeyDown={event => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.preventDefault(); event.stopPropagation();
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}>
              <summary>Leisure Products</summary>
              <div className="leisure-menu-links">
                {LEISURE_PRODUCTS.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" onClick={() => { if (leisureMenu.current) leisureMenu.current.open = false; setMenuOpen(false); }}><span>{label}</span><span className="leisure-link-arrow" aria-hidden="true"><Arrow direction="right" /></span></a>)}
              </div>
            </details>

            <div className="mobile-nav-actions">
              <a className="mobile-nav-call" href={`tel:${PHONE}`} onClick={() => setMenuOpen(false)}>
                <PhoneIcon />
                <span>Call {PHONE_DISPLAY}</span>
              </a>
              <a
                className="mobile-nav-wa"
                href={WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                <SocialIcon network="whatsapp" />
                <span>WhatsApp</span>
              </a>
            </div>
          </nav>

          <a className="header-phone" href={`tel:${PHONE}`} aria-label={`Call Jumbo Travel on ${PHONE_DISPLAY}`}>
            <PhoneIcon />
            <span>{PHONE_DISPLAY}</span>
          </a>

          <button
            ref={menuButton}
            className="menu-button"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={(event) => {
              setMenuOpen(!menuOpen);
              if (!menuOpen && event.detail === 0) {
                requestAnimationFrame(() => navigation.current?.querySelector("a")?.focus());
              }
            }}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </header>
    </>
  );
}
