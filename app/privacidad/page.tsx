import type { Metadata } from "next";
import { CONTACTO } from "@/lib/contacto";

export const metadata: Metadata = { title: "Política de tratamiento de datos — Nexus Licitaciones" };

export default function Privacidad() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-3xl font-bold">Política de tratamiento de datos personales</h1>
      <p className="mt-2 text-sm text-slate-500">Vigente desde el 5 de diciembre de 2026 · Ley 1581 de 2012 y Decreto 1377 de 2013</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-semibold text-slate-900">1. Responsable del tratamiento</h2>
          <p className="mt-2">{CONTACTO.responsable}, persona natural, domiciliado en {CONTACTO.ciudad}, que opera el servicio Nexus Licitaciones. Correo para asuntos de datos personales: <a className="text-teal-700 underline" href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a>.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">2. Datos que tratamos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Correo electrónico y, si lo indicas, tu nombre o el de tu empresa.</li>
            <li>Los filtros de tus alertas (palabras clave, regiones, tipos de contrato, montos).</li>
            <li>El registro de los resúmenes enviados y de los procesos incluidos en cada uno.</li>
            <li>Datos de tus pagos: referencia, plan, periodo y valor. Los datos de tarjeta o cuenta los procesa Wompi; nosotros no los recibimos ni los guardamos.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">3. Para qué los usamos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Darte acceso a tu panel con un código enviado a tu correo.</li>
            <li>Enviarte el resumen diario de procesos según tus filtros.</li>
            <li>Gestionar tu prueba gratis, tus pagos y tu plan.</li>
            <li>Responder tus solicitudes y avisarte de cambios importantes del servicio.</li>
          </ul>
          <p className="mt-2">No vendemos ni cedemos tus datos a terceros para publicidad.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">4. Proveedores que nos ayudan</h2>
          <p className="mt-2">Para prestar el servicio usamos proveedores que tratan datos por nuestra cuenta: Supabase (base de datos y acceso), Resend (envío de correos), Vercel (alojamiento web) y Wompi (pagos). Algunos tienen sus servidores fuera de Colombia, principalmente en Estados Unidos. Al registrarte autorizas esa transmisión, que hacemos solo para las finalidades de esta política.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">5. Tus derechos</h2>
          <p className="mt-2">Como titular puedes, de forma gratuita: conocer, actualizar y rectificar tus datos; pedir prueba de la autorización que nos diste; saber cómo los usamos; revocar la autorización o pedir que los borremos cuando no exista un deber legal o contractual de conservarlos; y presentar quejas ante la Superintendencia de Industria y Comercio.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">6. Cómo ejercerlos</h2>
          <p className="mt-2">Escribe a <a className="text-teal-700 underline" href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a> desde el correo registrado, indicando qué necesitas. Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, según la Ley 1581 de 2012. Para borrar tu cuenta y tus alertas basta con pedirlo por ese medio.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">7. Autorización y conservación</h2>
          <p className="mt-2">Al ingresar tu correo y continuar en la página de acceso autorizas el tratamiento descrito aquí. Conservamos tus datos mientras tengas cuenta y, después, solo el tiempo que exijan obligaciones legales o contables. Los procesos de SECOP II son información pública y se borran de nuestra base cuando dejan de recibir ofertas.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">8. Cambios</h2>
          <p className="mt-2">Si cambiamos esta política de forma importante, te avisaremos por correo antes de aplicar el cambio.</p>
        </section>
      </div>
    </main>
  );
}
