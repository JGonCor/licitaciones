-- Campos de SECOP necesarios para saber si un proceso sigue abierto de verdad.
-- Fuente: dataset p6dx-8zbt (datos.gov.co)
--   fecha_cierre       <- fecha_de_recepcion_de (hora Colombia, sin zona)
--   estado_apertura    <- estado_de_apertura_del_proceso ('Abierto' / 'Cerrado')
--   adjudicado         <- adjudicado ('Si' / 'No')
--   id_contrato        <- id_contrato
--   proveedor          <- nombre_del_proveedor
--   fecha_adjudicacion <- fecha_adjudicacion
--   referencia         <- referencia_del_proceso
alter table public.procesos
  add column if not exists fecha_cierre timestamptz,
  add column if not exists estado_apertura text,
  add column if not exists adjudicado boolean,
  add column if not exists id_contrato text,
  add column if not exists proveedor text,
  add column if not exists fecha_adjudicacion timestamptz,
  add column if not exists referencia text;

create index if not exists procesos_cierre_idx on public.procesos (fecha_cierre);
-- Para la pasada de refresco de la ingesta (filas aún sin los campos nuevos)
create index if not exists procesos_sin_refrescar_idx on public.procesos (creado_en desc) where estado_apertura is null;

-- Las palabras clave se buscan solo en nombre + descripción (antes incluía la entidad).
create or replace function public.procesos_normalizar()
 returns trigger
 language plpgsql
 set search_path to ''
as $function$
begin
  new.texto_norm := public.normalizar(coalesce(new.nombre, '') || ' ' || coalesce(new.descripcion, ''));
  return new;
end $function$;

update public.procesos
   set texto_norm = public.normalizar(coalesce(nombre, '') || ' ' || coalesce(descripcion, ''))
 where texto_norm is distinct from public.normalizar(coalesce(nombre, '') || ' ' || coalesce(descripcion, ''));
