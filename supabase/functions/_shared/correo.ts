// Plantilla HTML del resumen diario. Pura: se renderiza igual en la función y en las pruebas.
import { fechaBogota, textoRestante, type ItemCorreo, ZONA } from "./filtros.ts";

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

export const esc = (s: string | null | undefined) =>
  (s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const corto = (s: string | null, n: number) => !s ? "" : s.length > n ? s.slice(0, n - 1) + "…" : s;

function tarjeta(item: ItemCorreo): string {
  const p = item.proceso;
  const lugar = [p.ciudad, p.departamento].filter(Boolean).join(", ");
  const url = esc(p.url ?? "#");
  // Si el nombre es genérico ("MINIMA CUANTIA"), el objeto real está en la descripción
  const objeto = p.descripcion && p.descripcion !== p.nombre ? p.descripcion : null;
  const cierre = p.fecha_cierre
    ? `<b>Cierre:</b> ${esc(fechaBogota(p.fecha_cierre))} <span style="color:#6b7280">(hora Bogotá)</span> · <b style="color:${item.urgente ? "#b91c1c" : "#0f766e"}">${esc(textoRestante(item.horas))}</b>`
    : `<b style="color:#b45309">Fecha de cierre no disponible</b> <span style="color:#6b7280">— verifícala en SECOP antes de ofertar</span>`;
  const badge = item.urgente
    ? `<div style="display:inline-block;margin-bottom:8px;background:#fee2e2;color:#991b1b;font-size:12px;font-weight:700;padding:3px 8px;border-radius:999px">⚠️ Cierra en menos de 48 h</div>`
    : "";
  const coincide = item.coincidencias
    .map((c) => c.palabra ? `«${esc(c.palabra)}» en <i>${esc(c.filtroNombre)}</i>` : `<i>${esc(c.filtroNombre)}</i>`)
    .join(" · ");
  return `
  <tr><td style="padding:0 0 14px 0">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid ${item.urgente ? "#fca5a5" : "#e5e7eb"};border-radius:10px">
      <tr><td style="padding:16px 18px">
        ${badge}
        <div style="font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em">${esc(p.modalidad)} · ${esc(p.tipo_contrato)}${p.referencia ? ` · ${esc(p.referencia)}` : ""}</div>
        <a href="${url}" style="display:block;margin:6px 0 4px;font-size:16px;font-weight:600;color:#111827;text-decoration:none;line-height:1.35">${esc(corto(p.nombre, 160))}</a>
        <div style="font-size:14px;color:#374151">${esc(p.entidad)}${lugar ? ` — ${esc(lugar)}` : ""}</div>
        ${objeto ? `<div style="font-size:13px;color:#4b5563;margin-top:8px;line-height:1.45"><b>Objeto:</b> ${esc(corto(objeto, 320))}</div>` : ""}
        <div style="font-size:13px;color:#374151;margin-top:8px">${cierre}</div>
        ${coincide ? `<div style="font-size:12px;color:#6b7280;margin-top:6px">Coincide con: ${coincide}</div>` : ""}
        <table cellpadding="0" cellspacing="0" style="margin-top:12px"><tr>
          <td style="font-size:18px;font-weight:700;color:#0f766e;padding-right:16px">${p.precio_base ? cop.format(p.precio_base) : "Monto no publicado"}</td>
          <td><a href="${url}" style="background:#0f172a;color:#ffffff;font-size:13px;padding:8px 14px;border-radius:6px;text-decoration:none">Ver en SECOP</a></td>
        </tr></table>
      </td></tr>
    </table>
  </td></tr>`;
}

export type DatosCorreo = {
  nombre: string | null;
  items: ItemCorreo[];
  total: number;
  avisoPlan: string;
  appUrl: string;
  ahora: Date;
};

export function asuntoCorreo(items: ItemCorreo[], total: number): string {
  const urgentes = items.filter((i) => i.urgente).length;
  const base = `${total} ${total === 1 ? "licitación abierta" : "licitaciones abiertas"} para ti`;
  return urgentes ? `${base} · ⚠️ ${urgentes} cierra${urgentes === 1 ? "" : "n"} en menos de 48 h` : base;
}

export function plantillaCorreo({ nombre, items, total, avisoPlan, appUrl, ahora }: DatosCorreo): string {
  const f = ahora.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: ZONA });
  const fecha = f.charAt(0).toUpperCase() + f.slice(1);
  const suma = items.reduce((a, i) => a + (i.proceso.precio_base ?? 0), 0);
  const urgentes = items.filter((i) => i.urgente).length;
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#f3f4f6;font-family:Segoe UI,Helvetica,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
    <tr><td style="background:#0f172a;border-radius:12px 12px 0 0;padding:22px 24px">
      <div style="color:#5eead4;font-size:13px;font-weight:600;letter-spacing:.08em">NEXUS LICITACIONES</div>
      <div style="color:#ffffff;font-size:22px;font-weight:700;margin-top:4px">${total} oportunidad${total === 1 ? "" : "es"} abierta${total === 1 ? "" : "s"} para ti</div>
      <div style="color:#cbd5e1;font-size:14px;margin-top:4px">${esc(fecha)} · ${cop.format(suma)} en procesos</div>
      ${urgentes ? `<div style="color:#fecaca;font-size:14px;margin-top:6px">⚠️ ${urgentes} cierra${urgentes === 1 ? "" : "n"} en menos de 48 horas</div>` : ""}
    </td></tr>
    <tr><td style="background:#f9fafb;padding:20px 20px 6px">
      <p style="margin:0 0 16px;font-size:15px;color:#374151">Hola${nombre ? ` ${esc(nombre)}` : ""}, estos procesos de SECOP II coinciden con tus alertas y siguen recibiendo ofertas. Están ordenados por fecha de cierre:</p>
      <table width="100%" cellpadding="0" cellspacing="0">${items.map(tarjeta).join("")}</table>
      ${total > items.length ? `<p style="font-size:14px;color:#374151">Y ${total - items.length} más en <a href="${appUrl}/panel" style="color:#0f766e">tu panel</a>.</p>` : ""}
    </td></tr>
    <tr><td style="background:#ffffff;border-radius:0 0 12px 12px;padding:18px 24px;font-size:13px;color:#6b7280;border-top:1px solid #e5e7eb">
      ${avisoPlan ? `<p style="margin:0 0 10px;color:#b45309">${avisoPlan}</p>` : ""}
      <a href="${appUrl}/panel" style="color:#0f766e">Ajustar mis alertas</a> · Datos abiertos de SECOP II (Colombia Compra Eficiente). Las horas están en hora de Bogotá. Verifica siempre las condiciones en el portal oficial.
    </td></tr>
  </table></td></tr></table></body></html>`;
}
