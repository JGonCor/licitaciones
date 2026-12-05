import type { Metadata } from "next";
import Link from "next/link";
import { CONTACTO } from "@/lib/contacto";

export const metadata: Metadata = { title: "Términos del servicio — Nexus Licitaciones" };

export default function Terminos() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-3xl font-bold">Términos del servicio</h1>
      <p className="mt-2 text-sm text-slate-500">Vigentes desde el 5 de diciembre de 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-semibold text-slate-900">1. El servicio</h2>
          <p className="mt-2">Nexus Licitaciones, operado por {CONTACTO.responsable} ({CONTACTO.ciudad}), envía por correo un resumen diario de procesos de contratación pública publicados en SECOP II que coinciden con los filtros que configuras en tu panel.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">2. Origen de la información</h2>
          <p className="mt-2">Usamos los datos abiertos que publica Colombia Compra Eficiente. No somos una entidad oficial ni representamos a ninguna entidad pública. La información puede tener retrasos, errores u omisiones de la fuente. Antes de preparar o presentar una oferta debes verificar el proceso, sus documentos y sus fechas directamente en SECOP II.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">3. Prueba gratis</h2>
          <p className="mt-2">Las cuentas nuevas tienen 7 días de prueba sin costo y sin registrar medios de pago. Al terminar, el envío de resúmenes se detiene hasta que actives un plan.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">4. Planes y pagos</h2>
          <p className="mt-2">Los precios y lo que incluye cada plan están en la página de <Link href="/planes" className="text-teal-700 underline">planes</Link>. El pago se hace por Wompi y cubre el periodo elegido (un mes o un año). No hay renovación ni cobros automáticos: al vencer tu periodo, decides si renuevas. Si tienes un problema con un pago, escríbenos a {CONTACTO.email}.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">5. Uso adecuado</h2>
          <p className="mt-2">La cuenta es personal o de tu empresa. No está permitido revender los resúmenes como servicio propio ni intentar acceder a datos de otros usuarios.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">6. Responsabilidad</h2>
          <p className="mt-2">El servicio es una herramienta de apoyo. No garantizamos que encuentres o ganes un contrato, ni que el resumen incluya todos los procesos publicados. En ningún caso seremos responsables por decisiones tomadas con base en la información enviada. Nuestra responsabilidad máxima se limita al valor pagado por el periodo en curso.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">7. Datos personales</h2>
          <p className="mt-2">Tratamos tus datos según nuestra <Link href="/privacidad" className="text-teal-700 underline">política de tratamiento de datos</Link>.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">8. Cambios y ley aplicable</h2>
          <p className="mt-2">Podemos actualizar estos términos y te avisaremos por correo si el cambio es importante. Se rigen por las leyes de la República de Colombia.</p>
        </section>
      </div>
    </main>
  );
}
