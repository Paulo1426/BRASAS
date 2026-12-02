// Pruebas por módulo de la pareja (Bermúdez y Gutiérrez): Inventario, Dashboard e Historial.
// Cada corrida crea su propio insumo, así que no depende de datos anteriores.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { By } from "selenium-webdriver";
import { crearDriver, evidencia } from "../support/driver.js";
import { USUARIOS, TIMEOUT } from "../config.js";
import { LoginPage } from "../pages/LoginPage.js";
import { InventarioPage } from "../pages/InventarioPage.js";
import { DashboardPage } from "../pages/DashboardPage.js";
import { HistorialPage } from "../pages/HistorialPage.js";

const suf = Date.now().toString().slice(-6);
const INSUMO = `Carbón de leña ${suf}`;
const xp = (s) => By.xpath(s);

describe("Módulos de la pareja · rol JEFE", { timeout: 300_000 }, () => {
  let driver, inv, dash, hist;

  before(async () => {
    driver = await crearDriver();
    const login = new LoginPage(driver);
    inv = new InventarioPage(driver);
    dash = new DashboardPage(driver);
    hist = new HistorialPage(driver);
    await login.ingresar(USUARIOS.jefe);
    await login.esperarUrl("/dashboard");
  });

  after(async () => { await driver?.quit(); });

  // Espera hasta que todas las celdas de una columna del historial tengan el valor pedido.
  const columna = async (nombre) => {
    const i = `count(//table//thead//th[normalize-space(.)='${nombre}']/preceding-sibling::th)+1`;
    const celdas = await driver.findElements(xp(`//table//tbody/tr/td[${i}]`));
    return Promise.all(celdas.map((c) => c.getText()));
  };
  const todas = async (nombre, valor) => {
    await driver.wait(async () => {
      const v = await columna(nombre).catch(() => []);
      return v.length > 0 && v.every((t) => t.trim().toLowerCase() === valor.toLowerCase());
    }, TIMEOUT).catch(() => {});
    const v = await columna(nombre);
    assert.ok(v.length > 0, "La tabla no tiene filas");
    assert.ok(v.every((t) => t.trim().toLowerCase() === valor.toLowerCase()), `Valores: ${[...new Set(v)].join(", ")}`);
  };
  const filtrar = async (primeraOpcion, valor) => {
    const s = await hist.visible(xp(`//select[option[normalize-space(.)='${primeraOpcion}']]`));
    await s.findElement(xp(`./option[@value='${valor}']`)).click();
  };

  it("IN-01 · Crear un insumo por debajo del mínimo lo marca Crítico", async () => {
    await inv.irA("Inventario", "/inventory");
    await inv.crearInsumo({ nombre: INSUMO, tipo: "Insumo general", unidad: "kg", stock: 2, minimo: 10, costo: 3500 });
    await inv.buscar(INSUMO);
    await inv.estadoVisible("Crítico");
    await evidencia(driver, "IN-01", 1, "insumo-critico");
  });

  it("IN-02 · El buscador muestra solo el insumo buscado", async () => {
    await inv.buscar(INSUMO);
    await inv.visible(xp(`//*[normalize-space(text())='${INSUMO}']`));
    assert.equal(await inv.contar(xp("//button[contains(@class,'hover:text-red-400')]")), 1);
    await inv.buscar(`no existe ${suf}`);
    await driver.wait(async () => (await inv.contar(xp(`//*[normalize-space(text())='${INSUMO}']`))) === 0, TIMEOUT);
    await evidencia(driver, "IN-02", 1, "busqueda-sin-resultados");
  });

  it("IN-03 · Editar el stock cambia el semáforo a OK", async () => {
    await inv.buscar(INSUMO);
    await inv.click(xp("//button[contains(@class,'hover:text-orange-400') and contains(@class,'w-8')]"));
    await inv.escribir(inv.campoPorEtiqueta("Stock actual"), 40);
    await inv.click(inv.boton("Guardar cambios"));
    await inv.estadoVisible("OK");
    await evidencia(driver, "IN-03", 1, "stock-ok");
  });

  it("IN-04 · Eliminar el insumo pide confirmación y lo quita de la lista", async () => {
    await inv.buscar(INSUMO);
    await inv.click(xp("//button[contains(@class,'hover:text-red-400')]"));
    await inv.visible(xp("//h3[normalize-space(.)='Eliminar insumo']"));
    await evidencia(driver, "IN-04", 1, "confirmacion");
    await inv.click(inv.boton("Eliminar"));
    await driver.wait(async () => (await inv.contar(xp(`//*[normalize-space(text())='${INSUMO}']`))) === 0, TIMEOUT);
    await evidencia(driver, "IN-04", 2, "eliminado");
  });

  it("DB-01 · El dashboard muestra ingresos y costos del período", async () => {
    await dash.irA("Dashboard", "/dashboard");
    await dash.periodo("Mensual");
    assert.ok((await dash.valor("Ingresos")) >= 0);
    assert.ok((await dash.valor("Costos")) >= 0);
    await evidencia(driver, "DB-01", 1, "mensual");
  });

  it("DB-02 · Los ingresos del mes no son menores que los del día", async () => {
    await dash.periodo("Diario");
    const dia = await dash.valor("Ingresos");
    await evidencia(driver, "DB-02", 1, "diario");
    await dash.periodo("Mensual");
    assert.ok((await dash.valor("Ingresos")) >= dia);
  });

  it("DB-03 · Las secciones del dashboard terminan de cargar y muestran el historial", async () => {
    const seccion = xp("//h2[contains(., 'Historial de Acciones')]");
    // Antes de DEF-17 esta sección se quedaba cargando para siempre.
    await driver.wait(async () => (await dash.contar(seccion)) === 1
      && (await dash.contar(By.css('.animate-pulse'))) === 0, TIMEOUT);
    await driver.executeScript("document.evaluate(arguments[0], document, null, 9, null).singleNodeValue.scrollIntoView({block:'center'})",
      "//h2[contains(., 'Historial de Acciones')]");
    await driver.sleep(1500);
    assert.ok((await dash.contar(xp("//h2[contains(., 'Historial de Acciones')]/following-sibling::div/div"))) > 0, "El historial está vacío");
    await evidencia(driver, "DB-03", 1, "secciones");
  });

  it("HI-01 · Filtrar por entidad muestra solo esa entidad", async () => {
    await hist.irA("Historial", "/historial");
    await filtrar("Todas las entidades", "inventario");
    await todas("Entidad", "inventario");
    await evidencia(driver, "HI-01", 1, "entidad-inventario");
  });

  it("HI-02 · Filtrar por acción ELIMINAR muestra la eliminación recién hecha", async () => {
    await filtrar("Todas las acciones", "ELIMINAR");
    await todas("Acción", "ELIMINAR");
    await evidencia(driver, "HI-02", 1, "accion-eliminar");
  });

  it("HI-03 · Filtrar desde hoy hasta hoy incluye las acciones de hoy", async () => {
    await filtrar("Todas las acciones", "");
    await filtrar("Todas las entidades", "");
    const hoy = new Date().toLocaleDateString("en-CA");
    // Se escribe con el setter nativo: el formato de tecleo del campo fecha cambia según el idioma del navegador.
    for (const campo of await driver.findElements(xp("//input[@type='date']"))) {
      await driver.executeScript(
        "const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(arguments[0], arguments[1]);" +
        "arguments[0].dispatchEvent(new Event('input',{bubbles:true}));", campo, hoy);
    }
    await driver.sleep(1500);
    assert.ok((await columna("Acción")).length > 0, "No aparecen las acciones de hoy");
    await evidencia(driver, "HI-03", 1, "solo-hoy");
  });

  it("HI-04 · La paginación avanza a la página siguiente", async () => {
    await hist.irA("Dashboard", "/dashboard");
    await hist.irA("Historial", "/historial");
    for (const campo of await driver.findElements(xp("//input[@type='date']"))) {
      await driver.executeScript(
        "const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(arguments[0], '');" +
        "arguments[0].dispatchEvent(new Event('input',{bubbles:true}));", campo);
    }
    const siguiente = hist.boton("Siguiente");
    await driver.executeScript("arguments[0].scrollIntoView({block:'center'})", await hist.visible(siguiente));
    await hist.click(siguiente);
    await hist.visible(xp("//span[starts-with(normalize-space(.), '2 /')]"));
    await evidencia(driver, "HI-04", 1, "pagina-2");
  });
});
