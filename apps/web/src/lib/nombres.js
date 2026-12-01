// Evita que un nombre mal escrito cree un registro repetido en la base de datos.
export const limpiarNombre = (s) => (s || "").trim().replace(/\s+/g, " ");

// Compara sin mayúsculas, tildes ni espacios sobrantes (la ñ se conserva).
const clave = (s) =>
  limpiarNombre(s).toLowerCase().normalize("NFD").replace(/[̀́̈]/g, "").normalize("NFC");

// Distancia de edición (Levenshtein).
const distancia = (a, b) => {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++)
      nueva[j] = Math.min(nueva[j - 1] + 1, fila[j] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = nueva;
  }
  return fila[b.length];
};

/** { duplicado, parecido }: nombre existente que coincide o se parece, o null. `original` es el nombre al editar. */
export const revisarNombre = (nombre, existentes, original) => {
  const k = clave(nombre);
  if (!k || (original && k === clave(original))) return { duplicado: null, parecido: null };
  const otros = existentes.filter((e) => e !== original);
  const duplicado = otros.find((e) => clave(e) === k) ?? null;
  const margen = k.length >= 8 ? 2 : k.length >= 4 ? 1 : 0;
  const parecido = duplicado ? null : otros.find((e) => distancia(clave(e), k) <= margen) ?? null;
  return { duplicado, parecido };
};
