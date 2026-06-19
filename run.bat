@echo off
cd /d "%~dp0"
echo Installing dependencies...
call npm install
echo.
echo Starting project...
call npm start
pause
