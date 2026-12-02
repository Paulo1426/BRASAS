/**
 * Integración de la capa de presentación de los módulos de la pareja: Inventario (P3), Dashboard (P5) e Historial (P6).
 * Cada página va con su store, su servicio y services/api.js; el backend se reemplaza con cy.intercept.
 */
import { InventoryPage } from "../features/inventory/components/InventoryPage";
import DashboardPage from "../features/dashboard/components/DashboardPage";
import { MemoryRouter } from "react-router-dom";
import { HistoryPage } from "../features/history/components/HistoryPage";
import { useAuthStore } from "../features/auth/stores/useAuthStore";
import useInventoryStore from "../features/inventory/stores/useInventoryStore";
import { useHistoryStore } from "../features/history/stores/useHistoryStore";
import useDashboardStore from "../features/dashboard/stores/useDashboardStore";

const API = "**/api/v1";
const INSUMOS = [
  { id: "i-1", nombre: "Punta de anca", tipo: "carne", unidad_medida: "kg", stock_actual: "1.500", stock_minimo: "3.000", costo_unitario_prom: "30000" },
  { id: "i-2", nombre: "Sal marina", tipo: "insumo", unidad_medida: "kg", stock_actual: "20.000", stock_minimo: "2.000", costo_unitario_prom: "2000" },
];

/** Driver: sesión de JEFE en el store y estado limpio de los stores de cada módulo. */
const sesionJefe = () => {
  useAuthStore.setState({ user: { id: "u-jefe", nombre: "Jefe Prueba", rol: "JEFE" }, isAuthenticated: true });
  useInventoryStore.setState({ insumos: [], movimientos: [], error: null });
  useHistoryStore.getState().reset();
  useDashboardStore.setState({ periodo: "dia" });
};

beforeEach(() => {
  cy.intercept("GET", `${API}/**`, { body: [] });             // cualquier otra consulta: lista vacía
  sesionJefe();
});

describe("P3 · Inventario (InventoryPage + useInventoryStore + inventoryService)", () => {
  it("P3-01 · Lista los insumos y marca en Crítico el que está bajo el mínimo", () => {
    cy.intercept("GET", `${API}/inventario/insumos`, { body: INSUMOS }).as("insumos");
    cy.mount(<InventoryPage />);
    cy.wait("@insumos");
    cy.contains("h2", "Punta de anca").should("exist");
    cy.contains("h2", "Sal marina").should("exist");
    cy.contains("Crítico").should("exist");                         // 1,5 kg con mínimo 3 kg
  });

  it("P3-02 · Agregar insumo envía POST /inventario/insumos y la tarjeta aparece", () => {
    cy.intercept("GET", `${API}/inventario/insumos`, { body: [] });
    cy.intercept("POST", `${API}/inventario/insumos`, (req) => req.reply(201, { id: "i-3", ...req.body })).as("crear");
    cy.mount(<InventoryPage />);
    cy.contains("button", "Agregar Insumo").click();
    cy.get('input[placeholder^="Ej: Carne de res"]').type("Carbón vegetal");
    cy.contains("button", "Crear insumo").click();
    cy.wait("@crear").its("request.body").should("include", { nombre: "Carbón vegetal", tipo: "insumo" });
    cy.contains("h2", "Carbón vegetal").should("exist");
  });
});

describe("P5 · Dashboard (DashboardPage + useDashboardStore + dashboardService)", () => {
  const RESUMEN = { ingresos: 100000, costo_total: 50000, utilidad: 50000, margen: 50, utilidad_positiva: true, periodo_anterior: { variacion_utilidad: 10 } };

  it("P5-01 · Carga el período Diario y muestra Ingresos y Costos del resumen", () => {
    cy.intercept("GET", `${API}/reportes/resumen*`, { body: RESUMEN }).as("resumen");
    cy.mount(<MemoryRouter><DashboardPage /></MemoryRouter>);
    cy.wait("@resumen").its("request.query.periodo").should("eq", "diario");
    cy.contains("p", "Ingresos").next().invoke("text").should("match", /100[.,]000/);
  });

  it("P5-02 · Cambiar a Semanal vuelve a consultar con periodo=semanal", () => {
    cy.intercept("GET", `${API}/reportes/resumen*`, { body: RESUMEN }).as("resumen");
    cy.mount(<MemoryRouter><DashboardPage /></MemoryRouter>);
    cy.wait("@resumen");
    cy.contains("button", "Semanal").click();
    cy.wait("@resumen").its("request.query.periodo").should("eq", "semanal");
  });

  it("P5-03 · Las secciones de productos e historial terminan de cargar y muestran los datos", () => {
    cy.intercept("GET", `${API}/reportes/resumen*`, { body: RESUMEN });
    cy.intercept("GET", `${API}/reportes/turno`, { body: { top_productos: [{ nombre: "Churrasco 400 g", total_vendido: "5" }] } }).as("turno");
    cy.intercept("GET", `${API}/pedidos`, { body: [{ id: "9f1c2a7e-0000-4000-8000-000000000001", estado: "pendiente", total: "90000.00", empleado_nombre: "Ana", items: [] }] }).as("pedidos");
    cy.mount(<MemoryRouter><DashboardPage /></MemoryRouter>);
    cy.wait(["@turno", "@pedidos"]);
    cy.contains("Productos más rentables", { timeout: 6000 }).should("exist");
    cy.contains("Historial de Acciones").should("exist");
  });
});

describe("P6 · Historial (HistoryPage + useHistoryStore + historyService)", () => {
  const FILA = { id: "h-1", accion: "CREAR", entidad: "pedidos", entidad_id: "9f1c2a7e-0000-4000-8000-000000000001", usuario_nombre: "Ana", detalle: { descripcion: "Pedido creado" }, created_at: new Date().toISOString() };

  it("P6-01 · Consulta /historial (página 1, límite 20) y pinta la tabla del JEFE", () => {
    cy.intercept("GET", `${API}/historial*`, { body: { data: [FILA], total: 1 } }).as("historial");
    cy.mount(<HistoryPage />);
    cy.wait("@historial").its("request.query").should("deep.include", { page: "1", limit: "20" });
    cy.contains("Historial operativo del negocio").should("exist");
    cy.contains("td", "Pedido creado").should("exist");
  });

  it("P6-02 · Elegir la acción CREAR vuelve a consultar con el filtro de acción", () => {
    cy.intercept("GET", `${API}/historial*`, { body: { data: [FILA], total: 1 } }).as("historial");
    cy.mount(<HistoryPage />);
    cy.wait("@historial");
    cy.contains("option", "Todas las acciones").parent("select").select("CREAR");
    cy.wait("@historial").its("request.query").should("have.property", "accion", "CREAR");
  });
});
