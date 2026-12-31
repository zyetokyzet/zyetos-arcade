@echo off
title Play Tickfall (Synced)
set "ROOT=%~dp0.."
set "GAME_URL=http://localhost:8000/Tickfall/index.html?launcher=tickfall"

netstat -an | find ":8000 " | find "LISTENING" >nul
if %ERRORLEVEL%==0 (
    start "" "%GAME_URL%"
    exit /b 0
)

where python >nul 2>nul
if %ERRORLEVEL%==0 (
    start "Zyeto's Arcade - Local Server" /min cmd /c "cd /d "%ROOT%" && python -m http.server 8000"
    ping -n 2 127.0.0.1 >nul
    start "" "%GAME_URL%"
    exit /b 0
)

where py >nul 2>nul
if %ERRORLEVEL%==0 (
    start "Zyeto's Arcade - Local Server" /min cmd /c "cd /d "%ROOT%" && py -m http.server 8000"
    ping -n 2 127.0.0.1 >nul
    start "" "%GAME_URL%"
    exit /b 0
)

where node >nul 2>nul
if %ERRORLEVEL%==0 (
    start "Zyeto's Arcade - Local Server" /min cmd /c "cd /d "%ROOT%" && npx --yes http-server -p 8000 -c-1"
    ping -n 4 127.0.0.1 >nul
    start "" "%GAME_URL%"
    exit /b 0
)

echo Could not find Python or Node.js on this PC.
pause
