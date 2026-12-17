import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { adminClient, json, validarCron } from "./auth.ts";
import { armarCorreo, claveEnvio, limiteAlertas, type Filtro, type Proceso } from "../_shared/filtros.ts";
import { asuntoCorreo, plantillaCorreo } from "../_shared/correo.ts";
import { asuntoAviso, avisoPendiente, lineaAviso, plantillaAviso, type Aviso } from "../_shared/avisos.ts";

const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("EMAIL_FROM") ?? "Nexus Licitaciones <alertas@licitaciones.nexuslottery.site>";
const APP_URL = Deno.env.get("APP_URL") ?? "https://licitaciones.nexuslottery.site";
const MAX_POR_CORREO = 40;
const CANDIDATOS_POR_ALERTA = 200;
// Envío de la tarde (body {"solo_urgentes": true}): solo lo que cierra antes de estas horas y aún no se envió
const HORAS_URGENTE_TARDE = 24;

async function enviarCorreo(para: string, asunto: string, html: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [para], subject: asunto, html }),
  });
  return { ok: r.ok, detalle: r.ok ? "" : await r.text() };
}

Deno.serve(async (req) => {
  const db = adminClient();
  if (!(await validarCron(req, db))) return json({ error: "no autorizado" }, 401);

  const body = await req.json().catch(() => ({}));
  const soloUsuario: string | undefined = body.user_id;
  // vista_previa: devuelve el HTML sin enviar ni registrar (para revisar el correo de un usuario)
  const vistaPrevia = body.vista_previa === true;
  const soloUrgentes = body.solo_urgentes === true;
  if (!RESEND_KEY && !vistaPrevia) return json({ error: "Falta RESEND_API_KEY" }, 500);
  const ahora = new Date();

  let q = db.from("perfiles").select("id,email,nombre,plan,prueba_hasta,plan_hasta,aviso_plan_clave").eq("activo", true);
  if (soloUsuario) q = q.eq("id", soloUsuario);
  const { data: perfiles, error } = await q;
  if (error) return json({ error: error.message }, 500);

  const resultados: unknown[] = [];

  // Correo propio del aviso de plan (fin de prueba o vencimiento) y registro para no repetirlo
  async function enviarAviso(u: { id: string; email: string; nombre: string | null }, aviso: Aviso) {
    const asunto = asuntoAviso(aviso);
    const html = plantillaAviso(aviso, u.nombre, APP_URL);
    if (vistaPrevia) return { email: u.email, aviso: aviso.tipo, asunto, html };
    const r = await enviarCorreo(u.email, asunto, html);
    if (r.ok) await db.from("perfiles").update({ aviso_plan_clave: aviso.clave }).eq("id", u.id);
    return { email: u.email, aviso: aviso.tipo, ok: r.ok, detalle: r.detalle || undefined };
  }

  for (const u of perfiles ?? []) {
    const enPrueba = u.plan === "prueba" && new Date(u.prueba_hasta) > ahora;
    const pagado = (u.plan === "basico" || u.plan === "pro") && u.plan_hasta && new Date(u.plan_hasta) > ahora;
    // Los avisos de plan salen solo en el envío de la mañana, no en el de urgentes de la tarde
    const aviso = soloUrgentes ? null : avisoPendiente(u, ahora);
    if (!enPrueba && !pagado) {
      if (aviso) resultados.push(await enviarAviso(u, aviso));
      continue;
    }

    // Solo las alertas que permite su plan (las más antiguas primero)
    const { data: filtros } = await db.from("filtros").select("*").eq("user_id", u.id).eq("activo", true)
      .order("creado_en").limit(limiteAlertas(u.plan));

    const porAlerta: { filtro: Filtro; procesos: Proceso[] }[] = [];
    for (const f of (filtros ?? []) as Filtro[]) {
      const { data, error: e } = await db.rpc("coincidencias_filtro", {
        p_filtro: f.id, p_limite: CANDIDATOS_POR_ALERTA, p_ahora: ahora.toISOString(), p_excluir_enviados: true,
      });
      if (e) { resultados.push({ email: u.email, alerta: f.id, error: e.message }); continue; }
      porAlerta.push({ filtro: f, procesos: (data ?? []) as Proceso[] });
    }

    // Segunda verificación de dedupe y reglas en TS (misma lógica que el SQL)
    const ids = [...new Set(porAlerta.flatMap((r) => r.procesos.map((p) => p.id_del_proceso)))];
    const enviados = new Set<string>();
    for (let i = 0; i < ids.length; i += 300) {
      const { data } = await db.from("envios_procesos").select("filtro_id,id_del_proceso")
        .eq("user_id", u.id).in("id_del_proceso", ids.slice(i, i + 300));
      for (const r of data ?? []) enviados.add(claveEnvio(r.filtro_id, r.id_del_proceso));
    }
    const todos = armarCorreo(porAlerta, enviados, ahora)
      .filter((i) => !soloUrgentes || (i.horas != null && i.horas < HORAS_URGENTE_TARDE));

    if (!vistaPrevia && !soloUrgentes) await db.from("perfiles").update({ ultimo_envio: ahora.toISOString() }).eq("id", u.id);
    if (todos.length === 0) {
      // Sin licitaciones hoy: el aviso de plan sale en un correo propio para que no se pierda
      resultados.push(aviso ? await enviarAviso(u, aviso) : { email: u.email, enviados: 0 });
      continue;
    }

    const dias = Math.ceil((new Date(u.prueba_hasta).getTime() - ahora.getTime()) / 864e5);
    const avisoPie = aviso ? lineaAviso(aviso, APP_URL)
      : enPrueba ? `Tu prueba gratuita termina en ${dias} día${dias === 1 ? "" : "s"}. <a href="${APP_URL}/planes" style="color:#b45309">Activa tu plan</a> para no perder alertas.` : "";
    const lista = todos.slice(0, MAX_POR_CORREO);
    const asunto = soloUrgentes
      ? `⚠️ ${todos.length} ${todos.length === 1 ? "licitación cierra" : "licitaciones cierran"} en menos de 24 h`
      : asuntoCorreo(lista, todos.length);
    const html = plantillaCorreo({ nombre: u.nombre, items: lista, total: todos.length, avisoPlan: avisoPie, appUrl: APP_URL, ahora });

    if (vistaPrevia) { resultados.push({ email: u.email, asunto, html, procesos: todos.length, aviso: aviso?.tipo }); continue; }

    const r = await enviarCorreo(u.email, asunto, html);
    if (r.ok && aviso) await db.from("perfiles").update({ aviso_plan_clave: aviso.clave }).eq("id", u.id);
    const { data: envio } = await db.from("envios").insert({
      user_id: u.id, cantidad: todos.length, procesos: lista.map((i) => i.proceso.id_del_proceso),
      estado: r.ok ? "enviado" : "error", detalle: r.detalle || null,
    }).select("id").single();

    // Solo se registran como enviados los que salieron en el correo; el resto llega en el siguiente
    if (r.ok) {
      const filas = lista.flatMap((i) => i.coincidencias.map((c) => ({
        filtro_id: c.filtroId, id_del_proceso: i.proceso.id_del_proceso, user_id: u.id, envio_id: envio?.id ?? null,
      })));
      const { error: eReg } = await db.from("envios_procesos")
        .upsert(filas, { onConflict: "filtro_id,id_del_proceso", ignoreDuplicates: true });
      if (eReg) resultados.push({ email: u.email, error_registro: eReg.message });
    }
    resultados.push({ email: u.email, enviados: todos.length, ok: r.ok, detalle: r.detalle || undefined });
    await new Promise((res) => setTimeout(res, 600)); // respetar límite de Resend
  }
  return json({ ok: true, resultados });
});
