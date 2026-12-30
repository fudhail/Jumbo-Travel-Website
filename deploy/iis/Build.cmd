@echo off
setlocal
cd /d "%~dp0..\.." || exit /b 1
node.exe -e "const [major,minor]=process.versions.node.split('.').map(Number); if(major!==22 || minor<17) throw Error('Install Node 22.17 or newer in the 22.x series')"
if errorlevel 1 exit /b 1
if exist backend\.env (
  echo Use a clean download without backend\.env
  exit /b 1
)
call npm.cmd ci --no-fund --no-audit || exit /b 1
call npm.cmd run check:production || exit /b 1
echo Build and production checks passed.
