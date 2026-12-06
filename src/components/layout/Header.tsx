import { useEffect, useRef, useState } from "react";
import type { Design } from "../../types/travel";
import { LOGO, PHONE, PHONE_DISPLAY, NAVIGATION } from "../../config/site";
import { CloseIcon, MenuIcon } from "../ui/Icon";

export function Header({ design, menuOpen, setMenuOpen }: { design: Design; menuOpen: boolean; setMenuOpen: (open: boolean) => void }) {
  const [floating, setFloating] = useState(false);
  const utilityRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    let compact = false;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      // Switch just after the utility bar clears; a small dead band avoids flicker.
      const threshold = (utilityRef.current?.offsetHeight ?? 0) + 4;
      compact = compact ? y > threshold - 2 : y > threshold;
      setFloating(compact);
      const offset = Math.max(0, (utilityRef.current?.offsetHeight ?? 0) - y);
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
  }, [design]);

  return (
    <>

    {(design === 2 || design === 4 || design === 5) && (
      <div className="utility-bar" ref={utilityRef}>
        <div className="shell">
          <span>JUMBO TRAVEL · KUWAIT</span>
          <span>A world of travel. One trusted team.</span>
        </div>
      </div>
    )}

    <div className="header-reserve" aria-hidden="true" />
    <header ref={headerRef} className={`site-header${floating ? " is-floating" : ""}`}>
      <div className="shell header-inner">
        <a className="logo" href="#top" aria-label="Jumbo Travel home">
          <img src={LOGO} alt="Jumbo Travel" width={515} height={168} />
        </a>

        <nav
          id="main-navigation"
          className={menuOpen ? "navigation open" : "navigation"}
          aria-label="Main navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setMenuOpen(false);
              event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".menu-button")?.focus();
            }
          }}
        >
          {NAVIGATION.map(([label, href]) => (
            <a
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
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
          className="menu-button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>
    </>
  );
}


