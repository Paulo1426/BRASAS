# Guía para instalar y repetir las pruebas de Brasas OS v2 en Windows

Esta guía reúne, paso a paso, lo que se hizo para preparar el ambiente y ejecutar todas las pruebas del proyecto, para repetirlo en otro computador con Windows 10 u 11. Los resultados de referencia salen de las ejecuciones del 19 al 24 de octubre de 2026 y están en `docs/resultados/`. El contexto general del proceso está en `docs/CONTEXTO-PRUEBAS.md`.

Los comandos son para PowerShell. Si una instrucción dice «en otra terminal», abre una ventana nueva de PowerShell.

## 1. Qué se prueba y con qué

| Nivel | Qué se verifica | Herramienta | Dónde vive |
|---|---|---|---|
| Unitarias del frontend | Componentes de cada módulo, aislados | Cypress 16 (Component Testing) | `apps/web/src/**/*.cy.js(x)` |
| Integración del backend | Rutas, servicios y base de datos | Jest 30 + Supertest 7 | `apps/api/tests/` |
| Integración del frontend | Interfaz con los módulos | Cypress 16 (E2E) | `apps/web/cypress/e2e/` |
| Aceptación y portabilidad | Escenarios de negocio en Chrome, Firefox y Edge | Selenium WebDriver 4 | `e2e/` |
| Rendimiento y fiabilidad | Carga, estrés y resistencia de la API | Apache JMeter 5.6.3 | `docs/resultados/jmeter/`, `docs/resultados/fiabilidad/` |
| Seguridad | Escaneo de la API y del frontend | OWASP ZAP 2.17 | informe en `docs/resultados/zap/` |
| Usabilidad | Accesibilidad y buenas prácticas | Lighthouse 13 | `docs/resultados/lighthouse/` |
| Mantenibilidad y tamaño | Calidad del código y líneas de código | SonarQube, cloc, ESLint | `docs/resultados/sonarqube/` |

## 2. Instalar los programas

Abre PowerShell como administrador para esta parte.

1. **Git, Node.js, Java y navegadores** con `winget`:
   ```powershell
   winget install --id Git.Git -e
   winget install --id OpenJS.NodeJS.LTS -e
   winget install --id EclipseAdoptium.Temurin.21.JDK -e
   winget install --id Google.Chrome -e
   winget install --id Mozilla.Firefox -e
   ```
   Microsoft Edge ya viene con Windows. Cierra y vuelve a abrir PowerShell para que reconozca los programas.
2. **Verificar versiones.** Hacen falta Node 22 o 24 y Java 17 o superior (SonarQube pide Java 21 o más reciente, por eso se instala el 21):
   ```powershell
   git --version
   node -v
   npm -v
   java -version
   ```
3. **Permitir scripts de npm.** Si PowerShell dice que la ejecución de scripts está deshabilitada:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```
4. **Apache JMeter.** Descarga `apache-jmeter-5.6.3.zip` desde https://jmeter.apache.org/download_jmeter.cgi y descomprímelo en `C:\pruebas\apache-jmeter-5.6.3`. La ejecución es `C:\pruebas\apache-jmeter-5.6.3\bin\jmeter.bat`.
5. **OWASP ZAP.** Descarga el instalador de Windows desde https://www.zaproxy.org/download/ y ejecútalo. Usa el mismo Java.
6. **SonarQube Community Build.** Descarga el zip desde https://www.sonarsource.com/products/sonarqube/downloads/ y descomprímelo en `C:\pruebas\sonarqube-<versión>`. Es la forma en que se instaló en el equipo de pruebas original. La alternativa es Docker Desktop con `docker run -d --name sonarqube -p 9000:9000 sonarqube:community`.
7. **cloc** (contador de líneas de código):
   ```powershell
   winget install --id AlDanial.Cloc -e
   ```
   Si ese paquete no aparece, baja el ejecutable desde https://github.com/AlDanial/cloc/releases y ponlo en el `PATH`.
8. **Cliente de PostgreSQL** (solo si vas a crear una base de pruebas propia, apartado 4). Instala el paquete desde https://www.postgresql.org/download/windows/ y marca únicamente *Command Line Tools*. Eso da `psql` y `pg_dump`.

## 3. Descargar el proyecto e instalar dependencias

1. Clona el repositorio y entra a la rama que tiene todas las pruebas y los resultados:
   ```powershell
   git clone https://github.com/Paulo1426/BRASAS.git
   cd BRASAS
   git checkout feature/frontend
   ```
2. Instala las dependencias de las tres carpetas (cada una tiene su `package.json`):
   ```powershell
   cd apps\api; npm install; cd ..\..
   cd apps\web; npm install; cd ..\..
   cd e2e; npm install; cd ..
   ```
   La primera vez, Cypress descarga su binario (varios cientos de MB) y puede tardar. Para comprobar que la instalación es limpia, usa `npm ci` en lugar de `npm install` en una carpeta recién clonada. En el equipo original tardó unos 70 segundos y no pidió pasos manuales.
3. Selenium no necesita drivers a mano. Selenium Manager detecta la versión de cada navegador y descarga `chromedriver`, `geckodriver` o `msedgedriver` en `%USERPROFILE%\.cache\selenium`.

## 4. Configurar la base de datos

**Aviso importante.** En las ejecuciones originales las pruebas corrieron contra la base real del proyecto y dejaron datos de prueba (cuentas `*.e2e@brasas.test`, pedidos, insumos y textos de ataque creados por ZAP). Para un equipo nuevo conviene una base aparte. Nunca ejecutes ZAP en modo activo contra la base de producción.

### 4.1. Crear la base de pruebas (recomendado)

1. En Supabase crea un segundo proyecto llamado `brasas-test` y copia su cadena de conexión desde *Connect*. Si tu red no tiene IPv6, usa la del *Session pooler*.
2. Exporta el esquema y los roles de la base de producción (con tablas, funciones y triggers) y restáuralos en `brasas-test`:
   ```powershell
   pg_dump "postgresql://postgres:<CLAVE>@db.<ref-produccion>.supabase.co:5432/postgres" --schema=public --schema-only -f esquema.sql
   pg_dump "postgresql://postgres:<CLAVE>@db.<ref-produccion>.supabase.co:5432/postgres" --data-only -t public.roles -f roles.sql
   psql "postgresql://postgres:<CLAVE>@db.<ref-test>.supabase.co:5432/postgres" -f esquema.sql -f roles.sql
   ```
3. Crea `apps\api\.env.test` (git lo ignora, no lo subas):
   ```
   DB_ENTORNO=pruebas
   DB_HOST=db.<ref-test>.supabase.co
   DB_PORT=5432
   DB_NAME=postgres
   DB_USER=postgres
   DB_PASSWORD=<clave-del-proyecto-de-pruebas>
   JWT_SECRET=secreto-solo-para-pruebas
   ```
   Sin `DB_ENTORNO=pruebas`, las suites con base de datos se detienen a propósito.
4. Crea también `apps\api\.env` para levantar la API en desarrollo, con `PORT=3000`, `JWT_SECRET` y las variables `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD` y `DB_PORT`. Pídele los valores al equipo; no los pegues en el repositorio.

### 4.2. Si usas la base real

Sigue el mismo paso 3 con las credenciales reales y anota qué se crea, para limpiarlo después (apartado 11).

## 5. Pruebas del backend (Jest + Supertest)

Desde `apps\api`:

```powershell
npm run test:int       # componentes, no usa base de datos
npm run test:int:bd    # base de datos e hilos H01 a H05
npm run test:cov       # cobertura de la suite de componentes
```

`npm run test:int` carga `.env.test` por medio de `tests/setup/env.js`. `test:cov` genera `coverage\lcov-report\index.html` y `coverage\lcov.info`.

Resultado de referencia: 83 de 92 en componentes, 44 de 63 con base de datos e hilos, y cobertura de 51,25 % en sentencias y 54,58 % en líneas. Los fallos corresponden a defectos registrados (Anexo C del documento).

## 6. Pruebas del frontend (Cypress)

Desde `apps\web`:

1. **Unitarias y de integración de presentación (Component Testing).** No necesitan servidor:
   ```powershell
   npm run test:unit
   ```
   Referencia: 50 de 53 unitarias aprobadas y 11 de 12 en integración de presentación.
2. **Pruebas E2E.** Requieren la API y el frontend arriba. Abre dos terminales más:
   ```powershell
   # Terminal A, en apps\api
   npm run start:test
   # Terminal B, en apps\web (el puerto 5173 es obligatorio por CORS)
   npm run dev
   ```
   Luego, en la terminal original, dentro de `apps\web`:
   ```powershell
   npm run test:int:web   # interfaz-web.cy.js, referencia 7 de 8
   npm run test:sis:web   # sistema.cy.js, referencia 3 de 3
   ```
3. `npm run cy:open` abre la interfaz gráfica de Cypress si necesitas depurar.

## 7. Pruebas de aceptación y portabilidad (Selenium)

Con la API y el frontend arriba (los mismos de la sección 6), desde `e2e`:

```powershell
npm run seed            # una sola vez: crea las cuentas y los datos de prueba
npm test                # aceptación en Chrome (por defecto)
npm run test:firefox
npm run test:edge
npm run test:responsive # cinco pantallas a 768 × 1024
```

Variables útiles: `BASE_URL` (por defecto `http://localhost:5173`), `API_URL` (`http://localhost:3000/api/v1`), `BROWSER`, `HEADLESS=1` para ejecutar sin ventana, y `JEFE_EMAIL` / `EMP_EMAIL` para usar otras cuentas. Ejemplo: `$env:HEADLESS="1"; npm test`.

El `seed` crea `jefe.e2e@brasas.test` y `empleado.e2e@brasas.test` (clave `Clave123*`), un insumo y un producto de prueba.

Referencia: 6 de 8 casos aprobados en los tres navegadores (fallan CA006 por DEF-02 y CA008 por DEF-03) y 5 de 5 en responsive, sin desbordamiento.

## 8. Rendimiento y fiabilidad (JMeter)

Los planes están en el repositorio. Todos inician sesión con la cuenta `jefe.e2e@brasas.test`, así que ejecuta antes `npm run seed`. Usa el modo consola, no la GUI, porque la GUI distorsiona la medición. La carpeta de salida `-o` no debe existir.

```powershell
mkdir resultados
$jm = "C:\pruebas\apache-jmeter-5.6.3\bin\jmeter.bat"
```

1. **RP-01, carga de consultas** (5 endpoints del Jefe, 20 usuarios):
   ```powershell
   & $jm -n -t docs\resultados\jmeter\Brasas-Rendimiento.jmx -l resultados\rp01.jtl -e -o resultados\rp01-html `
     -JUSERS=20 -JRAMP=10 -JLOOPS=20 `
     -Jjmeter.reportgenerator.apdex_satisfied_threshold=1000 `
     -Jjmeter.reportgenerator.apdex_tolerated_threshold=3000
   ```
2. **RP-02, creación de pedidos.** El plan usa un producto fijo: primero consulta el `id` de un producto de tu base (`GET /api/v1/productos` con el token) y pásalo como parámetro. Los identificadores cambian en cada base.
   ```powershell
   & $jm -n -t docs\resultados\jmeter\RP02.jmx -l resultados\rp02.jtl -e -o resultados\rp02-html `
     -JUSERS=10 -JRAMP=10 -JLOOPS=10 -JPRODUCTO_ID=<uuid-del-producto>
   ```
3. **RP-03, estrés.** Repite el plan de RP-01 con `-JUSERS=50`, `100` y `150`, cada vez con otra carpeta `-o`. El punto de quiebre es el primer escalón que incumple el criterio (p95 menor de 3 s).
4. **FI-02, resistencia de 30 minutos** con el plan `docs\resultados\fiabilidad\Soak.jmx`:
   ```powershell
   & $jm -n -t docs\resultados\fiabilidad\Soak.jmx -l resultados\fi02.jtl -e -o resultados\fi02-html -JUSERS=10
   ```
   Compara los primeros 5 minutos con los últimos 5 en *Response Times Over Time*.
5. **FI-03, recuperabilidad.** El script `docs\resultados\fiabilidad\fi03-corte-red.js` levanta la API en el puerto 3001 detrás de un proxy TCP y corta la conexión a la base durante 12 segundos. Antes de correrlo, abre el archivo y cambia dos rutas fijas del equipo original: la constante `API` (ruta de `apps\api`) y el archivo de log `C:/sq/fi03-api.log`. Después, con las variables de la base definidas:
   ```powershell
   $env:DB_HOST="<host>"; $env:DB_PORT="<puerto>"
   node docs\resultados\fiabilidad\fi03-corte-red.js
   ```
   Referencia: sin `pool.on('error')` en `db.js`, el proceso de la API termina con código 1 y no se recupera (DEF-12).

Referencia de RP-01 con 20 usuarios: p95 de 2.362 ms, 0 % de error, APDEX de 0,83; el quiebre está entre 20 y 50 usuarios. Abre `resultados\rp01-html\index.html` para ver APDEX, la tabla *Statistics*, *Response Times Percentiles* y *Transactions per Second*.

## 9. Seguridad (OWASP ZAP)

Haz el escaneo **solo contra la base de pruebas**: el escaneo activo envía datos de ataque que se guardan.

1. Con la API en `http://localhost:3000` y el frontend en `http://localhost:5173`, abre ZAP. Elige no persistir la sesión y activa el *Modo protegido*.
2. **Configurar Selenium en ZAP:** *Herramientas → Opciones → Selenium*, revisa el navegador y las rutas de los drivers. Actualiza el complemento *Windows WebDrivers* (*Archivo → Buscar actualizaciones*) y reinicia ZAP. Hay que repetirlo cuando el navegador se actualiza; si no, aparece «session not created: This version of ChromeDriver only supports Chrome version…». En *AJAX Spider* elige Chrome Headless.
3. **Contexto:** en *Sitios*, clic derecho sobre `http://localhost:5173` → *Incluir en el contexto* → nuevo contexto «Brasas», y agrega `http://localhost:3000/api/v1.*`.
4. **JWT:** *Herramientas → Opciones → Replacer → Añadir*. Tipo *Request Header (will add if not present)*, cadena `Authorization`, reemplazo `Bearer <token>`. El token se obtiene con `POST /api/v1/auth/login` y dura 8 h.
5. **SG-01, frontend:** *Inicio rápido → Escaneo automatizado* sobre `http://localhost:5173`, con araña tradicional y araña AJAX (React crea las rutas en el cliente).
6. **SG-02, API:** importa la especificación en *Importar → definición OpenAPI desde una URL* con `http://localhost:3000/api-docs.json` y luego *Atacar → Escaneo activo* con el contexto «Brasas». Si la ruta `/api-docs.json` no existe, agrega en `apps/api/src/app.js`, después de configurar Swagger, una ruta que devuelva `swaggerSpec` solo cuando `NODE_ENV` no sea `production`.
7. **Informe:** *Informe → Generar informe* con la plantilla *Traditional HTML Report*, guardado como `zap-brasas.html`. Las alertas rojas de inyección de SQL y de comandos se comprobaron a mano y eran falsos positivos (las consultas usan parámetros).
8. **SG-03, endpoints sin token:** lo cubre la prueba de integración `t1-autenticacion` (`npm run test:int`); la verificación manual es `GET http://localhost:3000/api/v1/pedidos/todos` sin cabecera, que debe responder 401.

## 10. Usabilidad (Lighthouse)

1. Construye y sirve el frontend como producción (las mediciones originales se hicieron así):
   ```powershell
   cd apps\web
   npm run build
   npx vite preview --port 5173 --strictPort
   ```
2. Con Chrome sin extensiones, abre DevTools → *Lighthouse*. Modo *Navegación*, categorías Rendimiento, Accesibilidad, Prácticas recomendadas y SEO. Desmarca *Borrar almacenamiento* en el engranaje: si queda marcado, Lighthouse borra el JWT y audita el login en vez de la pantalla. Inicia sesión antes de auditar cada página, en escritorio y en móvil.
3. Para un modal abierto usa el modo *Instantánea*. Por consola, para páginas públicas:
   ```powershell
   npx lighthouse http://localhost:5173/ --preset=desktop --output=html --output-path=.\lighthouse\landing.html
   ```
Referencia: accesibilidad entre 59 y 91 (umbral 90), prácticas recomendadas 100, rendimiento del Dashboard 76.

## 11. Mantenibilidad y tamaño del código

### 11.1. SonarQube

1. Arranca el servidor: `C:\pruebas\sonarqube-<versión>\bin\windows-x86-64\StartSonar.bat` (o el contenedor de Docker). Abre `http://localhost:9000` e ingresa con `admin` / `admin`; cambia la clave.
2. *Create Project → Local project*, clave `brasas-os`, nombre «Brasas OS v2», rama `main`. Genera un token y guárdalo.
3. Genera la cobertura de la API:
   ```powershell
   cd apps\api
   npx jest tests/integracion/componentes --coverage
   cd ..\..
   ```
4. Crea `sonar-project.properties` en la raíz del repositorio:
   ```
   sonar.projectKey=brasas-os
   sonar.projectName=Brasas OS v2
   sonar.sourceEncoding=UTF-8
   sonar.sources=apps/api/src,apps/web/src
   sonar.tests=apps/api/tests,apps/web/src
   sonar.test.inclusions=apps/api/tests/**/*.js,apps/web/src/**/*.cy.js,apps/web/src/**/*.cy.jsx
   sonar.exclusions=**/node_modules/**,**/dist/**,**/coverage/**,**/*.cy.js,**/*.cy.jsx
   sonar.javascript.lcov.reportPaths=apps/api/coverage/lcov.info
   ```
5. Analiza desde la raíz:
   ```powershell
   npx @sonar/scan -Dsonar.host.url=http://localhost:9000 -Dsonar.token=<TOKEN>
   ```
6. Revisa *Overview* (Quality Gate, fiabilidad, seguridad, mantenibilidad, cobertura, duplicación), *Issues* y *Measures → Complexity / Size*.

Referencia: Quality Gate aprobado, mantenibilidad A, 8.667 líneas de código, 83 *code smells*, cobertura global de 29 %.

### 11.2. Líneas de código

```powershell
# líneas físicas del backend y del frontend (lenguaje)
(Get-ChildItem apps\api\src -Recurse -Filter *.js | Get-Content | Measure-Object -Line).Lines
(Get-ChildItem apps\web\src -Recurse -Include *.js,*.jsx,*.css | Get-Content | Measure-Object -Line).Lines
# líneas de código, comentario y en blanco por lenguaje
cloc apps\api\src apps\web\src
```
Referencia de cloc: 8.458 líneas de código, 559 de comentario y 945 en blanco en 118 archivos.

### 11.3. Complejidad cognitiva y métricas de clases

Los dos scripts que se usaron (`class_metrics.cjs` para WMC, DIT, CBO y LCOM4 del backend, y `run.mjs` con `eslint-plugin-sonarjs` para la complejidad cognitiva por función) están en `C:\sq` del equipo de Paulo y **no** están en el repositorio. Pídeselos y cambia las rutas fijas `M:/Documentos/prog/Pro Web/BRASAS/` por la de tu clon. Para la parte de ESLint:
```powershell
mkdir cog; cd cog; npm init -y; npm i eslint eslint-plugin-sonarjs
```

## 12. Problemas conocidos y cómo se resolvieron

| Síntoma | Causa | Solución |
|---|---|---|
| Cypress cierra el navegador al montar cualquier componente | `apps/web/cypress/support/component-index.html` guardado con BOM | Guardarlo como UTF-8 sin BOM. Si falta el archivo, crearlo: el zip original no lo traía y Cypress lo exige |
| `Cypress.env()` no existe | Cypress 16 lo eliminó | `sistema.cy.js` usa credenciales por defecto (`jefe.e2e@brasas.test` / `Clave123*`) |
| Error de CORS en las pruebas E2E | El frontend corre en otro puerto | Usar el puerto 5173 con `npm run dev` o `vite preview --port 5173 --strictPort` |
| El Dashboard no monta en integración | `QuickActions` usa `useNavigate` | El spec envuelve `DashboardPage` en `MemoryRouter` (ya está hecho) |
| `npm` dice que la ejecución de scripts está deshabilitada | Política de PowerShell | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `session not created: This version of ChromeDriver only supports…` en ZAP | El navegador se actualizó | Actualizar el complemento *Windows WebDrivers* de ZAP y reiniciar |
| Lighthouse audita el login en lugar de la página | *Borrar almacenamiento* marcado | Desmarcarlo en el engranaje de Lighthouse |
| `jmeter` falla con «output folder … exists» | La carpeta `-o` ya existe | Borrarla o usar otro nombre |
| `git fetch` falla con `cannot open '.git/FETCH_HEAD'` (solo en el equipo original) | Archivo fantasma del sistema de archivos | `git fetch --no-write-fetch-head origin` |

## 13. Limpiar los datos de prueba

Si usaste una base con datos reales, borra al terminar: las cuentas `jefe.e2e@brasas.test` y `empleado.e2e@brasas.test`, los pedidos, insumos y productos creados por Selenium y JMeter (por ejemplo «Punta de anca (prueba)» y «Churrasco 400 g (prueba)»), y los registros que ZAP creó con textos de ataque, como insumos llamados `../../etc/passwd` o un producto con `<img src=x onerror=alert(1)>`. Con una base `brasas-test` basta con volver a restaurar el esquema.

## 14. Lista de evidencias que se guardan

| Prueba | Evidencia |
|---|---|
| Unitarias e integración | Salida de `npm run test:unit`, `test:int` y `test:int:bd`; reporte de cobertura |
| Aceptación y portabilidad | Resultado de la suite en los tres navegadores; capturas a 768 px; carpeta `e2e\evidencias` |
| Rendimiento | Árbol del plan de JMeter y reporte HTML por escenario |
| Seguridad | Informe HTML de ZAP y capturas de las alertas |
| Usabilidad | Puntuaciones de Lighthouse por página y dispositivo |
| Mantenibilidad | *Overview* e *Issues* de SonarQube; salida de cloc |
| Fiabilidad | Gráficas de la prueba de 30 minutos y consola de la API durante el corte |

## 15. Resultados de referencia para comparar

| Prueba | Resultado en el equipo original |
|---|---|
| Unitarias (Cypress) | 50 de 53 |
| Integración de presentación | 11 de 12 |
| Jest, componentes | 83 de 92 |
| Jest, base de datos e hilos | 44 de 63 |
| Cypress E2E | interfaz 7 de 8, sistema 3 de 3 |
| Aceptación (Selenium) | 6 de 8 en Chrome, Firefox y Edge |
| Responsive a 768 px | 5 de 5 |
| JMeter, 20 usuarios | p95 de 2.362 ms, 0 % de error |
| Resistencia de 30 minutos | 0 % de error; p95 empeora 20,1 % |
| SonarQube | Quality Gate aprobado, mantenibilidad A |

El equipo original fue un computador con Ryzen 5 5600G y Windows 11, Node v24 y npm 11. Si tus cifras difieren un poco en los tiempos de respuesta, es normal: depende del equipo y de la red hacia Supabase.

## 16. Skills y herramientas de Claude Code usadas en la sesión

Además de las pruebas, en la sesión se usó Claude Code con varias skills para el documento final y la presentación. Se instalan en cada computador; no viajan con el repositorio, porque `.claude/` está en `.gitignore`.

1. **Instalar Claude Code** (según la documentación oficial) y abrirlo dentro de la carpeta del proyecto:
   ```powershell
   irm https://claude.ai/install.ps1 | iex
   cd BRASAS
   claude
   ```
2. **Instalar las skills** con el comando de `claude-code-templates` (requiere Node). Cada una queda en `.claude\skills\<nombre>` de la carpeta donde se ejecuta:
   ```powershell
   npx claude-code-templates@latest --skill productivity/humanizer
   npx claude-code-templates@latest --skill productivity/file-organizer
   npx claude-code-templates@latest --skill creative-design/canvas-design
   npx claude-code-templates@latest --skill document-processing/pptx
   npx claude-code-templates@latest --skill media/screenshot
   ```
3. **Servidor MCP de Nia** (investigación). Es un servidor MCP, no una skill, y queda en `.mcp.json`:
   ```powershell
   npx claude-code-templates@latest --mcp deepresearch/mcp-server-nia
   ```
   Necesita `pipx` y una `NIA_API_KEY` propia dentro de `.mcp.json`. En la sesión el panel de Nia se quedó cargando en «Setting up your organization» y la clave no se llegó a configurar, así que no se usó. No subas `.mcp.json` a git si lleva la clave.

| Skill o herramienta | Para qué se usó en la sesión |
|---|---|
| `humanizer` | Quitar rasgos de escritura de IA del texto del documento y de la presentación, como pidió la docente |
| `docx` | Leer, editar y validar el documento final (`validate.py`) |
| `pptx` | Crear y revisar la presentación de sustentación |
| `deep-research` | Investigar cifras reales de restaurantes pequeños en Colombia, con fuentes (informe en `reports/`) |
| `canvas-design`, `file-organizer`, `screenshot` | Se instalaron a pedido; no intervinieron en el documento ni en las pruebas |
| `graphify` | Consultar el grafo del código con `graphify query` antes de leer archivos |
| `caveman`, `ponytail` | Estilo de respuesta (breve y de cambio mínimo); no afectan los archivos del proyecto |

Para regenerar el documento y la presentación hacen falta además estas librerías y programas (los scripts viven en `C:\sq` del equipo de Paulo y no están en el repositorio):
```powershell
pip install python-docx python-pptx lxml pymupdf pillow
```
La tabla de contenido del `.docx` se actualizó con **Word** por COM, y las diapositivas se revisaron con **PowerPoint** por COM. Ambos están en Windows; no hay equivalente directo en Linux.
