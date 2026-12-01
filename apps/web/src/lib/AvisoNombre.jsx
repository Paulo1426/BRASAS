// Sugerencias con los nombres ya creados y aviso bajo el campo.
export const AvisoNombre = ({ id, existentes, revision }) => (
  <>
    <datalist id={id}>
      {existentes.map((n, i) => <option key={i} value={n} />)}
    </datalist>
    <p role="status" className={`text-xs ${revision.duplicado ? "text-red-400" : "text-amber-400"}`}>
      {revision.duplicado && `Ya existe "${revision.duplicado}". No se puede repetir.`}
      {revision.parecido && `Se parece a "${revision.parecido}". Revisa que esté bien escrito.`}
    </p>
  </>
);
