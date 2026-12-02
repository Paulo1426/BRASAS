const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigurado = Boolean(supabaseUrl && supabaseKey);

// El SDK se carga solo cuando se usa Google para no engordar el bundle inicial.
let cliente = null;

export const obtenerSupabase = async () => {
  if (!supabaseConfigurado) return null;
  if (cliente) return cliente;

  const { createClient } = await import("@supabase/supabase-js");
  cliente = createClient(supabaseUrl, supabaseKey, {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  return cliente;
};

let googleHabilitado = false;

/** Consulta si el proveedor Google está activo en el proyecto de Supabase. */
export const googleEstaHabilitado = async () => {
  if (!supabaseConfigurado) return false;
  if (googleHabilitado) return true;

  try {
    const respuesta = await fetch(
      `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/settings`,
      {
        headers: { apikey: supabaseKey },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!respuesta.ok) return false;
    const datos = await respuesta.json();
    googleHabilitado = Boolean(datos?.external?.google);
    return googleHabilitado;
  } catch {
    return false;
  }
};

/**
 * Inicia el flujo OAuth de Google. Si el proveedor está activo, redirige a
 * Google; si no, lanza un error identificable para mostrar una ayuda clara.
 */
export const iniciarSesionConGoogle = async () => {
  const supabase = await obtenerSupabase();
  if (!supabase) throw new Error("GOOGLE_NO_CONFIGURADO");

  const habilitado = await googleEstaHabilitado();
  if (!habilitado) throw new Error("GOOGLE_NO_HABILITADO");

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error) {
    if (/provider is not enabled|unsupported provider/i.test(error.message)) {
      throw new Error("GOOGLE_NO_HABILITADO");
    }
    throw error;
  }
};
