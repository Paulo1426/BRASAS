import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaFire, FaGoogle } from "react-icons/fa";
import { useAuthStore } from "../stores/useAuthStore";
import { obtenerSupabase, supabaseConfigurado } from "../../../lib/supabase";

const leerErrorDeUrl = () => {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const descripcion = query.get("error_description") || hash.get("error_description");
  const codigo = query.get("error") || hash.get("error");

  if (descripcion) {
    if (/provider is not enabled|unsupported provider/i.test(descripcion)) {
      return "El acceso con Google todavía no está habilitado en Supabase.";
    }
    return descripcion;
  }
  if (codigo === "access_denied") return "Cancelaste el inicio de sesión con Google.";
  if (codigo) return "Google rechazó el acceso. Intentá de nuevo.";
  return "";
};

export const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const [error, setError] = useState("");
  const ejecutado = useRef(false);

  useEffect(() => {
    if (ejecutado.current) return;
    ejecutado.current = true;

    const completar = async () => {
      try {
        const supabase = await obtenerSupabase();
        if (!supabaseConfigurado || !supabase) {
          throw new Error("El acceso con Google no está configurado.");
        }

        const errorUrl = leerErrorDeUrl();
        if (errorUrl) throw new Error(errorUrl);

        const { data, error: errorSesion } = await supabase.auth.getSession();
        if (errorSesion) throw errorSesion;

        const accessToken = data.session?.access_token;
        if (!accessToken) {
          throw new Error("No pudimos obtener la sesión de Google. Probá de nuevo.");
        }

        const user = await googleLogin(accessToken);

        // Brasas OS usa su propio JWT; cerramos la sesión de Supabase.
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});

        const destino =
          user.rol === "EMPLEADO"
            ? "/empleado/pedidos"
            : user.rol === "ADMIN"
              ? "/admin/usuarios"
              : "/dashboard";
        navigate(destino, { replace: true });
      } catch (e) {
        setError(e?.message || "No pudimos completar el inicio de sesión con Google.");
      }
    };

    completar();
  }, [googleLogin, navigate]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-noise opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/4 h-80 w-80 rounded-full bg-[#ff6b35]/15 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#e8531f]/10 blur-[130px]" />

      <div className="glass relative z-10 w-full max-w-md animate-fade-in-up overflow-hidden rounded-[2rem] px-8 py-10 text-center sm:px-10">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ff6b35]/25 bg-[#ff6b35]/15">
          <FaFire className="text-base text-[#d9501f]" />
        </div>

        {error ? (
          <>
            <p className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2a1810]/40">
              Acceso con Google
            </p>
            <h1 className="mt-2 font-display text-4xl leading-none text-[#2a1810]">
              No pudimos entrar
            </h1>

            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl border border-[#dc3a3a]/25 bg-[#dc3a3a]/10 px-4 py-3 text-left font-body text-xs leading-relaxed text-[#a32020]"
            >
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc3a3a]" />
              <span>{error}</span>
            </div>

            <Link
              to="/login"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 font-body text-sm font-semibold text-[#fff9ec] shadow-lg shadow-[#7a2a0e]/25 transition-colors hover:bg-orange-500"
            >
              Volver al inicio de sesión
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 flex h-11 w-11 items-center justify-center">
              <span className="h-9 w-9 animate-spin rounded-full border-2 border-[#2a1810]/10 border-t-[#ff6b35]" />
            </div>
            <p className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2a1810]/40">
              Acceso con Google
            </p>
            <h1 className="mt-2 font-display text-4xl leading-none text-[#2a1810]">
              Conectando tu cuenta
            </h1>
            <p className="mt-3 font-body text-sm text-[#2a1810]/55">
              Estamos verificando tu identidad con Google. Esto toma solo un momento.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#2a1810]/10 bg-[#fff9ec]/55 px-4 py-2 font-body text-[11px] font-medium text-[#2a1810]/55">
              <FaGoogle className="text-[#c2410c]" />
              Sesión segura de Supabase
            </div>
          </>
        )}
      </div>
    </div>
  );
};
