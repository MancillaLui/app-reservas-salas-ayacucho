-- Invalidation is delivered only after commit, including changes made outside the API.
CREATE FUNCTION public.notificar_catalogo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('ensayaya_catalogo', TG_TABLE_NAME);
  RETURN NULL;
END $$;
CREATE TRIGGER salas_cache AFTER INSERT OR UPDATE OR DELETE ON public.salas
FOR EACH STATEMENT EXECUTE FUNCTION public.notificar_catalogo();
CREATE TRIGGER equipos_cache AFTER INSERT OR UPDATE OR DELETE ON public.equipos
FOR EACH STATEMENT EXECUTE FUNCTION public.notificar_catalogo();

CREATE TABLE public.operacion_worker (
  nombre text PRIMARY KEY, ultimo_inicio timestamptz NOT NULL,
  ultimo_exito timestamptz, ultimo_error text, tareas integer NOT NULL DEFAULT 0
);
ALTER TABLE public.operacion_worker ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON public.operacion_worker FROM anon; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON public.operacion_worker FROM authenticated; END IF;
END $$;
