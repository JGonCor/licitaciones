-- Filtro de alertas v2. La misma lógica vive en supabase/functions/_shared/filtros.ts
-- (evaluarProceso / motivoCierre: enviar-resumen la usa como segunda verificación y las pruebas la cubren).
-- Si cambias una regla aquí, cámbiala allá también.
-- Validado contra la base real en una transacción revertida: alerta de 20 frases sobre 45k procesos en ~0,8 s.

-- Convierte una palabra clave o frase en una expresión regular de frase completa:
-- "Página Web" -> \mpagina[^[:alnum:]]+web\M
create or replace function public.patron_frase(p text)
 returns text
 language sql
 immutable parallel safe
 set search_path to ''
as $function$
  select case when cardinality(t) = 0 then null
              else '\m' || array_to_string(t, '[^[:alnum:]]+') || '\M' end
  from (select array(select x from regexp_split_to_table(public.normalizar(p), '[^[:alnum:]]+') x where x <> '') as t) s
$function$;

-- Prefiltro barato para la frase: "Página Web" -> %pagina%web%  (condición necesaria del regex)
create or replace function public.patron_like(p text)
 returns text
 language sql
 immutable parallel safe
 set search_path to ''
as $function$
  select case when cardinality(t) = 0 then null else '%' || array_to_string(t, '%') || '%' end
  from (select array(select x from regexp_split_to_table(public.normalizar(p), '[^[:alnum:]]+') x where x <> '') as t) s
$function$;

-- Variantes que oculta la casilla "Ocultar contratación directa":
-- "Contratación directa", "Contratación Directa (con ofertas)" y
-- "Contratación régimen especial" (sin ofertas: en la práctica es contratación directa).
create or replace function public.oculta_por_directa(p_modalidad text)
 returns boolean
 language sql
 immutable parallel safe
 set search_path to ''
as $function$
  -- Regex sin tildes/mayúsculas en vez de normalizar(): unaccent por fila es lento
  select coalesce(p_modalidad ~* '^\s*contrataci[oóÓ]n directa'
               or p_modalidad ~* '^\s*contrataci[oóÓ]n r[eéÉ]gimen especial\s*$', false)
$function$;

-- ¿El nombre del procedimiento es una razón social? (termina en SAS, S.A.S., S.A., LTDA, E.U.)
create or replace function public.parece_razon_social(p_nombre text)
 returns boolean
 language sql
 immutable parallel safe
 set search_path to ''
as $function$
  -- ~* (sin mayúsculas) sobre los últimos 24 caracteres: los sufijos no llevan tildes y
  -- recortar evita que el regex recorra nombres largos (5 s -> <0,5 s en 45k filas)
  select coalesce(right(p_nombre, 24)
    ~* '(^|[^[:alnum:]])(s\.?\s?a\.?\s?s|s\.?\s?a|ltda|e\.?\s?u)\.?(\s+(bic|e\.?\s?s\.?\s?p\.?))?\s*$', false)
$function$;

-- Tipos de contrato que el panel ofrece por nombre. "Otro" = cualquier valor fuera de esta lista
-- (incluye "Otro", "No Especificado", vacío, Comodato, Concesión, etc.).
create or replace function public.tipos_contrato_catalogo()
 returns text[]
 language sql
 immutable parallel safe
 set search_path to ''
as $function$
  select array['Prestación de servicios', 'Suministros', 'Compraventa', 'Obra', 'Decreto 092 de 2017', 'Consultoría',
               'Interventoría', 'Seguros', 'Arrendamiento de inmuebles', 'Arrendamiento de muebles', 'Servicios financieros']
$function$;

drop function if exists public.coincidencias_filtro(uuid, timestamptz, integer);
drop function if exists public.coincidencias_filtro(uuid, timestamptz, integer, timestamptz, boolean);

create function public.coincidencias_filtro(
  p_filtro uuid,
  p_desde timestamptz default null,
  p_limite integer default 50,
  p_ahora timestamptz default now(),
  p_excluir_enviados boolean default false
)
 returns setof public.procesos
 language sql
 stable
 set search_path to ''
as $function$
  -- Los patrones de frase se calculan una sola vez por alerta, no por fila.
  -- MATERIALIZED evita que se recalculen en cada fila del join (3,4 s -> 0,8 s en 45k filas).
  with f as materialized (
    select f.*,
      array(select x from unnest(f.palabras_clave) k, public.patron_frase(k) x where x is not null) as pat_incluir,
      array(select x from unnest(f.palabras_excluidas) k, public.patron_frase(k) x where x is not null) as pat_excluir,
      array(select x from unnest(f.palabras_clave) k, public.patron_like(k) x where x is not null) as like_incluir,
      array(select x from unnest(f.palabras_excluidas) k, public.patron_like(k) x where x is not null) as like_excluir
    from public.filtros f where f.id = p_filtro
  )
  select p.* from public.procesos p, f
  where (p_desde is null or p.creado_en > p_desde)
    and (f.monto_min is null or p.precio_base >= f.monto_min)
    and (f.monto_max is null or p.precio_base <= f.monto_max)
    and (cardinality(f.departamentos) = 0 or p.departamento = any(f.departamentos))
    and (cardinality(f.municipios) = 0 or p.ciudad = any(f.municipios))
    and (cardinality(f.tipos_contrato) = 0
         or p.tipo_contrato = any(f.tipos_contrato)
         or ('Otro' = any(f.tipos_contrato)
             and (p.tipo_contrato is null or not (p.tipo_contrato = any(public.tipos_contrato_catalogo())))))
    and (cardinality(f.modalidades) = 0 or p.modalidad = any(f.modalidades))
    and (not f.excluir_directa or not public.oculta_por_directa(p.modalidad))
    -- Palabras clave: si hay alguna escrita, al menos una frase debe aparecer completa
    -- El LIKE es un prefiltro equivalente: si el regex de una frase coincide, su LIKE también
    and (cardinality(f.palabras_clave) = 0
         or (coalesce(p.texto_norm, '') like any(f.like_incluir) and coalesce(p.texto_norm, '') ~ any(f.pat_incluir)))
    and not (coalesce(p.texto_norm, '') like any(f.like_excluir) and coalesce(p.texto_norm, '') ~ any(f.pat_excluir))
    -- ¿Sigue recibiendo ofertas en p_ahora? (escrito en línea: como función por fila era 20x más lento)
    -- 1. Fecha de cierre real. Sin fecha: se incluye (se marca en el correo) si es reciente.
    and (p.fecha_cierre > p_ahora
         or (p.fecha_cierre is null and coalesce(p.fecha_publicacion, p.creado_en) > p_ahora - interval '30 days'))
    -- 2. Estados que ya no reciben ofertas (regex sin mayúsculas, con y sin tilde)
    and coalesce(p.estado_apertura, '') <> 'Cerrado'
    and not coalesce(concat_ws(' | ', p.estado, p.estado_resumen, p.fase)
          ~* '(adjudicad|celebrad|evaluaci[oóÓ]n|cancelad|desiert|terminad|suspendid|seleccionad)', false)
    -- 3. Ya tiene contratista
    and not coalesce(p.adjudicado, false)
    and p.id_contrato is null and p.proveedor is null and p.fecha_adjudicacion is null
    -- 4. Heurística: el título es la razón social del contratista en directa / régimen especial
    and not (case when p.modalidad ~* '(directa|r[eéÉ]gimen especial)' then public.parece_razon_social(p.nombre) else false end)
    and (not p_excluir_enviados or not exists (
          select 1 from public.envios_procesos e where e.filtro_id = f.id and e.id_del_proceso = p.id_del_proceso))
  order by p.fecha_cierre asc nulls last, p.precio_base desc nulls last
  limit p_limite
$function$;

revoke execute on function public.coincidencias_filtro(uuid, timestamptz, integer, timestamptz, boolean) from public, anon;
grant execute on function public.coincidencias_filtro(uuid, timestamptz, integer, timestamptz, boolean) to authenticated, service_role;
