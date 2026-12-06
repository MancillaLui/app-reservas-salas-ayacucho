CREATE TABLE public.reserva_historial (
  id uuid PRIMARY KEY,
  reserva_id uuid NOT NULL REFERENCES public.reservas(id),
  actor_id uuid NOT NULL REFERENCES public.perfiles(id),
  inicio_anterior timestamptz NOT NULL,
  fin_anterior timestamptz NOT NULL,
  inicio_nuevo timestamptz NOT NULL,
  fin_nuevo timestamptz NOT NULL,
  motivo text NOT NULL CHECK(length(trim(motivo)) BETWEEN 3 AND 300),
  creada_en timestamptz NOT NULL DEFAULT now(),
  CHECK(fin_nuevo > inicio_nuevo),
  CHECK(fin_nuevo-inicio_nuevo = fin_anterior-inicio_anterior)
);
CREATE INDEX reserva_historial_reserva ON public.reserva_historial(reserva_id,creada_en,id);
ALTER TABLE public.reserva_historial ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
    REVOKE ALL ON public.reserva_historial FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
    REVOKE ALL ON public.reserva_historial FROM authenticated;
  END IF;
END $$;
