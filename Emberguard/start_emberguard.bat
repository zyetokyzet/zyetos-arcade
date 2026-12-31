@echo off
title Emberguard - Local Server
cd /d "%~dp0"

echo Starting Emberguard local server...
echo Keep this window open while playing. Close it when you are done.
echo.

where python >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" http://localhost:8000/index.html
    python -m http.server 8000
    goto :eof
)

where py >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" http://localhost:8000/index.html
    py -m http.server 8000
    goto :eof
)

where node >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" http://localhost:8000/index.html
    npx --yes http-server -p 8000 -c-1
    goto :eof
)

echo Could not find Python or Node.js on this PC.
echo Please install Python 3 from https://www.python.org/downloads/
pause
