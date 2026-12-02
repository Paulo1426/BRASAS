const db = require('../../shared/database/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const historialService = require('../historial/historial.service');
const { TIPOS_ACCION, ENTIDADES } = require('../../shared/constants/audit');
const { normalizarEmail } = require('../../shared/validaciones/auth');

const EXPIRES_IN = '30m'; // DEF-09 (RNF-02): se renueva con cada petición
function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: EXPIRES_IN });
}

/** Arma la sesión local (JWT propio + usuario público) y deja el registro de auditoría. */
function crearSesion(usuario, descripcion) {
  const nombreRol = (usuario.rol_nombre || '').toUpperCase();
  const rol = nombreRol === 'ADMINISTRADOR' ? 'ADMIN' : nombreRol;
  const user = { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol, local_id: usuario.local_id };
  const token = signToken({ id: user.id, rol, rol_id: usuario.rol_id, local_id: usuario.local_id, email: user.email });

  if (descripcion) {
    historialService.registrar({
      usuario_id: usuario.id,
      local_id: usuario.local_id,
      tipo_accion: TIPOS_ACCION.LOGIN,
      entidad: ENTIDADES.AUTH,
      entidad_id: usuario.id,
      descripcion,
    }).catch(() => {});
  }

  return { token, user };
}

class AuthService {
  async login(email, password) {
    const emailNormalizado = normalizarEmail(email);
    const result = await db.query(
      `SELECT u.id, u.nombre, u.email, u.password_hash, u.activo, u.local_id,
              r.id AS rol_id, r.nombre AS rol_nombre
       FROM usuarios u JOIN roles r ON u.rol_id = r.id WHERE LOWER(u.email) = $1`,
      [emailNormalizado]
    );
    const usuario = result.rows[0];
    if (!usuario) throw new Error('CREDENTIALS_INVALID');
    if (!usuario.activo) throw new Error('USER_INACTIVE');
    if (!await bcrypt.compare(password, usuario.password_hash)) throw new Error('CREDENTIALS_INVALID');

    await db.query('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = $1', [usuario.id]);

    return crearSesion(usuario, `LOGIN de ${usuario.email}`);
  }

  /**
   * Inicia sesión con un access token de Supabase Auth emitido por Google.
   * No crea cuentas: el correo debe pertenecer a un usuario existente de Brasas OS.
   */
  async loginConGoogle(accessToken) {
    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
    const supabaseKey =
      process.env.SUPABASE_ANON_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) throw new Error('GOOGLE_NOT_CONFIGURED');

    let respuesta;
    try {
      respuesta = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new Error('GOOGLE_TOKEN_INVALID');
    }
    if (!respuesta.ok) throw new Error('GOOGLE_TOKEN_INVALID');

    const cuenta = await respuesta.json().catch(() => null);
    if (!cuenta?.id) throw new Error('GOOGLE_TOKEN_INVALID');

    // Solo tokens de una identidad de Google; un token de email/contraseña de Supabase no sirve.
    const proveedores = Array.isArray(cuenta.app_metadata?.providers) ? cuenta.app_metadata.providers : [];
    if (cuenta.app_metadata?.provider !== 'google' && !proveedores.includes('google')) {
      throw new Error('GOOGLE_PROVIDER_INVALID');
    }

    const email = normalizarEmail(cuenta.email || '');
    if (!email) throw new Error('GOOGLE_EMAIL_MISSING');

    const result = await db.query(
      `SELECT u.id, u.nombre, u.email, u.activo, u.local_id,
              r.id AS rol_id, r.nombre AS rol_nombre
       FROM usuarios u JOIN roles r ON u.rol_id = r.id WHERE LOWER(u.email) = $1`,
      [email]
    );
    const usuario = result.rows[0];
    if (!usuario) throw new Error('GOOGLE_USER_NOT_FOUND');
    if (!usuario.activo) throw new Error('USER_INACTIVE');

    await db.query('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = $1', [usuario.id]);

    return crearSesion(usuario, `LOGIN GOOGLE de ${usuario.email}`);
  }

  async register({ nombre, email, password, tipo_registro = 'jefe', codigo_invitacion = null }) {
    const emailNormalizado = normalizarEmail(email);

    // Hashear ANTES de cualquier query para no retener conexiones durante bcrypt
    const password_hash = await bcrypt.hash(password, 10);

    const exists = await db.query('SELECT id FROM usuarios WHERE LOWER(email) = $1', [emailNormalizado]);
    if (exists.rows.length > 0) throw new Error('EMAIL_EXISTS');

    if (tipo_registro === 'empleado') {
      const jefeResult = await db.query(
        `SELECT u.local_id, r.id AS rol_id FROM usuarios u
         JOIN roles r ON u.rol_id = r.id
         WHERE u.codigo_invitacion = $1 AND u.activo = true`,
        [codigo_invitacion]
      );
      if (!jefeResult.rows[0]) throw new Error('CODIGO_INVALIDO');
      const { local_id } = jefeResult.rows[0];

      const rolEmpleado = await db.query("SELECT id FROM roles WHERE nombre = 'empleado'");
      if (!rolEmpleado.rows[0]) throw new Error('ROLE_NOT_FOUND');
      const rol_id = rolEmpleado.rows[0].id;

      const insert = await db.query(
        `INSERT INTO usuarios (local_id, rol_id, nombre, email, password_hash, activo, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW()) RETURNING id, nombre, email, local_id`,
        [local_id, rol_id, nombre, emailNormalizado, password_hash]
      );
      const usuario = { ...insert.rows[0], rol_nombre: 'EMPLEADO', rol_id, activo: true };
      return crearSesion(usuario, null);
    }

    // Registro como JEFE
    const rolResult = await db.query("SELECT id FROM roles WHERE nombre = 'jefe'");
    if (!rolResult.rows[0]) throw new Error('ROLE_NOT_FOUND');
    const rol_id = rolResult.rows[0].id;

    const localResult = await db.query(
      `INSERT INTO locales (nombre, activo, created_at, updated_at) VALUES ($1, true, NOW(), NOW()) RETURNING id`,
      [`Local de ${nombre}`]
    );
    const local_id = localResult.rows[0].id;

    const insert = await db.query(
      `INSERT INTO usuarios (local_id, rol_id, nombre, email, password_hash, activo, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW()) RETURNING id, nombre, email, local_id`,
      [local_id, rol_id, nombre, emailNormalizado, password_hash]
    );
    const usuario = { ...insert.rows[0], rol_nombre: 'JEFE', rol_id, activo: true };
    return crearSesion(usuario, null);
  }
}

module.exports = new AuthService();
