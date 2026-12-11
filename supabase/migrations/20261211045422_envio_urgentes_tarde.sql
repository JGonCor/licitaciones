-- Envío de la tarde: 2:00 p.m. Colombia (19:00 UTC), solo procesos que cierran en menos de 24 h y aún no se enviaron
select cron.schedule(
  'enviar-urgentes-tarde',
  '0 19 * * *',
  $$select public.invocar_funcion('enviar-resumen', '{"solo_urgentes": true}'::jsonb)$$
);
