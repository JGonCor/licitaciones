// Formato de procesos para la landing (sin dependencias de servidor: lo usan páginas y componentes cliente).
import { horasRestantes, textoRestante } from "@/supabase/functions/_shared/filtros";

export type ProcesoPublico = {
  id: string;
  nombre: string | null;
  entidad: string | null;
  ciudad: string | null;
  departamento: string | null;
  monto: number | null;
  cierre: string | null;
  url: string | null;
  modalidad: string | null;
  tipo: string | null;
};

export type ResumenPublico = {
  abiertos: number;
  monto_mediano: number | null;
  nuevos_24h: number;
  cierran_7d: number;
  muestra: ProcesoPublico[];
  cierran_semana: ProcesoPublico[];
  actualizado: string;
};

/** SECOP publica muchos nombres en MAYÚSCULAS: los pasa a tipo oración para que se lean mejor. */
export function tituloLegible(t: string | null): string {
  const s = (t ?? "Proceso sin nombre").replace(/;\s*/g, ", ").trim();
  const letras = s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
  const mayus = letras.replace(/[^A-ZÁÉÍÓÚÑ]/g, "").length;
  if (letras.length > 0 && mayus / letras.length > 0.6) {
    const bajo = s.toLowerCase();
    return bajo.charAt(0).toUpperCase() + bajo.slice(1);
  }
  return s;
}

export function lugar(p: Pick<ProcesoPublico, "ciudad" | "departamento">): string {
  const depto = p.departamento === "Distrito Capital de Bogotá" ? "Bogotá D.C." : p.departamento;
  return [p.ciudad && p.ciudad !== "Bogotá" ? p.ciudad : null, depto].filter(Boolean).join(", ");
}

export function restante(cierre: string | null): string {
  return textoRestante(horasRestantes({ fecha_cierre: cierre }, new Date()));
}

/** $285 millones / $1.250 millones / $45 mil millones */
export function montoCorto(n: number | null): string {
  if (!n || n <= 0) return "Monto no publicado";
  if (n >= 1e9 * 10) return `$${Math.round(n / 1e9).toLocaleString("es-CO")} mil millones`;
  if (n >= 1e6) return `$${Math.round(n / 1e6).toLocaleString("es-CO")} millones`;
  return `$${Math.round(n).toLocaleString("es-CO")}`;
}
