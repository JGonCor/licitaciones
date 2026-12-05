// Datos públicos de la landing: cifras y muestra de procesos abiertos (RPC explorar_publico, rol anon).
// Si la función aún no existe o falla, devuelve null y la página muestra su versión estática.
import { createClient } from "@supabase/supabase-js";
import type { ResumenPublico } from "@/lib/formato";

export async function explorarPublico(depto?: string | null, tipo?: string | null): Promise<ResumenPublico | null> {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.rpc("explorar_publico", { p_departamento: depto || null, p_tipo: tipo || null });
    if (error || !data) return null;
    return data as ResumenPublico;
  } catch {
    return null;
  }
}
