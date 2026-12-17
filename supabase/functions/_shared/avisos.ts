// Avisos de plan: fin de la prueba gratis y vencimiento del plan pagado (Wompi no cobra solo cada mes).
// Pura: se usa igual en la función y en las pruebas.
import { esc } from "./correo.ts";
import { ZONA } from "./filtros.ts";

const DIA = 864e5;
const DIAS_ANTES = { prueba: 2, plan: 3 };
const DIAS_DESPUES = 3; // si el aviso de vencido no salió ese día, se intenta hasta 3 días después

export type PerfilAviso = {
  plan: string;
  prueba_hasta: string | null;
  plan_hasta: string | null;
  aviso_plan_clave?: string | null;
};

export type TipoAviso = "prueba-por-vencer" | "prueba-vencida" | "plan-por-vencer" | "plan-vencido";

export type Aviso = { tipo: TipoAviso; clave: string; dias: number; hasta: Date };

const fechaClave = (d: Date) => d.toISOString().slice(0, 10);

/** Devuelve el aviso que le toca hoy a este perfil, o null. La clave evita repetir el mismo aviso. */
export function avisoPendiente(u: PerfilAviso, ahora: Date): Aviso | null {
  const esPrueba = u.plan === "prueba";
  const esPagado = u.plan === "basico" || u.plan === "pro";
  const limite = esPrueba ? u.prueba_hasta : esPagado ? u.plan_hasta : null;
  if (!limite) return null;
  const hasta = new Date(limite);
  const restante = hasta.getTime() - ahora.getTime();
  const dias = Math.ceil(restante / DIA);
  const antes = esPrueba ? DIAS_ANTES.prueba : DIAS_ANTES.plan;

  let tipo: TipoAviso | null = null;
  if (restante > 0 && dias <= antes) tipo = esPrueba ? "prueba-por-vencer" : "plan-por-vencer";
  else if (restante <= 0 && -restante < DIAS_DESPUES * DIA) tipo = esPrueba ? "prueba-vencida" : "plan-vencido";
  if (!tipo) return null;

  const clave = `${tipo}:${fechaClave(hasta)}`;
  if (u.aviso_plan_clave === clave) return null;
  return { tipo, clave, dias, hasta };
}

const fechaLarga = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "long", timeZone: ZONA });
const plural = (n: number) => `${n} día${n === 1 ? "" : "s"}`;

/** Línea corta para el pie del resumen diario (cuando el aviso sale junto con las licitaciones). */
export function lineaAviso(a: Aviso, appUrl: string): string {
  const enlace = `<a href="${appUrl}/planes" style="color:#b45309">`;
  if (a.tipo === "prueba-por-vencer") return `Tu prueba gratuita termina en ${plural(a.dias)}. ${enlace}Activa tu plan</a> para no perder alertas.`;
  if (a.tipo === "plan-por-vencer") return `Tu plan vence el ${esc(fechaLarga(a.hasta))}. ${enlace}Renuévalo</a> para seguir recibiendo alertas.`;
  return "";
}

export function asuntoAviso(a: Aviso): string {
  switch (a.tipo) {
    case "prueba-por-vencer": return `Tu prueba gratuita termina en ${plural(a.dias)}`;
    case "prueba-vencida": return "Tu prueba gratuita terminó: activa tu plan para seguir recibiendo licitaciones";
    case "plan-por-vencer": return `Tu plan de Nexus Licitaciones vence el ${fechaLarga(a.hasta)}`;
    case "plan-vencido": return "Tu plan venció: renuévalo para seguir recibiendo licitaciones";
  }
}

/** Correo propio del aviso, para los días sin licitaciones nuevas o cuando el plan ya venció. */
export function plantillaAviso(a: Aviso, nombre: string | null, appUrl: string): string {
  const hola = `Hola${nombre ? ` ${esc(nombre)}` : ""},`;
  const textos: Record<TipoAviso, [string, string, string]> = {
    "prueba-por-vencer": [
      `Tu prueba gratuita termina en ${plural(a.dias)}`,
      `tu prueba de 7 días de Nexus Licitaciones termina el ${esc(fechaLarga(a.hasta))}. Activa tu plan para seguir recibiendo cada mañana los procesos de SECOP II que coinciden con tus alertas.`,
      "Activar mi plan",
    ],
    "prueba-vencida": [
      "Tu prueba gratuita terminó",
      "tu prueba de 7 días de Nexus Licitaciones terminó y ya no te enviaremos alertas. Tus filtros siguen guardados: activa tu plan y vuelves a recibirlas desde la mañana siguiente.",
      "Activar mi plan",
    ],
    "plan-por-vencer": [
      `Tu plan vence el ${esc(fechaLarga(a.hasta))}`,
      `tu plan de Nexus Licitaciones vence en ${plural(a.dias)}. El pago no se renueva solo: renuévalo antes de esa fecha para no dejar de recibir tus alertas.`,
      "Renovar mi plan",
    ],
    "plan-vencido": [
      "Tu plan venció",
      "tu plan de Nexus Licitaciones venció y ya no te enviaremos alertas. Tus filtros siguen guardados: renuévalo y vuelves a recibirlas desde la mañana siguiente.",
      "Renovar mi plan",
    ],
  };
  const [titulo, cuerpo, boton] = textos[a.tipo];
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#f3f4f6;font-family:Segoe UI,Helvetica,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
    <tr><td style="background:#0f172a;border-radius:12px 12px 0 0;padding:22px 24px">
      <div style="color:#5eead4;font-size:13px;font-weight:600;letter-spacing:.08em">NEXUS LICITACIONES</div>
      <div style="color:#ffffff;font-size:22px;font-weight:700;margin-top:4px">${titulo}</div>
    </td></tr>
    <tr><td style="background:#ffffff;padding:22px 24px;font-size:15px;color:#374151;line-height:1.5">
      <p style="margin:0 0 14px">${hola} ${cuerpo}</p>
      <p style="margin:0 0 18px">Planes desde $39.000 al mes. Pagas con tarjeta, PSE, Nequi o Bancolombia a través de Wompi.</p>
      <a href="${appUrl}/planes" style="display:inline-block;background:#0f766e;color:#ffffff;font-size:15px;font-weight:600;padding:11px 20px;border-radius:8px;text-decoration:none">${boton}</a>
    </td></tr>
    <tr><td style="background:#ffffff;border-radius:0 0 12px 12px;padding:16px 24px;font-size:13px;color:#6b7280;border-top:1px solid #e5e7eb">
      <a href="${appUrl}/panel" style="color:#0f766e">Ir a mi panel</a> · Nexus Licitaciones
    </td></tr>
  </table></td></tr></table></body></html>`;
}
