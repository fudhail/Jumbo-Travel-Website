# Redesign notes review

Reviewed 7 December 2026 against Design 5 and the user's earlier design decisions. Source: the supplied `site_redesign_notes.md`. Overall assessment: 7/10. The functional and consistency improvements are useful; several decorative proposals conflict with the deliberately restrained layout or introduce unnecessary regression risk.

## Applied

- Added public brand tokens in `globals.css` for navy, teal, orange, pale surface, muted text, borders, card radius and card shadow. Reused these in shared, site and navigation styles. Standardized public focus rings on brand orange for light surfaces, with white on dark sections for contrast.
- Changed the cruise headline's emergency wrapping from `anywhere` to `break-word`.
- Added call and WhatsApp links inside the mobile menu. Added visible active-section states with `aria-current="location"`, reusing the existing passive scroll/rAF handler rather than adding another observer loop.
- Replaced the CSS globe approximations with small outlined SVG compass, personal-service and detail icons. Retained the compact mobile proof strip.
- Added static package and 9:16 story loading placeholders. Static surfaces avoid unnecessary shimmer motion and respect the existing reduced-motion behavior.
- Made carousel Previous and Next controls reflect the actual start/end position, including touch scrolling and resizing. Navigation stops at the ends instead of wrapping unexpectedly.
- Added restrained card hover elevation on hover-capable devices and a `+N more` inclusion hint. Full package titles remain visible, and existing flex layout aligns card footers.
- Added a pre-filled WhatsApp enquiry using the same package, departure, travellers and message text as email. The existing native validation is reused. The official WhatsApp recipient is shared with the mobile menu, contact band and footer configuration.
- Surfaced existing destination descriptions and added a small arrow response to hover/focus.
- Made photo stories open an accessible native image-preview dialog, keeping existing Instagram and native MP4 behavior unchanged.
- Kept experience descriptions visible on mobile by stacking each title and description. Added a subtle hover background.
- Styled the cruise image label as a restrained glass badge.
- Added WhatsApp to the closing contact actions.
- Restyled the website information page with Manrope, the real logo, a compact back link and four responsive information cards. Updated its enquiry explanation to include WhatsApp.

## Deliberately not applied

- **Merging every stylesheet:** the shared component, site and navigation files retain their ownership and cascade. Token consolidation is applied; a large mechanical merge would need a separate rendered comparison and offers little immediate benefit.
- **Animating header width/max-width:** retained the current clip-path treatment and the user's fixed-to-pill behavior. Animating layout properties can cause the very jitter the user asked to remove.
- **Hero image fade and extra shortcuts:** retained the selected sharp split, existing hero copy/spacing and nearby proof strip. Extra pills and duplicate badges would add clutter.
- **Expanded mobile proof descriptions:** the user explicitly requested a concise, inline mobile proof strip. The longer descriptions remain available on larger screens.
- **Two-line title truncation:** the user requested that content not be cut off. Titles continue wrapping in full.
- **Replacing native validation:** existing native required/type/date/number constraints remain reliable and keyboard accessible. A second validation system would add maintenance without a demonstrated failure.
- **More about-section icons and branch strip:** the current numbered services and footer already communicate these details. Extra decoration and repeated locations are unnecessary.
- **Replacing the bilingual footer logo with an invented vector:** no true matching vector source was provided. The existing SVG is a bitmap wrapper, so relabelling it SVG would not make the logo sharper. The real bilingual white logo is preserved.

## Verification

`npm run check:production` passes: public/staff build, 29 tests, artifact checks and isolated production HTTP smoke checks. Added a focused test that verifies the WhatsApp recipient cannot be changed by enquiry text and that package details survive URL encoding.

The 21st catalog search required sign-in. The local 21st review completed and reported informational hard-coded colour findings; it reported no blocking accessibility findings in the inspected files. Existing gradient stops and surface variants remain explicit rather than being forced into incorrect shared tokens.

No staff records were published or edited as part of this review. A real WhatsApp message was not sent. Third-party playback and deployment requirements remain tracked in the production checklist.

Native Edge visual check: the redesigned privacy page renders with the complete logo, back action, Manrope styling and aligned information cards.

Public-page visual check: hero and proof icons remain intact. Experience rows retain aligned desktop descriptions. Anchor tracking includes the scroll-margin clearance so an anchor click highlights its destination section.
