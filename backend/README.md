# Jumbo Travel staff content panel

The staff panel lives at `/backend/`. Node serves the API, uploaded media, and the built website from one origin. SQLite stores packages, videos, drafts, published versions, and staff sessions. No separate database server or paid CMS is required.

## What staff can manage

- **Packages:** create, duplicate, edit, reorder, publish, unpublish, and remove listings. Edit titles, destinations, categories, durations, badges, prices, descriptions, inclusions, options, and the booking context shown in the enquiry dialog.
- **Categories:** use the dedicated Categories workspace to rename and reorder homepage filters and upload optional category images for the hero. Existing package filters and preset imagery remain the fallback when no image is assigned.
- **Videos:** manage titles, destinations, captions, poster images, Instagram reel/post links, MP4 sources, and optional caption-file URLs.
- **Story sources:** choose Instagram reel, Upload MP4, or Upload image. Instagram links display the official embed and do not require a separate cover upload. Uploaded MP4s use the website's native player; uploaded images display as photo stories. Staff can select individual stories or use the automatic Meta Instagram feed.
- **Media:** upload JPEG, PNG, WebP, and MP4 files, or use existing HTTPS media URLs. Images are limited to 10 MB and MP4 files to 100 MB.
- **Publishing:** save draft changes without replacing the live version. Publish when ready. Unpublish to remove an item from the website while retaining it in the panel. Removal requires confirmation.
- **Ordering:** move entries up or down. Ordering is applied immediately to the published website.
- **Review:** use the editor preview before publishing, then open the website to check the public result.

The staff panel uses one agency staff password. Package and general travel enquiries are saved in SQLite and available in the staff enquiry inbox. Homepage copy, hero images, and contact information remain in the frontend source.

## Google Sheets and enquiry email

The private development spreadsheet has been created. Automatic forwarding is disabled until a Google Apps Script deployment is approved and configured. Submissions continue to be saved in the staff inbox, with new submissions queued for delivery.

The Apps Script source is `backend/google-enquiries.gs`. Its `setup` function creates an enquiry spreadsheet and private script properties. Set `RECIPIENT` to the correct account for the environment. Use separate development and production spreadsheet deployments and databases. Development sends to `fudhailmrahman@gmail.com`; production sends to `holidays@jumbotravels.com`. The script checks that the recipient matches the environment and records the email delivery timestamp against each unique reference.

After deploying a server-accessible web app, configure the webhook URL and secret in Staff > Integrations, or use `ENQUIRY_WEBHOOK_URL` and `ENQUIRY_WEBHOOK_SECRET` in the private backend environment. The optional Sheet URL is a staff shortcut to the spreadsheet configured in the script. Keep the secret out of source control. The server retries undelivered submissions every minute and acknowledges only successful spreadsheet and email delivery.

External MP4 and caption URLs must end in `.mp4` and `.vtt` respectively. When using captions from another origin, both media hosts must allow cross-origin requests (CORS). Uploading MP4s to this server avoids needing a separate video host. Caption file uploads are not included; supply an HTTPS `.vtt` URL.

For Instagram, open a public reel or post, choose Share, and copy its individual link. A profile URL such as `https://www.instagram.com/jumbotravels/` does not select an individual reel. Instagram controls the profile bar, buttons, and comments in its embed. The Videos & Travel Stories page has a **Public video source** setting for Instagram API reels, staff uploads, or both. Both is the default, with API reels first; if the API feed is unavailable, published staff stories are shown instead. Use Staff > Integrations to configure a Meta Instagram Login access token for the professional account, with `instagram_business_basic` permission. Enter the account ID if needed. The token must be renewed before it expires. Meta is tried first; optional InstaGapi is tried on empty/unavailable Meta feeds; published staff stories remain the final fallback. Environment defaults also support `META_ACCESS_TOKEN`, `META_ACCOUNT_ID`, `INSTAGAPI_API_KEY`, and `INSTAGAPI_USERNAME` (defaults to `jumbotravels`). Keep the key private. Successful reel results are cached for 15 minutes. For video-only playback without Instagram's embed interface, upload an MP4 owned by the agency. Uploaded videos play muted when visible and pause off-screen; reduced-motion preferences disable automatic playback.

## Everyday editing

Open an item with **Edit**, or choose **Add package** / **Add story**. The live preview appears at the top. For packages, edit the title, destination, duration, badge, price, and first two inclusions directly on the card. Click the image to replace it. Choose a holiday type and add the description below. **Extra details** holds the full inclusions list, options, and booking notes; existing custom values are preserved. Blank badge and booking-note fields use standard defaults.

Use **Save draft** to save privately, then **Publish** or **Publish changes** when ready. **Live** means a published version exists; **Unpublished edits** means saved changes have not replaced that version. Preview updates immediately without changing the public website. The list arrows change public order immediately and appear only when no search or status filter is active.

## First local run

Use Node.js **22.17 or newer in the 22.x series**. This version includes the native SQLite and TypeScript-stripping features used here; Node prints experimental-feature notices. Install dependencies at the project root with `npm ci`.

From the project root:

```powershell
npm.cmd run backend:setup
npm.cmd run dev
```

On Linux/macOS, use `npm` instead of `npm.cmd`.

Setup prompts for a password of at least 12 characters and does not display it. Only a salted password hash is stored. Run setup again to change the password and invalidate existing sessions. There is no default password.

- Website: `http://localhost:5173/`
- Staff panel: `http://localhost:5173/backend/`
- API: `http://127.0.0.1:3001/api/content`

The development command starts both Vite and the API. Port 5173 must be available; the development server does not silently switch ports because authentication depends on the origin. Stop any older Vite process first. Vite proxies `/api` and `/media` to Node. `npm run backend` starts only the API; `npm run dev:frontend` starts only Vite.

Existing package and video content is seeded once when the database is created. Later starts do not recreate removed items. An empty published collection stays empty.

## Files and persistence

```text
backend/
  admin/          React staff panel and styles
  server/         HTTP server, validation, authentication, and SQLite storage
  tests/          API integration tests
  index.html     Staff panel build entry
  setup.mjs      Interactive password setup
  dev.mjs        Combined local development command
  start.mjs      Production entry
  data/          Runtime database and uploaded media; excluded from source control
```

The default persistent directory is `backend/data/`. Keep it between deployments. Do not put the database or environment file in the public `dist/` directory. Uploaded files are available at `/media/`; the server generates their filenames. Deleting a content entry does not delete shared uploaded media.

## Hosting on Jumbo's server

Windows and Linux both work. The server must support a long-running Node process and persistent writable storage. A static-only hosting account cannot run the API.

1. Copy the application source, lockfile, and `public/` assets to the server. Run `npm ci` and `npm run build` from the project root. Keep the seed source files under `src/data/` because the server uses them when initializing a new database.
2. Copy `backend/.env.example` to `backend/.env`. Set `PUBLIC_ORIGIN` to the exact public HTTPS origin, for example `https://www.example.com`. Use the real Jumbo domain, with no trailing path. Set `DATA_DIR` to a persistent directory outside the release folder if releases replace the application folder. Set `HOST=127.0.0.1` and `PORT=3001` when using a local reverse proxy. Configure `META_ACCESS_TOKEN` and optional `META_ACCOUNT_ID` using private environment settings or Staff > Integrations; `INSTAGAPI_API_KEY` is an optional fallback.
3. Run `npm run backend:setup` using the same environment and data directory as the production service.
4. Run `npm run start:production` as a managed background service under a restricted service account. Configure the server's existing web server to terminate HTTPS and forward the website, `/backend/`, `/api/`, and `/media/` to Node on its loopback port. Preserve the browser's `Origin` header. Configure upload limits to allow the chosen media limits. HTTP byte ranges must reach Node for MP4 playback.
5. Open the public HTTPS staff URL, sign in, save a draft, publish it, and confirm the change on the public website. Restart the Node service and confirm the content remains.

Production cookies require HTTPS. Use `npm run dev` for local HTTP testing; `npm run start:production` intentionally enables production authentication settings. The production server serves the built website and panel from `dist/`; Vite is not needed in production. Server-specific service registration and HTTPS proxy configuration depend on Jumbo's hosting environment.

## Backup and recovery

Stop the Node service, copy the entire persistent data directory (database and media together) to a protected backup location, then restart the service. Take a backup before deployments and content migrations. Protect backups because the database contains password hashes and sessions.

To restore, stop the service, restore the matching database and media directory, verify `DATA_DIR`, and restart. Run password setup again if staff sessions should be invalidated. Do not restore only `dist/`: the website build does not contain staff content.

## Validation

```powershell
npm.cmd run build
npm.cmd test
```

The API tests use temporary databases and media directories. They must not change production content. Builds type-check both the public site and staff panel.

## Content API

`GET /api/content` returns `{ packages, videos }`, containing only published snapshots in their configured order. `GET /api/categories` returns `{ categories, images }`, with optional uploaded image URLs keyed by category name. `GET /api/instagram/reels` returns `{ mode, reels }` from Meta Instagram first, then InstaGapi if configured. The public site loads this feed separately; a reels API failure leaves published content available.

Staff API endpoints are under `/api/admin/`. Reads require a staff session except the session-status endpoint. Writes require the configured origin and a valid session, except login. Session cookies are HTTP-only. Content edits carry a revision number so another editor's changes are not silently overwritten.

## Production hardening and launch checks

Production startup rejects a missing or empty public/staff build, a missing or malformed staff credential, and an invalid HTTPS origin. Responses use a production Content Security Policy, HSTS for the current host, frame denial, MIME sniffing protection, a referrer policy, and a restrictive permissions policy. Staff pages and API responses carry `noindex`. Only allowed static file types are served; environment files, archives and databases are not release assets.

The current login limiter uses the socket peer address and does not trust arbitrary forwarded IP headers. When every client reaches Node through one proxy, clients share its rate-limit bucket. Apply per-client login rate limiting at the trusted reverse proxy if required, while retaining application limits. Do not expose Node directly to the internet or blindly trust user-provided forwarding headers.

Use the maintained Node 22.x release supplied by your server administrator. Start the service under a restricted account, set automatic restart and log rotation, and monitor `/api/content`. Keep passwords and data out of logs and public backups. Verify proxy upload limits for 100 MB videos, request timeouts, and MP4 byte ranges.

The complete release gate and unresolved deployment checks are tracked in [docs/PRODUCTION_CHECKLIST.md](../docs/PRODUCTION_CHECKLIST.md). `npm run check:production` runs automated release checks against isolated temporary storage.

## Render deployment

Use [docs/RENDER_DEPLOYMENT.md](../docs/RENDER_DEPLOYMENT.md) for exact dashboard settings, persistent storage and private staff credential setup. `npm start` selects production automatically on Render and keeps the local combined-development behavior elsewhere. Render supplies the default HTTPS origin through `RENDER_EXTERNAL_URL`; a custom domain needs an explicit `PUBLIC_ORIGIN`.

Integration credentials entered through staff settings are encrypted in SQLite using AES-256-GCM. The server creates a random key in DATA_DIR/.integration-key with owner-only permissions where supported. Protect the DATA_DIR mount and backups; back up the key alongside the database, because losing it makes saved credentials unreadable. Existing plaintext credentials remain readable and are encrypted when settings are next saved. Environment credentials remain in the environment unless explicitly entered in staff settings.

After changing google-enquiries.gs, redeploy the Apps Script web app. The staff Google connection check authenticates the configured secret and recipient and verifies the Enquiries sheet without sending mail or writing rows. If a spreadsheet link is supplied, delivery checks that its ID matches the script before sending enquiry data; the script also checks the ID on each delivery. Keep the script and server updated together.
