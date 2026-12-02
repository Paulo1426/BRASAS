// Pruebas por módulo (entrega en pareja): Landing, Login, Menú, Pedidos, Análisis y Mi Equipo.
// Usa datos distintos a los de aceptación (CA001–CA008): otros productos, cantidades y cuentas.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { By, until } from "selenium-webdriver";
import { crearDriver, evidencia } from "../support/driver.js";
import { USUARIOS, DATOS, TIMEOUT } from "../config.js";
import { BasePage } from "../pages/BasePage.js";
import { LoginPage } from "../pages/LoginPage.js";
import { PedidosPage } from "../pages/PedidosPage.js";

const suf = Date.now().toString().slice(-6);
// Datos de estas pruebas: se cambian en pruebas\datos-prueba.bat (aquí solo están los valores por defecto).
const env = process.env;
const NUEVO = {
  producto: { nombre: `${env.MOD_PRODUCTO_NOMBRE ?? "Picanha 300 g"} ${suf}`, precio: Number(env.MOD_PRODUCTO_PRECIO ?? 52000), cantidad: Number(env.MOD_PRODUCTO_KG ?? 0.3) },
  pedidoUnidades: Number(env.MOD_PEDIDO_UNIDADES ?? 3),  // total esperado = unidades × precio del producto semilla
  empleado: { nombre: `${env.MOD_EMPLEADO_NOMBRE ?? "Mesero Prueba"} ${suf}`, email: `mesero.${suf}@brasas.test`, password: env.MOD_EMPLEADO_CLAVE ?? "Mesero456*" },
};
const xp = (s) => By.xpath(s);
// "$9000.00" → 9000 · "$135.000" → 135000 (descarta solo los decimales de 2 cifras)
const dinero = (t) => Number(t.replace(/[.,]\d{2}$/, "").replace(/[^\d]/g, ""));

describe("Módulos · Landing y Login", { timeout: 120_000 }, () => {
  let driver, p;
  before(async () => { driver = await crearDriver(); p = new LoginPage(driver); });
  after(async () => { await driver?.quit(); });

  it("LD-01 · La landing muestra la propuesta de valor y 'Iniciar sesión' lleva a /login", async () => {
    await p.abrir("/");
    await p.visible(xp("//h1[contains(., 'restaurante')]"));
    await evidencia(driver, "LD-01", 1, "landing");
    await p.click(xp("(//button[normalize-space(.)='Iniciar sesión'])[1]"));
    await p.esperarUrl("/login");
  });

  it("LD-02 · 'Crear mi restaurante' lleva al registro", async () => {
    await p.abrir("/");
    await p.click(p.boton("Crear mi restaurante"));
    await p.esperarUrl("/register");
    await evidencia(driver, "LD-02", 1, "registro");
  });

  it("LG-01 · Contraseña incorrecta muestra error y no entra", async () => {
    await p.ingresar({ email: USUARIOS.jefe.email, password: "Incorrecta999!" });
    const alerta = await p.visible(xp("//div[contains(@class,'text-red-400') and contains(@class,'rounded-xl')]"));
    assert.ok((await alerta.getText()).length > 0);
    await evidencia(driver, "LG-01", 1, "error-clave");
    assert.match(await driver.getCurrentUrl(), /\/login$/);
  });

  it("LG-02 · Correo no registrado muestra error", async () => {
    await p.ingresar({ email: `nadie.${suf}@brasas.test`, password: "Clave123*" });
    await p.visible(xp("//div[contains(@class,'text-red-400') and contains(@class,'rounded-xl')]"));
    await evidencia(driver, "LG-02", 1, "error-correo");
    assert.match(await driver.getCurrentUrl(), /\/login$/);
  });

  it("LG-03 · Credenciales válidas del Jefe entran al dashboard", async () => {
    await p.ingresar(USUARIOS.jefe);
    await p.esperarUrl("/dashboard");
    await evidencia(driver, "LG-03", 1, "dashboard");
  });
});

describe("Módulos · Jefe (Menú, Pedidos, Análisis, Mi Equipo)", { timeout: 300_000 }, () => {
  let driver, p, ped;
  before(async () => {
    driver = await crearDriver();
    p = new LoginPage(driver); ped = new PedidosPage(driver);
    await p.ingresar(USUARIOS.jefe);
    await p.esperarUrl("/dashboard");
  });
  after(async () => { await driver?.quit(); });

  const fila = (nombre) => xp(`//table//tr[.//*[normalize-space(.)='${nombre}']]`);

  it(`MN-01 · Crear producto con receta (${NUEVO.producto.cantidad} kg) calcula su costo`, async () => {
    await p.irA("Menú", "/menu");
    await p.click(p.botonConTexto("Nuevo Producto"));
    await p.escribir(By.css('input[placeholder^="Ej: Chuleta"]'), NUEVO.producto.nombre);
    await p.escribir(p.campoPorEtiqueta("Precio de venta"), NUEVO.producto.precio);
    await p.click(p.boton("+ Agregar insumo"));
    await p.click(p.botonConTexto("Seleccionar insumo"));
    await p.click(xp(`//button[.//span[normalize-space(.)='${DATOS.insumo.nombre}']]`));
    await p.escribir(xp("//span[normalize-space(.)='Cantidad:']/following-sibling::input"), NUEVO.producto.cantidad);
    await p.click(p.boton("Crear producto"));
    const tr = await p.visible(fila(NUEVO.producto.nombre));
    await evidencia(driver, "MN-01", 1, "producto-creado");
    // costo = 0,3 kg × costo promedio del insumo; debe ser > 0 y menor que el precio
    const celdas = await tr.findElements(By.css("td"));
    const costo = dinero(await celdas[3].getText());
    assert.ok(costo > 0 && costo < NUEVO.producto.precio, `costo calculado: ${costo}`);
  });

  it("MN-02 · El buscador filtra el menú por nombre", async () => {
    await p.escribir(By.css('input[placeholder^="Buscar producto"]'), NUEVO.producto.nombre);
    await driver.wait(async () => (await p.contar(xp("//table//tbody/tr"))) === 1, TIMEOUT);
    await evidencia(driver, "MN-02", 1, "busqueda");
  });

  it("MN-03 · Eliminar producto lo quita del menú", async () => {
    const tr = await p.visible(fila(NUEVO.producto.nombre));
    await tr.findElement(xp(".//td[last()]//button[last()]")).click();
    await p.click(xp("//h3[normalize-space(.)='Eliminar producto']/ancestor::div[contains(@class,'max-w-sm')][1]//button[normalize-space(.)='Eliminar']"));
    await driver.wait(async () => (await p.contar(fila(NUEVO.producto.nombre))) === 0, TIMEOUT);
    await evidencia(driver, "MN-03", 1, "producto-eliminado");
  });

  it(`PD-01 · Pedido de ${NUEVO.pedidoUnidades} unidades calcula el total (unidades × precio)`, async () => {
    await p.irA("Pedidos", "/pedidos");
    await ped.abrirModalNuevo();
    await ped.elegirPlato(DATOS.producto.nombre);
    await ped.aumentarCantidad(NUEVO.pedidoUnidades - 1);
    const total = dinero(await ped.total());
    await evidencia(driver, "PD-01", 1, "total");
    assert.equal(total, DATOS.producto.precio * NUEVO.pedidoUnidades);
    await ped.confirmarPedido();
    await p.visible(xp(`(//div[.//span[contains(.,'Pendiente')]][.//span[contains(.,'${DATOS.producto.precio * NUEVO.pedidoUnidades}')]])[1]`));
  });

  it("PD-02 · Cancelar un pedido pendiente lo pasa a Cancelado", async () => {
    const pendientesAntes = await p.contar(xp("//button[normalize-space(.)='Cancelar']"));
    await p.click(xp("(//button[normalize-space(.)='Cancelar'])[1]"));
    await driver.wait(async () => (await p.contar(xp("//button[normalize-space(.)='Cancelar']"))) === pendientesAntes - 1, TIMEOUT);
    await evidencia(driver, "PD-02", 1, "cancelado");
  });

  it("AN-01 · Análisis muestra la tabla de margen por producto", async () => {
    await p.irA("Análisis", "/analisis");
    await p.visible(xp("//h3[normalize-space(.)='Margen por producto']"));
    await driver.wait(async () => (await p.contar(xp("//table//tbody/tr"))) > 0, TIMEOUT);
    await evidencia(driver, "AN-01", 1, "analisis");
  });

  it("AN-02 · Cambiar el período a 'Hoy' y 'Esta semana' lo marca activo", async () => {
    for (const periodo of ["Hoy", "Esta semana"]) {
      await p.click(p.boton(periodo));
      await driver.wait(until.elementLocated(xp(`//button[normalize-space(.)='${periodo}'][contains(@class,'bg-orange-600')]`)), TIMEOUT);
      await evidencia(driver, "AN-02", periodo === "Hoy" ? 1 : 2, periodo.replace(" ", "-").toLowerCase());
    }
  });

  let codigo;
  it("EQ-01 · Regenerar el código de invitación produce un código nuevo de 6 dígitos", async () => {
    await p.irA("Mi Equipo", "/jefe/equipo");
    const span = xp("//span[contains(@class,'tracking-[0.4em]')]");
    const antes = await (await p.visible(span)).getText();
    await p.click(p.botonConTexto("Regenerar"));
    await driver.wait(async () => (await (await p.visible(span)).getText()) !== antes, TIMEOUT);
    codigo = await (await p.visible(span)).getText();
    await evidencia(driver, "EQ-01", 1, "codigo-nuevo");
    assert.match(codigo, /^\d{6}$/);
  });

  it("EQ-02 · Un empleado nuevo se registra con el código y aparece en Mi Equipo", async () => {
    const otro = await crearDriver();
    try {
      const r = new BasePage(otro);
      await r.abrir("/register");
      await r.click(xp("//button[.//*[normalize-space(.)='Soy Empleado']]"));
      await r.escribir(By.css('input[placeholder="Juan García"]'), NUEVO.empleado.nombre);
      await r.escribir(By.css('input[placeholder="juan@restaurante.com"]'), NUEVO.empleado.email);
      const claves = await otro.findElements(By.css('input[placeholder="••••••"]'));
      for (const c of claves) await c.sendKeys(NUEVO.empleado.password);
      await r.escribir(By.css('input[placeholder="000000"]'), codigo);
      await r.click(r.boton("Unirme al local"));
      await r.esperarUrl("/empleado/pedidos");
    } finally { await otro.quit(); }

    await driver.navigate().refresh();
    await p.irA("Mi Equipo", "/jefe/equipo").catch(() => {});
    await p.visible(xp(`//p[normalize-space(.)='${NUEVO.empleado.nombre}']`));
    await evidencia(driver, "EQ-02", 1, "empleado-en-equipo");
  });
});

