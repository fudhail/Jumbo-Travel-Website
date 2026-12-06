# Jumbo Travel prototypes

Jumbo Travel website with five React + TypeScript design variants and a self-hosted staff content panel. Packages and videos load from the Node + SQLite content API.

## Run locally

Use Node.js 22 and npm.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies |
| `npm run backend:setup` | Set the staff password (hidden interactive prompt) |
| `npm run dev` | Start the API and Vite at http://localhost:5173 |
| `npm run typecheck` | Check TypeScript |
| `npm test` | Run frontend utility and backend integration tests |
| `npm run build` | Type-check and generate the production bundle in `dist/` |
| `npm start` | Serve the production website, staff panel, API, and media (HTTPS proxy required) |
| `npm run preview` | Preview static build assets only; does not start the API |

Open `/` for Design 1, `/?design=2` or `/design-2` for Design 2, and `/?design=3` or `/design-3` for Design 3. The comparison controls update the query parameter. An explicit valid `design` query overrides the path. Design 3 combines Design 2's split hero and copy with Design 1's hero image, typography, sections, and corners. Orange is reserved for CTA controls. Design 2 retains its original Work Sans typography and asymmetric corners. Design 4 preserves the revised Design 2 with Manrope typography, Design 1 corners, and a contained logo; open `/?design=4` or `/design-4`.

## Structure and content

- `src/app/` composes the page and owns design selection, active filters, and the selected journey.
- `src/components/` holds layout, shared icons, sections, and the package carousel, dialog, and enquiry form.
- `src/data/` holds mock offers, destinations, experiences, film metadata, and image references.
- `src/config/site.ts` holds logos, phone and email, social links, addresses, opening hours, and navigation.
- `src/styles/` holds global and shared component styles plus the Design 2 overrides. Design 1 uses the shared baseline.
- `src/types/` and `src/utils/` hold the travel contracts and pure email and Instagram helpers.

## Staff content management

Run `npm run backend:setup`, then `npm run dev`. Open `http://localhost:5173/backend/` to sign in. Staff can edit packages and videos, upload media, save drafts, publish changes, unpublish listings, and reorder content. Existing source content seeds a new database once.

See [backend/README.md](backend/README.md) for the feature plan, setup, deployment on Jumbo's server, persistent storage, and backups. Node 22.17+ in the 22.x series is required. No default password is supplied.

The public website reads `GET /api/content`. All five designs share the same published content. Seed files in `src/data/` are initialization fixtures; editing them does not overwrite existing staff content. Keep the persistent database and uploaded media between deployments.

Enquiries open a draft addressed to `hello@jumbotravels.com`. The visitor reviews and sends it in their email app. The copy action uses the clipboard where available and otherwise exposes selectable text. Images, fonts, and any configured Instagram embeds use external hosts.


## Mobile layout comparison

Open `/?design=5` or `/design-5` for the mobile refinement of Design 4. Design 4 remains the baseline. Design 5 retains its colours, imagery, typography and desktop layout while refining tablet and phone spacing, the hero, carousels, navigation, enquiry controls, and footer. The development comparison controls sit below content and are hidden in production for Design 5.

The staff panel uses touch-sized controls, single-column editors on phones, persistent editor actions, visible mobile sign-out, and 16px inputs to avoid automatic mobile zoom. Browser rendering at specific device sizes still requires visual QA.
