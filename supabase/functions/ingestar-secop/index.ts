import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { adminClient, json, validarCron } from "./auth.ts";
import { mapearSecop, type FilaSecop } from "../_shared/secop.ts";
import { motivoCierre, type Proceso } from "../_shared/filtros.ts";

const DATASET = "https://www.datos.gov.co/resource/p6dx-8zbt.json";
const LOTE = 1000;
const MAX_LOTES = 15;
// Recuperación: SECOP sube procesos con días de retraso y con fecha de publicación anterior a la marca.
// En cada corrida se vuelven a pedir los procesos que aún reciben ofertas publicados en los últimos VENTANA_DIAS días.
const VENTANA_DIAS = 30;
const MAX_LOTES_RECUPERACION = 10;
// Refresco: vuelve a consultar procesos ya guardados para captar cierres, cancelaciones o adjudicaciones
const LOTE_REFRESCO = 200;
const MAX_REFRESCO = 15;

function aFechaSoda(valor: string): string {
  // Acepta "2026-11-13 10:00:00+00" o "2026-11-13T10:00:00.000" y devuelve "2026-11-13T10:00:00.000"
  const limpio = valor.replace(" ", "T");
  return limpio.length >= 23 ? limpio.slice(0, 23) : limpio.slice(0, 19);
}

/** Fecha en hora de Colombia sin zona, como la publica SECOP: "2026-12-11T00:15:00.000". */
function horaColombia(d: Date): string {
  return new Date(d.getTime() - 5 * 36e5).toISOString().slice(0, 23);
}

async function consultar(params: URLSearchParams): Promise<FilaSecop[]> {
  const resp = await fetch(`${DATASET}?${params}`, { headers: { Accept: "application/json" } });
  if (!resp.ok) throw new Error(`SECOP respondió ${resp.status}: ${await resp.text()}`);
  return (await resp.json()) as FilaSecop[];
}

function unicos(filas: FilaSecop[]) {
  const vistos = new Map<string, ReturnType<typeof mapearSecop>>();
  for (const f of filas) if (f.id_del_proceso) vistos.set(String(f.id_del_proceso), mapearSecop(f));
  return [...vistos.values()];
}

/**
 * Guarda solo procesos que aún reciben ofertas y borra los que ya cerraron
 * (plan gratuito de Supabase: no se almacena lo que nunca se va a alertar).
 */
async function guardar(db: ReturnType<typeof adminClient>, registros: ReturnType<typeof mapearSecop>[]) {
  const ahora = new Date();
  const abiertos = registros.filter((r) => !motivoCierre(r as Proceso, ahora));
  const cerrados = registros.filter((r) => motivoCierre(r as Proceso, ahora)).map((r) => r.id_del_proceso);
  if (abiertos.length) {
    const { error } = await db.from("procesos").upsert(abiertos, { onConflict: "id_del_proceso" });
    if (error) throw new Error(error.message);
  }
  for (let i = 0; i < cerrados.length; i += 200) {
    const { error } = await db.from("procesos").delete().in("id_del_proceso", cerrados.slice(i, i + 200));
    if (error) throw new Error(error.message);
  }
  return { guardados: abiertos.length, descartados: cerrados.length };
}

async function contarProcesos(db: ReturnType<typeof adminClient>): Promise<number> {
  const { count } = await db.from("procesos").select("id_del_proceso", { count: "exact", head: true });
  return count ?? 0;
}

Deno.serve(async (req) => {
  const db = adminClient();
  if (!(await validarCron(req, db))) return json({ error: "no autorizado" }, 401);

  const { data: marca } = await db.from("estado_sistema").select("valor").eq("clave", "ultima_fecha_ingesta").single();
  const desde = aFechaSoda(marca?.valor ?? new Date(Date.now() - 3 * 864e5).toISOString());
  let maxFecha = desde;
  let total = 0;
  let descartados = 0;
  const antes = await contarProcesos(db);

  try {
    // 1. Procesos nuevos
    for (let i = 0; i < MAX_LOTES; i++) {
      const filas = await consultar(new URLSearchParams({
        "$where": `fecha_de_publicacion_del > '${desde}'`,
        "$order": "fecha_de_publicacion_del ASC, id_del_proceso ASC",
        "$limit": String(LOTE),
        "$offset": String(i * LOTE),
      }));
      if (filas.length === 0) break;
      const r = await guardar(db, unicos(filas));
      total += r.guardados;
      descartados += r.descartados;
      const ultima = String(filas[filas.length - 1].fecha_de_publicacion_del ?? "");
      if (ultima > maxFecha) maxFecha = ultima;
      if (filas.length < LOTE) break;
    }

    if (maxFecha !== desde) {
      await db.from("estado_sistema").update({ valor: maxFecha, actualizado_en: new Date().toISOString() })
        .eq("clave", "ultima_fecha_ingesta");
    }

    // 1b. Recuperación de procesos que SECOP subió tarde (fecha de publicación anterior a la marca)
    const ahoraCo = horaColombia(new Date());
    const desdeVentana = horaColombia(new Date(Date.now() - VENTANA_DIAS * 864e5));
    let recuperacion = 0;
    for (let i = 0; i < MAX_LOTES_RECUPERACION; i++) {
      const filas = await consultar(new URLSearchParams({
        "$where": `fecha_de_publicacion_del > '${desdeVentana}' AND fecha_de_recepcion_de > '${ahoraCo}'`,
        "$order": ":id",
        "$limit": String(LOTE),
        "$offset": String(i * LOTE),
      }));
      if (filas.length === 0) break;
      const r = await guardar(db, unicos(filas));
      recuperacion += r.guardados;
      descartados += r.descartados;
      if (filas.length < LOTE) break;
    }

    // 2. Refresco: primero los que aún no cierran, luego los guardados antes de tener los campos de cierre
    const cupo = LOTE_REFRESCO * MAX_REFRESCO;
    const { data: abiertos } = await db.from("procesos").select("id_del_proceso")
      .gt("fecha_cierre", new Date().toISOString()).order("fecha_cierre").limit(cupo);
    const { data: viejos } = await db.from("procesos").select("id_del_proceso")
      .is("estado_apertura", null).order("creado_en", { ascending: false }).limit(cupo);
    const ids = [...new Set([...(abiertos ?? []), ...(viejos ?? [])].map((r) => r.id_del_proceso as string))].slice(0, cupo);

    let refrescados = 0;
    for (let i = 0; i < ids.length; i += LOTE_REFRESCO) {
      const lote = ids.slice(i, i + LOTE_REFRESCO);
      const lista = lote.map((id) => `'${id.replace(/'/g, "''")}'`).join(",");
      const filas = await consultar(new URLSearchParams({ "$where": `id_del_proceso in(${lista})`, "$limit": String(LOTE_REFRESCO * 2) }));
      const registros = unicos(filas);
      const r = await guardar(db, registros);
      descartados += r.descartados;
      // Los que SECOP ya no devuelve se marcan para no reintentarlos en cada corrida
      const devueltos = new Set(registros.map((x) => x.id_del_proceso));
      const perdidos = lote.filter((id) => !devueltos.has(id));
      if (perdidos.length) {
        await db.from("procesos").update({ estado_apertura: "No disponible" }).in("id_del_proceso", perdidos).is("estado_apertura", null);
      }
      refrescados += r.guardados;
    }
    const despues = await contarProcesos(db);
    return json({
      ok: true, procesos: total, recuperacion, refrescados, descartados, desde, marca: maxFecha,
      filas_antes: antes, filas_despues: despues,
    });
  } catch (e) {
    return json({ error: (e as Error).message, total }, 502);
  }
});
