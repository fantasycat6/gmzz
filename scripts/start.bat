@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo Starting GMZZ Node server...
npm start
pause
