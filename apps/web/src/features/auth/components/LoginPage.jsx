import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight, FaBoxes, FaChartLine, FaEnvelope, FaEye, FaEyeSlash,
  FaFire, FaGoogle, FaLock, FaUsers,
} from "react-icons/fa";
import { useAuthStore } from "../stores/useAuthStore";
import { iniciarSesionConGoogle, supabaseConfigurado } from "../../../lib/supabase";

const features = [
  { icon: FaChartLine, title: "Control total", desc: "Ventas, productos y reportes" },
  { icon: FaBoxes, title: "Inventario inteligente", desc: "Stock y proveedores al día" },
  { icon: FaUsers, title: "Equipo y permisos", desc: "Roles claros para cada persona" },
];

const Field = ({ label, htmlFor, children }) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block font-body text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1810]/55"
    >
      {label}
    </label>
    {children}
  </div>
);

const inputBase =
  "w-full rounded-xl border border-[#2a1810]/10 bg-[#fff9ec]/60 py-3 font-body text-sm text-[#2a1810] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] outline-none transition-all duration-200 placeholder:text-[#2a1810]/35 hover:border-[#2a1810]/20 focus:border-[#ff6b35]/60 focus:bg-[#fff9ec]/90 focus:ring-4 focus:ring-[#ff6b35]/10";

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");

  const alerta = googleError || error;

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setGoogleError("");
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch {
      // El mensaje se muestra desde el store de autenticación.
    }
  };

  const handleGoogle = async () => {
    clearError();
    setGoogleError("");

    if (!supabaseConfigurado) {
      setGoogleError("El acceso con Google no está configurado en este entorno.");
      return;
    }

    setGoogleLoading(true);
    try {
      await iniciarSesionConGoogle();
      // Si el proveedor está activo, el navegador ya redirigió a Google.
    } catch (e) {
      const codigo = e?.message || "";
      if (codigo === "GOOGLE_NO_HABILITADO") {
        setGoogleError(
          "El acceso con Google todavía no está habilitado. Activalo en Supabase → Authentication → Providers → Google.",
        );
      } else if (codigo === "GOOGLE_NO_CONFIGURADO") {
        setGoogleError("Falta configurar las credenciales de Supabase para usar Google.");
      } else {
        setGoogleError(codigo || "No pudimos iniciar sesión con Google. Intentá de nuevo.");
      }
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6 lg:py-12">
      {/* Textura y brillos del fondo líquido */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-noise opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/4 h-80 w-80 rounded-full bg-[#ff6b35]/15 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#e8531f]/10 blur-[130px]" />

      <div className="relative z-10 w-full max-w-md animate-fade-in-up sm:max-w-lg lg:max-w-5xl">
        <div className="glass overflow-hidden rounded-[2rem]">
          <div className="grid lg:min-h-[640px] lg:grid-cols-[46%_54%]">

            {/* ── Panel de marca ── */}
            <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#2a1810] p-12 lg:flex xl:p-14">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute -left-20 top-8 h-72 w-72 rounded-full bg-[#ff6b35]/25 blur-[90px]" />
                <div className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-[#a63a14]/60 blur-[100px]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(255,162,122,0.18),transparent_45%)]" />
                <div className="absolute inset-0 bg-noise opacity-50" />
                <div className="absolute -right-24 top-1/2 h-[24rem] w-[24rem] -translate-y-1/2 rounded-full border border-[#ffa27a]/15" />
                <div className="absolute -right-10 top-1/2 h-[17rem] w-[17rem] -translate-y-1/2 rounded-full border border-[#ffa27a]/10" />
              </div>

              {/* Logo */}
              <button
                type="button"
                onClick={() => navigate("/")}
                className="relative z-10 inline-flex w-fit items-center gap-3 rounded-xl"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ff7a45]/30 bg-[#ff7a45]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                  <FaFire className="text-sm text-[#ffa27a]" />
                </div>
                <span className="font-body text-sm font-semibold tracking-wide text-[#fff9ec]">
                  Brasas OS
                </span>
              </button>

              {/* Mensaje */}
              <div className="relative z-10 my-8">
                <p className="font-body text-[11px] font-semibold uppercase tracking-[0.22em] text-[#ffa27a]/85">
                  Sistema de gestión
                </p>
                <h2 className="mt-5 font-display text-6xl text-[#fff9ec] xl:text-[4.25rem]">
                  Bienvenido<br />
                  <span className="text-[#ff8a5c]">de vuelta.</span>
                </h2>
                <p className="mt-5 max-w-xs font-body text-sm leading-relaxed text-[#f5ead6]/65">
                  Gestioná ventas, inventario y pedidos de tu restaurante en un solo lugar.
                </p>

                <div className="mt-8 space-y-2">
                  {features.map(({ icon: Icon, title, desc }) => (
                    <div
                      key={title}
                      className="flex items-center gap-3 rounded-xl border border-[#f5ead6]/10 bg-[#f5ead6]/5 px-3 py-2.5"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#ffa27a]/20 bg-[#ff6b35]/15">
                        <Icon className="text-[11px] text-[#ffa27a]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-body text-[12.5px] font-semibold leading-tight text-[#fff9ec]">
                          {title}
                        </p>
                        <p className="mt-0.5 font-body text-[11px] leading-tight text-[#f5ead6]/55">
                          {desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pie */}
              <div className="relative z-10 flex items-center justify-between gap-4 border-t border-[#f5ead6]/10 pt-5">
                <p className="font-body text-[11px] text-[#f5ead6]/45">
                  © {new Date().getFullYear()} Brasas OS
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#ffa27a]/55">
                  v2.0
                </p>
              </div>
            </aside>

            {/* ── Formulario ── */}
            <section className="relative flex flex-col justify-center bg-[#faf3e1]/20 px-6 py-10 sm:px-10 lg:px-14 xl:px-16">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#ff6b35]/10 blur-[70px]" />

              <div className="relative z-10 mx-auto w-full max-w-sm">

                {/* Logo en móvil */}
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="mb-10 inline-flex w-fit items-center gap-2.5 rounded-xl lg:hidden"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ff6b35]/25 bg-[#ff6b35]/15">
                    <FaFire className="text-xs text-[#d9501f]" />
                  </div>
                  <span className="font-body text-sm font-bold tracking-tight text-[#2a1810]">
                    Brasas OS
                  </span>
                </button>

                <div className="mb-8">
                  <p className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2a1810]/40">
                    Acceso al sistema
                  </p>
                  <h1 className="mt-2 font-display text-[3.25rem] leading-[0.95] text-[#2a1810]">
                    Iniciar sesión
                  </h1>
                  <p className="mt-2 font-body text-sm text-[#2a1810]/55">
                    Ingresá a tu cuenta para continuar.
                  </p>
                </div>

                {alerta && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2 rounded-xl border border-[#dc3a3a]/25 bg-[#dc3a3a]/10 px-4 py-3 font-body text-xs leading-relaxed text-[#a32020] animate-fade-in"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc3a3a]" />
                    <span>{alerta}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <Field label="Correo electrónico" htmlFor="login-email">
                    <div className="relative">
                      <FaEnvelope className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[11px] text-[#2a1810]/35" />
                      <input
                        id="login-email"
                        type="email"
                        name="email"
                        placeholder="tu@restaurante.com"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`${inputBase} pl-11 pr-4`}
                      />
                    </div>
                  </Field>

                  <Field label="Contraseña" htmlFor="login-password">
                    <div className="relative">
                      <FaLock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[11px] text-[#2a1810]/35" />
                      <input
                        id="login-password"
                        type={showPass ? "text" : "password"}
                        name="password"
                        placeholder="••••••••"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputBase} pl-11 pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((value) => !value)}
                        aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                        className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#2a1810]/40 transition-colors hover:bg-[#2a1810]/5 hover:text-[#2a1810]/70"
                      >
                        {showPass ? <FaEyeSlash className="text-xs" /> : <FaEye className="text-xs" />}
                      </button>
                    </div>
                  </Field>

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <label
                      htmlFor="recordarme"
                      className="flex cursor-pointer select-none items-center gap-2 font-body text-xs text-[#2a1810]/60"
                    >
                      <input
                        id="recordarme"
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-3.5 w-3.5 cursor-pointer accent-[#c2410c]"
                      />
                      Recordarme
                    </label>
                    <Link
                      to="#"
                      className="font-body text-xs font-semibold text-[#c2410c] transition-colors hover:text-[#e8531f]"
                    >
                      ¿Olvidaste la contraseña?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || googleLoading}
                    className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 font-body text-sm font-semibold text-[#fff9ec] shadow-lg shadow-[#7a2a0e]/25 transition-all duration-200 hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#fff9ec]/30 border-t-[#fff9ec]" />
                        Ingresando...
                      </>
                    ) : (
                      <>
                        Ingresar
                        <FaArrowRight className="text-[11px] transition-transform duration-200 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-3 pt-1">
                    <span className="h-px flex-1 bg-[#2a1810]/10" />
                    <span className="font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1810]/35">
                      o
                    </span>
                    <span className="h-px flex-1 bg-[#2a1810]/10" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={googleLoading || isLoading}
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#2a1810]/15 bg-[#fff9ec]/70 py-3.5 font-body text-sm font-semibold text-[#2a1810] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-all duration-200 hover:border-[#2a1810]/25 hover:bg-[#fff9ec] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {googleLoading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2a1810]/20 border-t-[#c2410c]" />
                        Conectando...
                      </>
                    ) : (
                      <>
                        <FaGoogle className="text-[#c2410c]" />
                        Continuar con Google
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-7 text-center font-body text-xs text-[#2a1810]/55">
                  ¿No tenés cuenta?{" "}
                  <Link
                    to="/register"
                    className="font-semibold text-[#c2410c] transition-colors hover:text-[#e8531f]"
                  >
                    Registrate
                  </Link>
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
