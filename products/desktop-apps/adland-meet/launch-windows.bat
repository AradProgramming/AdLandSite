@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20+ is required. Install it from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
echo.
echo Starting AdLand Studio Meet...
echo Open http://localhost:4173 on this computer.
echo To find the Wi-Fi address for guests, run ipconfig in another terminal.
echo.
call npm start
pause
