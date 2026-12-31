@echo off
title Zyeto's Arcade - Local Server
cd /d "%~dp0"

set "HUB_URL=http://localhost:8000/index.html?hub=1"

echo Starting Zyeto's Arcade local server...
echo All four games are now available locally through the hub:
echo   - Emberguard
echo   - Last Lantern
echo   - Tickfall
echo   - Crownfront
echo Keep this window open while playing. Close it when you are done.
echo.

where python >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" /b cmd /c "ping -n 2 127.0.0.1 >nul & start "" "%HUB_URL%""
    python "%~dp0hub-assets\serve.py"
    if %ERRORLEVEL% neq 0 pause
    goto :eof
)

where py >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" /b cmd /c "ping -n 2 127.0.0.1 >nul & start "" "%HUB_URL%""
    py "%~dp0hub-assets\serve.py"
    if %ERRORLEVEL% neq 0 pause
    goto :eof
)

where node >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start "" "%HUB_URL%""
    npx --yes http-server -p 8000 -c-1
    goto :eof
)

echo Could not find Python or Node.js on this PC.
echo Please install Python 3 from https://www.python.org/downloads/
pause
