import { describe, expect, it } from "vitest";
import {
  armarCorreo, claveEnvio, evaluarProceso, fraseCoincidente, normalizar, ocultaPorDirecta, pareceRazonSocial,
  type Filtro, type Proceso,
} from "../supabase/functions/_shared/filtros.ts";
import { mapearSecop } from "../supabase/functions/_shared/secop.ts";
import { AHORA, FDN_ADM_4402737_26, MINTIC_FTIC_MIC_015_2026, SIBATE_MIC_SP_005_2026 } from "./fixtures/secop.ts";

const proc = (fila: Record<string, unknown>) => mapearSecop(fila) as Proceso;

/** Alerta amplia: cada fixture coincide por palabra clave, así lo que se prueba son las reglas de cierre. */
const alerta = (extra: Partial<Filtro> = {}): Filtro => ({
  id: "f-medios", nombre: "Medios y difusión",
  palabras_clave: ["marketing", "transparencia", "grupos de valor"], palabras_excluidas: [],
  departamentos: [], tipos_contrato: ["Prestación de servicios", "Otro"],
  monto_min: null, monto_max: null, excluir_directa: false, ...extra,
});

describe("casos reales (26/11/2026 12:00 hora Bogotá)", () => {
  it("FDN-ADM-4402737-26 (régimen especial, título = contratista) → EXCLUIDO", () => {
    const p = proc(FDN_ADM_4402737_26);
    expect(p.fecha_cierre).toBeNull();
    // Aunque la casilla de directa esté apagada, la heurística de razón social lo excluye
    const r = evaluarProceso(p, alerta(), AHORA);
    expect(r).toEqual({ incluido: false, motivo: "el título es la razón social del contratista" });
    // Con la casilla encendida también se oculta (régimen especial sin ofertas)
    expect(evaluarProceso(p, alerta({ excluir_directa: true }), AHORA).incluido).toBe(false);
  });

  it("MIC-SP-005-2026 Sibaté (cerró 25/11 9:00, aún en fase de oferta) → EXCLUIDO", () => {
    const p = proc(SIBATE_MIC_SP_005_2026);
    expect(p.fecha_cierre).toBe("2026-11-25T09:00:00.000-05:00");
    expect(p.fase).toBe("Presentación de oferta");
    const r = evaluarProceso(p, alerta(), AHORA);
    expect(r).toEqual({ incluido: false, motivo: "fecha de cierre vencida" });
  });

  it("Sibaté también se excluye por estado 'Proceso en evaluación y observaciones'", () => {
    const p = { ...proc(SIBATE_MIC_SP_005_2026), fecha_cierre: null, estado_apertura: "Abierto", estado: "Proceso en evaluación y observaciones" };
    const r = evaluarProceso(p, alerta(), AHORA);
    expect(r.incluido).toBe(false);
  });

  it("FTIC-MIC-015-2026 MinTIC (cierra 27/11 10:00) → INCLUIDO con badge < 48 h", () => {
    const p = proc(MINTIC_FTIC_MIC_015_2026);
    const r = evaluarProceso(p, alerta({ excluir_directa: true }), AHORA);
    expect(r.incluido).toBe(true);
    if (!r.incluido) return;
    expect(r.palabra).toBe("grupos de valor");
    expect(r.urgente).toBe(true);
    expect(r.horasRestantes).toBe(22);
    expect(r.sinFechaCierre).toBe(false);
  });
});

describe("estados y modalidades", () => {
  const base = proc(MINTIC_FTIC_MIC_015_2026);
  it.each(["Adjudicado", "Celebrado", "En evaluación", "Evaluación", "Proceso en evaluación y observaciones", "Cancelado",
    "Desierto", "Terminado", "Suspendido", "Seleccionado"])("excluye estado %s", (estado) => {
    expect(evaluarProceso({ ...base, estado }, alerta(), AHORA).incluido).toBe(false);
  });

  it("excluye si ya tiene contrato, proveedor o adjudicado = Sí", () => {
    expect(evaluarProceso({ ...base, id_contrato: "CO1.PCCNTR.1" }, alerta(), AHORA).incluido).toBe(false);
    expect(evaluarProceso({ ...base, proveedor: "ACME SAS" }, alerta(), AHORA).incluido).toBe(false);
    expect(evaluarProceso({ ...base, adjudicado: true }, alerta(), AHORA).incluido).toBe(false);
  });

  it("sin fecha de cierre: se incluye y se marca", () => {
    const r = evaluarProceso({ ...base, fecha_cierre: null }, alerta(), AHORA);
    expect(r).toMatchObject({ incluido: true, sinFechaCierre: true, urgente: false, horasRestantes: null });
  });

  it("la casilla de directa cubre todas las variantes del dataset", () => {
    expect(ocultaPorDirecta("Contratación directa")).toBe(true);
    expect(ocultaPorDirecta("Contratación Directa (con ofertas)")).toBe(true);
    expect(ocultaPorDirecta("Contratación régimen especial")).toBe(true);
    expect(ocultaPorDirecta("Contratación régimen especial (con ofertas)")).toBe(false);
    expect(ocultaPorDirecta("Mínima cuantía")).toBe(false);
    expect(ocultaPorDirecta(null)).toBe(false);
  });

  it("detecta razones sociales", () => {
    for (const n of ["ACTIVA MARKETING COMMUNICATIONS SAS", "Acme S.A.S.", "ACME S.A.", "Pérez y Cía LTDA", "Juan E.U.", "X SAS BIC"]) {
      expect(pareceRazonSocial(n), n).toBe(true);
    }
    for (const n of ["MINIMA CUANTIA", "PRESTACION DE SERVICIOS", "SUMINISTRO DE ASEO", "CASAS"]) {
      expect(pareceRazonSocial(n), n).toBe(false);
    }
  });

  it("la razón social no excluye procesos competitivos", () => {
    const p = { ...base, nombre: "SERVICIOS DE MARKETING SAS" };
    expect(evaluarProceso(p, alerta(), AHORA).incluido).toBe(true);
  });

  it("tipo 'Otro' incluye valores fuera del catálogo", () => {
    const f = alerta({ tipos_contrato: ["Otro"] });
    expect(evaluarProceso({ ...base, tipo_contrato: "Otro" }, f, AHORA).incluido).toBe(true);
    expect(evaluarProceso({ ...base, tipo_contrato: "No Especificado" }, f, AHORA).incluido).toBe(true);
    expect(evaluarProceso({ ...base, tipo_contrato: null }, f, AHORA).incluido).toBe(true);
    expect(evaluarProceso({ ...base, tipo_contrato: "Comodato" }, f, AHORA).incluido).toBe(true);
    expect(evaluarProceso({ ...base, tipo_contrato: "Prestación de servicios" }, f, AHORA).incluido).toBe(false);
  });
});

describe("coincidencia por frase completa", () => {
  const t = (s: string) => normalizar(s);
  it("'pagina web' coincide con la frase, sin tildes ni mayúsculas", () => {
    expect(fraseCoincidente(t("DISEÑO DE PÁGINA WEB INSTITUCIONAL"), ["pagina web"])).toBe("pagina web");
    expect(fraseCoincidente(t("Actualización de la página-web"), ["pagina web"])).toBe("pagina web");
  });
  it("'pagina web' no coincide con 'web' suelto ni con 'webinar'", () => {
    expect(fraseCoincidente(t("servicio web de consulta"), ["pagina web"])).toBeNull();
    expect(fraseCoincidente(t("Organización de un WEBINAR sobre páginas"), ["pagina web"])).toBeNull();
    expect(fraseCoincidente(t("Organización de un WEBINAR"), ["web"])).toBeNull();
  });
  it("busca en nombre + descripción, no en la entidad", () => {
    const p = { ...proc(MINTIC_FTIC_MIC_015_2026), nombre: "SERVICIOS", descripcion: "Diseño de página web" };
    expect(evaluarProceso(p, alerta({ palabras_clave: ["pagina web"] }), AHORA).incluido).toBe(true);
    expect(evaluarProceso(p, alerta({ palabras_clave: ["tecnologias"] }), AHORA).incluido).toBe(false); // solo en entidad
  });
  it("las exclusiones también son por frase completa", () => {
    const p = { ...proc(MINTIC_FTIC_MIC_015_2026), nombre: "Página web", descripcion: "Maniobras de difusión y obras de teatro" };
    expect(evaluarProceso(p, alerta({ palabras_clave: ["pagina web"], palabras_excluidas: ["obra"] }), AHORA).incluido).toBe(true);
    const r = evaluarProceso(p, alerta({ palabras_clave: ["pagina web"], palabras_excluidas: ["obras de teatro"] }), AHORA);
    expect(r).toEqual({ incluido: false, motivo: "palabra excluida: obras de teatro" });
  });
  it("la alerta real del usuario excluye MinTIC por la palabra 'caracterizacion'", () => {
    const r = evaluarProceso(proc(MINTIC_FTIC_MIC_015_2026), alerta({ palabras_clave: ["grupos de valor"], palabras_excluidas: ["caracterizacion"] }), AHORA);
    expect(r).toEqual({ incluido: false, motivo: "palabra excluida: caracterizacion" });
  });
});

describe("dedupe y orden del correo", () => {
  const mintic = proc(MINTIC_FTIC_MIC_015_2026);
  const otro = { ...mintic, id_del_proceso: "CO1.REQ.2", nombre: "Página web", fecha_cierre: "2026-12-05T17:00:00.000-05:00" };
  const sinFecha = { ...mintic, id_del_proceso: "CO1.REQ.3", nombre: "Página web", fecha_cierre: null };
  const medios = alerta({ id: "f-medios", nombre: "Medios y difusión", palabras_clave: ["grupos de valor", "pagina web"] });
  const web = alerta({ id: "f-web", nombre: "Web y software", palabras_clave: ["pagina web"] });

  it("ordena por cierre más cercano y deja sin fecha al final", () => {
    const items = armarCorreo([{ filtro: medios, procesos: [sinFecha, otro, mintic] }], new Set(), AHORA);
    expect(items.map((i) => i.proceso.id_del_proceso)).toEqual([mintic.id_del_proceso, "CO1.REQ.2", "CO1.REQ.3"]);
  });

  it("un proceso que coincide con dos alertas aparece una vez con ambas", () => {
    const items = armarCorreo([{ filtro: medios, procesos: [otro] }, { filtro: web, procesos: [otro] }], new Set(), AHORA);
    expect(items).toHaveLength(1);
    expect(items[0].coincidencias.map((c) => c.filtroNombre)).toEqual(["Medios y difusión", "Web y software"]);
  });

  it("no reenvía un proceso ya enviado para la misma alerta, pero sí para otra alerta", () => {
    const enviados = new Set([claveEnvio("f-medios", "CO1.REQ.2")]);
    const soloMedios = armarCorreo([{ filtro: medios, procesos: [otro] }], enviados, AHORA);
    expect(soloMedios).toHaveLength(0);
    const ambas = armarCorreo([{ filtro: medios, procesos: [otro] }, { filtro: web, procesos: [otro] }], enviados, AHORA);
    expect(ambas).toHaveLength(1);
    expect(ambas[0].coincidencias.map((c) => c.filtroId)).toEqual(["f-web"]);
  });
});

describe("correo", () => {
  it("asunto en singular y plural, con aviso de urgencia", async () => {
    const { asuntoCorreo } = await import("../supabase/functions/_shared/correo.ts");
    const item = (urgente: boolean) => ({ proceso: proc(MINTIC_FTIC_MIC_015_2026), coincidencias: [], horas: 22, urgente });
    expect(asuntoCorreo([item(false)], 1)).toBe("1 licitación abierta para ti");
    expect(asuntoCorreo([item(true), item(false)], 2)).toBe("2 licitaciones abiertas para ti · ⚠️ 1 cierra en menos de 48 h");
  });

  it("muestra cierre en hora Bogotá, badge, palabra y aviso sin fecha", async () => {
    const { plantillaCorreo } = await import("../supabase/functions/_shared/correo.ts");
    const f = alerta({ palabras_clave: ["grupos de valor"] });
    const mintic = proc(MINTIC_FTIC_MIC_015_2026);
    const items = armarCorreo([{ filtro: f, procesos: [mintic, { ...mintic, id_del_proceso: "X", fecha_cierre: null }] }], new Set(), AHORA);
    const html = plantillaCorreo({ nombre: "Ana", items, total: 2, avisoPlan: "", appUrl: "https://x", ahora: AHORA });
    expect(html).toContain("⚠️ Cierra en menos de 48 h");
    expect(html).toContain("Cierra en 22 h");
    expect(html).toMatch(/27 nov 2026, 10:00/);
    expect(html).toContain("«grupos de valor»");
    expect(html).toContain("Fecha de cierre no disponible");
    expect(html).toContain("noticeUID=CO1.NTC.11260226");
  });
});
