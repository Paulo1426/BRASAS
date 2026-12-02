// Reglas espejo de apps/web/src/lib/validacionesAuth.js
// Nombre: letras (con acentos), espacios simples. Sin números ni símbolos.
const NOMBRE_RE = /^[\p{L}][\p{L}\p{M}]*(?:\s+[\p{L}][\p{L}\p{M}]*)*$/u;
const LOCAL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMINIO_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/;
const TLD_RE = /^[A-Za-z]{2,63}$/;

const normalizarNombre = (valor = "") =>
  String(valor).normalize("NFC").trim().replace(/\s+/g, " ");

const normalizarEmail = (valor = "") =>
  String(valor).normalize("NFC").trim().toLowerCase();

const validarNombre = (valor = "") => {
  const nombre = normalizarNombre(valor);

  if (!nombre) {
    return { valido: false, mensaje: "Ingresá tu nombre completo." };
  }
  if (nombre.length < 2) {
    return { valido: false, mensaje: "El nombre debe tener al menos 2 letras." };
  }
  if (nombre.length > 80) {
    return { valido: false, mensaje: "El nombre no puede superar los 80 caracteres." };
  }
  if (/^\d/.test(nombre)) {
    return { valido: false, mensaje: "El nombre no puede comenzar con un número." };
  }
  if (/\d/.test(nombre)) {
    return { valido: false, mensaje: "El nombre no puede contener números." };
  }
  if (!NOMBRE_RE.test(nombre)) {
    return { valido: false, mensaje: "El nombre solo puede contener letras y espacios." };
  }
  return { valido: true, mensaje: "", valor: nombre };
};

const validarEmail = (valor = "") => {
  const email = normalizarEmail(valor);

  if (!email) {
    return { valido: false, mensaje: "Ingresá tu correo electrónico." };
  }
  if (email.length > 254) {
    return { valido: false, mensaje: "El correo no puede superar los 254 caracteres." };
  }

  const partes = email.split("@");
  if (partes.length !== 2) {
    return { valido: false, mensaje: "El correo debe incluir un solo @." };
  }

  const [local, dominio] = partes;
  if (!local || !dominio) {
    return { valido: false, mensaje: "El correo debe tener texto antes y después del @." };
  }
  if (local.length > 64) {
    return { valido: false, mensaje: "La parte antes del @ es demasiado larga." };
  }
  if (
    !LOCAL_RE.test(local) ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..")
  ) {
    return { valido: false, mensaje: "La parte antes del @ no es válida." };
  }
  if (!dominio.includes(".")) {
    return { valido: false, mensaje: "Después del @ falta el dominio con su extensión (por ejemplo, gmail.com)." };
  }
  if (
    dominio.startsWith(".") ||
    dominio.endsWith(".") ||
    dominio.includes("..") ||
    !DOMINIO_RE.test(dominio)
  ) {
    return { valido: false, mensaje: "El dominio del correo no es válido." };
  }

  const etiquetas = dominio.split(".");
  if (!TLD_RE.test(etiquetas[etiquetas.length - 1])) {
    return { valido: false, mensaje: "La extensión del correo no es válida (por ejemplo, .com)." };
  }

  return { valido: true, mensaje: "", valor: email };
};

const validarPassword = (valor = "") => {
  if (!valor) {
    return { valido: false, mensaje: "Ingresá una contraseña." };
  }
  if (String(valor).length < 6) {
    return { valido: false, mensaje: "La contraseña debe tener al menos 6 caracteres." };
  }
  if (String(valor).length > 72) {
    return { valido: false, mensaje: "La contraseña no puede superar los 72 caracteres." };
  }
  return { valido: true, mensaje: "" };
};

const validarCodigoInvitacion = (valor = "") => {
  if (!/^\d{6}$/.test(String(valor))) {
    return { valido: false, mensaje: "El código debe tener 6 dígitos." };
  }
  return { valido: true, mensaje: "" };
};

module.exports = {
  normalizarNombre,
  normalizarEmail,
  validarNombre,
  validarEmail,
  validarPassword,
  validarCodigoInvitacion,
};
