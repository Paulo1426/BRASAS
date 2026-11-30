@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title Jest - Base de datos e hilos
echo Usa apps\api\.env.test. Crea un local temporal y lo borra al final.
echo.
echo ===== PASO 1: Persistencia, sistema e hilos =====
pause
cd /d "%ROOT%\apps\api"
call npm run test:int:bd
pause
