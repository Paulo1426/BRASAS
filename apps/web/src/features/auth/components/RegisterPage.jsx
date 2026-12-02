import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaExclamationCircle,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaFire,
  FaKey,
  FaLock,
  FaStore,
  FaUser,
  FaUserTie,
} from "react-icons/fa";
import { useAuthStore } from "../stores/useAuthStore";
import {
  normalizarEmail,
  normalizarNombre,
  validarCodigoInvitacion,
  validarEmail,
  validarNombre,
  validarPassword,
} from "../../../lib/validacionesAuth";

const inputBase =
  "w-full rounded-xl border py-3 font-body text-sm text-[#2a1810] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] outline-none transition-all duration-200 placeholder:text-[#2a1810]/35";
const inputNormal =
  "border-[#2a1810]/10 bg-[#fff9ec]/60 hover:border-[#2a1810]/20 focus:border-[#ff6b35]/60 focus:bg-[#fff9ec]/90 focus:ring-4 focus:ring-[#ff6b35]/10";
const inputError =
  "border-[#dc3a3a]/45 bg-[#dc3a3a]/[0.04] focus:border-[#dc3a3a]/60 focus:ring-4 focus:ring-[#dc3a3a]/10";

const Field = ({ label, htmlFor, hint, error, children }) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block font-body text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1810]/55"
    >
      {label}
    </label>
    {children}
    {error ? (
      <p className="flex items-start gap-1.5 pt-0.5 font-body text-[11px] leading-snug text-[#b42318]">
        <FaExclamationCircle className="mt-[3px] shrink-0 text-[9px]" />
        <span>{error}</span>
      </p>
    ) : hint ? (
      <p className="font-body text-[11px] leading-snug text-[#2a1810]/40">{hint}</p>
    ) : null}
  </div>
);

const IconInput = ({ icon: Icon, error, ...props }) => (
  <div className="relative">
    <Icon
      className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[11px] ${
        error ? "text-[#dc3a3a]/60" : "text-[#2a1810]/35"
      }`}
    />
    <input
      {...props}
      className={`${inputBase} pl-11 pr-4 ${error ? inputError : inputNormal}`}
    />
  </div>
);

const PasswordInput = ({ id, error, visible, onToggle, ...props }) => (
  <div className="relative">
    <FaLock
      className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[11px] ${
        error ? "text-[#dc3a3a]/60" : "text-[#2a1810]/35"
      }`}
    />
    <input
      id={id}
      type={visible ? "text" : "password"}
      {...props}
      className={`${inputBase} pl-11 pr-12 ${error ? inputError : inputNormal}`}
    />
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#2a1810]/40 transition-colors hover:bg-[#2a1810]/5 hover:text-[#2a1810]/70"
    >
      {visible ? <FaEyeSlash className="text-xs" /> : <FaEye className="text-xs" />}
    </button>
  </div>
);

const beneficios = {
  jefe: [
    "Tu local se crea automáticamente con la cuenta.",
    "Menú, inventario y pedidos en un solo lugar.",
    "Invitá a tu equipo con un código de 6 dígitos.",
  ],
  empleado: [
    "Unite al local de tu jefe con su código.",
    "Tomá pedidos y consultá el menú del día.",
    "Sin configurar nada: tu jefe ya hizo el resto.",
  ],
};

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [tipo, setTipo] = useState("jefe");
  const [valores, setValores] = useState({
    nombre: "",
    email: "",
    password: "",
    confirm: "",
    codigo: "",
  });
  const [errores, setErrores] = useState({});
  const [tocados, setTocados] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [validationError, setValidationError] = useState("");

  const displayError = validationError || error;

  const validarCampo = (campo, v = valores) => {
    switch (campo) {
      case "nombre": {
        const r = validarNombre(v.nombre);
        return r.valido ? "" : r.mensaje;
      }
      case "email": {
        const r = validarEmail(v.email);
        return r.valido ? "" : r.mensaje;
      }
      case "password": {
        const r = validarPassword(v.password);
        return r.valido ? "" : r.mensaje;
      }
      case "confirm": {
        if (!v.confirm) return "Repetí tu contraseña.";
        if (v.confirm !== v.password) return "Las contraseñas no coinciden.";
        return "";
      }
      case "codigo": {
        if (tipo !== "empleado") return "";
        const r = validarCodigoInvitacion(v.codigo);
        return r.valido ? "" : r.mensaje;
      }
      default:
        return "";
    }
  };

  const actualizar = (campo, valor) => {
    if (campo === "codigo") valor = valor.replace(/\D/g, "").slice(0, 6);

    const next = { ...valores, [campo]: valor };
    setValores(next);

    if (tocados[campo] || errores[campo]) {
      setErrores((prev) => {
        const actualizados = { ...prev, [campo]: validarCampo(campo, next) };
        if (campo === "password" && (tocados.confirm || errores.confirm)) {
          actualizados.confirm = validarCampo("confirm", next);
        }
        return actualizados;
      });
    }
  };

  const alSalir = (campo) => {
    setTocados((prev) => ({ ...prev, [campo]: true }));
    setErrores((prev) => ({ ...prev, [campo]: validarCampo(campo) }));
  };

  const cambiarTipo = (nuevoTipo) => {
    setTipo(nuevoTipo);
    clearError();
    setValidationError("");
    setValores((prev) => ({ ...prev, codigo: "" }));
    setErrores((prev) => ({ ...prev, codigo: "" }));
    setTocados((prev) => ({ ...prev, codigo: false }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setValidationError("");
    if (isLoading) return;

    const campos = [
      "nombre",
      "email",
      "password",
      "confirm",
      ...(tipo === "empleado" ? ["codigo"] : []),
    ];

    const nuevosErrores = {};
    campos.forEach((campo) => {
      nuevosErrores[campo] = validarCampo(campo);
    });

    setErrores(nuevosErrores);
    setTocados(Object.fromEntries(campos.map((campo) => [campo, true])));

    if (Object.values(nuevosErrores).some(Boolean)) {
      const primero = campos.find((campo) => nuevosErrores[campo]);
      document.getElementById(`registro-${primero}`)?.focus();
      return;
    }

    try {
      await register(
        normalizarNombre(valores.nombre),
        normalizarEmail(valores.email),
        valores.password,
        tipo,
        tipo === "empleado" ? valores.codigo : null,
      );
      navigate(tipo === "empleado" ? "/empleado/pedidos" : "/dashboard");
    } catch {
      // El mensaje de la API se muestra desde el store de autenticación.
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6 lg:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-noise opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/4 h-80 w-80 rounded-full bg-[#ff6b35]/15 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#e8531f]/10 blur-[130px]" />

      <div className="relative z-10 w-full max-w-md animate-fade-in-up sm:max-w-lg lg:max-w-5xl">
        <div className="glass overflow-hidden rounded-[2rem]">
          <div className="grid lg:min-h-[720px] lg:grid-cols-[43%_57%]">

            {/* ── Panel de marca ── */}
            <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#2a1810] p-10 lg:flex xl:p-12">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute -left-20 top-8 h-72 w-72 rounded-full bg-[#ff6b35]/25 blur-[90px]" />
                <div className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-[#a63a14]/60 blur-[100px]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(255,162,122,0.18),transparent_45%)]" />
                <div className="absolute inset-0 bg-noise opacity-50" />
                <div className="absolute -right-24 top-1/2 h-[24rem] w-[24rem] -translate-y-1/2 rounded-full border border-[#ffa27a]/15" />
                <div className="absolute -right-10 top-1/2 h-[17rem] w-[17rem] -translate-y-1/2 rounded-full border border-[#ffa27a]/10" />
              </div>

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

              <div className="relative z-10 my-8">
                <p className="font-body text-[11px] font-semibold uppercase tracking-[0.22em] text-[#ffa27a]/85">
                  {tipo === "jefe" ? "Para dueños de restaurante" : "Para empleados"}
                </p>
                <h2 className="mt-5 font-display text-6xl text-[#fff9ec] xl:text-[4.25rem]">
                  {tipo === "jefe" ? (
                    <>
                      Creá tu local.<br />
                      <span className="text-[#ff8a5c]">Empezá hoy.</span>
                    </>
                  ) : (
                    <>
                      Unite al<br />
                      <span className="text-[#ff8a5c]">equipo.</span>
                    </>
                  )}
                </h2>
                <p className="mt-5 max-w-xs font-body text-sm leading-relaxed text-[#f5ead6]/65">
                  {tipo === "jefe"
                    ? "En pocos pasos tenés tu espacio listo para vender, controlar stock y organizar a tu equipo."
                    : "Tu jefe te compartió un código de 6 dígitos. Ingresalo y empezá a trabajar en su local al instante."}
                </p>

                <ul className="mt-7 space-y-2.5 font-body text-[13px] leading-snug text-[#f5ead6]/65">
                  {beneficios[tipo].map((texto) => (
                    <li key={texto} className="flex gap-2.5">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#ffa27a]" />
                      <span>{texto}</span>
                    </li>
                  ))}
                </ul>
              </div>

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
            <section className="relative flex flex-col justify-center bg-[#faf3e1]/20 px-6 py-9 sm:px-10 lg:px-12 xl:px-14">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#ff6b35]/10 blur-[70px]" />

              <div className="relative z-10 mx-auto w-full max-w-sm">

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="mb-8 inline-flex w-fit items-center gap-2.5 rounded-xl lg:hidden"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ff6b35]/25 bg-[#ff6b35]/15">
                    <FaFire className="text-xs text-[#d9501f]" />
                  </div>
                  <span className="font-body text-sm font-bold tracking-tight text-[#2a1810]">
                    Brasas OS
                  </span>
                </button>

                <div className="mb-6">
                  <p className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2a1810]/40">
                    Nueva cuenta
                  </p>
                  <h1 className="mt-2 font-display text-[3.25rem] leading-[0.95] text-[#2a1810]">
                    Crear cuenta
                  </h1>
                  <p className="mt-2 font-body text-sm text-[#2a1810]/55">
                    Elegí cómo querés unirte y completá tus datos.
                  </p>
                </div>

                {/* Selector de tipo */}
                <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#2a1810]/10 bg-[#fff9ec]/45 p-1.5">
                  {[
                    { key: "jefe", Icon: FaUserTie, label: "Soy jefe", sub: "Creo mi local" },
                    { key: "empleado", Icon: FaStore, label: "Soy empleado", sub: "Tengo un código" },
                  ].map(({ key, Icon, label, sub }) => {
                    const activo = tipo === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => cambiarTipo(key)}
                        className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center transition-all duration-200 ${
                          activo
                            ? "border-[#ff6b35]/30 bg-[#ff6b35]/10 text-[#a63a14] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
                            : "border-transparent text-[#2a1810]/55 hover:bg-[#fff9ec]/60 hover:text-[#2a1810]/75"
                        }`}
                      >
                        <Icon className="text-lg" />
                        <span className="font-body text-xs font-semibold">{label}</span>
                        <span className="font-body text-[10px] opacity-70">{sub}</span>
                      </button>
                    );
                  })}
                </div>

                {displayError && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2 rounded-xl border border-[#dc3a3a]/25 bg-[#dc3a3a]/10 px-4 py-3 font-body text-xs leading-relaxed text-[#a32020] animate-fade-in"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc3a3a]" />
                    <span>{displayError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <Field
                    label="Nombre completo"
                    htmlFor="registro-nombre"
                    hint="Solo letras y espacios, sin números ni símbolos."
                    error={errores.nombre}
                  >
                    <IconInput
                      id="registro-nombre"
                      name="nombre"
                      type="text"
                      icon={FaUser}
                      placeholder="Juan García"
                      autoComplete="name"
                      value={valores.nombre}
                      onChange={(e) => actualizar("nombre", e.target.value)}
                      onBlur={() => alSalir("nombre")}
                      error={errores.nombre}
                    />
                  </Field>

                  <Field
                    label="Correo electrónico"
                    htmlFor="registro-email"
                    hint="Revisamos que el dominio después del @ sea válido."
                    error={errores.email}
                  >
                    <IconInput
                      id="registro-email"
                      name="email"
                      type="email"
                      icon={FaEnvelope}
                      placeholder="juan@restaurante.com"
                      autoComplete="email"
                      inputMode="email"
                      value={valores.email}
                      onChange={(e) => actualizar("email", e.target.value)}
                      onBlur={() => alSalir("email")}
                      error={errores.email}
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
                    <Field
                      label="Contraseña"
                      htmlFor="registro-password"
                      hint="Mínimo 6 caracteres."
                      error={errores.password}
                    >
                      <PasswordInput
                        id="registro-password"
                        name="password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        value={valores.password}
                        onChange={(e) => actualizar("password", e.target.value)}
                        onBlur={() => alSalir("password")}
                        error={errores.password}
                        visible={showPass}
                        onToggle={() => setShowPass((v) => !v)}
                      />
                    </Field>

                    <Field
                      label="Confirmar"
                      htmlFor="registro-confirm"
                      error={errores.confirm}
                    >
                      <PasswordInput
                        id="registro-confirm"
                        name="confirm"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        value={valores.confirm}
                        onChange={(e) => actualizar("confirm", e.target.value)}
                        onBlur={() => alSalir("confirm")}
                        error={errores.confirm}
                        visible={showConfirm}
                        onToggle={() => setShowConfirm((v) => !v)}
                      />
                    </Field>
                  </div>

                  {tipo === "empleado" && (
                    <Field
                      label="Código de invitación"
                      htmlFor="registro-codigo"
                      hint="Pedíselo al jefe de tu local."
                      error={errores.codigo}
                    >
                      <div className="relative">
                        <FaKey
                          className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[11px] ${
                            errores.codigo ? "text-[#dc3a3a]/60" : "text-[#2a1810]/35"
                          }`}
                        />
                        <input
                          id="registro-codigo"
                          name="codigo"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="000000"
                          value={valores.codigo}
                          onChange={(e) => actualizar("codigo", e.target.value)}
                          onBlur={() => alSalir("codigo")}
                          className={`${inputBase} pl-11 pr-4 text-center font-mono tracking-[0.3em] ${
                            errores.codigo ? inputError : inputNormal
                          }`}
                        />
                      </div>
                    </Field>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 font-body text-sm font-semibold text-[#fff9ec] shadow-lg shadow-[#7a2a0e]/25 transition-all duration-200 hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#fff9ec]/30 border-t-[#fff9ec]" />
                        Creando cuenta...
                      </>
                    ) : (
                      <>
                        {tipo === "empleado" ? "Unirme al local" : "Crear mi local"}
                        <FaArrowRight className="text-[11px] transition-transform duration-200 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 text-center font-body text-xs text-[#2a1810]/55">
                  ¿Ya tenés cuenta?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-[#c2410c] transition-colors hover:text-[#e8531f]"
                  >
                    Iniciar sesión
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
