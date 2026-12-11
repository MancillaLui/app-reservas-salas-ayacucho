SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
ALTER TABLE public.pagos ADD COLUMN origen text NOT NULL DEFAULT 'SIMULADO' CHECK(origen IN ('SIMULADO','MANUAL'));
ALTER TABLE public.pagos DROP CONSTRAINT pagos_estado_check;
ALTER TABLE public.pagos ADD CONSTRAINT pagos_estado_check CHECK(estado IN ('PROCESANDO','APROBADO','RECHAZADO','INCIERTO','EN_REVISION'));
CREATE TABLE public.pagos_manuales (
 pago_id uuid PRIMARY KEY REFERENCES public.pagos(id),
 metodo text NOT NULL DEFAULT 'YAPE' CHECK(metodo='YAPE'),
 referencia_declarada text NOT NULL CHECK(length(referencia_declarada) BETWEEN 6 AND 80),
 operado_en timestamptz NOT NULL,
 nombre_pagador text NOT NULL CHECK(length(nombre_pagador) BETWEEN 2 AND 100),
 destino_telefono text NOT NULL CHECK(destino_telefono ~ '^9[0-9]{8}$'),
 destino_titular text NOT NULL,
 reportado_en timestamptz NOT NULL DEFAULT now(),
 revision_hasta timestamptz NOT NULL,
 revisado_en timestamptz,
 revisado_por uuid REFERENCES public.perfiles(id),
 motivo_revision text,
 CHECK(revision_hasta>reportado_en),
 CHECK((revisado_en IS NULL AND revisado_por IS NULL AND motivo_revision IS NULL) OR (revisado_en IS NOT NULL AND revisado_por IS NOT NULL AND length(motivo_revision) BETWEEN 3 AND 300))
);
CREATE UNIQUE INDEX pagos_manuales_operacion ON public.pagos_manuales(destino_telefono,referencia_declarada,((operado_en AT TIME ZONE 'America/Lima')::date));
ALTER TABLE public.pagos_manuales ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON public.pagos_manuales FROM anon; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON public.pagos_manuales FROM authenticated; END IF;
END $$;
