@echo off
title Tickfall - Local Server
cd /d "%~dp0"

set "GAME_URL=http://localhost:8000/index.html?launcher=tickfall"

echo Starting Tickfall local server...
echo Keep this window open while playing. Close it when you are done.
echo.

where python >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" /b cmd /c "ping -n 2 127.0.0.1 >nul & start "" "%GAME_URL%""
    python -m http.server 8000
    goto :eof
)

where py >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" /b cmd /c "ping -n 2 127.0.0.1 >nul & start "" "%GAME_URL%""
    py -m http.server 8000
    goto :eof
)

where node >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start "" "%GAME_URL%""
    npx --yes http-server -p 8000 -c-1
    goto :eof
)

echo Could not find Python or Node.js on this PC.
echo Please install Python 3 from https://www.python.org/downloads/
pause
