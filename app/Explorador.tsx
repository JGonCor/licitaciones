"use client";
// Demo interactiva de la landing: el visitante elige departamento y tipo de contrato
// y ve cuántos procesos abiertos hay hoy, con 3 ejemplos reales enlazados a SECOP II.
import { useRef, useState } from "react";
import Link from "next/link";
import { DEPARTAMENTOS, TIPOS_CONTRATO } from "@/lib/catalogos";
import { lugar, montoCorto, restante, tituloLegible, type ResumenPublico } from "@/lib/formato";

const nombreDepto = (d: string) => (d === "Distrito Capital de Bogotá" ? "Bogotá D.C." : d);

export default function Explorador({ inicial }: { inicial: ResumenPublico }) {
  const [depto, setDepto] = useState("");
  const [tipo, setTipo] = useState("");
  const [datos, setDatos] = useState(inicial);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const pedido = useRef(0);

  async function consultar(d: string, t: string) {
    const id = ++pedido.current;
    setCargando(true); setError("");
    try {
      const params = new URLSearchParams();
      if (d) params.set("depto", d);
      if (t) params.set("tipo", t);
      const res = await fetch(`/api/explorar?${params}`);
      if (!res.ok) throw new Error();
      const json = (await res.json()) as ResumenPublico;
      if (id === pedido.current) setDatos(json);
    } catch {
      if (id === pedido.current) setError("No pudimos consultar SECOP II en este momento. Intenta de nuevo.");
    } finally {
      if (id === pedido.current) setCargando(false);
    }
  }

  const donde = depto ? `en ${nombreDepto(depto)}` : "en todo el país";
  const que = tipo ? `de ${tipo.toLowerCase()}` : "";

  return (
    <div className="tarjeta">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="depto">¿Dónde trabaja tu empresa?</label>
          <select id="depto" className="campo" value={depto} onChange={(e) => { setDepto(e.target.value); consultar(e.target.value, tipo); }}>
            <option value="">Todo el país</option>
            {DEPARTAMENTOS.map((d) => <option key={d} value={d}>{nombreDepto(d)}</option>)}
          </select>
        </div>
        <div>
          <label className="etiqueta" htmlFor="tipo">¿Qué tipo de contrato te interesa?</label>
          <select id="tipo" className="campo" value={tipo} onChange={(e) => { setTipo(e.target.value); consultar(depto, e.target.value); }}>
            <option value="">Todos los tipos</option>
            {TIPOS_CONTRATO.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className={`mt-6 transition-opacity ${cargando ? "opacity-50" : ""}`} aria-live="polite">
        {error ? (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        ) : (
          <>
            <p className="text-lg">
              Hoy hay <b className="text-2xl text-teal-700">{datos.abiertos.toLocaleString("es-CO")}</b> procesos abiertos {que} {donde}
              {datos.cierran_7d > 0 && <>, y <b>{datos.cierran_7d.toLocaleString("es-CO")}</b> cierran en los próximos 7 días</>}.
            </p>
            {datos.abiertos > 0 && datos.monto_mediano ? <p className="mt-1 text-sm text-slate-500">Monto típico: {montoCorto(datos.monto_mediano)}</p> : null}

            {datos.muestra.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {datos.muestra.map((p) => (
                  <li key={p.id} className="rounded-lg border border-slate-200 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">{p.tipo} · {lugar(p)}</p>
                    <a href={p.url ?? "#"} target="_blank" rel="noreferrer" className="mt-1 line-clamp-2 block font-semibold leading-snug hover:text-teal-700">{tituloLegible(p.nombre)}</a>
                    <p className="text-sm text-slate-600">{p.entidad}</p>
                    <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <b className="text-teal-700">{montoCorto(p.monto)}</b>
                      <span className="text-slate-500" suppressHydrationWarning>{restante(p.cierre)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                Hoy no hay procesos abiertos con esa combinación. Cada día se publican nuevos: con una alerta te avisamos apenas aparezca uno.
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-6 flex flex-col items-start gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">Recibe estos y los nuevos cada mañana a las 7:00 a.m., filtrados con tus palabras clave.</p>
        <Link href="/entrar" className="btn-acento shrink-0">Probar 7 días gratis</Link>
      </div>
    </div>
  );
}
