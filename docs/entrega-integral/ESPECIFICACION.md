# Especificación de la entrega integral

Estado inicial: revisión local con cambios anteriores sin publicar. Esta especificación precede a las mejoras de esta entrega; no atribuye SDD retroactivamente al Sprint 2.

## Aceptación

1. Los comandos de validación terminan con código significativo y cierran exclusivamente sus procesos temporales. Playwright espera la API exacta.
2. Lecturas sin bloqueo global. Asignaciones coordinadas por sala/equipo en orden determinista, con exclusión GiST y transacciones. Dos instancias no sobreasignan ni duplican pagos.
3. Reservas y alquileres ofrecen filtros y páginas `{items,nextCursor}`, 25 registros por defecto y máximo 100. Los detalles mantienen historial y equipos; los listados no cargan historiales completos.
4. Catálogo: TTL de 30 s, una carga concurrente por generación e invalidación entre procesos mediante NOTIFY; reconexión y TTL recuperan eventos perdidos. Disponibilidad no se cachea.
5. E2E con Supabase local usa Auth, API y PostgreSQL reales de pruebas. Los fixtures de interfaz se identifican por separado. Nunca se usa producción para carga, reset o restauración.
6. Rendimiento: dataset sintético reproducible (100.000 reservas, 10.000 alquileres, 20 salas, 100 instrumentos, 200 perfiles). Carga estable 20/50 VUs durante 10 min; p95 <3 s y errores inesperados <1 %. Conflictos esperados separados. Estrés 2.000 VUs sin atribuir capacidad satisfactoria si falla.
7. Operación: worker de una ejecución con timeout, exclusión de runners y heartbeat. CI valida antes del despliegue. Assets CDN proceden del mismo build. No hay gastos ni promesas de SLA en planes gratuitos.
8. Evidencias identifican fecha, SHA, árbol de trabajo, entorno, comandos y resultados reales. Restauración y migraciones se ensayan en bases desechables. Usuarios y exposición oral quedan pendientes hasta observarlos.

## Contratos

Listados GET reservas/admin/reservas/alquileres/admin/alquileres: `limit` (1–100, defecto 25), `cursor` opaco, `estado`, `desde`, `hasta`; reservas admite `salaId`. Fechas inclusivas en Lima. Orden estable descendente por fecha de creación e identificador. Cursor inválido y filtros desconocidos responden 400. Autorización se aplica antes de paginar. Respuesta `{items,nextCursor}`; cursor null al terminar.

Se preservan importes enteros en céntimos, intervalos [inicio,fin), reprogramación sin segundo pago, compatibilidad de reservas históricas con extras y alquiler externo independiente. Pagos y mensajes siguen simulados; alquiler registra pago manual.

## Secuencia

Especificación → estabilidad → coordinación/caché → contratos/UI → pruebas/CI → carga/recuperación → despliegue → documentación/presentación. Cada resultado se verifica antes de declararlo aprobado. Cambios de esquema son migraciones nuevas; ninguna credencial ni dump de operación se versiona.
