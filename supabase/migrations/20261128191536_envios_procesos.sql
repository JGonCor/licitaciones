-- Registro de qué proceso se envió a qué alerta. Evita reenviar el mismo proceso
-- al mismo usuario para la misma alerta (dedupe por alerta + id_del_proceso).
-- Sin FK a procesos: esa tabla se limpia a los 60 días y el registro debe sobrevivir.
create table if not exists public.envios_procesos (
  filtro_id uuid not null references public.filtros(id) on delete cascade,
  id_del_proceso text not null,
  user_id uuid not null references public.perfiles(id) on delete cascade,
  envio_id bigint references public.envios(id) on delete set null,
  enviado_en timestamptz not null default now(),
  primary key (filtro_id, id_del_proceso)
);

create index if not exists envios_procesos_user_idx on public.envios_procesos (user_id, enviado_en desc);
create index if not exists envios_procesos_envio_idx on public.envios_procesos (envio_id);

alter table public.envios_procesos enable row level security;

drop policy if exists "ver mis envios de procesos" on public.envios_procesos;
create policy "ver mis envios de procesos" on public.envios_procesos
  for select to authenticated
  using ((select auth.uid()) = user_id);
-- Solo el service role (función enviar-resumen) escribe en esta tabla.
