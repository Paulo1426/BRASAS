@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0.."
rem Los valores de prueba se cambian en pruebas\datos-prueba.bat
call "%~dp0datos-prueba.bat"
title JMeter - Rendimiento (interfaz grafica)
if not defined JMETER_HOME set "JMETER_HOME=C:\tools\apache-jmeter-5.6.3"
if not exist "%JMETER_HOME%\bin\jmeter.bat" if exist "C:\jm\apache-jmeter-5.6.3\bin\jmeter.bat" set "JMETER_HOME=C:\jm\apache-jmeter-5.6.3"
rem Con Java 25, JMeter pregunta "The file already exists" al pulsar Start. Con Java 21 no pasa.
for /d %%D in (C:\sq\jre21\jdk-21*) do set "JM_LAUNCH=%%D\bin\java.exe"
set "PLAN=%ROOT%\docs\resultados\jmeter\Brasas-Rendimiento.jmx"
if /i "%~1"=="rp02" set "PLAN=%ROOT%\docs\resultados\jmeter\RP02.jmx"
echo Requisito: 00-levantar-ambiente.bat abierto y datos semilla.
echo Plan: %PLAN%
echo   (use "08-jmeter.bat rp02" para la creacion concurrente de pedidos; crea pedidos reales)
echo.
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
start "" "%JMETER_HOME%\bin\jmeter.bat" -t "%PLAN%" -Jsave_automatically_before_run=false -JUSERS=%JM_USUARIOS% -JRAMP=%JM_RAMPA% -JLOOPS=%JM_REPETICIONES% -JJEFE_EMAIL=%JEFE_EMAIL% -JJEFE_PASS=%JEFE_PASS%
