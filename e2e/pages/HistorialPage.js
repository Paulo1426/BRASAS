import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.js";

export class HistorialPage extends BasePage {
  async filtrarAccion(accion) {
    const select = await this.visible(By.xpath("//select[option[normalize-space(.)='Todas las acciones']]"));
    await select.sendKeys(accion);
    // Espera a que la tabla refleje el filtro (debounce + respuesta); si nunca lo hace, la aserción de la prueba falla.
    await this.driver.wait(async () => {
      const filas = await this.accionesEnTabla().catch(() => []);   // la tabla se vuelve a pintar
      return filas.length > 0 && filas.every((t) => t.trim() === accion);
    }, 10000).catch(() => {});
  }
  async accionesEnTabla() {
    // celdas de la columna "Acción" (posición calculada desde el encabezado)
    const col = "count(//table//thead//th[normalize-space(.)='Acción']/preceding-sibling::th)+1";
    const badges = await this.driver.findElements(By.xpath(`//table//tbody/tr/td[${col}]`));
    return Promise.all(badges.map((b) => b.getText()));
  }
}
