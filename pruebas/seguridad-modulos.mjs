// Verificaciones de seguridad dirigidas a los cinco módulos, contra la API local.
const B = 'http://localhost:3000/api/v1';
const login = async (email, password = 'Clave123*') => {
  const r = await fetch(`${B}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  return { status: r.status, body: await r.json() };
};
const get = async (ruta, token) => {
  const r = await fetch(B + ruta, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  return { status: r.status, headers: r.headers, texto: await r.text() };
};
const out = [];
const ok = (id, que, esperado, obtenido, cumple) => out.push({ id, que, esperado, obtenido, cumple });

const jefe = (await login('jefe.modulos@brasas.test')).body.token;
const emp = (await login('empleado.modulos@brasas.test')).body.token;

const privadas = ['/reportes/resumen', '/inventario/insumos', '/historial'];
const s1 = [];
for (const r of privadas) s1.push((await get(r)).status);
ok('SG-M1', 'Sin token no se accede a los módulos', '401 en las tres rutas', s1.join(', '), s1.every((x) => x === 401));

const s2 = [];
for (const r of ['/reportes/resumen', '/reportes/proyecciones', '/inventario/insumos']) s2.push((await get(r, emp)).status);
ok('SG-M2', 'El Empleado no ve datos financieros ni inventario', '403 en las tres rutas', s2.join(', '), s2.every((x) => x === 403));

const claims = JSON.parse(Buffer.from(jefe.split('.')[1], 'base64'));
const min = (claims.exp - claims.iat) / 60;
const renovado = (await get('/inventario/insumos', jefe)).headers.get('x-token');
ok('SG-M3', 'La sesión vence por inactividad', 'Token de 30 minutos que se renueva', `${min} minutos; renovado: ${renovado ? 'sí' : 'no'}`, min === 30 && !!renovado);

const inj = await get(`/historial?tipo_accion=${encodeURIComponent("' OR '1'='1")}`, jefe);
ok('SG-M4', 'Inyección SQL en el filtro del historial', '400 sin devolver filas', `${inj.status}`, inj.status === 400);

const xss = '<img src=x onerror=alert(1)>';
const crea = await fetch(`${B}/inventario/insumos`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jefe}` }, body: JSON.stringify({ nombre: xss, unidad_medida: 'kg' }) });
const insumo = await crea.json();
const lista = await get('/inventario/insumos', jefe);
const comoTexto = JSON.parse(lista.texto).some((i) => i.nombre === xss) && lista.headers.get('content-type').includes('application/json');
ok('SG-M5', 'Script en el nombre de un insumo', 'Se guarda como texto en JSON; React no lo ejecuta', `${crea.status}, devuelto como texto`, comoTexto);
await fetch(`${B}/inventario/insumos/${insumo.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${jefe}` } });

const neg = await fetch(`${B}/inventario/entrada`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jefe}` }, body: JSON.stringify({ insumo_id: insumo.id, cantidad: -5 }) });
ok('SG-M6', 'Cantidad negativa en una entrada de inventario', '400', `${neg.status}`, neg.status === 400);

const productos = JSON.parse((await get('/productos', emp)).texto);
const conCosto = productos.some((p) => 'costo_produccion' in p || 'margen' in p);
ok('SG-M8', 'El Empleado no ve costos ni márgenes del menú (RF-02)', 'Respuesta sin costo ni margen', conCosto ? 'trae costo o margen' : 'sin costo ni margen', productos.length > 0 && !conCosto);

const post = async (metodo, ruta, token, cuerpo) => fetch(B + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(cuerpo) });
const pedido = await (await post('POST', '/pedidos', jefe, { items: [{ producto_id: productos[0].id, cantidad: 1 }] })).json();
const pago = await post('PUT', `/pedidos/${pedido.id}/estado`, jefe, { estado: 'completado', pago: { metodo: 'ambos', efectivo: 1, transferencia: 1 } });
ok('SG-M9', 'Pago que no suma el total del pedido', '400 sin completar el pedido', `${pago.status}`, pago.status === 400);

const estados = [];
for (let i = 0; i < 20; i++) estados.push((await login('ataque.mod@brasas.test', 'mala')).status);
const a = estados.filter((x) => x === 401).length, b = estados.filter((x) => x === 429).length;
ok('SG-M7', 'Fuerza bruta en el inicio de sesión (20 intentos)', 'Bloqueo después de 5', `${a} respuestas 401 y ${b} respuestas 429`, b >= 15);


if (process.env.SALIDA) (await import('node:fs')).writeFileSync(process.env.SALIDA, JSON.stringify(out, null, 1));
for (const r of out) console.log(`${r.cumple ? 'CUMPLE   ' : 'NO CUMPLE'} ${r.id}  ${r.que.padEnd(52)} ${r.obtenido}`);
