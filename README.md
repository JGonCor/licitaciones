# Nexus Licitaciones

Alertas diarias por correo de procesos abiertos en SECOP II (Colombia).

- **Web:** Next.js 16 en Vercel (`licitaciones.nexuslottery.site`) — landing, login por enlace mágico, panel de filtros con vista previa, planes.
- **Datos:** Supabase (`licitaciones`) con RLS. Tablas: `perfiles`, `filtros`, `procesos`, `envios`, `estado_sistema`.
- **Motor:** Edge Functions en `supabase/functions`
  - `ingestar-secop`: trae procesos nuevos de datos.gov.co (dataset `p6dx-8zbt`) cada 2 h (pg_cron).
  - `enviar-resumen`: cruza filtros y envía el resumen por Resend a las 7:00 a.m. Colombia.
  - `configurar-resend`: utilidades para el dominio de envío.
- Las funciones validan el header `x-cron-secret` (guardado en `estado_sistema`, solo accesible con service role).
- Migraciones nuevas en `supabase/migrations/` (las anteriores viven solo en el proyecto: `supabase db pull`).
- Lógica compartida en `supabase/functions/_shared/` (filtros, mapeo SECOP, plantilla del correo): la usan las Edge Functions, el panel y las pruebas. Las reglas de filtro tienen espejo en SQL (`coincidencias_filtro`); si cambias una, cambia la otra.

## Desarrollo
- `npm run lint` · `npm test` (Vitest, casos reales en `tests/fixtures`) · `npm run build`
- `node scripts/correo-ejemplo.ts salida.html` renderiza un correo de ejemplo con datos de prueba.

## Despliegue de cambios en Supabase
1. Aplicar migraciones: `supabase db push` (o pegarlas en orden en el SQL Editor). Los nombres de archivo coinciden con las versiones ya registradas en el proyecto.
2. Desplegar funciones: `supabase functions deploy ingestar-secop enviar-resumen` (incluyen `_shared/`).
3. La ingesta rellena sola los campos de cierre de procesos ya guardados (unos 3.000 por corrida).

## Retención (plan gratuito)
- La ingesta no guarda procesos que ya llegan cerrados y borra los que cierran al refrescarse.
- `limpiar_datos()` corre a diario (pg_cron `limpiar-procesos`, 3:30 UTC): borra procesos con cierre vencido hace más de 1 día, sin fecha y publicados hace más de 30 días, cerrados/adjudicados/con contratista, cualquier fila de más de 60 días, dedupe de más de 180 días e historial de pg_cron de más de 7 días.
- Tras borrados masivos, `vacuum (full, analyze) public.procesos;` devuelve el espacio en disco.
- Vercel: el proyecto no despliega solo al hacer push a `main` (el webhook de GitHub no está activo); se despliega desde el panel o con la CLI.
4. Revisar el correo de un usuario sin enviarlo: invocar `enviar-resumen` con `{"user_id": "...", "vista_previa": true}`.

## Variables (Vercel)
Ver `.env.example`. Secretos de Edge Functions: `RESEND_API_KEY`, opcional `EMAIL_FROM`, `APP_URL`.
