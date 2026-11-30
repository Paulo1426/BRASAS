// Valores por defecto para el ambiente local; se pueden sobreescribir con variables de entorno.
export const BASE_URL = process.env.BASE_URL ?? "http://localhost:5173";
export const API_URL  = process.env.API_URL  ?? "http://localhost:3000/api/v1";
export const TIMEOUT  = Number(process.env.TIMEOUT ?? 10000);

export const USUARIOS = {
  jefe:     { email: process.env.JEFE_EMAIL ?? "jefe.e2e@brasas.test",     password: process.env.JEFE_PASS ?? "Clave123*" },
  empleado: { email: process.env.EMP_EMAIL  ?? "empleado.e2e@brasas.test", password: process.env.EMP_PASS  ?? "Clave123*" },
};

// Datos semilla que crea support/seed.js
// (se cambian en pruebas\datos-prueba.bat)
const env = process.env;
export const DATOS = {
  insumo:   { nombre: env.INSUMO_NOMBRE ?? "Punta de anca (prueba)", costo: Number(env.INSUMO_COSTO ?? 30000) },
  producto: { nombre: env.PRODUCTO_NOMBRE ?? "Churrasco 400 g (prueba)", precio: Number(env.PRODUCTO_PRECIO ?? 45000), kg: Number(env.PRODUCTO_KG ?? 0.4) },
};
