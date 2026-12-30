#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$PublicOrigin,
    [Parameter(Mandatory)][string]$WinSW
)
$ErrorActionPreference = 'Stop'
$root = 'C:\JumboTravel'
$app = "$root\app"
$node = 'C:\Program Files\nodejs\node.exe'
$config = "$root\config\production.env"
$wrapper = "$root\service\JumboTravel.exe"
if ((Resolve-Path "$PSScriptRoot\..\..").Path -ne $app) { throw "Place the built release in $app first." }
if ($PublicOrigin -cnotmatch '^https://[a-z0-9.-]+$' -or [Uri]::CheckHostName($PublicOrigin.Substring(8)) -ne 'Dns') {
    throw 'Use a lowercase HTTPS DNS origin with no path or trailing slash.'
}
foreach ($path in @($node,$WinSW,"$app\dist\index.html","$app\dist\backend\index.html","$app\backend\start.mjs")) {
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing file: $path" }
}
$version = [version]((& $node -v).TrimStart('v'))
if ($version.Major -ne 22 -or $version.Minor -lt 17) { throw 'Install Node 22.17 or newer in the 22.x series.' }
if (Get-Service -Name JumboTravel -ErrorAction SilentlyContinue) { throw 'Service exists. Follow the update instructions.' }
if (!(Get-Service -Name W3SVC -ErrorAction SilentlyContinue)) { throw 'Install IIS first.' }
if (Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 3001 is occupied.' }
foreach ($key in 'DATA_DIR','HOST','PORT','PUBLIC_ORIGIN','ADMIN_PASSWORD_HASH','RENDER','NODE_OPTIONS') {
    if ([Environment]::GetEnvironmentVariable($key) -or [Environment]::GetEnvironmentVariable($key,'Machine')) {
        throw "Resolve conflicting environment variable $key before installation."
    }
}
foreach ($dir in 'config','service','iis','data','logs') {
    if (Test-Path "$root\$dir") { throw "Fresh installation only. Existing directory: $root\$dir" }
}

# Keep private files outside the IIS site. Use SIDs for localized Windows hosts.
function Grant-JumboAccess([string]$Path,[string]$Permission) {
    icacls.exe $Path /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' $Permission
    if ($LASTEXITCODE) { throw "Failed to set access on $Path" }
}
foreach ($dir in 'config','service','iis','data','logs') {
    New-Item -ItemType Directory -Path "$root\$dir" | Out-Null
    $permission = '*S-1-5-19:(OI)(CI)RX'
    if ($dir -in 'data','logs') { $permission = '*S-1-5-19:(OI)(CI)M' }
    if ($dir -eq 'iis') { $permission = '*S-1-5-32-568:(OI)(CI)RX' }
    Grant-JumboAccess "$root\$dir" $permission
}
icacls.exe $app /grant '*S-1-5-19:(OI)(CI)RX'
if ($LASTEXITCODE) { throw 'Cannot grant LocalService access to app.' }
Copy-Item -LiteralPath $WinSW -Destination $wrapper
Copy-Item "$PSScriptRoot\JumboTravel.xml" "$root\service"
Copy-Item "$PSScriptRoot\web.config" "$root\iis"
@('HOST=127.0.0.1','PORT=3001','NODE_ENV=production',"PUBLIC_ORIGIN=$PublicOrigin",'DATA_DIR=C:/JumboTravel/data') |
    Set-Content -LiteralPath $config -Encoding Ascii
& $node --experimental-strip-types "--env-file=$config" "$app\backend\setup.mjs"
if ($LASTEXITCODE) { throw 'Password setup failed. See recovery steps in README.' }
& $wrapper install
if ($LASTEXITCODE) { throw 'WinSW installation failed. Check service logs.' }
Start-Service JumboTravel
for ($i=0; $i -lt 20; $i++) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3001/api/content' -TimeoutSec 3
        if ($response.StatusCode -eq 200 -and $response.Headers['Content-Type'] -match 'application/json') {
            Write-Host "Backend ready. Complete the HTTPS binding for $PublicOrigin in IIS."
            return
        }
    } catch { Start-Sleep -Seconds 1 }
}
throw "Backend did not respond. Check $root\logs."
