-- Índices aditivos: no cambian datos, permisos ni el contrato de paginación.
-- El migrador aplica cada archivo en una transacción: no usar CONCURRENTLY.
-- Acotar esperas por escrituras activas para cancelar y reintentar sin bloquear
-- indefinidamente la operación. El workflow realiza backup antes de migrar.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE INDEX reservas_pagina_admin
  ON public.reservas (creada_en DESC, id DESC) WHERE tipo = 'RESERVA';

-- La agenda filtra por fin > fecha (incluye ensayos que cruzan medianoche).
-- Evitar recorrer todo el histórico antes de ordenar los próximos ensayos.
CREATE INDEX reservas_agenda_fin
  ON public.reservas (fin, inicio, id) WHERE tipo = 'RESERVA';

CREATE INDEX alquileres_pagina_admin
  ON public.alquileres (creada_en DESC, id DESC);
