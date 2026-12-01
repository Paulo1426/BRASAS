// DEF-10: tras 5 contraseñas erradas para el mismo correo y la misma IP, se responde 429 durante 15 minutos.
// shortcut: contador en memoria de un solo proceso; con varias instancias hay que moverlo a la base o a Redis.
const MAXIMO = 5;
const VENTANA_MS = 15 * 60 * 1000;
const fallos = new Map();

const limitarLogin = (req, res, next) => {
  const clave = `${req.ip}|${String(req.body?.email || '').toLowerCase()}`;
  const ahora = Date.now();
  let dato = fallos.get(clave);
  if (dato && ahora - dato.desde > VENTANA_MS) { fallos.delete(clave); dato = undefined; }
  if (dato && dato.total >= MAXIMO) {
    return res.status(429).json({ message: 'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.' });
  }
  res.on('finish', () => {
    if (res.statusCode === 401) {
      const actual = fallos.get(clave) || { total: 0, desde: Date.now() };
      fallos.set(clave, { ...actual, total: actual.total + 1 });
    } else if (res.statusCode < 300) {
      fallos.delete(clave);
    }
  });
  next();
};

module.exports = { limitarLogin };
