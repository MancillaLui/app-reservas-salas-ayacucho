ALTER TABLE public.equipos ADD COLUMN precio_evento_centimos integer CHECK(precio_evento_centimos BETWEEN 1 AND 10000000);
ALTER TABLE public.equipos ADD COLUMN alquiler_habilitado boolean NOT NULL DEFAULT false;
ALTER TABLE public.equipos ADD CONSTRAINT tarifa_alquiler_configurada CHECK(NOT alquiler_habilitado OR precio_evento_centimos IS NOT NULL);
CREATE TABLE public.alquileres (
 id uuid PRIMARY KEY, cliente_id uuid NOT NULL REFERENCES public.perfiles(id),
 retiro timestamptz NOT NULL, devolucion timestamptz NOT NULL,
 estado text NOT NULL DEFAULT 'SOLICITADO' CHECK(estado IN ('SOLICITADO','APROBADO','ENTREGADO','DEVUELTO','RECHAZADO','CANCELADO')),
 total_centimos integer NOT NULL CHECK(total_centimos>0),
 pago_registrado boolean NOT NULL DEFAULT false, reembolso_pendiente boolean NOT NULL DEFAULT false,
 entregado_en timestamptz, devuelto_en timestamptz, creada_en timestamptz NOT NULL DEFAULT now(),
 CHECK(devolucion>retiro AND devolucion-retiro<=interval '24 hours')
);
CREATE TABLE public.alquiler_items (
 alquiler_id uuid NOT NULL REFERENCES public.alquileres(id), equipo_id uuid NOT NULL REFERENCES public.equipos(id),
 cantidad integer NOT NULL CHECK(cantidad BETWEEN 1 AND 1000), precio_evento_centimos integer NOT NULL CHECK(precio_evento_centimos>0),
 PRIMARY KEY(alquiler_id,equipo_id)
);
CREATE TABLE public.alquiler_historial (
 id uuid PRIMARY KEY, alquiler_id uuid NOT NULL REFERENCES public.alquileres(id), actor_id uuid NOT NULL REFERENCES public.perfiles(id),
 accion text NOT NULL, observaciones text NOT NULL CHECK(length(trim(observaciones)) BETWEEN 3 AND 300), creada_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX alquiler_cliente ON public.alquileres(cliente_id,creada_en DESC);
CREATE INDEX alquiler_estado_fechas ON public.alquileres(estado,retiro,devolucion);
CREATE INDEX alquiler_equipo ON public.alquiler_items(equipo_id);
CREATE INDEX alquiler_historia ON public.alquiler_historial(alquiler_id,creada_en,id);
ALTER TABLE public.alquileres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alquiler_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alquiler_historial ENABLE ROW LEVEL SECURITY;
-- Las entregas vencidas conservan el inventario sin un fin automático.
CREATE VIEW public.ocupaciones_equipos AS
 SELECT re.equipo_id,re.cantidad,r.inicio,r.fin,r.id AS reserva_id,NULL::uuid AS alquiler_id
 FROM public.reserva_equipos re JOIN public.reservas r ON r.id=re.reserva_id
 WHERE r.estado IN ('PENDIENTE','PROCESANDO','CONFIRMADA') AND (r.estado<>'PENDIENTE' OR r.vence_en>now())
 UNION ALL
 SELECT i.equipo_id,i.cantidad,least(a.retiro,coalesce(a.entregado_en,a.retiro)),
 CASE WHEN a.estado='ENTREGADO' AND a.devolucion<=now() THEN 'infinity'::timestamptz ELSE a.devolucion END,
 NULL::uuid,a.id FROM public.alquiler_items i JOIN public.alquileres a ON a.id=i.alquiler_id
 WHERE a.estado IN ('APROBADO','ENTREGADO');
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  REVOKE ALL ON public.alquileres,public.alquiler_items,public.alquiler_historial,public.ocupaciones_equipos FROM anon;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  REVOKE ALL ON public.alquileres,public.alquiler_items,public.alquiler_historial,public.ocupaciones_equipos FROM authenticated;
 END IF;
END $$;
