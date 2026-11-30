@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
rem Los valores de prueba se cambian en pruebas\datos-prueba.bat
call "%~dp0datos-prueba.bat"
title Selenium - Modulos: Landing, Login, Menu, Pedidos, Analisis, Mi Equipo
echo Requisito: 00-levantar-ambiente.bat abierto y datos semilla (paso 1 de 05-selenium-aceptacion.bat).
echo Navegador: por defecto Chrome. Para otro: 06-selenium-modulos.bat firefox   (o edge)
if not "%~1"=="" set "BROWSER=%~1"
if not defined BROWSER set "BROWSER=chrome"
cd /d "%ROOT%\e2e"
echo.
echo ===== PASO 1: Landing (LD-01, LD-02) y Login (LG-01 a LG-03) =====
echo ===== PASO 2: Menu (MN-01 a MN-03) y Pedidos (PD-01, PD-02)    =====
echo ===== PASO 3: Analisis (AN-01, AN-02) y Mi Equipo (EQ-01, EQ-02) =====
pause
call npm run test:modulos
echo.
echo Evidencias: e2e\evidencias\%BROWSER%\
pause
