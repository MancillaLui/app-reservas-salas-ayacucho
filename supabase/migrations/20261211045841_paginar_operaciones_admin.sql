-- Built transactionally by the migrator; bounded waits, no business-data changes.
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
CREATE INDEX pagos_pagina_admin ON public.pagos(creado_en DESC,id DESC);
CREATE INDEX pagos_estado_pagina_admin ON public.pagos(estado,creado_en DESC,id DESC);
CREATE INDEX pagos_reembolso_pagina_admin ON public.pagos(creado_en DESC,id DESC) WHERE reembolso_pendiente=true;
CREATE INDEX notificaciones_pagina_admin ON public.notificaciones(creada_en DESC,id DESC);
CREATE INDEX notificaciones_estado_pagina_admin ON public.notificaciones(estado,creada_en DESC,id DESC);
