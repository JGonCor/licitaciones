import { redirect } from "next/navigation";
import { clienteServidor } from "@/lib/supabase";
import { cop } from "@/lib/catalogos";
import {
  evaluarProceso, fechaBogota, limiteAlertas, textoRestante, type Filtro as FiltroBase, type Proceso,
} from "@/supabase/functions/_shared/filtros";
import FormFiltro, { type Filtro } from "./FormFiltro";
import NuevaAlerta from "./NuevaAlerta";

export const dynamic = "force-dynamic";

const ahora = () => new Date();

export default async function Panel({ searchParams }: { searchParams: Promise<{ alerta?: string }> }) {
  const { alerta } = await searchParams;
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data: perfil } = await supabase.from("perfiles").select("*").eq("id", user.id).single();
  const { data: filtros } = await supabase.from("filtros").select("*").eq("user_id", user.id).order("creado_en");
  const lista = (filtros ?? []) as Filtro[];
  const filtro = lista.find((f) => f.id === alerta) ?? lista[0];
  const limite = limiteAlertas(perfil?.plan);

  const momento = ahora();
  let vista: { p: Proceso; palabra: string | null; horas: number | null; urgente: boolean }[] = [];
  if (filtro) {
    const { data } = await supabase.rpc("coincidencias_filtro", { p_filtro: filtro.id, p_limite: 25 });
    vista = ((data ?? []) as Proceso[]).flatMap((p) => {
      const ev = evaluarProceso(p, filtro as FiltroBase, momento);
      return ev.incluido ? [{ p, palabra: ev.palabra, horas: ev.horasRestantes, urgente: ev.urgente }] : [];
    });
  }

  const ms = momento.getTime();
  const enPrueba = perfil?.plan === "prueba";
  const diasPrueba = perfil ? Math.ceil((new Date(perfil.prueba_hasta).getTime() - ms) / 864e5) : 0;
  const vencido = enPrueba ? diasPrueba <= 0 : perfil?.plan_hasta ? new Date(perfil.plan_hasta).getTime() < ms : true;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mi panel</h1>
          <p className="text-sm text-slate-600">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${vencido ? "bg-amber-100 text-amber-800" : "bg-teal-100 text-teal-800"}`}>
            {enPrueba ? (vencido ? "Prueba terminada" : `Prueba gratis · ${diasPrueba} día${diasPrueba === 1 ? "" : "s"}`) : `Plan ${perfil?.plan}`}
          </span>
          {(enPrueba || vencido) && <a href="/planes" className="btn-acento">Activar plan</a>}
          <form action="/salir" method="post"><button className="btn-borde">Salir</button></form>
        </div>
      </div>

      <nav className="mt-8 flex flex-wrap items-center gap-2">
        {lista.map((f) => (
          <a key={f.id} href={`/panel?alerta=${f.id}`}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${f.id === filtro?.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
            {f.nombre}{!f.activo && " (pausada)"}
          </a>
        ))}
        <NuevaAlerta userId={user.id} usadas={lista.length} limite={limite} />
      </nav>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-2">
          {filtro ? <FormFiltro key={filtro.id} inicial={filtro} puedeBorrar={lista.length > 1} /> : <p className="tarjeta">Aún no tienes alertas. Crea la primera.</p>}
        </section>

        <section className="lg:col-span-3">
          <div className="tarjeta">
            <h2 className="font-semibold">Vista previa: procesos abiertos para «{filtro?.nombre}»</h2>
            <p className="mt-1 text-sm text-slate-600">Solo procesos que siguen recibiendo ofertas, ordenados por fecha de cierre (hora Bogotá). Te escribimos cada mañana a las 7:00 a.m. con los que aún no te hemos enviado, y a las 2:00 p.m. si aparece uno que cierra en menos de 24 horas.</p>
            {vista.length === 0 ? (
              <p className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No hay coincidencias abiertas. Prueba con palabras clave más amplias o agrega departamentos.</p>
            ) : (
              <ul className="mt-5 space-y-3">
                {vista.map(({ p, palabra, horas, urgente }) => (
                  <li key={p.id_del_proceso} className={`rounded-lg border p-4 ${urgente ? "border-red-300" : "border-slate-200"}`}>
                    {urgente && <span className="mb-2 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">⚠️ Cierra en menos de 48 h</span>}
                    <p className="text-xs uppercase tracking-wide text-slate-500">{p.modalidad} · {p.tipo_contrato}</p>
                    <a href={p.url ?? "#"} target="_blank" rel="noreferrer" className="mt-1 block font-semibold leading-snug hover:text-teal-700">{p.nombre}</a>
                    <p className="text-sm text-slate-600">{p.entidad} — {[p.ciudad, p.departamento].filter(Boolean).join(", ")}</p>
                    <p className="mt-1 text-sm">
                      {p.fecha_cierre
                        ? <>Cierre: {fechaBogota(p.fecha_cierre)} · <b className={urgente ? "text-red-700" : "text-teal-700"}>{textoRestante(horas)}</b></>
                        : <b className="text-amber-700">Fecha de cierre no disponible</b>}
                    </p>
                    {palabra && <p className="text-xs text-slate-500">Coincide con «{palabra}»</p>}
                    <p className="mt-1 font-bold text-teal-700">{p.precio_base ? cop.format(p.precio_base) : "Monto no publicado"}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
