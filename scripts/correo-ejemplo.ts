// Renderiza un correo de ejemplo con datos de prueba (fecha simulada 26/11/2026 12:00 hora Bogotá).
// Uso: node scripts/correo-ejemplo.ts [salida.html]
import { writeFileSync } from "node:fs";
import { armarCorreo, type Filtro, type Proceso } from "../supabase/functions/_shared/filtros.ts";
import { asuntoCorreo, plantillaCorreo } from "../supabase/functions/_shared/correo.ts";
import { mapearSecop } from "../supabase/functions/_shared/secop.ts";
import { AHORA, FDN_ADM_4402737_26, MINTIC_FTIC_MIC_015_2026, SIBATE_MIC_SP_005_2026 } from "../tests/fixtures/secop.ts";

const p = (f: Record<string, unknown>) => mapearSecop(f) as Proceso;
const base = p(MINTIC_FTIC_MIC_015_2026);

const procesos: Proceso[] = [
  p(FDN_ADM_4402737_26), // excluido: régimen especial, título = contratista
  p(SIBATE_MIC_SP_005_2026), // excluido: cerró el 25/11
  base, // incluido: cierra en 22 h
  {
    ...base, id_del_proceso: "CO1.REQ.EJEMPLO1", referencia: "SAMC-021-2026", entidad: "ALCALDÍA MUNICIPAL DE CHÍA",
    departamento: "Cundinamarca", ciudad: "Chía", nombre: "SELECCIÓN ABREVIADA DE MENOR CUANTÍA",
    descripcion: "DISEÑO, DESARROLLO E IMPLEMENTACIÓN DE LA NUEVA PÁGINA WEB INSTITUCIONAL Y SEDE ELECTRÓNICA DEL MUNICIPIO, CONFORME A LA POLÍTICA DE GOBIERNO DIGITAL.",
    modalidad: "Selección Abreviada de Menor Cuantía", tipo_contrato: "Otro", precio_base: 86500000,
    fecha_cierre: "2026-12-02T17:00:00.000-05:00", url: "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.EJEMPLO1",
  },
  {
    ...base, id_del_proceso: "CO1.REQ.EJEMPLO2", referencia: "IDT-RE-044-2026", entidad: "INSTITUTO DISTRITAL DE TURISMO",
    departamento: "Distrito Capital de Bogotá", ciudad: "Bogotá", nombre: "ESTRATEGIA DE MARKETING DIGITAL Y CONTENIDO PARA REDES",
    descripcion: "PRESTAR SERVICIOS DE COMMUNITY MANAGER, PRODUCCIÓN DE CONTENIDO DIGITAL Y PAUTA EN REDES SOCIALES PARA LA PROMOCIÓN TURÍSTICA DE LA CIUDAD.",
    modalidad: "Contratación régimen especial (con ofertas)", tipo_contrato: "Prestación de servicios", precio_base: 120000000,
    fecha_cierre: null, url: "https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.EJEMPLO2",
  },
];

const alerta = (id: string, nombre: string, palabras: string[]): Filtro => ({
  id, nombre, palabras_clave: palabras, palabras_excluidas: ["interventoria", "obra"], departamentos: [],
  tipos_contrato: ["Prestación de servicios", "Otro"], monto_min: 3_000_000, monto_max: 200_000_000, excluir_directa: true,
});
const medios = alerta("f-medios", "Medios y difusión", ["grupos de valor", "marketing digital", "community manager", "transparencia"]);
const web = alerta("f-web", "Web y software", ["pagina web", "sede electronica", "gobierno digital"]);

const items = armarCorreo([{ filtro: medios, procesos }, { filtro: web, procesos }], new Set(), AHORA);
const html = plantillaCorreo({
  nombre: "José", items, total: items.length, avisoPlan: "", appUrl: "https://licitaciones.nexuslottery.site", ahora: AHORA,
});
const salida = process.argv[2] ?? "correo-ejemplo.html";
writeFileSync(salida, html);
console.log(`Asunto: ${asuntoCorreo(items, items.length)}`);
console.log(items.map((i) => `- ${i.proceso.referencia} · ${i.coincidencias.map((c) => `${c.filtroNombre}: ${c.palabra}`).join(" | ")} · ${i.urgente ? "URGENTE" : ""}`).join("\n"));
console.log(`HTML: ${salida}`);
