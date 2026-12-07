# Deploy Jumbo Travel on Render

The application uses one persistent Node server for the public website, `/backend/`, `/api/` and `/media/`. Do not run Vite in production.

## Fix the existing service

1. Commit and push these application changes to the branch connected to Render. Local changes are not deployed until they reach that branch.
2. In the Render service settings, use:

   - Build command: `npm ci --include=dev && npm run build`
   - Start command: `npm run start:production`

   `npm run start` also detects Render and selects production mode. Locally it continues to start the frontend and API together.
3. Set these environment variables in the Render dashboard, not in a committed `.env` file:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` |
   | `DATA_DIR` | `/var/data/jumbo` with a disk mounted at `/var/data`; `backend/data` only for temporary testing without a disk |
   | `ADMIN_PASSWORD` | A private password of 12-128 characters; hashed by the server at startup |
   | `PUBLIC_ORIGIN` | Optional for the default Render domain; set the exact HTTPS origin for a custom domain, without a trailing slash |

   The server uses Render's `RENDER_EXTERNAL_URL` when `PUBLIC_ORIGIN` is unset. Keep Render's assigned `PORT`; do not hard-code the local development port.
4. Attach a persistent disk at `/var/data`. The database and uploaded media are then stored beneath `/var/data/jumbo`. The current SQLite/local-upload architecture requires a paid disk-capable service for durable content. A free service has ephemeral storage and is unsuitable for retaining staff edits/uploads.
5. Redeploy. Check `/`, `/backend/` and `/api/content` on the public HTTPS domain. The absence of `backend/.env` in Render is expected; dashboard environment settings provide production configuration.

A newly created cloud database seeds initial records once. Your local database and uploaded videos are not included by Git. If you need existing local staff content in Render, migrate the database and matching media together using the protected backup procedure. Do not copy a live SQLite file or place data under `dist/`.

## Production environment file

A private `backend/production.env.local` file can be imported through Render's Add from .env option. It contains a generated staff password and must not be committed or shared. Its default `DATA_DIR=backend/data` allows testing without a mounted disk, but staff changes and uploads are ephemeral until you configure persistent storage. The file is ignored by Git. Render supplies the public URL and port automatically; mount the persistent disk described above before using its DATA_DIR.

Set `ADMIN_PASSWORD` directly for the simplest setup. The server derives a salted scrypt hash at startup and does not log the password. Sessions are invalidated when the service restarts with a newly derived hash. Do not also set `ADMIN_PASSWORD_HASH`.

## Optional: generate a pre-hashed staff password

Run locally in an interactive terminal:

```powershell
npm.cmd run backend:hash-password
```

Use `npm` outside Windows. The password is entered twice without echo. The script writes only the salted hash to `backend/staff-password-hash.local` and does not alter the local database password. The file is ignored by Git and blocked by the development server. Copy its full contents into Render's `ADMIN_PASSWORD_HASH` secret environment setting. Do not paste the hash into a support chat, commit it or expose it in logs. Regenerating the file overwrites the prior exported hash, so copy the intended value before generating another.

Keep this environment value stable across deployments. Changing it invalidates existing staff sessions. There is no default password and production startup intentionally refuses to run with no valid credential.

Use the dashboard settings above; no Blueprint file is required. Set the health check path to `/api/content`, which checks the server and database together. Keep the repository root as the service root directory and use Node 22.17 or later within Node 22, as specified in `package.json`.

## Hosting alternatives

Vercel supports frontend hosting and backend Functions. This application is not currently structured as stateless Functions: it stores SQLite data and uploads on the server's local disk. Hosting the current application entirely on Vercel would require adapting the backend and moving data/media to suitable external storage. Hosting the complete application on one Render web service avoids that migration and keeps the staff panel and API on the same origin.

## Verification and operations

- Run `npm run check:production` before pushing. Tests include the Render environment defaults and the production launcher serving the website, staff panel and API from one port without Vite.
- Check the public HTTPS login, publish/unpublish, upload/playback and restart persistence with staging records before relying on the deployment.
- Back up the persistent data directory and verify recovery. Disk persistence is not a substitute for a recovery plan.
- If using a custom domain, update `PUBLIC_ORIGIN` before testing staff writes from that domain.
- Preserve the browser's `Origin` and video `Range` headers through any extra proxy/CDN.

## Official references

- [Render web services and port binding](https://render.com/docs/web-services)
- [Render default environment variables](https://render.com/docs/environment-variables)
- [Render persistent disks](https://render.com/docs/disks)
- [Render free-service storage limitations](https://render.com/docs/free)
- [Vercel Functions](https://vercel.com/docs/functions)

## Storage permission failure

`EACCES: permission denied, mkdir /var/data/jumbo` means the configured directory is not writable. Confirm a persistent disk is actually mounted at `/var/data`, or temporarily set `DATA_DIR=backend/data` in the dashboard and redeploy. Do not use the temporary path for durable agency content. Changing the local env file does not change Render dashboard values.
