@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title Cypress - E2E interfaz y sistema
echo Requisito: 00-levantar-ambiente.bat abierto.
cd /d "%ROOT%\apps\web"
echo.
echo ===== PASO 1: Interfaz web (API simulada) =====
pause
call npm run test:int:web -- --headed
echo.
echo ===== PASO 2: Sistema completo (API real) =====
pause
call npm run test:sis:web -- --headed
pause
