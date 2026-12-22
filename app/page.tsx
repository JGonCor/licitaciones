import Image from "next/image";
import Link from "next/link";
import { PLANES, cop } from "@/lib/catalogos";
import { CONTACTO, enlaceWhatsApp } from "@/lib/contacto";
import { lugar, montoCorto, restante, tituloLegible, type ProcesoPublico } from "@/lib/formato";
import { explorarPublico } from "@/lib/publico";
import Explorador from "./Explorador";
import HeroFondo from "./HeroFondo";
import paso1 from "@/public/media/paso-1.webp";
import paso2 from "@/public/media/paso-2.webp";
import paso3 from "@/public/media/paso-3.webp";

// Cifras y procesos reales: la página se regenera como máximo cada 30 minutos.
export const revalidate = 1800;

const pasos = [
  { img: paso1, alt: "Portátil con filtros de búsqueda y un mapa de Colombia", t: "Configura tus filtros", d: "Elige palabras clave, departamentos, tipo de contrato y rango de montos en dos minutos." },
  { img: paso2, alt: "Lupa revisando documentos de contratación que pasan por un filtro", t: "Revisamos SECOP II por ti", d: "Cada 2 horas leemos los datos abiertos de SECOP II, que Colombia Compra Eficiente actualiza una vez al día." },
  { img: paso3, alt: "Celular y correo con oportunidades al amanecer junto a una taza de café", t: "Recibe tu resumen a las 7 a.m.", d: "Solo los procesos abiertos que encajan contigo, con fecha de cierre y enlace directo a SECOP II. Si aparece uno que cierra en menos de 24 horas, te escribimos también a las 2 p.m." },
];

const preguntas = [
  {
    p: "¿Qué gano frente a buscar yo mismo en SECOP II?",
    r: "Tiempo y oportunidades. Revisamos los datos abiertos de SECOP II cada 2 horas, filtramos por tus palabras clave, región y monto, y descartamos lo que ya cerró, ya fue adjudicado o es contratación directa. Cada mañana recibes solo lo que te sirve, ordenado por fecha de cierre, para que dediques tu tiempo a preparar ofertas.",
  },
  {
    p: "¿De dónde salen los datos?",
    r: "De los datos abiertos oficiales de SECOP II que publica Colombia Compra Eficiente en datos.gov.co. Colombia Compra Eficiente los actualiza una vez al día y a veces llegan con 1 o 2 días de retraso; cada proceso entra a tu resumen apenas aparece allí. No somos una entidad oficial: antes de presentar una oferta, revisa siempre los documentos del proceso en SECOP II con el enlace que te enviamos. Por ahora cubrimos SECOP II (no SECOP I ni la Tienda Virtual del Estado).",
  },
  {
    p: "¿Cómo funciona la prueba gratis?",
    r: "Entras con tu correo, configuras tu alerta y durante 7 días recibes el resumen diario completo. No pedimos tarjeta. Al terminar la prueba dejas de recibir correos hasta que actives un plan.",
  },
  {
    p: "¿Me cobran automáticamente cada mes?",
    r: "No. Pagas un mes o un año a través de Wompi (tarjeta, PSE, Nequi o Bancolombia) y tú decides si renuevas. No guardamos datos de tu tarjeta.",
  },
  {
    p: "¿Sirve si soy persona natural o una empresa pequeña?",
    r: "Sí. Sirve para cualquier proponente: personas naturales, pymes, consorcios o empresas grandes. Puedes filtrar por monto para ver solo los procesos a tu alcance.",
  },
  {
    p: "¿Puedo cambiar mis filtros después?",
    r: "Cuando quieras, desde tu panel, con una vista previa de los procesos abiertos que coinciden. El plan Básico incluye 1 alerta y el Pro hasta 5 (una por línea de negocio).",
  },
];

const ejemploEstatico = [
  ["Suministro de dotación y elementos de protección", "Alcaldía · Cundinamarca", "$184.500.000"],
  ["Mantenimiento de equipos de cómputo", "Hospital · Boyacá", "$62.300.000"],
  ["Servicio de aseo y cafetería", "Institución Educativa · Bogotá", "$41.900.000"],
];

function TarjetaProceso({ p, oscura = false }: { p: ProcesoPublico; oscura?: boolean }) {
  return (
    <div className={`rounded-lg p-4 ${oscura ? "bg-white text-slate-900" : "border border-slate-200 bg-white"}`}>
      <p className="text-xs uppercase tracking-wide text-slate-500">{p.tipo} · {lugar(p)}</p>
      <a href={p.url ?? "#"} target="_blank" rel="noreferrer" className="mt-1 line-clamp-2 block font-semibold leading-snug hover:text-teal-700">{tituloLegible(p.nombre)}</a>
      <p className="line-clamp-1 text-sm text-slate-500">{p.entidad}</p>
      <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <b className="text-teal-700">{montoCorto(p.monto)}</b>
        <span className="text-slate-500">{restante(p.cierre)}</span>
      </p>
    </div>
  );
}

export default async function Inicio() {
  const datos = await explorarPublico();
  const whatsapp = enlaceWhatsApp();

  const cifras = datos
    ? [
        [datos.abiertos.toLocaleString("es-CO"), "procesos abiertos hoy que reciben ofertas"],
        [datos.nuevos_24h.toLocaleString("es-CO"), "procesos nuevos en las últimas 24 horas"],
        [datos.cierran_7d.toLocaleString("es-CO"), "cierran en los próximos 7 días"],
      ]
    : [
        ["Cada 2 h", "revisamos los datos abiertos de SECOP II"],
        ["7 días", "de prueba gratis, sin tarjeta"],
        ["0 horas", "revisando el portal a mano"],
      ];

  return (
    <main>
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <HeroFondo />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center md:py-28">
          <div>
            <p className="mb-4 inline-block rounded-full bg-teal-400/10 px-3 py-1 text-xs font-semibold tracking-wider text-teal-300">ALERTAS DE CONTRATACIÓN PÚBLICA · COLOMBIA</p>
            <h1 className="text-4xl font-bold leading-tight md:text-5xl">Las licitaciones que tu empresa puede ganar, cada mañana en tu correo.</h1>
            <p className="mt-5 text-lg text-slate-300">Nexus Licitaciones filtra SECOP II por tu sector, región y presupuesto. Deja de buscar y dedica tu tiempo a preparar ofertas.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/entrar" className="btn-acento">Probar 7 días gratis</Link>
              <a href="#explorar" className="btn border border-white/30 bg-white/5 text-white backdrop-blur hover:bg-white/15">Ver procesos de hoy</a>
            </div>
            <p className="mt-4 text-sm text-slate-400">Sin tarjeta · Sin cobros automáticos · Datos oficiales de SECOP II</p>
          </div>
          {/* En celular se oculta: la demo de abajo muestra los mismos procesos */}
          <div className="hidden rounded-2xl border border-white/10 bg-slate-900/60 p-5 shadow-2xl backdrop-blur-md md:block">
            <p className="text-xs font-semibold tracking-wider text-teal-300">
              {datos ? "PUBLICADOS EN SECOP II · ABIERTOS HOY" : "NEXUS LICITACIONES · RESUMEN DIARIO (EJEMPLO)"}
            </p>
            <p className="mt-1 text-xl font-bold">
              {datos ? `${datos.nuevos_24h.toLocaleString("es-CO")} procesos nuevos en las últimas 24 h` : "12 oportunidades nuevas para ti"}
            </p>
            <div className="mt-3 space-y-3">
              {datos && datos.muestra.length > 0
                ? datos.muestra.map((p) => <TarjetaProceso key={p.id} p={p} oscura />)
                : ejemploEstatico.map(([n, e, m]) => (
                    <div key={n} className="rounded-lg bg-white p-4 text-slate-900">
                      <p className="font-semibold leading-snug">{n}</p>
                      <p className="text-sm text-slate-500">{e}</p>
                      <p className="mt-2 font-bold text-teal-700">{m}</p>
                    </div>
                  ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-5 py-10 sm:gap-4 sm:py-14">
        {cifras.map(([n, t]) => (
          <div key={t} className="tarjeta p-3 text-center sm:p-6">
            <p className="text-xl font-bold text-teal-700 sm:text-3xl">{n}</p>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">{t}</p>
          </div>
        ))}
      </section>

      {datos && (
        <section id="explorar" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-6">
          <h2 className="text-2xl font-bold">Mira lo que hay hoy para tu empresa</h2>
          <p className="mt-1 text-slate-600">Procesos reales de SECOP II que siguen recibiendo ofertas. Elige tu región y tu tipo de contrato.</p>
          <div className="mt-6"><Explorador inicial={datos} /></div>
        </section>
      )}

      {datos && datos.cierran_semana.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-2xl font-bold">Cierran esta semana</h2>
          <p className="mt-1 text-slate-600">Algunos de los procesos de mayor monto que dejan de recibir ofertas en los próximos 7 días. ¿Te enteraste a tiempo?</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {datos.cierran_semana.map((p) => <TarjetaProceso key={p.id} p={p} />)}
          </div>
        </section>
      )}

      <section id={datos ? undefined : "explorar"} className="mx-auto max-w-6xl px-5 py-6">
        <h2 className="text-2xl font-bold">Cómo funciona</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {pasos.map((p, i) => (
            <div key={p.t} className="tarjeta overflow-hidden p-0">
              <Image src={p.img} alt={p.alt} unoptimized placeholder="blur" className="aspect-4/3 w-full border-b border-slate-100 object-cover" />
              <div className="p-6">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-sm font-bold text-teal-300">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{p.t}</h3>
                <p className="mt-1 text-sm text-slate-600">{p.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-2xl font-bold">Planes</h2>
        <p className="mt-1 text-slate-600">Empieza gratis 7 días. Si te sirve, eliges plan; si no, no pagas nada.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {PLANES.map((p) => (
            <div key={p.id} className={`tarjeta ${p.destacado ? "ring-2 ring-teal-500" : ""}`}>
              <h3 className="text-lg font-semibold">{p.nombre}</h3>
              <p className="mt-2"><span className="text-3xl font-bold">{cop.format(p.mensual)}</span> <span className="text-sm text-slate-500">/ mes</span></p>
              <p className="text-sm text-teal-700">o {cop.format(p.anual)} al año (2 meses gratis)</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">{p.puntos.map((x) => <li key={x}>✓ {x}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center"><Link href="/entrar" className="btn-primario">Empieza tu prueba gratis</Link></div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-6">
        <h2 className="text-2xl font-bold">Preguntas frecuentes</h2>
        <div className="mt-6 space-y-3">
          {preguntas.map(({ p, r }) => (
            <details key={p} className="tarjeta group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {p}<span className="text-teal-700 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{r}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-14">
        <div className="tarjeta">
          <h2 className="text-xl font-bold">Quién está detrás</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Nexus Licitaciones lo desarrolla y atiende {CONTACTO.responsable}, ingeniero de sistemas en {CONTACTO.ciudad}.
            Si tienes una duda antes de empezar, escríbenos y te respondemos personalmente.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="btn-acento">Escribir por WhatsApp</a>}
            <a href={`mailto:${CONTACTO.email}`} className="btn-borde">{CONTACTO.email}</a>
          </div>
        </div>
      </section>

      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-3xl px-5 py-16 text-center">
          <h2 className="text-3xl font-bold">Mañana a las 7 a.m. puedes tener tu primer resumen.</h2>
          <p className="mt-3 text-slate-300">Configura tu alerta en dos minutos. 7 días gratis, sin tarjeta.</p>
          <Link href="/entrar" className="btn-acento mt-8">Probar 7 días gratis</Link>
        </div>
      </section>
    </main>
  );
}
