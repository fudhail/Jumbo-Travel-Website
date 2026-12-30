# Jumbo Travel

**Windows Server / IIS deployment** · [Download this branch as a ZIP](https://github.com/fudhail/Jumbo-Travel-Website/archive/refs/heads/windows-iis.zip) · [Installation and update guide for IT](deploy/iis/README.md)

For the client server, follow the IIS guide first. The local development commands below use different settings.

Jumbo Travel's public website and self-hosted staff content panel. Design 9 is the default (`/?hero=9`); Design 2 is the only alternate (`/?hero=2`).

## Local setup

Use a maintained Node.js 22.x release, version 22.17 or newer. Windows and Linux are supported.

```powershell
npm.cmd ci
npm.cmd run backend:setup
npm.cmd run start
```

Use `npm` instead of `npm.cmd` outside Windows. Setup uses a hidden password prompt; do not commit credentials.

- Website: http://localhost:5173/
- Staff panel: http://localhost:5173/staff
- API: http://127.0.0.1:3001/api/content

`npm run start` runs Node and Vite locally. On Render or with `NODE_ENV=production`, it serves the built website, staff panel and API from one production Node process. `npm run dev` explicitly starts local development. `npm run dev:frontend` and `npm run backend` run them separately. Keep port 5173 available: authentication requires the exact origin.

## Validation

```powershell
npm.cmd run check:production
npm.cmd audit --cache .npm-cache
```

The production check builds both entry points, runs utility and API integration tests, checks the output for private files and prototype UI, and starts an isolated production server for HTTP smoke checks. All test databases and credentials are temporary; existing agency content is untouched.

`npm run typecheck` checks TypeScript. `npm run build` produces `dist/`. `npm run preview` serves static files only and does not start the API.

## Production deployment

For Render, follow [the Render deployment guide](docs/RENDER_DEPLOYMENT.md).

See [the production checklist](docs/PRODUCTION_CHECKLIST.md) and [backend deployment instructions](backend/README.md). The local application checks do not certify Jumbo's server configuration.

Build from the application root with `npm ci` and `npm run build`, then use `npm run start:production` behind an HTTPS reverse proxy. Deploy the runtime source modules as well as `dist/`: the backend imports seed data and validation utilities from `src/`. Do not deploy only the frontend build. Exclude `delete/`, `.npm-cache/`, development credentials and test data from the release. Never copy environment files, databases or backup archives into `dist/`.

Keep `DATA_DIR` on persistent writable storage. Back up the database and media together before replacing a release. Production startup requires an exact HTTPS `PUBLIC_ORIGIN`, a valid configured staff credential, and built public and staff entry pages.

## Content and scope

Staff manage packages, travel stories, homepage categories and category imagery, uploads, drafts, publishing, unpublishing and order. The public site reads published snapshots from `/api/content` and category settings from `/api/categories`. Initial records seed a new database once; editing seed modules does not overwrite existing staff content.

The preview-first editor updates locally before publishing. Published content remains unchanged until staff publish. Reordering applies immediately. One shared staff credential is supported; individual accounts, roles, booking, payment and an enquiry inbox are outside this release.

Package and general enquiries are saved in the staff inbox. Optional Google Sheets and automatic email delivery are configured through the backend as described in `backend/README.md`. The public contact email is `holidays@jumbotravels.com`. Uploaded MP4s use the native player. Instagram uses the official embed with an external-link fallback; Instagram controls its player interface. Staff can choose Instagram API reels, uploaded stories, or both for the Films section. Both is the default, with reels first; uploaded stories remain a fallback if the API is unavailable. Configure the official Meta Instagram feed under Staff > Integrations. InstaGapi is an optional demo fallback and published uploads remain available. Credentials stay server-side and successful results are cached for 15 minutes.

## Source layout

- `src/app/`: page composition and content loading.
- `src/components/`: sections, navigation, carousel, enquiry dialog and media players.
- `src/styles/`: shared, site and navigation styles.
- `src/config/site.ts`: agency contact details and navigation.
- `src/data/`: seed packages, stories, destinations and image URLs.
- `backend/admin/`: staff editor.
- `backend/server/`: authenticated API, SQLite and static/media serving.
- `scripts/`: production artifact and HTTP checks.
- `docs/`: launch checklist and verification record.
- `delete/`: local recoverable archive of unused prototypes, original media and old review evidence; excluded from release. See `delete/MOVED-FILES.txt` for original paths.
