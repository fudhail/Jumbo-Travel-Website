import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LOGO, PHONE, PHONE_DISPLAY, NAVIGATION } from "../../config/site";
import { CloseIcon, MenuIcon } from "../ui/Icon";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [floating, setFloating] = useState(false);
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
      // Switch just after the utility bar clears; a small dead band avoids flicker.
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
          <a className="logo" href="#top" aria-label="Jumbo Travel home">
            <img src={LOGO} alt="Jumbo Travel" width={515} height={168} />
          </a>

          <nav
            ref={navigation}
            id="main-navigation"
            className={menuOpen ? "navigation open" : "navigation"}
            aria-label="Main navigation"
          >
            {NAVIGATION.map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={() => {
                  setMenuOpen(false);
                  document.getElementById(href.slice(1))?.focus({ preventScroll: true });
                }}
              >
                {label}
              </a>
            ))}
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


