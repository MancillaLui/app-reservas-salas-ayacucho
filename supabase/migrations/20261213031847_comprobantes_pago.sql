CREATE TABLE public.comprobantes_pago (
 pago_id uuid PRIMARY KEY REFERENCES public.pagos_manuales(pago_id) ON DELETE CASCADE,
 imagen bytea NOT NULL CHECK (octet_length(imagen) BETWEEN 1 AND 3145728)
);
ALTER TABLE public.comprobantes_pago ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.comprobantes_pago FROM PUBLIC;
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON public.comprobantes_pago FROM anon; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON public.comprobantes_pago FROM authenticated; END IF;
END $$;
