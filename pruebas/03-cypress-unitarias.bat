@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title Cypress - Unitarias e integracion de presentacion
echo.
echo ===== PASO 1: Cypress Component Testing (no necesita la API) =====
pause
cd /d "%ROOT%\apps\web"
rem --headed: muestra el navegador mientras corre (mismo navegador Electron que sin ventana)
call npm run test:unit -- --headed
echo Para verlas una por una en la ventana de Cypress: npx cypress open --component
pause
