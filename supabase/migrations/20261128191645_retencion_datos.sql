-- Retención de datos para el plan gratuito de Supabase (500 MB).
-- Antes: solo se borraban procesos con más de 60 días en la base, estuvieran abiertos o no.
-- Ahora: se borra lo que ya no puede generar una alerta. Mismas reglas que coincidencias_filtro.
create or replace function public.limpiar_datos()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_cerrados bigint;
  v_viejos bigint;
  v_envios bigint;
  v_cron bigint := 0;
begin
  -- 1. Procesos que ya no reciben ofertas (1 día de margen tras el cierre)
  delete from public.procesos p
   where p.fecha_cierre < now() - interval '1 day'
      or (p.fecha_cierre is null and coalesce(p.fecha_publicacion, p.creado_en) < now() - interval '30 days')
      or p.estado_apertura in ('Cerrado', 'No disponible')
      or coalesce(concat_ws(' | ', p.estado, p.estado_resumen, p.fase)
           ~* '(adjudicad|celebrad|evaluaci[oóÓ]n|cancelad|desiert|terminad|suspendid|seleccionad)', false)
      or coalesce(p.adjudicado, false)
      or p.id_contrato is not null or p.proveedor is not null or p.fecha_adjudicacion is not null;
  get diagnostics v_cerrados = row_count;

  -- 2. Tope de seguridad: nada con más de 60 días en la base
  delete from public.procesos where creado_en < now() - interval '60 days';
  get diagnostics v_viejos = row_count;

  -- 3. Registro de dedupe: 180 días bastan (los procesos cierran mucho antes)
  delete from public.envios_procesos where enviado_en < now() - interval '180 days';
  get diagnostics v_envios = row_count;

  -- 4. Historial de pg_cron: crece con cada ejecución (cada 2 h) y nadie lo consulta
  if to_regclass('cron.job_run_details') is not null then
    execute 'delete from cron.job_run_details where end_time < now() - interval ''7 days''';
    get diagnostics v_cron = row_count;
  end if;

  return jsonb_build_object('procesos_cerrados', v_cerrados, 'procesos_viejos', v_viejos,
                            'envios_procesos', v_envios, 'cron_historial', v_cron);
end $function$;

revoke execute on function public.limpiar_datos() from public, anon, authenticated;

-- Reemplaza el job diario 'limpiar-procesos' (3:30 a. m. UTC = 10:30 p. m. Bogotá)
do $$
begin
  if exists (select 1 from cron.job where jobname = 'limpiar-procesos') then
    perform cron.unschedule('limpiar-procesos');
  end if;
  perform cron.schedule('limpiar-procesos', '30 3 * * *', 'select public.limpiar_datos()');
end $$;
