"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { clienteNavegador } from "@/lib/supabase";

export default function NuevaAlerta({ userId, usadas, limite }: { userId: string; usadas: number; limite: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);
  const lleno = usadas >= limite;

  async function crear() {
    setCreando(true); setError("");
    const { data, error } = await clienteNavegador().from("filtros")
      .insert({ user_id: userId, nombre: `Alerta ${usadas + 1}`, palabras_clave: [], activo: true })
      .select("id").single();
    setCreando(false);
    if (error) { setError(error.message); return; }
    router.push(`/panel?alerta=${data.id}`);
    router.refresh();
  }

  return (
    <span className="flex items-center gap-2">
      <button type="button" onClick={crear} disabled={lleno || creando}
        className="rounded-full border border-dashed border-teal-600 px-4 py-1.5 text-sm text-teal-700 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400">
        {creando ? "Creando…" : "+ Nueva alerta"}
      </button>
      <span className="text-xs text-slate-500">
        {usadas} de {limite} alerta{limite === 1 ? "" : "s"} de tu plan
        {lleno && limite < 5 && <> · <a href="/planes" className="text-teal-700 underline">Pro permite 5</a></>}
      </span>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
