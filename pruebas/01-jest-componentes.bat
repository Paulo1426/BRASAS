@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title Jest - Integracion de componentes (sin base de datos)
echo.
echo ===== PASO 1: Pruebas de integracion de componentes (Jest + Supertest) =====
pause
cd /d "%ROOT%\apps\api"
call npm run test:int
echo.
echo ===== PASO 2: Cobertura =====
pause
call npm run test:cov
echo Informe HTML de cobertura: apps\api\coverage\lcov-report\index.html
start "" "%ROOT%\apps\api\coverage\lcov-report\index.html"
pause
