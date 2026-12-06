# Arquitectura vigente de EnsayaYa

## Contexto y alcance

Un local de ensayo en Ayacucho gestiona reservas de sala y alquileres externos independientes. CLIENTE consulta y opera sus pedidos. ADMIN configura catálogo, bloqueos, reportes, pagos manuales de alquiler y conciliación simulada de salas. Pagos y mensajes de sala son simulados. Supabase gestiona identidad y PostgreSQL.

## Alto nivel

Monolito modular con cinco módulos: Usuarios, Catálogo, Reservas, Pagos y Alquileres. Next.js sirve React y la API REST. Un worker procesa expiración y mensajería simulada; puede ejecutarse una vez por invocación. Se preserva una sola base relacional por consistencia del inventario compartido.

```mermaid
flowchart LR
  U[Cliente / ADMIN] --> Web[React / Next.js]
  Web --> Auth[Supabase Auth]
  Web --> API[API REST autorizada]
  API --> Auth
  API --> DB[(PostgreSQL)]
  W[Worker periódico] --> DB
  CDN[CDN de assets del mismo build] --> Web
```

## Bajo nivel y decisiones

Dominio y aplicación dependen de contratos, sin imports de Next.js, pg ni SDK de Supabase. Los adaptadores implementan persistencia, identidad y proveedores simulados. Composición inyecta dependencias. Las pruebas estáticas comprueban estos límites. Presentación valida entradas Zod; servicios aplican reglas; repositorios coordinan SQL.

Las mutaciones adquieren bloqueos asesores por `equipo:<uuid>` y `sala:<uuid>`, deduplicados y ordenados. Después bloquean la fila del pedido cuando corresponde. Las asociaciones de sala/equipos de una reserva no cambian en reprogramación. Exclusión GiST impide superponer asignaciones activas de la misma sala. La disponibilidad de equipos considera el pico simultáneo de reservas históricas y alquileres. Entregas atrasadas conservan sus unidades hasta devolución real registrada.

Expiración solo libera recursos, usa filas `FOR UPDATE SKIP LOCKED` y no espera pedidos en procesamiento. Las consultas muestran vencimientos lógicos aunque el scheduler se retrase. Las lecturas de disponibilidad usan una instantánea SQL sin caché ni bloqueo global. Mantener el protocolo de recursos en toda nueva vía de asignación es una condición de integridad.

## Datos, consultas y caché

Tablas: perfiles, salas, equipos, reservas, reserva_equipos, reserva_historial, pagos, notificaciones, alquileres, alquiler_items, alquiler_historial, operacion_worker y schema_migrations. La vista ocupaciones_equipos unifica inventario histórico y externo. Importes enteros en céntimos, timestamps con zona e intervalos [inicio,fin).

Reservas y alquileres exponen páginas por cursor y filtros en servidor; el detalle agrega historial. Catálogo en memoria: TTL 30 s y una promesa por generación. Triggers notifican cambios después de commit, y conexiones LISTEN invalidan los procesos conectados. Desconexiones invalidan y reintentan; TTL limita eventos perdidos. Disponibilidad y asignación final nunca confían en caché.

Índices existentes y planes con 100.000 reservas se registran en el reporte de carga. No se agregan índices sin medición. Pool de aplicación: máximo diez conexiones, una dedicada a LISTEN cuando está habilitado y límite de cien esperas. Más instancias deben respetar el presupuesto total de conexiones del proveedor.

## Seguridad, recuperación y límites

Auth verifica el token y el rol procede de perfiles. La API aplica propiedad y rol antes de devolver datos, incluso al paginar. RLS y revocaciones bloquean tablas a roles de navegador. La conexión privilegiada de servidor exige mantener estas comprobaciones. TLS de operación verifica certificados.

Migraciones con checksum, exclusión de migradores y transacción por archivo. La publicación prepara backup cifrado antes de migrar; una restauración de datos sintéticos compara cantidades y hashes. Esto no acredita recuperación de producción ni SLA mensual. El inventario agregado requiere el protocolo de repositorio además de las restricciones SQL.

Fuentes de aceptación: [especificación](../entrega-integral/ESPECIFICACION.md), [operación](../entrega-integral/OPERACION.md) y [evidencias](../entrega-integral/MATRIZ.md). Las versiones y cifras del Sprint 2 son históricas.
