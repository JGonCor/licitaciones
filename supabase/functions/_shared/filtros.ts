// Lógica pura de filtrado de alertas (sin dependencias: corre en Deno, Next.js y Vitest).
// Espejo de supabase/migrations/20261128180200_coincidencias_filtro_v2.sql.
// Si cambias una regla aquí, cámbiala también en SQL.

export const ZONA = "America/Bogota";
export const HORAS_URGENTE = 48;

export type Proceso = {
  id_del_proceso: string;
  referencia?: string | null;
  entidad: string | null;
  departamento: string | null;
  ciudad: string | null;
  nombre: string | null;
  descripcion: string | null;
  fase: string | null;
  estado: string | null;
  estado_resumen: string | null;
  estado_apertura: string | null;
  modalidad: string | null;
  tipo_contrato: string | null;
  precio_base: number | null;
  fecha_publicacion: string | null;
  fecha_cierre: string | null;
  adjudicado: boolean | null;
  id_contrato: string | null;
  proveedor: string | null;
  fecha_adjudicacion: string | null;
  url: string | null;
  creado_en?: string | null;
};

export type Filtro = {
  id: string;
  nombre: string;
  palabras_clave: string[];
  palabras_excluidas: string[];
  departamentos: string[];
  municipios?: string[];
  tipos_contrato: string[];
  modalidades?: string[];
  monto_min: number | null;
  monto_max: number | null;
  excluir_directa: boolean;
};

export const TIPOS_CONTRATO_CATALOGO = [
  "Prestación de servicios", "Suministros", "Compraventa", "Obra", "Decreto 092 de 2017", "Consultoría",
  "Interventoría", "Seguros", "Arrendamiento de inmuebles", "Arrendamiento de muebles", "Servicios financieros",
];

/** Igual a public.normalizar: minúsculas y sin tildes (ñ -> n). */
export function normalizar(t: string | null | undefined): string {
  return (t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Divide el texto de un campo en frases separadas por coma. */
export function aFrases(s: string): string[] {
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

const NO_ALNUM = /[^\p{L}\p{N}]+/u;

/** "Página Web" -> /(?<![\p{L}\p{N}])pagina[^\p{L}\p{N}]+web(?![\p{L}\p{N}])/u  (null si queda vacía) */
export function patronFrase(frase: string): RegExp | null {
  const partes = normalizar(frase).split(NO_ALNUM).filter(Boolean);
  if (partes.length === 0) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])${partes.join("[^\\p{L}\\p{N}]+")}(?![\\p{L}\\p{N}])`, "u");
}

/** Texto donde se buscan palabras clave y exclusiones: nombre + descripción. */
export function textoBusqueda(p: Pick<Proceso, "nombre" | "descripcion">): string {
  return normalizar(`${p.nombre ?? ""} ${p.descripcion ?? ""}`);
}

/** Primera frase de la lista que aparece completa en el texto, o null. */
export function fraseCoincidente(texto: string, frases: string[]): string | null {
  for (const f of frases) {
    const re = patronFrase(f);
    if (re && re.test(texto)) return f;
  }
  return null;
}

export function ocultaPorDirecta(modalidad: string | null): boolean {
  const m = normalizar(modalidad);
  return m.startsWith("contratacion directa") || m === "contratacion regimen especial";
}

const RAZON_SOCIAL = /(^|[^\p{L}\p{N}])(s\.?\s?a\.?\s?s|s\.?\s?a|ltda|e\.?\s?u)\.?(\s+(bic|e\.?\s?s\.?\s?p\.?))?\s*$/u;
export function pareceRazonSocial(nombre: string | null): boolean {
  return RAZON_SOCIAL.test(normalizar(nombre));
}

const ESTADO_CERRADO = /(adjudicad|celebrad|evaluacion|cancelad|desiert|terminad|suspendid|seleccionad)/;

/** Motivo por el que el proceso ya no recibe ofertas en `ahora`, o null si sigue abierto. */
export function motivoCierre(p: Proceso, ahora: Date): string | null {
  if (p.fecha_cierre) {
    if (new Date(p.fecha_cierre).getTime() <= ahora.getTime()) return "fecha de cierre vencida";
  } else {
    const base = p.fecha_publicacion ?? p.creado_en;
    if (base && new Date(base).getTime() <= ahora.getTime() - 30 * 864e5) return "sin fecha de cierre y publicado hace más de 30 días";
  }
  if (p.estado_apertura === "Cerrado") return "SECOP lo marca como cerrado";
  for (const e of [p.estado, p.estado_resumen, p.fase]) {
    if (ESTADO_CERRADO.test(normalizar(e))) return `estado: ${e}`;
  }
  if (p.adjudicado) return "adjudicado";
  if (p.id_contrato || p.proveedor || p.fecha_adjudicacion) return "ya tiene contratista o contrato";
  const m = normalizar(p.modalidad);
  if ((m.includes("directa") || m.includes("regimen especial")) && pareceRazonSocial(p.nombre)) {
    return "el título es la razón social del contratista";
  }
  return null;
}

export type Evaluacion =
  | { incluido: true; palabra: string | null; sinFechaCierre: boolean; urgente: boolean; horasRestantes: number | null }
  | { incluido: false; motivo: string };

/** Evalúa un proceso contra una alerta. Misma semántica que public.coincidencias_filtro. */
export function evaluarProceso(p: Proceso, f: Filtro, ahora: Date): Evaluacion {
  const cierre = motivoCierre(p, ahora);
  if (cierre) return { incluido: false, motivo: cierre };
  if (f.excluir_directa && ocultaPorDirecta(p.modalidad)) return { incluido: false, motivo: "contratación directa oculta" };
  if (f.departamentos.length && !f.departamentos.includes(p.departamento ?? "")) return { incluido: false, motivo: "departamento" };
  if (f.municipios?.length && !f.municipios.includes(p.ciudad ?? "")) return { incluido: false, motivo: "municipio" };
  if (f.tipos_contrato.length) {
    const directo = f.tipos_contrato.includes(p.tipo_contrato ?? "");
    const otro = f.tipos_contrato.includes("Otro") && !TIPOS_CONTRATO_CATALOGO.includes(p.tipo_contrato ?? "");
    if (!directo && !otro) return { incluido: false, motivo: "tipo de contrato" };
  }
  if (f.modalidades?.length && !f.modalidades.includes(p.modalidad ?? "")) return { incluido: false, motivo: "modalidad" };
  if (f.monto_min != null && !(p.precio_base != null && p.precio_base >= f.monto_min)) return { incluido: false, motivo: "monto mínimo" };
  if (f.monto_max != null && !(p.precio_base != null && p.precio_base <= f.monto_max)) return { incluido: false, motivo: "monto máximo" };

  const texto = textoBusqueda(p);
  let palabra: string | null = null;
  if (f.palabras_clave.length) {
    palabra = fraseCoincidente(texto, f.palabras_clave);
    if (!palabra) return { incluido: false, motivo: "sin palabra clave" };
  }
  const excluida = fraseCoincidente(texto, f.palabras_excluidas);
  if (excluida) return { incluido: false, motivo: `palabra excluida: ${excluida}` };

  const horas = horasRestantes(p, ahora);
  return {
    incluido: true, palabra, sinFechaCierre: !p.fecha_cierre, horasRestantes: horas,
    urgente: horas != null && horas < HORAS_URGENTE,
  };
}

export function horasRestantes(p: Pick<Proceso, "fecha_cierre">, ahora: Date): number | null {
  if (!p.fecha_cierre) return null;
  return (new Date(p.fecha_cierre).getTime() - ahora.getTime()) / 36e5;
}

/** "Cierra en 22 h", "Cierra en 3 días", "Cierra en 40 min" */
export function textoRestante(horas: number | null): string {
  if (horas == null) return "Fecha de cierre no disponible";
  if (horas < 1) return `Cierra en ${Math.max(1, Math.round(horas * 60))} min`;
  if (horas < HORAS_URGENTE) return `Cierra en ${Math.floor(horas)} h`;
  const dias = Math.floor(horas / 24);
  return `Cierra en ${dias} día${dias === 1 ? "" : "s"}`;
}

/** "jue, 27 nov 2026, 10:00 a. m." en hora de Bogotá */
export function fechaBogota(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true, timeZone: ZONA,
  }).format(new Date(iso));
}

/** Límite de alertas por plan. Espejo de public.limite_alertas. */
export function limiteAlertas(plan: string | null | undefined): number {
  return plan === "pro" ? 5 : 1;
}

// ---------- Agrupación y dedupe para el correo ----------

export type Coincidencia = { filtroId: string; filtroNombre: string; palabra: string | null };
export type ItemCorreo = { proceso: Proceso; coincidencias: Coincidencia[]; horas: number | null; urgente: boolean };

/**
 * Une los resultados de varias alertas de un usuario: un proceso aparece una vez en el correo
 * aunque coincida con varias alertas, y se omiten los pares (alerta, proceso) ya enviados.
 * `enviados` contiene claves `${filtroId}:${id_del_proceso}`.
 */
export function armarCorreo(
  resultados: { filtro: Filtro; procesos: Proceso[] }[],
  enviados: Set<string>,
  ahora: Date,
): ItemCorreo[] {
  const items = new Map<string, ItemCorreo>();
  for (const { filtro, procesos } of resultados) {
    for (const p of procesos) {
      if (enviados.has(claveEnvio(filtro.id, p.id_del_proceso))) continue;
      const ev = evaluarProceso(p, filtro, ahora);
      if (!ev.incluido) continue;
      const item = items.get(p.id_del_proceso) ?? { proceso: p, coincidencias: [], horas: ev.horasRestantes, urgente: ev.urgente };
      item.coincidencias.push({ filtroId: filtro.id, filtroNombre: filtro.nombre, palabra: ev.palabra });
      items.set(p.id_del_proceso, item);
    }
  }
  return [...items.values()].sort(ordenCierre);
}

export const claveEnvio = (filtroId: string, idProceso: string) => `${filtroId}:${idProceso}`;

/** Cierre más cercano primero; sin fecha al final; empate por mayor valor. */
export function ordenCierre(a: ItemCorreo, b: ItemCorreo): number {
  const ha = a.horas ?? Infinity, hb = b.horas ?? Infinity;
  if (ha !== hb) return ha - hb;
  return (b.proceso.precio_base ?? 0) - (a.proceso.precio_base ?? 0);
}
