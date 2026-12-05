-- Datos públicos para la landing (rol anon): cifras reales y una muestra de procesos abiertos.
-- Solo expone columnas públicas de SECOP II (nada de usuarios ni filtros).
-- "Abierto" = mismas reglas que coincidencias_filtro (cierre futuro, sin estado cerrado/adjudicado,
-- sin contratista) y además oculta contratación directa / régimen especial sin ofertas,
-- porque en la landing solo mostramos procesos a los que una empresa sí puede presentarse.
-- Si cambias las reglas de "abierto" en coincidencias_filtro, revisa también esta función.
create or replace function public.explorar_publico(
  p_departamento text default null,
  p_tipo text default null
)
 returns jsonb
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  with abiertos as materialized (
    select p.id_del_proceso, p.nombre, p.entidad, p.ciudad, p.departamento, p.precio_base,
           p.fecha_cierre, p.url, p.modalidad, p.tipo_contrato, p.creado_en
    from public.procesos p
    where (p.fecha_cierre > now()
           or (p.fecha_cierre is null and coalesce(p.fecha_publicacion, p.creado_en) > now() - interval '30 days'))
      and coalesce(p.estado_apertura, '') <> 'Cerrado'
      and not coalesce(concat_ws(' | ', p.estado, p.estado_resumen, p.fase)
            ~* '(adjudicad|celebrad|evaluaci[oóÓ]n|cancelad|desiert|terminad|suspendid|seleccionad)', false)
      and not coalesce(p.adjudicado, false)
      and p.id_contrato is null and p.proveedor is null and p.fecha_adjudicacion is null
      and not public.oculta_por_directa(p.modalidad)
      and not (case when p.modalidad ~* '(directa|r[eéÉ]gimen especial)' then public.parece_razon_social(p.nombre) else false end)
      and (nullif(p_departamento, '') is null or p.departamento = p_departamento)
      and (nullif(p_tipo, '') is null
           or p.tipo_contrato = p_tipo
           or (p_tipo = 'Otro' and (p.tipo_contrato is null or not (p.tipo_contrato = any(public.tipos_contrato_catalogo())))))
  ),
  fila as (
    select a.*, jsonb_build_object(
      'id', a.id_del_proceso, 'nombre', a.nombre, 'entidad', a.entidad, 'ciudad', a.ciudad,
      'departamento', a.departamento, 'monto', a.precio_base, 'cierre', a.fecha_cierre, 'url', a.url,
      'modalidad', a.modalidad, 'tipo', a.tipo_contrato) as j
    from abiertos a
  )
  select jsonb_build_object(
    'abiertos', (select count(*) from abiertos),
    -- Mediana y no suma: unos pocos contratos nacionales enormes (o mal digitados) distorsionan la suma
    'monto_mediano', (select percentile_cont(0.5) within group (order by precio_base) from abiertos where precio_base > 0),
    'nuevos_24h', (select count(*) from abiertos where creado_en > now() - interval '24 hours'),
    'cierran_7d', (select count(*) from abiertos where fecha_cierre <= now() + interval '7 days'),
    -- Muestra: los más recientes con cierre conocido y al menos 2 días por delante, en montos de
    -- empresa pequeña/mediana (10 millones a 2.000 millones COP) para que el ejemplo sea creíble
    'muestra', coalesce((select jsonb_agg(j order by creado_en desc, precio_base desc) from (
        select j, creado_en, precio_base from fila
        where fecha_cierre > now() + interval '2 days' and precio_base between 10000000 and 2000000000
        order by creado_en desc, precio_base desc limit 3) s), '[]'::jsonb),
    -- Los de mayor monto (en el mismo rango) que cierran en los próximos 7 días
    'cierran_semana', coalesce((select jsonb_agg(j order by precio_base desc) from (
        select j, precio_base from fila
        where fecha_cierre <= now() + interval '7 days' and precio_base between 10000000 and 2000000000
        order by precio_base desc limit 5) s), '[]'::jsonb),
    'actualizado', now()
  )
$function$;

revoke execute on function public.explorar_publico(text, text) from public;
grant execute on function public.explorar_publico(text, text) to anon, authenticated, service_role;
