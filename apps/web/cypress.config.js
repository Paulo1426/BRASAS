import { defineConfig } from "cypress";
import { fileURLToPath } from "node:url";

export default defineConfig({
  video: false,
  screenshotOnRunFailure: true,
  // En carpetas de OneDrive, mandar los pantallazos viejos a la papelera falla y tumba la corrida.
  trashAssetsBeforeRuns: false,
  // Pruebas unitarias (sección 2.3) e integración de módulos de la capa de presentación (CI-A01)
  component: {
    devServer: {
      framework: "react",
      bundler: "vite",
      // Caché aparte: si comparte node_modules/.vite con el frontend del 00, lo deja en blanco (504 Outdated Optimize Dep).
      viteConfig: {
        configFile: fileURLToPath(new URL("./vite.config.js", import.meta.url)),
        cacheDir: "node_modules/.vite-cypress",
      },
    },
    specPattern: "src/**/*.cy.{js,jsx}",
    viewportWidth: 1280,
    viewportHeight: 800,
  },
  // Integración de la Interfaz Web P1 con los módulos (CI-A05, CI-A09, CI-DP1, CI-DP2) y del sistema completo (CI-A12)
  e2e: {
    baseUrl: "http://localhost:5173",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1366,
    viewportHeight: 900,
  },
});
