-- Solo ajusta los identificadores conocidos del catálogo de demostración.
-- La migración completa revierte si existen compromisos de la sala secundaria.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.reservas WHERE sala_id='10000000-0000-4000-8000-000000000002'
  AND fin>now() AND (estado IN ('CONFIRMADA','PROCESANDO') OR (estado='PENDIENTE' AND vence_en>now()))) THEN
  RAISE EXCEPTION 'Sala Huamanga tiene compromisos futuros. Resuélvelos antes de desactivarla; no se cancelaron reservas.';
 END IF;
 UPDATE public.salas SET nombre='Sala principal',precio_centimos=2000
 WHERE id='10000000-0000-4000-8000-000000000001';
 UPDATE public.salas SET activo=false WHERE id='10000000-0000-4000-8000-000000000002';
END $$;
