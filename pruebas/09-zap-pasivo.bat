@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
title OWASP ZAP - Escaneo pasivo e informe grafico
echo Escaneo PASIVO: solo login y consultas GET; no envia ataques ni escribe en la base.
echo Requisito: 00-levantar-ambiente.bat abierto y datos semilla.
echo.
echo ===== PASO 1: Escaneo con ZAP en segundo plano (2 a 4 minutos) =====
pause
cd /d "%ROOT%"
set PYTHONIOENCODING=utf-8
python pruebas\zap\zap_pasivo.py
echo.
echo ===== PASO 2: Abrir el informe grafico =====
start "" "%ROOT%\pruebas\zap\resultados\zap-informe-grafico.pdf"
echo Imagenes para el documento: pruebas\zap\resultados\zap-0*.png
pause
