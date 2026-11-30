@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
rem Los valores de prueba se cambian en pruebas\datos-prueba.bat
call "%~dp0datos-prueba.bat"
title Selenium - Aceptacion y portabilidad (Chrome, Firefox, Edge)
echo Requisito: 00-levantar-ambiente.bat abierto. Las evidencias quedan en e2e\evidencias\
cd /d "%ROOT%\e2e"
echo.
echo ===== PASO 1: Datos semilla (cuentas jefe.e2e y empleado.e2e) =====
pause
call npm run seed
echo.
echo ===== PASO 2: Chrome =====
pause
call npm run test:chrome
echo.
echo ===== PASO 3: Firefox =====
pause
call npm run test:firefox
echo.
echo ===== PASO 4: Edge =====
pause
call npm run test:edge
pause
