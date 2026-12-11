# Nexus Licitaciones

Alertas diarias por correo de procesos abiertos en SECOP II (Colombia).

- **Web:** Next.js 16 en Vercel (`licitaciones.nexuslottery.site`) — landing con datos reales, login por enlace mágico, panel de filtros con vista previa, planes, términos y política de datos.
- **Landing pública:** la RPC `explorar_publico(departamento, tipo)` (rol `anon`, solo columnas públicas de SECOP) alimenta las cifras, los ejemplos y la demo por región (`/api/explorar`, caché de 30 min en el CDN). Si la RPC falla, la página muestra su versión estática. Sus reglas de "abierto" copian las de `coincidencias_filtro`: si cambias unas, revisa las otras.
- **Datos:** Supabase (`licitaciones`) con RLS. Tablas: `perfiles`, `filtros`, `procesos`, `envios`, `estado_sistema`.
- **Motor:** Edge Functions en `supabase/functions`
  - `ingestar-secop`: trae procesos nuevos de datos.gov.co (dataset `p6dx-8zbt`) cada 2 h (pg_cron).
    Además, en cada corrida vuelve a pedir los procesos publicados en los últimos 30 días que aún reciben ofertas, porque SECOP sube muchos con días de retraso y con fecha de publicación anterior a la marca `ultima_fecha_ingesta`.
    Si el proceso más reciente tiene más de 48 h, envía un aviso por correo a los perfiles con `es_admin` (máximo uno al día, guardado en `estado_sistema.ultimo_aviso_fuente`).
  - `enviar-resumen`: cruza filtros y envía el resumen por Resend a las 7:00 a.m. Colombia.
    A las 2:00 p.m. (pg_cron `enviar-urgentes-tarde`, 19:00 UTC) se invoca con `{"solo_urgentes": true}`: solo envía lo que cierra en menos de 24 h y aún no se había enviado.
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
- Vercel: el repositorio está conectado; cada push o PR fusionado en `main` despliega a producción automáticamente.
4. Revisar el correo de un usuario sin enviarlo: invocar `enviar-resumen` con `{"user_id": "...", "vista_previa": true}`.

## Variables (Vercel)
Ver `.env.example`. Secretos de Edge Functions: `RESEND_API_KEY`, opcional `EMAIL_FROM`, `APP_URL`.
