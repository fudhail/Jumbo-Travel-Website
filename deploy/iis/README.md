# Jumbo Travel on Windows Server with IIS

Use the **windows-iis** branch. This release includes the blue website, staff panel and Node API. IIS handles HTTPS and proxies every route to one Node process on 127.0.0.1:3001. SQLite and media live on the local server. A fresh download has no client database, staff password or private integration keys.

## 1. Prepare the server

Use a dedicated Windows Server installation or an IT-managed IIS host. The installer assumes drive C, the standard 64-bit Node installation path and a dedicated HTTPS hostname on port 443. It does not change other IIS sites, DNS, certificates, firewall rules or server-wide ARR settings.

- Install IIS with Management Console, [URL Rewrite 2](https://www.iis.net/downloads/microsoft/url-rewrite) and [Application Request Routing 3](https://www.iis.net/downloads/microsoft/application-request-routing). In IIS Manager select the server, open **Application Request Routing Cache → Server Proxy Settings**, and enable proxy after reviewing the effect on existing sites. See [Microsoft's reverse proxy instructions](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing).
- Install the latest patched [Node.js 22 x64](https://nodejs.org/dist/latest-v22.x/) with npm in C:\Program Files\nodejs. The supported range is 22.17 through 22.x. Open a new terminal after installation.
- Download and verify the IT-approved **WinSW-x64.exe** from [WinSW 2.12.0](https://github.com/winsw/winsw/releases/tag/v2.12.0). Save it at C:\Tools\WinSW-x64.exe. Review the [service configuration options](https://github.com/winsw/winsw/blob/v2.12.0/doc/xmlConfigFile.md) before installing.
- Arrange DNS, a trusted certificate for the hostname and network access to HTTPS. Keep TCP 3001 private. Use the company's approved public-facing network or DMZ for customer access. Limit staff access at the gateway where appropriate, including management APIs. Keep outbound access to npm available for the build.

## 2. Build a clean download

[Download the branch ZIP](https://github.com/fudhail/Jumbo-Travel-Website/archive/refs/heads/windows-iis.zip) using a GitHub account with repository access. Extract it to a fresh staging directory on Windows x64. Open a normal terminal in the extracted folder containing package.json and run

```powershell
.\deploy\iis\Build.cmd
```

Wait for **Build and production checks passed**. The script runs npm ci, builds both entry points and runs the tests, artifact inspection and isolated HTTP checks. It replaces node_modules. Never run it inside a live release. If the server cannot access npm, build on a matching Windows x64 host and transfer the entire built directory.

Create C:\JumboTravel with write access restricted to Administrators and SYSTEM. Copy the built folder contents into a **new** C:\JumboTravel\app so that package.json, node_modules, src, backend, deploy and dist are directly inside app. Copy files so they inherit the destination permissions. Do not include .git, development credentials, local databases or backups. Verify ordinary users cannot edit the app, installer or WinSW executable.

## 3. Install once

Review the scripts and use the company's script approval/signing process. Use an elevated, interactive Windows PowerShell console. Replace the example hostname with the final lowercase HTTPS origin, without a trailing slash.

```powershell
Set-Location C:\JumboTravel\app
.\deploy\iis\Install.ps1 -PublicOrigin https://travel.example.com -WinSW C:\Tools\WinSW-x64.exe
```

Enter a unique staff password of at least 12 characters twice at the hidden prompt. Save it in the company password manager. The installer creates these folders under C:\JumboTravel, assigns permissions, registers the automatic **JumboTravel** service under LocalService, starts it and checks /api/content.

| Folder | Purpose |
| --- | --- |
| app | Replaceable website and runtime |
| config | Private production.env with hostname, port and data location |
| data | Persistent content.sqlite, uploads and integration key |
| iis | Only web.config goes here. This is the IIS site root. |
| service | WinSW executable and XML |
| logs | Service logs, which IT should rotate and monitor |

The installer stops if these managed folders or the service already exist. For existing client content, migrate a consistent backup of the entire original data folder with the service stopped before opening traffic. The restored database brings its original staff password. Keep any integration secrets outside the repository. Configure integrations separately in the staff panel or private service environment.

## 4. Connect IIS

1. Create a dedicated application pool with **No Managed Code**, then create a site using that pool. Set its physical path to **C:\JumboTravel\iis**. Never point IIS at app, dist, config or data.
2. Bind HTTPS on 443 with the same hostname used for PublicOrigin and select the certificate. Use SNI on shared addresses. Use Anonymous Authentication with the application pool identity and verify read access to the iis folder. The app manages staff sign-in.
3. Keep the browser Origin header and Range requests intact. The supplied web.config rejects non-HTTPS requests and forwards HTTPS requests including query strings. For port 80 use a separate redirect to the canonical HTTPS address if needed. The site allows 120 MiB request bodies for the app's 100 MB videos. Check upstream limits and timeouts too.
4. Open the HTTPS homepage, /api/content and /staff. Sign in, test draft saving, upload and seek through a video, and submit a test enquiry. Confirm the enquiry in the staff inbox. Restart the service and verify persistence before allowing public traffic. Check the service starts after reboot.

## Updates, backups and recovery

- Build a new clean copy in staging. Schedule downtime. Run `Stop-Service JumboTravel` and confirm it has stopped. Back up **all** of data, including hidden files and the integration key, plus config and the current release, to protected storage. Take regular backups and test restoration.
- Replace only app with the new built folder. Grant LocalService read and execute access to the replacement using `icacls.exe C:\JumboTravel\app /grant '*S-1-5-19:(OI)(CI)RX'`. Review any changes to web.config or the service XML separately. Run `Start-Service JumboTravel` and repeat the checks. Do not repeat the installer or password setup on updates.
- To roll back, stop the service and restore the previous app and matching data/config backup. Preserve any newer submissions before reverting a database. Start the service and verify.
- If the initial installation stops at the password prompt, resolve the error and run the commands below from the app directory only if the private configuration is correct and the service has not yet been registered. Password setup replaces an existing password and logs out staff. For earlier failures, inspect the partially created folders before retrying in a clean installation location. Do not discard client data.

```powershell
node.exe --experimental-strip-types --env-file=C:\JumboTravel\config\production.env backend/setup.mjs
# Continue only after password setup succeeds.
C:\JumboTravel\service\JumboTravel.exe install
Start-Service JumboTravel
```

For a 502 response, check the service, logs and `Invoke-RestMethod http://127.0.0.1:3001/api/content`. For 500.19 check IIS module installation and configuration delegation. For login failures check HTTPS, the exact PUBLIC_ORIGIN value and the forwarded Origin header. Restart the service after editing production.env. Configure rate limiting at the gateway because the app sees the proxy address.
