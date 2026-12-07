# Jumbo Travel design review archive

This snapshot preserves the original public source and configuration for Designs 1–5, including the design picker. Production uses Design 5. The archive lives outside `public/` and is excluded from deployment.

## Preview

Run these PowerShell commands from the repository root. They copy the snapshot and shared assets into a new temporary folder, leaving the working copy intact.

```powershell
$review = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ("jumbo-design-review-" + [guid]::NewGuid()))
Copy-Item -Path '.\delete\design-review\*' -Destination $review.FullName -Recurse
Copy-Item -LiteralPath '.\public' -Destination $review.FullName -Recurse
Set-Location -LiteralPath $review.FullName
npm.cmd ci
npm.cmd run dev:frontend -- --port 5174
```

Open `http://127.0.0.1:5174/?design=1` and use the design picker to review the five options. The archive’s Vite server fetches published packages and films from your local backend on port 3001. If you need to review those sections, start the backend from the repository root in a separate terminal using `npm.cmd run backend` and your local development configuration. A backend, environment files, credentials, and database are excluded from this snapshot.

## Restore for continued development

Use a new, separate working directory for restoration. Copy the archived frontend and a compatible backend into that directory, then compare the restored files with the active application before adopting changes. Do not overwrite or remove the active workspace to review the archive. The archived `vite.config.ts` still expects the staff entry point under `backend/`.
