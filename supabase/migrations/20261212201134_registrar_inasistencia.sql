-- El registro no altera el pago ni el estado de la reserva.
ALTER TABLE public.reservas ADD COLUMN IF NOT EXISTS inasistencia_en timestamptz;
