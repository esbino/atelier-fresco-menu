@echo off
chcp 65001 >nul
echo Starting ATELIER FRESCO QR Menu Server on http://localhost:8080 ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8080
pause
