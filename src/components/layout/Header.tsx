import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LOGO, PHONE, PHONE_DISPLAY, NAVIGATION, WHATSAPP } from "../../config/site";
import { CloseIcon, MenuIcon, PhoneIcon, SocialIcon } from "../ui/Icon";

export function Header() {
  const homePrefix = window.location.pathname === "/" ? "" : "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [floating, setFloating] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const utilityRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    let frame = 0;
    let compact = false;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const utilityHeight = utilityRef.current?.offsetHeight ?? 0;
      const next = y > utilityHeight + (compact ? 2 : 4);
      if (next !== compact) {
        compact = next;
        setFloating(compact);
      }
      const offset = Math.max(0, utilityHeight - y);
      headerRef.current?.style.setProperty("--utility-offset", `${offset}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sections = NAVIGATION.map(([, href]) => document.getElementById(href.slice(1))).filter(
      (element): element is HTMLElement => Boolean(element),
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveId(visible.target.id);
      },
      { rootMargin: "-28% 0px -55% 0px", threshold: [0.1, 0.35] },
    );

    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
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
      <div className="utility-bar" ref={utilityRef}>
        <div className="shell">
          <span>JUMBO TRAVEL · KUWAIT</span>
          <span>A world of travel. One trusted team.</span>
        </div>
      </div>

      <div className="header-reserve" aria-hidden="true" />
      <header
        ref={headerRef}
        className={`site-header${floating ? " is-floating" : ""}`}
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
            <img src={LOGO} alt="Jumbo Travel" width={515} height={168} />
          </a>

          <nav
            ref={navigation}
            id="main-navigation"
            className={menuOpen ? "navigation open" : "navigation"}
            aria-label="Main navigation"
          >
            {NAVIGATION.map(([label, href]) => {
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

          <a className="header-phone" href={`tel:${PHONE}`}>
            <small>LET’S TALK TRAVEL</small>
            {PHONE_DISPLAY}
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
