# Trazabilidad vigente

La [entrevista al propietario](../entrega-integral/ENTREVISTA-PROPIETARIO.md) contrasta RF01–RF16 con la operación real y distingue cambios propuestos de funciones implementadas.

La [SDD](SDD.md) define RF01–RF16 y la [especificación previa](../entrega-integral/ESPECIFICACION.md) registra aceptación y secuencia de mejoras. Las siguientes evidencias son ejecutables; resultados y procedencia se consultan en [la matriz de entrega](../entrega-integral/MATRIZ.md).

| Requisitos | Implementación | Pruebas |
|---|---|---|
| RF01–RF04 | Catálogo, consultas SQL por conjunto, reserva de sala e importes | schemas/reglas, postgres, publico y negocio E2E |
| RF02, RF09 | bloqueos por recurso, exclusión GiST y pico compartido | postgres, alquileres y entrega.integration |
| RF05, RF08, RF11, RF12 | Reservas/Pagos, outbox, vencimiento y worker | postgres, entrega y negocio E2E |
| RF06, RF10 | Catálogo administrativo y bloqueos | postgres e interfaces |
| RF07 | consultas autorizadas por cursor y consumidores paginados | entrega, postgres e interfaz |
| RF13–RF14 | reprogramación con historial y reportes SQL completos | postgres, evolucion, reportes.unit y E2E |
| RF15–RF16 | módulo Alquileres y flujo manual | alquileres.integration, alquileres.browser y negocio E2E |
| TTL, single-flight e invalidación | Cache y LISTEN/NOTIFY con triggers | cache.unit y entrega.integration |
| Aislamiento arquitectónico | contratos puros y composición | arquitectura.unit |
| Recuperación | dump/restore en contenedor efímero | db:restore:test, cantidades y fingerprints |
| Rendimiento | dataset reproducible y perfiles k6 | load:local, entorno y umbrales por ejecución |

Los fixtures privados de interfaz se distinguen de E2E con Supabase local real. El test de dos instancias usa servicios independientes sobre la misma base; el ensayo de backup usa otro contenedor. Ninguna de estas pruebas equivale a observación mensual del alojamiento público.
