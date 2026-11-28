@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title Selenium - Responsive 768 px
cd /d "%ROOT%\e2e"
echo.
echo ===== PASO 1: Pantallas a 768 px =====
pause
call npm run test:responsive
pause
