import { mount } from "cypress/react";
import "../../src/index.css"; // estilos Tailwind reales del proyecto

Cypress.Commands.add("mount", mount);

// Evidencia: una captura del runner por caso CP-xx (carpeta cypress/screenshots/<spec>/)
afterEach(function () {
  const id = (this.currentTest.title.match(/CP-\d+/) || [])[0];
  if (id) {
    // Los componentes con animación de entrada (clase opacity-0 + fade-in-up) quedan invisibles en el runner,
    // porque la animación no avanza; se muestran en su estado final antes de la captura.
    cy.document().then((d) => d.querySelectorAll(".opacity-0").forEach((e) => { e.style.opacity = "1"; }));
    cy.screenshot(id, { capture: "runner", overwrite: true });
  }
});
