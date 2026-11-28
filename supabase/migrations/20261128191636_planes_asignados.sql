-- Planes asignados manualmente por correo (cortesías, sin pasar por Wompi).
-- Si el usuario ya existe, se aplica de inmediato; si no, crear_perfil lo aplica al registrarse.
-- Idempotente: se puede correr varias veces sin duplicar.
create table if not exists public.planes_asignados (
  email text primary key check (email = lower(email)),
  plan text not null check (plan in ('basico', 'pro')),
  plan_hasta timestamptz not null,
  nota text,
  creado_en timestamptz not null default now()
);
-- Sin políticas: solo el service role / migraciones leen y escriben.
alter table public.planes_asignados enable row level security;

-- Plan más alto ('pro'). Sin vencimiento: la app compara plan_hasta con la fecha actual,
-- así que se usa la fecha máxima práctica (NULL o 'infinity' la app los lee como vencido).
insert into public.planes_asignados (email, plan, plan_hasta, nota)
values ('jose93022039@gmail.com', 'pro', '9999-12-31 23:59:59+00', 'Plan máximo asignado manualmente, sin vencimiento')
on conflict (email) do update
  set plan = excluded.plan, plan_hasta = excluded.plan_hasta, nota = excluded.nota;

-- Aplicar a perfiles existentes
update public.perfiles p
   set plan = a.plan, plan_hasta = a.plan_hasta, activo = true
  from public.planes_asignados a
 where lower(p.email) = a.email
   and (p.plan, p.plan_hasta, p.activo) is distinct from (a.plan, a.plan_hasta, true);

-- Aplicar al registrarse
create or replace function public.crear_perfil()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  insert into public.perfiles(id, email) values (new.id, new.email) on conflict do nothing;
  update public.perfiles p
     set plan = a.plan, plan_hasta = a.plan_hasta, activo = true
    from public.planes_asignados a
   where p.id = new.id and a.email = lower(new.email);
  insert into public.filtros(user_id) values (new.id);
  return new;
end $function$;
