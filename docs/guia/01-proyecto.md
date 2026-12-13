# 1. Proyecto actual

[Índice de documentación](../README.md) · [Siguiente: pruebas](02-pruebas.md)

## Qué hace EnsayaYa

Salas de ensayo Joe gestiona turnos y alquileres externos independientes. El objetivo es evitar cruces en la agenda y distinguir importes declarados de cobros verificados. CLIENTE opera sus reservas y solicitudes; ADMIN configura recursos y gestiona la operación.

- Sala inicial a S/20 por hora, con duración real: 90 minutos son S/30. ADMIN puede agregar salas.
- Alquiler por unidad/evento de hasta 24 horas. La tarifa debe estar configurada y habilitada antes de aparecer en el catálogo.
- Solicitar instrumentos no asigna stock; ADMIN aprueba, registra pago manual, entrega y devolución.
- Ensayos de al menos una hora, entre 06:00 y 22:00 de Lima. Para cancelar o mover un turno, el cliente necesita al menos dos horas de anticipación.
- La retención inicial dura diez minutos. En modo manual, el titular reporta Yape con una imagen opcional. El turno queda protegido hasta la revisión. En pruebas existe un modo simulado.
- Una inasistencia se registra después del ensayo sin penalización automática. La mensajería de prueba y el registro del pago externo no realizan operaciones bancarias.

## Decisiones y requisitos

| Pregunta | Requisitos | Evidencia |
| --- | --- | --- |
| ¿Pueden coincidir dos grupos en la sala? | RF01 a RF04 y RF08 | [Disponibilidad y restricciones](08-datos-seguridad.md) |
| ¿Quién confirma un ingreso y qué ocurre con un reintento? | RF05 y RF12, ampliados con Yape | [Revisión manual](../entrega-integral/PAGOS-MANUALES.md) |
| ¿Quién puede cambiar recursos y turnos? | RF06, RF07, RF10, RF11, RF13 y RF14 | [Historias de usuario](../arquitectura/01-analisis-de-sistema/02-historias-de-usuario.md) |
| ¿Cuándo vuelve a estar libre un equipo? | RF09, RF15 y RF16 | [Alquiler por evento](07-alquileres.md) |

## Dónde está cada parte

Rutas desde la raíz del repositorio:

| Carpeta o archivo | Responsabilidad | Qué abrir para explicarlo |
|---|---|---|
| [src/app](../../src/app) | Páginas y entrada HTTP de Next.js | Una página y el route handler de la API. |
| [src/cliente/presentacion](../../src/cliente/presentacion) | Interfaz React por tarea y rol | Reservas, alquileres, cliente y administración. |
| [src/cliente/estilos](../../src/cliente/estilos) | Tema, componentes y adaptación móvil | Estilos compartidos y de estudio. |
| [src/servidor/modulos](../../src/servidor/modulos) | Usuarios, Catálogo, Reservas, Pagos y Alquileres | Capas del módulo Reservas. |
| [src/servidor/infraestructura](../../src/servidor/infraestructura) | Persistencia, bloqueos, caché y worker | Ocupación, caché y sincronización. |
| [src/compartido](../../src/compartido) | Tipos, contratos y reglas compartidas | Tipos de reserva y alquiler. |
| [supabase/migrations](../../supabase/migrations) | Evolución del esquema PostgreSQL | Tablas, restricciones, índices y permisos. |
| [scripts](../../scripts) | Comandos de datos, pruebas, carga, operación y publicación | La carpeta relacionada con la demostración. |

## Recorrido de una solicitud

1. El navegador llama a la [API REST](../../src/app/api/v1/%5B...ruta%5D/route.ts).
2. Presentación valida la entrada con Zod y el servidor comprueba identidad/rol.
3. Un servicio de aplicación coordina el caso de uso.
4. Reglas y contratos delimitan el comportamiento; infraestructura implementa las consultas y transacciones.
5. El servidor devuelve código HTTP y JSON.

La [composición](../../src/servidor/composicion.ts) inyecta los repositorios y adaptadores. [Reservas](../../src/servidor/modulos/reservas) permite mostrar dominio, aplicación, infraestructura y presentación.

## Tecnologías y decisiones

| Tecnología o mecanismo | Uso |
|---|---|
| Next.js / React / TypeScript | Rutas, interfaz, servidor y tipos. |
| Supabase Auth / PostgreSQL | Identidad y datos persistentes. |
| Zod / OpenAPI / Swagger | Validación de entradas y documentación HTTP. |
| Monolito modular / Clean Architecture | Responsabilidades y límites de dependencias. |
| Repository / Adapter / inyección | Separación entre contratos e implementaciones. |
| Transacciones / exclusión GiST / bloqueos por recurso | Evitar cruces y coordinar inventario. |
| Caché en memoria, TTL 30 s, NOTIFY | Reutilizar catálogo y comunicar invalidaciones entre procesos. |
| Outbox / worker / idempotencia | Notificaciones diferidas y reintentos de pago sin duplicar el reporte. |

La disponibilidad y la asignación final consultan PostgreSQL. Los listados usan cursor y filtros autorizados; los reportes de sala agregan el período completo.

## Documentos para profundizar

[Arquitectura vigente](06-arquitectura.md) · [SDD](../sprint-2/SDD.md) · [Trazabilidad](../sprint-2/TRAZABILIDAD.md) · [SOLID](../arquitectura/03-diseño-de-software/principios-de-diseno.md) · [Patrones](../arquitectura/03-diseño-de-software/patrones-de-diseno.md) · [C4](../arquitectura/04-modelo-c4) · [Especificación integral](../entrega-integral/ESPECIFICACION.md)
