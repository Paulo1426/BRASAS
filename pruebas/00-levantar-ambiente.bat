@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title Brasas OS - Ambiente de pruebas
echo Abre dos ventanas: la API (puerto 3000, con .env.test) y el frontend (puerto 5173).
echo Requisito: apps\api\.env.test con DB_ENTORNO=pruebas y los datos de la base.
echo.
echo ===== PASO 1: Levantar la API =====
start "Brasas API :3000" /d "%ROOT%\apps\api" cmd /k npm run start:test
echo.
echo ===== PASO 2: Levantar el frontend =====
start "Brasas Web :5173" /d "%ROOT%\apps\web" cmd /k npx vite --port 5173 --strictPort
echo.
echo Espere el mensaje "conectado a Supabase" en la ventana de la API antes de correr las pruebas.
pause
