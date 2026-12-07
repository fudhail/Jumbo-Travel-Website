

export function Arrow({
  direction = "diagonal",
}: {
  direction?: "diagonal" | "right" | "left";
}) {
  return (
    <svg
      className={`icon ${direction === "left" ? "rotate" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={
          direction === "diagonal"
            ? "M5 19 19 5M5 5h14v14"
            : "M4 12h16m-7-7 7 7-7 7"
        }
      />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M6 18 18 6" />
    </svg>
  );
}

export function MenuIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function InstagramIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SocialIcon({ network }: { network: "instagram" | "facebook" | "linkedin" | "whatsapp" }) {
  if (network === "instagram") return <InstagramIcon />;
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {network === "facebook" ? (
        <path d="M14 21v-8h2.7l.4-3H14V8c0-.9.3-1.5 1.6-1.5H17V3.8a19 19 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 4V10H8.3v3H11v8z" />
      ) : network === "linkedin" ? (
        <><circle cx="5" cy="5" r="2" /><path d="M3.3 9h3.4v12H3.3zM10 9h3.3v1.6A4 4 0 0 1 16.8 9c3.2 0 3.9 2 3.9 4.7V21h-3.4v-6.5c0-1.5 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H10z" /></>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a9 9 0 0 1-13.4 7.9L3 21l1.5-4.5A9 9 0 1 1 21 11.5Z" />
          <path d="m8.1 7.3 1.6 2.8-1.1 1.2a9 9 0 0 0 4.1 4.1l1.2-1.1 2.8 1.6c-.4 1.7-1.8 2.1-3.4 1.5a12 12 0 0 1-6.8-6.8c-.6-1.6-.2-3 1.6-3.3Z" />
        </g>
      )}
    </svg>
  );
}

export function ApproachIcon({ kind }: { kind: number }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {kind === 0 ? <><circle cx="12" cy="12" r="9" /><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z" /></> : kind === 1 ? <><circle cx="12" cy="7" r="3" /><path d="M5 21v-2a7 7 0 0 1 14 0v2M9 17l2 2 4-4" /></> : <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9zM9 12l2 2 4-4M9 17h6" /></>}
  </svg>;
}
