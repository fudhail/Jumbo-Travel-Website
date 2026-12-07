# Jumbo Travel — Redesign Changelog

Summary of UI, layout, mobile responsiveness, and interaction updates across the **Staff Content Studio** (`/backend/`), the **Public Website** (`/`), and the **Website Information Page** (`/privacy.html`).

---

## 1. Staff Content Studio (`backend/admin/`)

### Files Added / Modified
- `backend/admin/AdminIcons.tsx` *(new)* — Consistent `1.75px`-stroke vector SVG icon set (`PackageIcon`, `FilmIcon`, `GlobeIcon`, `ExternalLinkIcon`, `LogOutIcon`, `PlusIcon`, `SearchIcon`, `CopyIcon`, `EditIcon`, `UploadIcon`, `ImageIcon`, `VideoIcon`, `InstagramIcon`, `EyeIcon`, `EyeOffIcon`, `TrashIcon`, `CheckIcon`, `AlertIcon`, `GridIcon`, `ListIcon`, `OrderArrow`).
- `backend/admin/main.tsx` — Redesigned studio shell, login card, dashboard, and split-pane editor modal.
- `backend/admin/EditorField.tsx` — Added drag-and-drop media upload zones, quick-pick category chips, and an interactive inclusions tag builder.
- `backend/admin/PackageFields.tsx` — Grouped package editing into `Package essentials`, `Story & highlights`, and collapsible `Extra options & booking notes`.
- `backend/admin/VideoFields.tsx` — Replaced flat source buttons with visual story format cards (`Instagram reel`, `Upload MP4`, `Photo story`) and contextual helper guidance.
- `backend/admin/ContentPreview.tsx` — Sticky live preview with a `Card` / `Enquiry view` tab switcher for packages (preserving direct card editing) and realistic `9:16` previews for stories.
- `backend/admin/studio.css` — Consolidated studio styling into one token-driven stylesheet with desktop split-pane layout and dedicated mobile/tablet breakpoints.

### Key Studio Improvements
- **Login & Workspace Shell:** Atmospheric login framing with password visibility toggle; desktop sidebar with section icons, live item counts, and private-draft guidance; sticky frosted topbar.
- **Dashboard & Library:** Clickable KPI summary cards (`Total`, `Live on website`, `Unpublished changes`), search bar with clear button, status filter counts, **List / Grid** view toggle, story format badges (`Reel` / `MP4` / `Photo`), package meta chips, inline `Duplicate` action, and `Ctrl+S` / `Cmd+S` draft saving.
- **Split-Pane Editor & Mobile View:**
  - Desktop (`>= 1000px`): Side-by-side form and sticky live preview inside `dialog.editor`.
  - Mobile & Tablet (`<= 999px`): Full-bleed `100dvh` sheet with safe-area insets and a sticky **Edit details / Live preview** tab bar (`mobileTab`) so the preview never buries form fields on phones; validation errors auto-switch back to `Edit details` before focusing the invalid field.
  - Small Phones (`<= 640px`): Unified sticky mobile header (hiding redundant topbar), horizontally scrollable filter pills, stacked media upload cards, wrap-safe row actions, and mobile-safe inline card inputs without horizontal overflow.

---

## 2. Public Website (`src/`)

### Files Modified
- `src/components/ui/Icon.tsx` — Added `GlobeIcon`, `CompassIcon`, `ConciergeIcon`, `PlaneIcon`, `MapPinIcon`, `BriefcaseIcon`, and `PhoneIcon`.
- `src/components/layout/Header.tsx` & `src/styles/navigation.css` — Added `IntersectionObserver` active-section highlighting (`aria-current="location"`), active link indicator bar, and a mobile drawer contact bar (**Call** + **WhatsApp**) below `900px` so phone visitors have quick contact actions even when `.header-phone` is hidden.
- `src/components/sections/Hero.tsx` & `src/styles/site.css` — Preserved the split hero layout and subtle orbital background ring (`.hero:after`), added descriptive hero `alt` text, and tightened mobile hero spacing (`<= 600px`) so the CTA and proof bar sit closer to the first fold.
- `src/components/sections/BrandProof.tsx` & `src/styles/site.css` — Replaced the 3 CSS border pseudo-element `.globe-mark` circles with distinct vector SVG icons (`GlobeIcon`, `CompassIcon`, `ConciergeIcon`) inside tinted circular badges (`.proof-badge`).
- `src/components/sections/PackagesSection.tsx`, `src/components/packages/PackageSlider.tsx`, `src/components/packages/PackageCard.tsx`, & `src/styles/components.css` — Added static loading skeleton cards, scroll-aware Previous/Next button states + progress bar, hover card elevation, `+N more` inclusion count pill, `85%` mobile card width for swipe peek, and a horizontal scroll fade mask on mobile category filters.
- `src/components/packages/EnquiryForm.tsx` — Wired `createWhatsApp` to add a **Send on WhatsApp** CTA alongside **Continue to email** and **Copy enquiry instead**, keeping native form validation constraints intact.
- `src/components/sections/DestinationsSection.tsx` — Surfaced destination descriptions on cards and added hover arrow motion.
- `src/components/sections/VideoSection.tsx` — Added `9:16` loading placeholders and an accessible photo-story preview `<dialog>` when clicking photo stories.
- `src/components/sections/ExperiencesSection.tsx` — Kept experience descriptions visible on mobile by stacking title and description vertically and added hover row tinting.
- `src/components/sections/CruiseSpotlight.tsx` — Styled `"JOURNEYS WORTH SHARING"` as a frosted glass pill badge and adjusted heading wrapping (`break-word`).
- `src/components/sections/ContactSection.tsx` — Added a **WhatsApp us** CTA button next to the phone call button.
- `src/styles/globals.css` — Defined shared brand CSS tokens (`--navy`, `--teal`, `--orange`, `--surface-pale`, `--muted`, `--line`, `--radius-card`, `--shadow-card`, `--shadow-hover`), unified light/dark focus rings, and added `overflow-x: clip`.

---

## 3. Privacy & Website Information Page (`public/`)

- `public/privacy.html` & `public/website-information.css` — Replaced plain `Arial` styling with `Manrope`, added a sticky branded header with the Jumbo Travel logo and `"Back to Jumbo Travel"` pill, organized sections into a 2-column responsive card grid (`01`–`04`), updated the favicon link to `/favicon.jpg?v=20261207` (fixing a 404 for `/favicon.svg`), cleaned up policy link spacing, and documented the prefilled WhatsApp enquiry flow.

---

## 4. Live Chrome Browser QA Fixes

Verified in Chrome DevTools at Desktop (`1440×900`) and Mobile (`390×844`) and fixed:
- **`PackageDialog` desktop clipping & backdrop:** Added `margin: auto`, `overflow-y: auto`, `max-height: min(92dvh, 860px)`, tighter panel padding, and a deeper blurred backdrop (`rgb(14 29 72 / .68)`) so the full enquiry form and action buttons stay accessible without bottom clipping.
- **Floating pill navigation alignment & shadow:** Matched `.site-header.is-floating::before` width to `.shell` (`min(1440px, 92vw)`) and added `drop-shadow` elevation so wide white sections (`BrandProof`, `Experiences`) no longer peek awkwardly past the pill edges.
- **Mobile hamburger focus ring:** Preserved `border-radius: 50%` on `.site-header .menu-button:focus-visible` instead of a rounded-square outline.
- **Mobile Contact Band `"WhatsApp us"` button & Utility Bar:** Centered `.contact-wa` and `.whatsapp-btn` contents (`justify-content: center`) so icons and labels stay grouped when full-width on mobile; removed `max-width: 150px` on the mobile utility bar tagline to avoid awkward two-line wrapping.
- **Destination card legibility & 1-item carousel controls:** Strengthened `.destination-overlay` bottom gradient scrim and added subtle text shadow on `.destination-copy`; hid `.slider-controls` when a filtered category has only 1 item (e.g., `Cruises`).
- **Staff login polish:** Added an accessible hidden username field (`autoComplete="username"`) to satisfy Chromium's password-form heuristic, unified input `:focus-visible` to a single navy ring (eliminating the double border), and kept the compact `Content Studio` pill visible on mobile.
- **Staff Card UI & Options menu:** Unified list row action buttons (`Publish`, `Unpublish`, `Edit`, `↑ ↓`, `⋯`) to a matching `36px` height (`40px` on mobile), fixed `.status-dot` shrinking, added an accessible `⋯` options menu (`Publish`, `Unpublish`, `Duplicate`, `Delete`) with outside-click/Escape dismissal, and redesigned Grid View cards with top-left status badges, top-right order controls, clean category/price headers, and an uncluttered footer.
- **Travel Films horizontal carousel & opaque floating pill:** Converted `.video-grid` in `VideoSection.tsx` from a wrapping 3-column grid into a horizontal `scroll-snap` carousel with progress indicator and prev/next controls so 4+ stories never orphan onto a second row; made `.site-header.is-floating::before` solid `#fff` to eliminate faint white-text ghosting over dark sections.
- **Travel Films card alignment & Instagram overlay fix (`VideoSection.tsx`, `video.css`):** Aligned `.video-carousel` flush with `.shell` (`4` cards across on desktop, `2.6` on compact desktop, `2.15` on tablet, `78%` on mobile), moved Instagram embed location/title below `.film-visual` so text never overlaps Instagram's white footer, added `.film-shade` scrim behind uploaded video titles, and added right padding on `.film-overlay-title.has-duration` so titles stay clear of the duration pill.
- **Staff Enquiries & Destinations pages (`EnquiryInbox.tsx`, `DestinationManager.tsx`, `main.tsx`, `AdminIcons.tsx`, `studio.css`):** Redesigned Enquiries into a cohesive studio master-detail inbox with status filter pills (`All requests`, `New`, `Contacted`, `Closed`), quick page search, proper singular/plural counts (`1 enquiry`), copyable reference pill, clickable `mailto:`/`tel:` contact cards, Traveller Message callout, segmented status picker, character-counted private notes, and responsive mobile layout. Redesigned Destinations with status filter pills, search, thumbnail cards, `OrderArrow` homepage reordering (`/api/admin/destinations/order`), drag-and-drop photo uploader + URL input, custom-styled `<select>` dropdowns, `⋯` delete menu, and a live website destination card preview. Added `InboxIcon` in the sidebar and contextual topbar badges.
