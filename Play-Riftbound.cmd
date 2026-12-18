@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.12 or newer from https://nodejs.org/ and then start this file again.
  pause
  exit /b 1
)
echo Starting Riftbound for local network play. Keep this window open.
node play.cjs
if errorlevel 1 pause
