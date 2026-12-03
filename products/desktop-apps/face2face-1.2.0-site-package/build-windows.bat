@echo off
setlocal
cd /d "%~dp0"
title Build Face2Face for Windows
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 20+ from https://nodejs.org/ first.
  pause
  exit /b 1
)
if not exist "node_modules\electron-builder\out\cli\cli.js" call npm install
if errorlevel 1 (echo Dependency installation failed.&pause&exit /b 1)
call npm run dist
if errorlevel 1 (echo Build failed. Review the errors above.&pause&exit /b 1)
echo.
echo Windows installer and portable EXE should be in the release folder.
pause
