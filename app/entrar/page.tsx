import Formulario from "./Formulario";

export default async function Entrar({ searchParams }: { searchParams: Promise<{ error?: string; siguiente?: string }> }) {
  const { error, siguiente } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <Formulario errorEnlace={error === "enlace"} siguiente={siguiente ?? null} />
      <p className="mt-6 text-center text-sm text-slate-500">7 días gratis · Sin tarjeta · Sin cobros automáticos</p>
    </main>
  );
}
