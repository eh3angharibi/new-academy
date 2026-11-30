@echo off
title new-academy (production)
cd /d "D:\Work\followup\new-academy"

rem Fast mode for daily use: a production build served on port 3012 (3-5x faster than start-dev.bat).
rem   start-prod.bat           build the latest code, then serve it
rem   start-prod.bat nobuild   serve the last build again (quicker start, no code changes picked up)
rem Stop start-dev.bat first: both use port 3012.

rem .env says development; the build and the server must run as production.
set NODE_ENV=production

if /i "%~1"=="nobuild" goto serve
echo Building the production version (about one minute)...
call npm run build
if errorlevel 1 (
  echo.
  echo Build failed; nothing was started.
  pause
  exit /b 1
)

:serve
rem Open the browser a few seconds after the server starts
start "" /min cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3012"

call npm start

echo.
echo Server stopped.
pause
