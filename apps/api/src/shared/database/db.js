const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false // Obligatorio para Supabase
  },
  // Configuración de optimización para Brasas-OS
  max: 10,                   // pooler de transacciones de Supabase (6543): 15 conexiones en el plan gratuito
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 15000,
});

// DEF-12: sin este manejador, un corte de una conexión inactiva terminaba el proceso.
pool.on('error', (err) => console.error('[pg] conexión perdida:', err.message));

// Verificar conexión al iniciar con reintentos automáticos
const verificarConexion = (intento = 1) => {
  pool.connect((err, client, release) => {
    if (err) {
      console.warn(`⏳ Supabase no responde (intento ${intento}) — reintentando en 5s...`);
      setTimeout(() => verificarConexion(intento + 1), 5000);
      return;
    }
    client.query('SELECT NOW()', (err) => {
      release();
      if (err) {
        console.warn(`⏳ Query inicial falló (intento ${intento}) — reintentando en 5s...`);
        setTimeout(() => verificarConexion(intento + 1), 5000);
        return;
      }
      console.log('✅ Brasas-OS conectado a Supabase con éxito en el puerto', process.env.DB_PORT);
    });
  });
};
verificarConexion();

module.exports = {
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect(),
  pool
};