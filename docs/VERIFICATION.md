# Verification record

Date: 7 December 2026. Application: Jumbo Travel, active Design 5.

## Automated checks

`npm run check:production` passes. It includes the public/staff TypeScript production build, 28 utility and API tests, built-artifact checks, and HTTP smoke checks against a temporary production server. Live agency storage is not used.

The smoke checks use the actual built `dist/` entries and assets. They verify public/staff/privacy routes and stylesheet, API data, unauthenticated admin rejection, CSP and MIME protection, private source/archive/data paths returning 404, and permanent legacy redirects that preserve campaign parameters.

`npm audit --json --cache .npm-cache` queried the registry and reported zero known vulnerabilities across production and development dependencies. This is a dated advisory result, not a guarantee against undisclosed vulnerabilities.

Public CSS decreased from approximately 55 KB to 31 KB before compression after removing prototype styles. The final public stylesheet is approximately 7.2 KB gzipped. Hero images now offer responsive source widths; the 375px browser check requested approximately 130 KB instead of the earlier approximately 333 KB source. Reverse-proxy compression remains a hosting configuration check.

## Computer Use observations

Reviewed through native Windows Computer Use in Microsoft Edge. Used DevTools responsive mode and the built site served by an isolated production Node process on loopback. The temporary process has seeded records, production headers and separate credentials/storage. Development checks also used the existing public records; no agency content was edited.

- 375 x 812: blue utility bar remains visible initially; logo is complete; hero typography, CTA row and image fit. Mobile menu opens, its Holidays link closes the menu and scrolls to a visible heading. Filter selection updates the package collection. Floating pill appears after scrolling.
- 375 x 812: enquiry opens as a single column, with a fixed visible close control and scrollable details/form. Name, email, phone, date and party fields fit the viewport. Empty submission produces the browser's required-field message. No email was sent.
- 768 x 812: the utility bar, complete logo, stacked hero and inline CTA row fit. Navigation fits with a menu and telephone action; package headings, filters and two visible cards reflow without a visible horizontal page scrollbar.
- 1440 x 812: package cards align in three columns. Sri Lanka's enquiry uses stable image/details and form proportions. Escape closes the dialog and returns visible focus to the triggering title button.
- 1440 x 812: reviewed the navy films section, image stories, experiences, cruise image/panel, about/services, orange closing CTA and navy footer. Gradients, contained imagery and rounded corners remain intact; footer logo and contact/privacy links are visible.
- 375 x 812: footer contact details and privacy link reflow in one column. The privacy link opens a readable mobile information page.
- Public privacy and staff entry routes also pass production HTTP smoke checks. Staff sign-in screen renders with a complete logo.

## Unverified release gates

The current staff browser session is signed out. Manual sign-in was requested because Computer Use instructions prohibit automating authentication dialogs. Authenticated editor browser checks remain pending. API tests cover the underlying private draft, publish, unpublish, ordering, upload, revision and persistence workflows using temporary records.

The production smoke fixture contains image stories by default. It does not prove live Instagram playback, MP4 visual playback, or agency media rights. Instagram has a permanent external-link fallback even after inserting its iframe. Verify third-party playback on the real HTTPS origin.

No real email was sent, phone call placed, agency password changed, production server configured or agency content published. Actual HTTPS/proxy behavior, backup recovery, canonical domain/sitemap, performance field data, physical iOS/Android, Safari/Firefox and screen-reader review remain tracked in PRODUCTION_CHECKLIST.md.

These observations do not certify WCAG compliance, legal compliance or deployed production readiness. The application passes local release checks; deployment gates need their own evidence.
