@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title OWASP ZAP - Escaneo pasivo e informe grafico
echo Escaneo PASIVO: solo login y consultas GET; no envia ataques ni escribe en la base.
echo Requisito: 00-levantar-ambiente.bat abierto y datos semilla.
echo   (use "09-zap-pasivo.bat ver" para ver la ventana de ZAP; queda abierta al terminar)
echo.
if /i "%~1"=="ver" set "ZAP_VISIBLE=1"
echo ===== PASO 1: Escaneo con ZAP (2 a 4 minutos) =====
pause
cd /d "%ROOT%"
set PYTHONIOENCODING=utf-8
python pruebas\zap\zap_pasivo.py
echo.
echo ===== PASO 2: Abrir el informe grafico =====
start "" "%ROOT%\pruebas\zap\resultados\zap-informe-grafico.pdf"
echo Imagenes para el documento: pruebas\zap\resultados\zap-0*.png
if defined ZAP_VISIBLE echo En la ventana de ZAP: pestana "Alerts" (abajo) y arbol "Sites" (izquierda).
pause
