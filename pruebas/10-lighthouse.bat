@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
call "%~dp0datos-prueba.bat"
title Lighthouse - Usabilidad US-01 a US-06
echo Requisito: 00-levantar-ambiente.bat abierto y datos semilla (paso 1 de 05-selenium-aceptacion.bat).
echo Audita Dashboard, Pedidos, Inventario, Menu, Historial (Jefe) y Mis pedidos (Empleado)
echo en escritorio y movil: rendimiento, accesibilidad, buenas practicas y SEO (umbral 90).
echo Se abre un Chrome por cada auditoria (unos 6 minutos en total).
echo.
echo ===== PASO 1: Auditorias =====
pause
cd /d "%ROOT%\e2e"
call npm run lighthouse
echo.
echo ===== PASO 2: Resumen =====
start "" "%ROOT%\e2e\evidencias\lighthouse\index.html"
echo Informes: e2e\evidencias\lighthouse\  (clic en cada pagina del resumen)
pause
