// Mapeo de filas del dataset SECOP II "Procesos de contratación" (p6dx-8zbt) a la tabla procesos.
export type FilaSecop = Record<string, unknown>;

const VACIOS = new Set(["", "no definido", "no adjudicado", "no aplica"]);

export function texto(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return VACIOS.has(s.toLowerCase()) ? null : s;
}

/** SECOP publica fechas en hora de Colombia sin zona: "2026-11-27T10:00:00.000" -> "...-05:00". */
export function fechaColombia(v: unknown): string | null {
  const s = texto(v);
  if (!s) return null;
  if (/([zZ]|[+-]\d{2}:?\d{2})$/.test(s)) return s;
  return `${s.replace(" ", "T")}-05:00`;
}

function siNo(v: unknown): boolean | null {
  const s = texto(v);
  if (!s) return null;
  const n = s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return n === "si" ? true : n === "no" ? false : null;
}

export function mapearSecop(f: FilaSecop) {
  const url = typeof f.urlproceso === "object" && f.urlproceso
    ? (f.urlproceso as { url?: string }).url ?? null
    : texto(f.urlproceso);
  const precio = Number(f.precio_base);
  return {
    id_del_proceso: String(f.id_del_proceso),
    referencia: texto(f.referencia_del_proceso),
    entidad: texto(f.entidad),
    nit_entidad: texto(f.nit_entidad),
    departamento: texto(f.departamento_entidad),
    ciudad: texto(f.ciudad_entidad),
    nombre: texto(f.nombre_del_procedimiento),
    descripcion: texto(f.descripci_n_del_procedimiento),
    fase: texto(f.fase),
    estado: texto(f.estado_del_procedimiento),
    estado_resumen: texto(f.estado_resumen),
    estado_apertura: texto(f.estado_de_apertura_del_proceso),
    modalidad: texto(f.modalidad_de_contratacion),
    tipo_contrato: texto(f.tipo_de_contrato),
    precio_base: Number.isFinite(precio) ? precio : null,
    duracion: f.duracion ? `${f.duracion} ${f.unidad_de_duracion ?? ""}`.trim() : null,
    categoria: texto(f.codigo_principal_de_categoria),
    fecha_publicacion: fechaColombia(f.fecha_de_publicacion_del),
    fecha_cierre: fechaColombia(f.fecha_de_recepcion_de),
    adjudicado: siNo(f.adjudicado),
    id_contrato: texto(f.id_contrato),
    proveedor: texto(f.nombre_del_proveedor),
    fecha_adjudicacion: fechaColombia(f.fecha_adjudicacion),
    url,
  };
}
