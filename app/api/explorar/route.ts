// Demo pública de la landing: procesos abiertos hoy por departamento y tipo de contrato.
// Solo acepta valores de los catálogos y se cachea 30 min en el CDN de Vercel.
import { DEPARTAMENTOS, TIPOS_CONTRATO } from "@/lib/catalogos";
import { explorarPublico } from "@/lib/publico";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const depto = searchParams.get("depto") ?? "";
  const tipo = searchParams.get("tipo") ?? "";
  if ((depto && !DEPARTAMENTOS.includes(depto)) || (tipo && !TIPOS_CONTRATO.includes(tipo))) {
    return Response.json({ error: "Filtro no válido" }, { status: 400 });
  }
  const datos = await explorarPublico(depto, tipo);
  if (!datos) return Response.json({ error: "Datos no disponibles" }, { status: 503 });
  return Response.json(datos, {
    headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
  });
}
