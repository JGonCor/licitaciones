import { describe, expect, it } from "vitest";
import { asuntoAviso, avisoPendiente, lineaAviso, plantillaAviso } from "../supabase/functions/_shared/avisos.ts";

const AHORA = new Date("2026-12-20T12:00:00Z"); // 7:00 a. m. Bogotá, hora del resumen
const dias = (n: number) => new Date(AHORA.getTime() + n * 864e5).toISOString();

describe("avisoPendiente", () => {
  it("prueba que vence en 2 días → aviso por vencer", () => {
    const a = avisoPendiente({ plan: "prueba", prueba_hasta: dias(1.5), plan_hasta: null }, AHORA);
    expect(a?.tipo).toBe("prueba-por-vencer");
    expect(a?.dias).toBe(2);
  });
  it("prueba con 5 días por delante → sin aviso", () => {
    expect(avisoPendiente({ plan: "prueba", prueba_hasta: dias(5), plan_hasta: null }, AHORA)).toBeNull();
  });
  it("prueba vencida ayer → aviso de vencida; hace 4 días → nada", () => {
    expect(avisoPendiente({ plan: "prueba", prueba_hasta: dias(-1), plan_hasta: null }, AHORA)?.tipo).toBe("prueba-vencida");
    expect(avisoPendiente({ plan: "prueba", prueba_hasta: dias(-4), plan_hasta: null }, AHORA)).toBeNull();
  });
  it("plan pagado que vence en 3 días → aviso; en 10 días → nada", () => {
    expect(avisoPendiente({ plan: "basico", prueba_hasta: null, plan_hasta: dias(2.5) }, AHORA)?.tipo).toBe("plan-por-vencer");
    expect(avisoPendiente({ plan: "pro", prueba_hasta: null, plan_hasta: dias(10) }, AHORA)).toBeNull();
  });
  it("plan vencido hoy → aviso de vencido", () => {
    expect(avisoPendiente({ plan: "basico", prueba_hasta: null, plan_hasta: dias(-0.2) }, AHORA)?.tipo).toBe("plan-vencido");
  });
  it("no repite un aviso ya enviado, pero sí manda el siguiente", () => {
    const u = { plan: "prueba", prueba_hasta: dias(1), plan_hasta: null };
    const a = avisoPendiente(u, AHORA)!;
    expect(avisoPendiente({ ...u, aviso_plan_clave: a.clave }, AHORA)).toBeNull();
    const despues = new Date(AHORA.getTime() + 2 * 864e5);
    expect(avisoPendiente({ ...u, aviso_plan_clave: a.clave }, despues)?.tipo).toBe("prueba-vencida");
  });
  it("un pago nuevo cambia la fecha límite y vuelve a habilitar el aviso", () => {
    const viejo = avisoPendiente({ plan: "basico", prueba_hasta: null, plan_hasta: dias(2) }, AHORA)!;
    expect(avisoPendiente({ plan: "basico", prueba_hasta: null, plan_hasta: dias(32), aviso_plan_clave: viejo.clave }, AHORA)).toBeNull();
    const luego = new Date(AHORA.getTime() + 30 * 864e5);
    expect(avisoPendiente({ plan: "basico", prueba_hasta: null, plan_hasta: dias(32), aviso_plan_clave: viejo.clave }, luego)?.tipo).toBe("plan-por-vencer");
  });
  it("admin sin vencimiento (9999) y perfil inactivo → nada", () => {
    expect(avisoPendiente({ plan: "pro", prueba_hasta: null, plan_hasta: "9999-12-31T23:59:59Z" }, AHORA)).toBeNull();
    expect(avisoPendiente({ plan: "inactivo", prueba_hasta: dias(-1), plan_hasta: null }, AHORA)).toBeNull();
  });
});

describe("textos", () => {
  it("arma asunto, pie y correo con enlace a planes y nombre escapado", () => {
    const a = avisoPendiente({ plan: "prueba", prueba_hasta: dias(-1), plan_hasta: null }, AHORA)!;
    expect(asuntoAviso(a)).toContain("terminó");
    const html = plantillaAviso(a, "Ana <b>", "https://ejemplo.co");
    expect(html).toContain("https://ejemplo.co/planes");
    expect(html).toContain("Ana &lt;b&gt;");
    expect(lineaAviso(a, "https://ejemplo.co")).toBe("");
  });
});
