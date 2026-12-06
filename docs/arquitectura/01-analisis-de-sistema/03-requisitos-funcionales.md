# Requisitos funcionales vigentes

El alcance actual separa sala y alquiler externo. [SDD vigente](../../sprint-2/SDD.md) especifica RF01–RF16 con aceptación y pruebas; [trazabilidad](../../sprint-2/TRAZABILIDAD.md) vincula implementación y evidencia. Sprint 1 permanece en su directorio histórico.

Sala por duración real, precio calculado en servidor, pago simulado e idempotencia. Calendario y exclusión de sala con reserva pendiente de diez minutos. Catálogo administrativo con baja lógica y protección de compromisos. Cancelación y reprogramación auditadas, sin segundo pago al conservar duración. Agenda paginada por rol y reportes completos por período.

Alquiler externo independiente por unidad/evento de hasta 24 h: solicitud, aprobación, pago manual, entrega, devolución completa y reembolso manual registrado. Solo aprobación/entrega asignan stock. Inventario compartido con reservas históricas; entregas atrasadas no liberan unidades automáticamente. Comprobantes de sala y mensajería siguen simulados.

CLIENTE opera sus pedidos; ADMIN configura recursos y gestiona las operaciones del local. Ningún precio o rol enviado por el navegador sustituye la validación del servidor.
