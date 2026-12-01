/**
 * Integración de la interfaz y pruebas de sistema de los módulos Dashboard, Inventario e Historial.
 * P1 usa la API simulada (cy.stubApi); SIS va sin stubs contra la API y la base de datos de pruebas.
 * Requisitos: API en :3000 con apps/api/.env.test, frontend en :5173 y la cuenta jefe.modulos@brasas.test
 * (JEFE_EMAIL=jefe.modulos@brasas.test EMP_EMAIL=empleado.modulos@brasas.test node e2e/support/seed.js).
 * Ejecutar: npx cypress run --e2e --spec cypress/e2e/modulos-pareja.cy.js
 */
const JEFE = { email: "jefe.modulos@brasas.test", password: "Clave123*" };
const MODULOS = [["Inventario", "/inventory", "@insumos"], ["Historial", "/historial", "@historial"], ["Dashboard", "/dashboard", "@resumen"]];

const iniciarSesion = ({ email, password }) => {
  cy.visit("/login");
  cy.get('input[type="email"]').type(email);
  cy.get('input[type="password"]').type(password, { log: false });
  cy.get('button[type="submit"]').click();
};

describe("P1 · Interfaz Web con la API simulada (Dashboard, Inventario, Historial)", () => {
  beforeEach(() => cy.stubApi());

  it("P1-01 · Sin sesión, /dashboard redirige a /login", () => {
    cy.visit("/dashboard");
    cy.location("pathname").should("eq", "/login");
  });

  it("P1-02 · El EMPLEADO que abre /dashboard termina en /empleado/pedidos (RF-03)", () => {
    cy.visitarConSesion("/dashboard", "EMPLEADO");
    cy.location("pathname").should("eq", "/empleado/pedidos");
  });

  it("P1-03 · El menú lateral integra los tres módulos: cada uno carga su ruta y consulta su API", () => {
    cy.visitarConSesion("/dashboard", "JEFE");
    cy.wait("@resumen");
    MODULOS.forEach(([opcion, ruta, alias]) => {
      cy.menuLateral(opcion);
      cy.location("pathname").should("eq", ruta);
      cy.wait(alias);
    });
  });

  it("P1-04 · Cada petición lleva Authorization: Bearer <token>", () => {
    cy.visitarConSesion("/dashboard", "JEFE");
    cy.wait("@resumen").its("request.headers.authorization").should("match", /^Bearer cabecera\./);
  });

  it("P1-05 · Recargar /inventory con sesión válida conserva la ruta", () => {
    cy.visitarConSesion("/inventory", "JEFE");
    cy.wait(1000);
    cy.location("pathname").should("eq", "/inventory");
  });

  it("P1-06 · Una respuesta 401 del resumen cierra la sesión y lleva a /login", () => {
    cy.intercept("GET", "**/api/v1/reportes/resumen*", { statusCode: 401, body: { message: "Token inválido" } });
    cy.visitarConSesion("/dashboard", "JEFE");
    cy.location("pathname").should("eq", "/login");
    cy.window().its("localStorage.brasas_token").should("be.undefined");
  });
});

describe("SIS · Interfaz integrada con la API y la base de datos reales", () => {
  it("SIS-UI-01 · El JEFE inicia sesión con la API real y llega al Dashboard", () => {
    cy.intercept("POST", "**/api/v1/auth/login").as("login");
    iniciarSesion(JEFE);
    cy.wait("@login").its("response.statusCode").should("eq", 200);
    cy.location("pathname").should("eq", "/dashboard");
  });

  it("SIS-UI-02 · Los tres módulos responden 200 desde PostgreSQL al navegar por el menú", () => {
    iniciarSesion(JEFE);
    cy.location("pathname").should("eq", "/dashboard");
    [["Inventario", "**/api/v1/inventario/insumos"], ["Historial", "**/api/v1/historial*"], ["Dashboard", "**/api/v1/reportes/resumen*"]]
      .forEach(([opcion, url]) => {
        // el alias se crea justo antes del clic: el Dashboard también pide insumos e historial
        cy.intercept("GET", url).as(opcion);
        cy.menuLateral(opcion);
        cy.wait(`@${opcion}`, { timeout: 15000 }).its("response.statusCode").should("be.oneOf", [200, 304]);
      });
  });

  it("SIS-UI-03 · El insumo sembrado llega de la BD a la pantalla de Inventario", () => {
    iniciarSesion(JEFE);
    cy.location("pathname").should("eq", "/dashboard");
    cy.menuLateral("Inventario");
    cy.get('input[placeholder="Buscar insumo..."]').type("Punta de anca (prueba)");
    cy.contains("Punta de anca (prueba)").should("be.visible");
  });
});
