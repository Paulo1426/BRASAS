import { createElement as h } from "react";
import { getStockStatus, getStockPercentage } from "./inventoryUtils";
import InventoryCard from "../components/InventoryCard";

const semaforo = (actual, minimo) => getStockStatus({ stock_actual: actual, stock_minimo: minimo }).label;

// Evidencia visual: las mismas funciones alimentan las tarjetas del inventario; se muestran con los valores probados.
const ver = (casos) => cy.mount(h("div", { className: "p-6 space-y-3 max-w-4xl" },
  casos.map(([nombre, actual, minimo], i) => h(InventoryCard, {
    key: i, item: { id: `c${i}`, nombre, stock_actual: actual, stock_minimo: minimo, unidad_medida: "kg" }, onEdit: cy.stub(), onDelete: cy.stub(),
  }))));

describe("Módulo 2 · Inventario – Semáforo de stock (inventoryUtils)", () => {
  it("CP-10 · Valores límite con stock mínimo 4", () => {
    expect(semaforo(4, 4)).to.eq("Crítico");     // actual = mínimo
    expect(semaforo(4.01, 4)).to.eq("Bajo");     // justo por encima del mínimo
    expect(semaforo(6, 4)).to.eq("Bajo");        // actual = 1,5 × mínimo
    expect(semaforo(6.01, 4)).to.eq("OK");       // justo por encima de 1,5 × mínimo
    ver([["Stock 4 (igual al mínimo)", 4, 4], ["Stock 4,01 (sobre el mínimo)", 4.01, 4], ["Stock 6 (1,5 × mínimo)", 6, 4], ["Stock 6,01 (sobre 1,5 × mínimo)", 6.01, 4]]);
  });

  it("CP-11 · Acepta los NUMERIC que devuelve PostgreSQL como texto", () => {
    expect(semaforo("2.000", "4.000")).to.eq("Crítico");
    ver([["NUMERIC como texto: 2.000 con mínimo 4.000", "2.000", "4.000"]]);
  });

  it("CP-12 · Porcentaje de la barra nunca supera 100 % ni es negativo", () => {
    expect(getStockPercentage({ stock_actual: 50, stock_minimo: 4 })).to.eq(100);
    expect(getStockPercentage({ stock_actual: 0, stock_minimo: 0 })).to.eq(0);
    ver([["Stock 50 con mínimo 4 (barra al 100 %)", 50, 4], ["Stock 0 con mínimo 0 (barra al 0 %)", 0, 0]]);
  });
});
