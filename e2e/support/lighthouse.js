// US-01 a US-06: Lighthouse sobre las páginas con sesión (Jefe y Empleado), en escritorio y móvil.
// Uso: npm run lighthouse  (con la API en :3000 y el frontend en :5173). Informes en evidencias/lighthouse/.
import fs from "node:fs";
import path from "node:path";
import * as chromeLauncher from "chrome-launcher";
import puppeteer from "puppeteer-core";
import lighthouse, { desktopConfig } from "lighthouse";
import { BASE_URL, API_URL, USUARIOS } from "../config.js";

const PAGINAS = [
  ["US-01", "Dashboard", "/dashboard", "jefe"],
  ["US-02", "Pedidos", "/pedidos", "jefe"],
  ["US-03", "Inventario", "/inventory", "jefe"],
  ["US-04", "Menú", "/menu", "jefe"],
  ["US-05", "Historial", "/historial", "jefe"],
  ["US-06", "Mis pedidos (Empleado)", "/empleado/pedidos", "empleado"],
];
const MODOS = [["escritorio", desktopConfig], ["movil", undefined]];
const CATEGORIAS = ["performance", "accessibility", "best-practices", "seo"];
const NOMBRES = { performance: "Rendimiento", accessibility: "Accesibilidad", "best-practices": "Buenas prácticas", seo: "SEO" };
const SALIDA = path.resolve(import.meta.dirname, "../evidencias/lighthouse");

async function sesion(rol) {
  const r = await fetch(`${API_URL}/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(USUARIOS[rol]),
  });
  if (!r.ok) throw new Error(`No se pudo iniciar sesión como ${rol} (HTTP ${r.status}): ¿API arriba y seed hecho (paso 1 de 05)?`);
  const d = await r.json();
  return { token: d.token, user: { ...d.user, rol: (d.user.rol || "").toUpperCase() } };
}

// Un Chrome nuevo (visible) por auditoría: con poca RAM, un solo Chrome para las 12 se cierra a mitad.
async function auditar(url, s, config) {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--start-maximized"] });
  try {
    const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}`, defaultViewport: null });
    const page = await browser.newPage();
    await page.goto(`${BASE_URL}/login`);
    await page.evaluate(({ token, user }) => {
      localStorage.setItem("brasas_token", token);
      localStorage.setItem("brasas_user", JSON.stringify(user));
    }, s);
    // disableStorageReset: Lighthouse borra localStorage por defecto y eso cerraría la sesión.
    const res = await lighthouse(url, { output: "html", disableStorageReset: true, onlyCategories: CATEGORIAS, logLevel: "error" }, config, page);
    await browser.disconnect();
    return res;
  } finally {
    chrome.kill();
  }
}

fs.mkdirSync(SALIDA, { recursive: true });
const filas = [];
for (const rol of ["jefe", "empleado"]) {
  const s = await sesion(rol);
  for (const [id, nombre, ruta] of PAGINAS.filter((p) => p[3] === rol)) {
    for (const [modo, config] of MODOS) {
      process.stdout.write(`${id} ${nombre} (${modo})... `);
      const res = await auditar(`${BASE_URL}${ruta}`, s, config);
      const archivo = `${id}-${modo}.html`;
      fs.writeFileSync(path.join(SALIDA, archivo), res.report);
      const final = new URL(res.lhr.finalDisplayedUrl).pathname;
      const puntajes = Object.fromEntries(CATEGORIAS.map((c) => [c, Math.round((res.lhr.categories[c]?.score ?? 0) * 100)]));
      filas.push({ id, nombre, modo, archivo, sesion: final === ruta, puntajes });
      console.log(CATEGORIAS.map((c) => `${NOMBRES[c]} ${puntajes[c]}`).join(" · ") + (final === ruta ? "" : `  (terminó en ${final})`));
    }
  }
}

const color = (v) => (v >= 90 ? "#0c7a43" : v >= 50 ? "#b26b00" : "#c0392b");
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Lighthouse · Brasas OS</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;color:#222}table{border-collapse:collapse}th,td{padding:.45rem .8rem;border-bottom:1px solid #ddd;text-align:left}td.n{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}</style></head><body>
<h1>Lighthouse · Brasas OS (US-01 a US-06)</h1><p>${new Date().toLocaleString("es-CO")} · umbral 90 · clic en la página para ver el informe completo</p>
<table><tr><th>Caso</th><th>Página</th><th>Modo</th>${CATEGORIAS.map((c) => `<th>${NOMBRES[c]}</th>`).join("")}<th>Sesión</th></tr>
${filas.map((f) => `<tr><td>${f.id}</td><td><a href="${f.archivo}">${f.nombre}</a></td><td>${f.modo}</td>${CATEGORIAS.map((c) => `<td class="n" style="color:${color(f.puntajes[c])}">${f.puntajes[c]}</td>`).join("")}<td>${f.sesion ? "✔" : "✖"}</td></tr>`).join("\n")}
</table></body></html>`;
fs.writeFileSync(path.join(SALIDA, "index.html"), html);
console.log(`\nResumen: ${path.join(SALIDA, "index.html")}`);
if (filas.some((f) => !f.sesion)) process.exitCode = 1;
