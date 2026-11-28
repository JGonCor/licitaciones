-- Límite de alertas por plan (lo que ya anuncia la página de planes):
--   prueba = 1, basico = 1, pro = 5. 'inactivo' conserva 1 para no bloquear el alta.
-- Espejo en TS: supabase/functions/_shared/filtros.ts -> limiteAlertas()
create or replace function public.limite_alertas(p_plan text)
 returns integer
 language sql
 immutable parallel safe
 set search_path to ''
as $function$
  select case p_plan when 'pro' then 5 else 1 end
$function$;

create or replace function public.validar_limite_alertas()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_plan text;
  v_limite integer;
  v_actuales integer;
begin
  -- Bloquea la fila del perfil para que dos inserciones simultáneas no superen el límite
  select plan into v_plan from public.perfiles where id = new.user_id for update;
  v_limite := public.limite_alertas(coalesce(v_plan, 'prueba'));
  select count(*) into v_actuales from public.filtros where user_id = new.user_id;
  if v_actuales >= v_limite then
    raise exception 'Tu plan permite hasta % alerta(s). Mejora tu plan para crear más.', v_limite
      using errcode = 'P0001';
  end if;
  return new;
end $function$;

revoke execute on function public.validar_limite_alertas() from public, anon, authenticated;

drop trigger if exists filtros_limite_plan on public.filtros;
create trigger filtros_limite_plan
  before insert on public.filtros
  for each row execute function public.validar_limite_alertas();
