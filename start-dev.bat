@echo off
title new-academy dev server
cd /d "D:\Work\followup\new-academy"

rem Open the browser a few seconds after the server starts
start "" /min cmd /c "timeout /t 6 /nobreak >nul & start http://localhost:3012"

call npm run dev

echo.
echo Dev server stopped.
pause
