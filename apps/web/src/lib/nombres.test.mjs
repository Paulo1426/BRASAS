// node --test src/lib/nombres.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { revisarNombre, limpiarNombre } from "./nombres.js";

const lista = ["Carne de res", "Limón", "Sal"];

test("duplicado ignora mayúsculas, tildes y espacios", () => {
  assert.equal(revisarNombre("  carne   DE res ", lista).duplicado, "Carne de res");
  assert.equal(revisarNombre("limon", lista).duplicado, "Limón");
  assert.equal(limpiarNombre("  Carne   de res "), "Carne de res");
});

test("avisa de nombres parecidos, no de distintos ni muy cortos", () => {
  assert.equal(revisarNombre("Carne de rez", lista).parecido, "Carne de res");
  assert.deepEqual(revisarNombre("Pollo", lista), { duplicado: null, parecido: null });
  assert.equal(revisarNombre("Sol", lista).parecido, null);
});

test("al editar, conservar el nombre propio no bloquea", () => {
  assert.equal(revisarNombre("Limón", lista, "Limón").duplicado, null);
  assert.equal(revisarNombre("sal", lista, "Limón").duplicado, "Sal");
});
