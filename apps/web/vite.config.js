import { defineConfig, loadEnv } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";

// DEF-20: cabeceras de seguridad. La CSP solo admite el origen de la API configurada.
function cabecerasSeguridad(apiUrl, supabaseUrl) {
  const api = apiUrl.startsWith("http") ? ` ${new URL(apiUrl).origin}` : "";
  const supabase = supabaseUrl?.startsWith("http") ? ` ${new URL(supabaseUrl).origin}` : "";
  return {
    "Content-Security-Policy": `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'${api}${supabase}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
}

// Netlify lee las cabeceras del archivo _headers de la carpeta publicada
const archivoCabeceras = (cabeceras) => ({
  name: "cabeceras-netlify",
  generateBundle() {
    const lineas = Object.entries(cabeceras).map(([nombre, valor]) => `  ${nombre}: ${valor}`);
    this.emitFile({ type: "asset", fileName: "_headers", source: ["/*", ...lineas, ""].join("\n") });
  },
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const cabeceras = cabecerasSeguridad(
    env.VITE_API_URL || "http://localhost:3000/api/v1",
    env.VITE_SUPABASE_URL || "",
  );
  return {
    preview: { headers: cabeceras },
    plugins: [
      archivoCabeceras(cabeceras),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
  };
});
