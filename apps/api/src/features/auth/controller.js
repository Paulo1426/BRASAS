const authService = require("./service");
const {
  validarNombre,
  validarEmail,
  validarPassword,
  validarCodigoInvitacion,
} = require("../../shared/validaciones/auth");

const login = async (req, res) => {
  const email = String(req.body?.email || "").trim();
  const password = req.body?.password;

  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Email y contraseña son requeridos" });
  }

  try {
    // El login no aplica reglas nuevas de formato: la cuenta ya existe y el
    // servicio compara el correo sin distinguir mayúsculas.
    const result = await authService.login(email, password);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === "CREDENTIALS_INVALID") {
      return res
        .status(401)
        .json({ message: "Email o contraseña incorrectos" });
    }
    if (error.message === "USER_INACTIVE") {
      return res.status(403).json({ message: "El usuario está inactivo" });
    }
    console.error("Error en login:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};

const register = async (req, res) => {
  const {
    nombre,
    email,
    password,
    tipo_registro = "jefe",
    codigo_invitacion,
  } = req.body || {};

  if (!nombre || !email || !password) {
    return res.status(400).json({ message: "Nombre, email y contraseña son requeridos" });
  }

  const tipo = String(tipo_registro);
  if (!["jefe", "empleado"].includes(tipo)) {
    return res.status(400).json({ message: "El tipo de registro no es válido", campo: "tipo_registro" });
  }

  const nombreValido = validarNombre(nombre);
  if (!nombreValido.valido) {
    return res.status(400).json({ message: nombreValido.mensaje, campo: "nombre" });
  }

  const emailValido = validarEmail(email);
  if (!emailValido.valido) {
    return res.status(400).json({ message: emailValido.mensaje, campo: "email" });
  }

  const passwordValida = validarPassword(password);
  if (!passwordValida.valido) {
    return res.status(400).json({ message: passwordValida.mensaje, campo: "password" });
  }

  if (tipo === "empleado") {
    if (!codigo_invitacion) {
      return res.status(400).json({ message: "El código de invitación es requerido para empleados", campo: "codigo_invitacion" });
    }
    const codigoValido = validarCodigoInvitacion(codigo_invitacion);
    if (!codigoValido.valido) {
      return res.status(400).json({ message: codigoValido.mensaje, campo: "codigo_invitacion" });
    }
  }

  try {
    const result = await authService.register({
      nombre: nombreValido.valor,
      email: emailValido.valor,
      password,
      tipo_registro: tipo,
      codigo_invitacion: tipo === "empleado" ? String(codigo_invitacion) : null,
    });
    res.status(201).json(result);
  } catch (error) {
    if (error.message === "EMAIL_EXISTS")     return res.status(409).json({ message: "El email ya está registrado" });
    if (error.message === "CODIGO_INVALIDO")  return res.status(400).json({ message: "Código de invitación inválido o expirado" });
    if (error.message === "ROLE_NOT_FOUND")   return res.status(500).json({ message: "Error al asignar rol" });
    console.error("Error en registro:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};

const google = async (req, res) => {
  const accessToken = req.body?.access_token;
  if (!accessToken) {
    return res.status(400).json({ message: "Falta el token de Google" });
  }

  try {
    const result = await authService.loginConGoogle(String(accessToken));
    res.status(200).json(result);
  } catch (error) {
    switch (error.message) {
      case "GOOGLE_NOT_CONFIGURED":
        return res.status(503).json({ message: "El acceso con Google no está configurado en el servidor" });
      case "GOOGLE_TOKEN_INVALID":
        return res.status(401).json({ message: "No pudimos validar tu sesión de Google. Intentá de nuevo." });
      case "GOOGLE_PROVIDER_INVALID":
        return res.status(403).json({ message: "La cuenta de Google no está vinculada correctamente" });
      case "GOOGLE_EMAIL_MISSING":
        return res.status(400).json({ message: "La cuenta de Google no compartió un correo electrónico" });
      case "GOOGLE_USER_NOT_FOUND":
        return res.status(404).json({ message: "No hay una cuenta de Brasas OS con ese correo. Registrate primero." });
      case "USER_INACTIVE":
        return res.status(403).json({ message: "El usuario está inactivo" });
      default:
        console.error("Error en login con Google:", error);
        return res.status(500).json({ message: "Error interno del servidor" });
    }
  }
};

const me = (req, res) => {
  res.status(200).json({ user: req.user });
};

module.exports = { login, register, google, me };
