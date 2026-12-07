# Production checklist

Reviewed 7 December 2026. Design 5 is the only active public design. This checklist separates implemented application controls from checks that require Jumbo's actual hosting, content approval or human access. Unchecked items are release gates, not completed work.

## Completed application controls

- [x] Default public entry uses Design 5; comparison controls and alternate design selection are removed from the active bundle.
- [x] Original variants and source are preserved under `delete/design-review/`, outside public assets and build output. Archive review instructions are included.
- [x] Legacy design paths/query parameters redirect permanently to the homepage in production, preserving unrelated query parameters.
- [x] Public/staff TypeScript checks and production build pass.
- [x] Automated tests cover authentication, expiry/revocation, exact write origins, login throttling, drafts, revision conflicts, ordering, publication, persistence, media validation/ranges, URL validation and private-file protection.
- [x] Built-artifact check rejects prototype controls, obsolete design styles, debug source maps and private file patterns.
- [x] Isolated production HTTP smoke checks cover homepage, staff page, privacy page, assets, content feed, security headers, unauthenticated admin rejection and legacy redirects.
- [x] Dependency audit queried npm's advisory database; zero known vulnerabilities reported on review date. Rerun before each release.
- [x] Startup fails for missing/empty build entries, invalid production origin or missing/malformed staff credentials.
- [x] Passwords use salted scrypt hashes. Sessions are opaque, HTTP-only, SameSite Strict, time-limited and revocable. HTTPS login sets Secure cookies.
- [x] Production enforces CSP, HSTS for the current host, frame denial, MIME sniffing protection, referrer policy and restricted browser permissions.
- [x] API/staff responses disallow indexing. Static serving rejects unknown file types and verifies resolved paths stay in the release directory.
- [x] Uploads enforce file size/type checks and generated filenames. Uploaded media are public resources; staff are told not to upload confidential material.
- [x] Failed public content loads offer a retry action. Failed initial staff loads show a retry state. Confirmed delete/unpublish/order operations remain successful if a later list refresh fails.
- [x] Destructive staff operations use confirmation. Drafts remain separate from published records and concurrent updates use revision checks.
- [x] Public enquiry labels, native validation, bounds and email/clipboard fallbacks are retained. No booking/payment success is claimed by an email draft.
- [x] Navigation supports keyboard focus, Escape, outside dismissal, readable mobile menus and anchor offsets. Reduced motion disables transitions and video autoplay.
- [x] Logos have explicit proportions and contain sizing. Original artwork remains intact with the white background removed through its SVG wrapper.
- [x] Hero is eager/high-priority; lower images are lazy. Instagram initialization is deferred until near the viewport and has an external-link fallback.
- [x] Title, description, viewport, language, theme colour, social text metadata, favicon, robots rules and a no-JavaScript contact fallback are present.
- [x] Website information page explains email enquiries, third-party resources, staff sessions and public media URLs. Agency approval is still required below.
- [x] Deployment and protected database/media backup/restore procedures are documented.

## Browser verification

Detailed observations are recorded in [VERIFICATION.md](VERIFICATION.md). A successful compile is not a substitute for these checks.

- [x] Inspect the built site in Edge at 375px, 768px and 1440px. Core flow and full desktop section observations are recorded in VERIFICATION.md.
- [ ] Complete the remaining browser matrix: every section on a physical phone, carousel keyboard/swipe behavior and uploaded MP4 playback.
- [ ] Confirm authenticated staff package/story editors visually after manual sign-in. Verify draft/publish/upload/reorder against a staging dataset, not live agency records.
- [ ] Verify keyboard-only navigation, visible focus, native dialog trapping/restoration and narrow-screen reflow. Review with a screen reader before claiming WCAG conformance.
- [ ] Check Safari/iOS and Firefox in addition to Edge. Emulation does not replace a physical phone check.
- [ ] Verify Instagram playback through the real HTTPS domain. If Instagram blocks loading, the fallback must remain usable. Native MP4 is the option for a player without Instagram chrome.

## Server and agency launch gates

- [ ] Confirm the actual server platform, public domain, reverse proxy and maintained Node 22.x patch version. Node 22.17 is the minimum feature version, not a patch recommendation.
- [ ] Set the exact public HTTPS `PUBLIC_ORIGIN`, loopback bind, protected staff credential and persistent `DATA_DIR`. Provision TLS certificate renewal and redirect HTTP to HTTPS.
- [ ] Run Node as a restricted managed service with automatic restart, log rotation, request limits and monitoring. Verify the proxy preserves Origin and Range headers and supports chosen upload sizes/timeouts.
- [ ] Verify staff Secure cookies over real HTTPS, login/logout/session expiry and write-origin rejection at the public endpoint. Configure trusted proxy per-client login rate limiting as needed.
- [ ] Back up database and media together to a protected destination, restore to a separate location and prove recovery after a service restart. Define backup frequency, retention and alert ownership.
- [ ] Verify canonical domain and configure canonical/social URL and sitemap for that domain. They are deliberately not hard-coded to an unconfirmed hostname.
- [ ] Run Lighthouse against the deployed build with representative mobile/network conditions, then measure real users at the 75th percentile: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1. Local observations do not prove field performance.
- [ ] Confirm production media rights, current package prices/availability, business address/hours, email recipient and phone number with agency staff.
- [ ] Send and receive a real enquiry from a visitor email app. Check telephone links on a real phone. Email drafts do not guarantee delivery.
- [ ] Have the agency approve its privacy wording and determine applicable third-party embed/cookie obligations. This engineering review does not certify legal compliance.
- [ ] Exclude archive, dev credentials and npm cache from deployment; preserve existing content storage across releases. Re-run `npm run check:production` and `npm audit` on the exact release.

## References and rationale

- [W3C WCAG 2.2 quick reference](https://www.w3.org/WAI/WCAG22/quickref/): text contrast, keyboard operation, reflow, labels, focus visibility/obscuration and target size. Normal text requires 4.5:1 contrast; review both text/background and dynamic states. Automated checks alone cannot establish conformance.
- [OWASP Node.js security guidance](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_security_cheat_sheet.html): dependency hygiene, limits, defensive headers and secure session handling.
- [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html): type/content checks, size limits, generated names and storage controls.
- [Google Search Central Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals): performance measurement and field experience.
- [Google Core Web Vitals thresholds](https://support.google.com/webmasters/answer/9205520): LCP, INP and CLS thresholds and percentile reporting.

## Repeatable release commands

```powershell
npm.cmd ci
npm.cmd run check:production
npm.cmd audit --cache .npm-cache
```

These commands use temporary test storage. They do not publish staff changes or configure the production server. Keep this checklist open until deployment and approval gates have evidence.
