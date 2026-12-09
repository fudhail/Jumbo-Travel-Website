import { useEffect, useRef, useState } from "react";
import { LOGO, PHONE, PHONE_DISPLAY, NAVIGATION, WHATSAPP, WHITE_LOGO } from "../../config/site";
import { CloseIcon, MenuIcon, PhoneIcon, SocialIcon } from "../ui/Icon";

export function Header({ design }: { design?: string }) {
  const homePrefix = window.location.pathname === "/" ? "" : "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);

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
      const current = new Set(NAVIGATION.map(([, href]) => document.getElementById(href.slice(1))).filter(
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
  }, [design]);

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
        className={`site-header${design === "8" ? " design-eight" : ""}${scrolled ? " is-scrolled" : ""}`}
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
            {NAVIGATION.filter(([, href]) => !(["7", "8"].includes(design ?? "") && href === "#experiences")).map(([label, href]) => {
              const id = href.slice(1);
              const isActive = activeId === id;
              return (
                <a
                  key={href}
                  href={`${homePrefix}${href}`}
                  className={isActive ? "is-active" : undefined}
                  aria-current={isActive ? "location" : undefined}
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

          <a className="header-phone" href={design === "7" || design === "8" ? `${homePrefix}#contact` : `tel:${PHONE}`} aria-label={design === "7" || design === "8" ? "Plan a trip" : `Call Jumbo Travel on ${PHONE_DISPLAY}`}>
            {design !== "7" && design !== "8" && <PhoneIcon />}
            <span>{design === "7" || design === "8" ? "Plan a trip" : PHONE_DISPLAY}</span>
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
