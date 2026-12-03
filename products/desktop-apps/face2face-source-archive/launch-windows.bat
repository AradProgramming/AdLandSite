@echo off
setlocal
cd /d "%~dp0"
title Face2Face by AdLand Studio
where node >nul 2>nul
if errorlevel 1 (
  echo Face2Face needs Node.js 20 or newer to build/run from source.
  echo Download it from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
if not exist "node_modules\electron\dist\electron.exe" (
  echo First run: installing the Windows desktop runtime...
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
echo Launching Face2Face desktop app...
call npm run desktop
if errorlevel 1 pause
