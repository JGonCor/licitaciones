-- Último aviso de plan enviado (fin de prueba o vencimiento), para no repetirlo.
-- Formato: "<tipo>:<fecha límite>", p. ej. "prueba-vencida:2026-12-24"
alter table public.perfiles add column if not exists aviso_plan_clave text;
