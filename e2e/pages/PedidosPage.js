import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.js";

export class PedidosPage extends BasePage {
  contadorCantidad = By.xpath("//form//span[contains(@class,'w-8')]");
  totalEstimado    = By.xpath("//span[normalize-space(.)='Total estimado']/following-sibling::span");

  async abrirModalNuevo() { await this.click(this.botonConTexto("Nuevo Pedido")); }

  async elegirPlato(nombre) {
    await this.click(this.botonConTexto("Seleccionar plato"));
    await this.click(By.xpath(`//button[.//p[normalize-space(.)='${nombre}']]`));
  }

  async aumentarCantidad(veces) {
    for (let i = 0; i < veces; i++) {
      await this.click(By.xpath("(//form//span[contains(@class,'w-8')])[1]/following-sibling::button[1]"));
    }
  }

  async total() { return (await this.visible(this.totalEstimado)).getText(); }
  async confirmarPedido() { await this.click(this.boton("Crear pedido")); }

  async completarPrimerPendiente(metodo = "Efectivo") {
    const completar = By.xpath("(//button[normalize-space(.)='Completar'])[1]");
    await this.visible(completar);
    // se sigue la tarjeta por su número, no por el conteo: otros pedidos pendientes pueden aparecer al recargar la lista
    const tarjeta = By.xpath("(//button[normalize-space(.)='Completar'])[1]/ancestor::div[contains(@class,'glass-hover')][1]");
    const numero = (await (await this.visible(tarjeta)).getText()).match(/#(\w+)/)[1];
    await this.click(completar);
    await this.click(By.xpath(`//button[.//p[normalize-space(.)='${metodo}']]`));
    await this.click(this.boton("Confirmar"));
    // el modal se cierra antes de que responda la API: esperar a que esa tarjeta quede completada
    await this.visible(By.xpath(`//div[contains(@class,'glass-hover')][contains(.,'#${numero}')][.//span[contains(.,'Completado')]]`));
  }
}
