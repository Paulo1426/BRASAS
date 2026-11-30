@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
rem Los valores de prueba se cambian en pruebas\datos-prueba.bat
call "%~dp0datos-prueba.bat"
if not defined JMETER_HOME set "JMETER_HOME=C:\tools\apache-jmeter-5.6.3"
set "PLAN=%ROOT%\docs\resultados\jmeter\Brasas-Rendimiento.jmx"
if /i "%~1"=="rp02" set "PLAN=%ROOT%\docs\resultados\jmeter\RP02.jmx"
if /i "%~2"=="rp02" set "PLAN=%ROOT%\docs\resultados\jmeter\RP02.jmx"
echo Requisito: 00-levantar-ambiente.bat abierto y datos semilla.
echo Plan: %PLAN%
echo   (use "08-jmeter.bat rp02" para la creacion concurrente de pedidos; crea pedidos reales)
echo   (use "08-jmeter.bat cli" para correr sin interfaz y generar el informe HTML)
echo.
if /i "%~1"=="cli" goto cli
title JMeter - Rendimiento (interfaz grafica)
echo ===== PASO 1: Se abre JMeter con el plan cargado =====
echo   - Panel izquierdo: setUp (login) ^> Grupo de hilos ^> peticiones ^> 4 listeners numerados.
echo   - Clic en el grupo de hilos para ver usuarios (%JM_USUARIOS%), rampa (%JM_RAMPA% s) y bucles (%JM_REPETICIONES%).
echo.
echo ===== PASO 2: Ejecutar =====
echo   - Boton verde "Start" (Ctrl+R). Arriba a la derecha se ven los hilos activos.
echo.
echo ===== PASO 3: Ver los resultados en el panel principal =====
echo   - "1 . Arbol de resultados": cada peticion en verde o rojo, con request y response.
echo   - "2 . Informe resumen": promedio, min, max, %% de error y rendimiento.
echo   - "3 . Informe agregado": percentiles 90, 95 y 99 (umbral p95 ^< 3000 ms).
echo   - "4 . Grafico de tiempos de respuesta": pestana "Graph" y luego "Display graph".
echo.
echo ===== PASO 4: Repetir limpio =====
echo   - Boton "Clear All" (Ctrl+E) antes de cada corrida.
pause
rem jmeter.bat va sin comillas (con /d): si va entre comillas junto a "%PLAN%", cmd borra comillas y la ruta queda rota
start "" /d "%JMETER_HOME%\bin" jmeter.bat -t "%PLAN%" -JUSERS=%JM_USUARIOS% -JRAMP=%JM_RAMPA% -JLOOPS=%JM_REPETICIONES% -JJEFE_EMAIL=%JEFE_EMAIL% -JJEFE_PASS=%JEFE_PASS%
goto :eof

:cli
rem Modo sin interfaz (-n): la GUI consume recursos y distorsiona la medicion (RP-01 y RP-03).
rem Para RP-03 (estres) cambie JM_USUARIOS en datos-prueba.bat a 50, 100 y 150 y repita.
title JMeter - Rendimiento (sin interfaz)
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "STAMP=%%i"
set "OUT=%ROOT%\docs\resultados\jmeter\corrida-%STAMP%-%JM_USUARIOS%u"
echo ===== Sin interfaz: %JM_USUARIOS% usuarios, rampa %JM_RAMPA% s, %JM_REPETICIONES% repeticiones =====
call "%JMETER_HOME%\bin\jmeter.bat" -n -t "%PLAN%" -l "%OUT%.jtl" -e -o "%OUT%-html" -JUSERS=%JM_USUARIOS% -JRAMP=%JM_RAMPA% -JLOOPS=%JM_REPETICIONES% -JJEFE_EMAIL=%JEFE_EMAIL% -JJEFE_PASS=%JEFE_PASS% -Jjmeter.reportgenerator.apdex_satisfied_threshold=1000 -Jjmeter.reportgenerator.apdex_tolerated_threshold=3000
echo.
echo Resultados: %OUT%.jtl
echo Informe:    %OUT%-html\index.html
pause
