# Especificaciones vigentes y aceptación

La [especificación de la entrega integral](../entrega-integral/ESPECIFICACION.md) se registró antes de implementar sus mejoras. El historial de Git permite comprobar esa secuencia. No se afirma que el desarrollo anterior haya seguido retroactivamente este proceso.

| ID | Comportamiento y aceptación | Validación |
|---|---|---|
| RF01 | Consultar catálogo y disponibilidad informativa; fechas futuras con zona, intervalos [inicio,fin). La operación vuelve a comprobar recursos. | Integración SQL y E2E |
| RF02 | Una sala solo admite una asignación activa en un intervalo, incluso entre instancias. Un conflicto devuelve 409 sin escritura parcial. | Exclusión GiST y concurrencia |
| RF03 | Catálogo público activo; instrumentos externos solo con tarifa configurada y alquiler habilitado. | API, caché y E2E |
| RF04 | Reservar exclusivamente sala, con duración real y precio del servidor. 90 min a S/20/h suman S/30. Nuevos extras no vacíos se rechazan; histórico permanece. | Unitarias, integración e interfaz |
| RF05 | Pago de sala simulado e idempotente. Aprobado confirma, rechazado cancela, incierto conserva PROCESANDO hasta conciliación. | Integración y E2E |
| RF06 | Solo ADMIN modifica catálogo. Baja lógica; compromisos impiden reducir stock o desactivar recursos. | Autorización y concurrencia |
| RF07 | Propiedad/rol y filtros se aplican antes del límite. Páginas `{items,nextCursor}`, 25 por defecto, máximo 100. Detalle conserva historial. | Paginación y permisos |
| RF08 | Pendiente vence a diez minutos. Expiración no libera PROCESANDO. Disponibilidad ignora pendientes vencidas aunque no corra el scheduler. | Integración |
| RF09 | Reservas históricas y alquileres comparten el pico de stock, sin sobreasignación. Una entrega atrasada mantiene ocupación hasta devolución registrada. | Concurrencia y atrasos |
| RF10 | ADMIN bloquea/desbloquea sala conservando historial y sin invadir reservas. | Integración |
| RF11 | Cliente cancela antes del inicio; ADMIN interviene por fuerza mayor. Pago aprobado registra reembolso pendiente, sin operación bancaria. | Integración y E2E |
| RF12 | Confirmación e intención de comprobante se persisten juntas. Fallo simulado de envío no revierte la reserva. Worker concurrente procesa cada tarea reclamada. | Outbox e integración |
| RF13 | Reprogramar una confirmada futura conservando sala, duración, tarifa, equipos históricos y pago; registrar actor, motivo y ambos horarios. | Integración y E2E |
| RF14 | Reportes agregan todos los ensayos del período por inicio en Lima, máximo 90 días. Importes simulados brutos no equivalen a ingreso bancario neto. | Integración e interfaz |
| RF15 | Alquiler externo por unidad/evento hasta 24 h. SOLICITADO no asigna; ADMIN aprueba comprobando stock, registra pago, entrega y devolución completa. | Integración y E2E |
| RF16 | Acciones de alquiler registran actor y observaciones. Cancelación pagada deja reembolso manual pendiente. Nunca cancelar una entrega como si hubiese devuelto unidades. | Integración |

Contrato de listados: `limit`, `cursor`, `estado`, `desde`, `hasta`; reservas añade `salaId` y `orden=recientes|proximas`. Estado ACTIVAS agrupa pendientes vigentes, procesando y confirmadas. Fechas inclusivas en Lima. Cursores conservan precisión temporal y UUID para desempates. Filtros desconocidos, rangos invertidos o cursor inválido devuelven 400.

Errores uniformes `error.code` / `error.message`. Seguridad 401/403, inexistencia 404, conflicto 409 y dependencia no disponible 503. [Trazabilidad y tareas](TRAZABILIDAD.md).
