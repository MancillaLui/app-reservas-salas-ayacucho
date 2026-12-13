# 8. Base de datos y seguridad

[Índice](../README.md) · [Arquitectura](06-arquitectura.md) · [Migraciones SQL](../../supabase/migrations)

## Relaciones principales

```mermaid
erDiagram
  PERFILES ||--o{ RESERVAS : solicita
  SALAS ||--o{ RESERVAS : recibe
  RESERVAS ||--o{ RESERVA_HISTORIAL : registra
  RESERVAS ||--o{ RESERVA_EQUIPOS : conserva
  EQUIPOS ||--o{ RESERVA_EQUIPOS : participa
  RESERVAS ||--o| PAGOS : tiene
  PAGOS ||--o| PAGOS_MANUALES : detalla
  PAGOS_MANUALES ||--o| COMPROBANTES_PAGO : adjunta
  RESERVAS ||--o{ NOTIFICACIONES : genera
  PERFILES ||--o{ ALQUILERES : pide
  ALQUILERES ||--|{ ALQUILER_ITEMS : incluye
  EQUIPOS ||--o{ ALQUILER_ITEMS : aporta
  ALQUILERES ||--o{ ALQUILER_HISTORIAL : registra
```

Vista lógica simplificada. Las reservas también representan bloqueos administrativos. Los equipos asociados a reservas previas conservan su historial. Los nuevos alquileres externos utilizan sus propias líneas, cantidades y tarifas por evento.

## Restricciones e índices

| Riesgo | Control de persistencia |
| --- | --- |
| Dos grupos solicitan la misma sala | Una exclusión GiST protege intervalos activos. Se admite un turno que empieza al finalizar el anterior. |
| Reintento tras una interrupción | El reporte comprueba identidad, referencia y clave de reintento. Una operación incompatible se rechaza. |
| Consultas crecientes | Los índices de cliente y creación, pendientes por vencimiento e historial por reserva acompañan la paginación y el procesamiento de tareas. |
| Exposición accidental de imágenes | Una tabla separada permite un adjunto por pago manual. La lectura requiere rol administrativo en el servidor. |
| Confirmación sin aviso | La intención de notificación se conserva junto con la confirmación y se procesa posteriormente. |

Consulta los [planes SQL](../../tests/performance) y la [migración de adjuntos](../../supabase/migrations/20261213031847_comprobantes_pago.sql).

## Configuración por entorno

| Variables de la plantilla | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Conexión pública a Auth. Nunca usar una clave de servicio con este prefijo. |
| `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_CA_FILE` | Conexión privada del servidor. Para Supabase de operación se verifica TLS con el certificado configurado. |
| `DATABASE_POOL_MAX`, `DATABASE_POOL_MAX_WAITING` | Acotar conexiones y esperas por instancia. |
| `TEST_DATABASE_URL`, `TEST_DATABASE_SSL` | Base desechable de pruebas, separada de operación. |
| `PAGOS_MODO`, `YAPE_TELEFONO`, `YAPE_TITULAR`, `PAGO_REVISION_MINUTOS` | Elegir simulación o revisión manual. El cliente ve el destino configurado cuando corresponde. |
| `DEMO_ESCENARIOS`, `NEXT_PUBLIC_DEMO_ESCENARIOS` | Mantener desactivados en producción. |

## Acceso y privacidad

Supabase Auth identifica la sesión. El servidor resuelve el perfil y verifica propiedad o rol en cada operación. Ocultar un botón no sustituye la autorización. En los comprobantes se combinan seguridad por fila, revocación de permisos directos y respuesta sin caché. La [guía de pagos](../entrega-integral/PAGOS-MANUALES.md) explica la retención.

## Cambios de esquema y recuperación

El [ejecutor de migraciones](../../scripts/base-datos/migrate.ts) usa un bloqueo de PostgreSQL, ordena los archivos y registra sus sumas de comprobación. Mantén intactas las migraciones aplicadas y agrega una nueva para cada cambio. En una base nueva de desarrollo, ejecuta `npm run db:migrate` y después `npm run db:seed`. Verifica el destino antes de escribir.

Para una publicación, revisa el [procedimiento de operación](../entrega-integral/OPERACION.md) y la [reversión](../entrega-integral/REVERSION.md). Ensaya la recuperación con `npm run db:restore:test` en un entorno aislado. Una restauración de las tablas públicas no acredita la recuperación del servicio administrado de identidad. Mantén respaldos, contraseñas e imágenes privadas fuera de Git.
