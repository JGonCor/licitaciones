// Se muestra mientras el servidor arma el panel (sesión, alertas y vista previa).
export default function Cargando() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-2xl font-bold">Mi panel</h1>
      <p className="mt-2 text-sm text-slate-600">Cargando tus alertas y los procesos abiertos…</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="tarjeta h-96 animate-pulse bg-slate-100 lg:col-span-2" />
        <div className="tarjeta h-96 animate-pulse bg-slate-100 lg:col-span-3" />
      </div>
    </main>
  );
}
