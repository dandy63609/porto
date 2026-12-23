@echo off
rem Double-click this file to open the admin page.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run admin
pause
