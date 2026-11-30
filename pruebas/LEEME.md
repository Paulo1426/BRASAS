# Pruebas de Brasas OS v2: re-ejecución del 28 de noviembre de 2026

Esta carpeta tiene todo lo necesario para repetir las pruebas paso a paso.
Los resultados están en el **Anexo E** de
`docs/Pruebas-y-Medicion-Software-Brasas-OS-actualizado.docx`.

## 1. Antes de empezar

1. Instalar dependencias (una sola vez):
   ```
   cd apps/api && npm install
   cd apps/web && npm install
   cd e2e && npm install
   ```
2. Crear `apps/api/.env.test` (no se sube a GitHub porque tiene la clave de la base):
   ```
   DB_ENTORNO=pruebas
   DB_HOST=...
   DB_PORT=...
   DB_NAME=postgres
   DB_USER=...
   DB_PASSWORD=...
   JWT_SECRET=secreto-solo-para-pruebas
   PORT=3000
   ```
3. Herramientas externas: Java 17 o superior,
   [JMeter 5.6.3](https://jmeter.apache.org/) en `C:\tools\apache-jmeter-5.6.3`
   (u otra ruta en la variable `JMETER_HOME`), [OWASP ZAP](https://www.zaproxy.org/)
   y Python con `matplotlib`. También Chrome, Firefox y Edge.

## 2. Orden de ejecución

Doble clic en cada archivo. Cada uno se detiene entre pasos para tomar la evidencia.

| Archivo | Qué hace | Necesita la API |
|---|---|---|
| `00-levantar-ambiente.bat` | Abre la API (3000) y el frontend (5173). **Va primero.** | — |
| `01-jest-componentes.bat` | Jest de componentes y cobertura | No |
| `02-jest-bd-hilos.bat` | Jest de base de datos e hilos | No (usa `.env.test`) |
| `03-cypress-unitarias.bat` | Cypress: unitarias e integración de presentación | No |
| `04-cypress-e2e.bat` | Cypress E2E: interfaz y sistema | Sí |
| `05-selenium-aceptacion.bat` | Datos semilla y aceptación en Chrome, Firefox y Edge | Sí |
| `06-selenium-modulos.bat` | Landing, Login, Menú, Pedidos, Análisis y Mi Equipo | Sí |
| `07-selenium-responsive.bat` | Pantallas a 768 px | Sí |
| `08-jmeter.bat` | Abre JMeter con el plan cargado y explica el paso a paso | Sí |
| `09-zap-pasivo.bat` | Escaneo pasivo con ZAP e informe gráfico en PDF | Sí |
| `10-lighthouse.bat` | Lighthouse US-01 a US-06 (Jefe y Empleado, escritorio y móvil); resumen en `e2e/evidencias/lighthouse/index.html` | Sí |

`06-selenium-modulos.bat firefox` (o `edge`) corre las pruebas por módulo en otro navegador.
`08-jmeter.bat rp02` abre el plan de creación concurrente de pedidos (crea pedidos reales).

`08-jmeter.bat cli` corre el mismo plan sin interfaz (`-n`) y deja el `.jtl` y el informe HTML en `docs/resultados/jmeter/corrida-<fecha>-<usuarios>u`. Para RP-03 (estrés) cambie `JM_USUARIOS` en `datos-prueba.bat` a 50, 100 y 150 y repita. `08-jmeter.bat cli rp02` hace lo mismo con RP02.jmx.

### Ver las herramientas en vivo

| Herramienta | Cómo verla |
|---|---|
| Cypress | En `apps/web`: `npx cypress open --e2e --browser chrome` y clic en `sistema.cy.js` (requiere Cypress 16.4 o superior con Chrome 158) |
| Selenium | `06-selenium-modulos.bat`: el navegador se abre y recorre la app solo |
| JMeter | `08-jmeter.bat` y botón Start. Al cerrar JMeter responda **No** a guardar |
| ZAP | `09-zap-pasivo.bat ver`: la ventana de ZAP queda abierta con *Sitios* y *Alertas* |
| Jest | Abrir `apps/api/coverage/lcov-report/index.html` |

## 3. Cambiar los datos de prueba

Todos los valores están en **`datos-prueba.bat`**, en cuatro bloques señalados:

1. **Cuentas:** correo y clave del Jefe y del Empleado.
2. **Datos semilla:** insumo y producto base. Si cambia algo aquí, repita el seed (paso 1 de `05`).
3. **Pruebas por módulo:** producto nuevo, unidades del pedido y empleado nuevo.
4. **JMeter:** usuarios, rampa y repeticiones.

Reglas: sin espacios alrededor del `=` y punto para decimales (`0.4`).
Los resultados esperados se calculan solos (el total del pedido es unidades × precio).

## 4. Dónde quedan los resultados

| Qué | Dónde |
|---|---|
| Pantallazos de Selenium | `e2e/evidencias/<navegador>/<caso>/` (no se suben a GitHub) |
| Informe gráfico de ZAP | `pruebas/zap/resultados/zap-informe-grafico.pdf` y `zap-0*.png` |
| Alertas de ZAP en crudo | `pruebas/zap/resultados/zap-alertas.json` |
| Planes de JMeter | `docs/resultados/jmeter/Brasas-Rendimiento.jmx` y `RP02.jmx` |
| Cobertura de Jest | `apps/api/coverage/lcov-report/index.html` |

## 5. Resumen de resultados (28/11/2026)

| Suite | Resultado |
|---|---|
| Jest: componentes | 85 / 92 |
| Jest: base de datos e hilos | 46 / 63 |
| Cypress: componentes | 64 / 68 |
| Cypress E2E: interfaz / sistema | 7 / 8 y 3 / 3 |
| Selenium: aceptación (Chrome, Firefox, Edge) | 8 / 8 en cada uno |
| Selenium: pruebas por módulo | 14 / 14 |
| Selenium: responsive | 5 / 5 |
| JMeter RP-01 (20 usuarios) | p95 4.228 ms; 15,7 % supera 3 s (DEF-26) |
| ZAP pasivo | 0 altas, 5 medias, 2 bajas, 3 informativas |

Las pruebas que siguen fallando corresponden a defectos registrados en el Anexo C.
